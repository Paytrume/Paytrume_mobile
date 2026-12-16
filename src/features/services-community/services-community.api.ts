import { isAxiosError } from 'axios';
import { api } from '@/services/api';
import { mergeBookings } from './services-community.helpers';
import type {
  CommunityComment,
  CommunityPost,
  Conversation,
  InAppMessage,
  MyProviderProfile,
  ServiceBooking,
  ServiceOffering,
  ServiceProvider,
  ServicesCommunityConfig,
} from './services-community.types';

/**
 * Backend calls under /services-community, reconciled 2026-12-15 with the
 * backend changeset (shared contract: API-CONTRACT.md in the staging
 * folder). 503 = feature flag off → honest not-available state. A 404 is
 * a real not-found (provider, unlinked listing), not "not configured".
 * Nothing here fakes a response, a payment, or an upload. There is NO
 * upload-intent call: private upload storage does not exist yet and
 * config.upload_intents_enabled is false (screens fail closed).
 * The axios instance already carries the Authorization header.
 */

const BASE = '/services-community';

export class ServicesNotConfiguredError extends Error {
  constructor() {
    super('Services and community are not available yet');
    this.name = 'ServicesNotConfiguredError';
  }
}

export const isNotFound = (error: unknown): boolean => isAxiosError(error) && error.response?.status === 404;

const call = async <T>(fn: () => Promise<{ data: any }>): Promise<T> => {
  try {
    return (await fn()).data?.data as T;
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === 503) throw new ServicesNotConfiguredError();
    throw error;
  }
};

/** Server config only — deliberately NO local enabled/commission defaults. */
export const fetchServicesConfig = (): Promise<ServicesCommunityConfig> => call(() => api.get(`${BASE}/config`));
export const fetchProviders = async (trade?: string): Promise<ServiceProvider[]> =>
  (await call<ServiceProvider[]>(() => api.get(`${BASE}/providers`, { params: trade ? { trade } : {} }))) ?? [];
export const fetchProvider = (id: string): Promise<ServiceProvider> => call(() => api.get(`${BASE}/providers/${id}`));
/** 404 = the listing is not linked to a bookable offering. Never guessed. */
export const fetchOfferingByListing = (listingId: string): Promise<{ provider: ServiceProvider; offering: ServiceOffering }> =>
  call(() => api.get(`${BASE}/offerings/by-listing/${listingId}`));

// Bookings -------------------------------------------------------------------
// Trade, title, price model and price come from the provider's offering on
// the server; the customer sends no amount and no stages.
export const createBooking = (payload: {
  provider_id: string;
  offering_id: string;
  description: string;
  job_location: string;
  job_area?: string;
  preferred_time_note?: string;
  /** Hourly offerings only. */
  estimated_hours?: number;
}): Promise<ServiceBooking> => call(() => api.post(`${BASE}/bookings`, payload));
/** Backend keeps customer and provider lists separate; merge for one screen. */
export const fetchMyBookings = async (): Promise<ServiceBooking[]> => {
  const [mine, provider] = await Promise.all([
    call<ServiceBooking[]>(() => api.get(`${BASE}/bookings/mine`)),
    call<ServiceBooking[]>(() => api.get(`${BASE}/bookings/provider`)),
  ]);
  return mergeBookings(mine ?? [], provider ?? []);
};
export const fetchBooking = (id: string): Promise<ServiceBooking> => call(() => api.get(`${BASE}/bookings/${id}`));
/** Provider quote: total plus stages that sum to it exactly (server checks). */
export const sendQuote = (id: string, payload: { amount_naira: number; message?: string; stages: { title: string; amount_naira: number }[] }): Promise<ServiceBooking> =>
  call(() => api.put(`${BASE}/bookings/${id}/quote`, payload));
export const acceptQuote = (id: string): Promise<ServiceBooking> => call(() => api.put(`${BASE}/bookings/${id}/accept-quote`));
export const declineQuote = (id: string): Promise<ServiceBooking> => call(() => api.put(`${BASE}/bookings/${id}/decline-quote`));
/** Server-side Paystack verify fallback; no body is trusted. */
export const verifyBookingPayment = (id: string): Promise<ServiceBooking> => call(() => api.post(`${BASE}/bookings/${id}/verify-payment`));
export const providerStartWork = (id: string): Promise<ServiceBooking> => call(() => api.put(`${BASE}/bookings/${id}/start`));
export const providerStageDone = (id: string, stageId: string): Promise<ServiceBooking> => call(() => api.put(`${BASE}/bookings/${id}/stages/${stageId}/done`));
export const customerConfirmStage = (id: string, stageId: string): Promise<ServiceBooking> => call(() => api.put(`${BASE}/bookings/${id}/stages/${stageId}/confirm`));
export const providerWorkDone = (id: string): Promise<ServiceBooking> => call(() => api.put(`${BASE}/bookings/${id}/work-done`));
export const customerConfirmFinal = (id: string): Promise<ServiceBooking> => call(() => api.put(`${BASE}/bookings/${id}/confirm-final`));
/** Customer-only on the backend; no reason is recorded. */
export const cancelBooking = (id: string): Promise<ServiceBooking> => call(() => api.put(`${BASE}/bookings/${id}/cancel`));
export const disputeBooking = (id: string, reason: string): Promise<ServiceBooking> => call(() => api.put(`${BASE}/bookings/${id}/dispute`, { reason }));

// Provider profile -----------------------------------------------------------
// Profile creation/editing and verification submission screens are not
// built (PUT /providers/mine exists; document uploads are the seam above).
export const fetchMyProviderProfile = (): Promise<MyProviderProfile | null> => call(() => api.get(`${BASE}/providers/mine`));

// Community ------------------------------------------------------------------
export const fetchCommunityFeed = async (params: { craft?: string; author_id?: string } = {}): Promise<CommunityPost[]> =>
  (await call<CommunityPost[]>(() => api.get(`${BASE}/community/feed`, { params }))) ?? [];
export const fetchCommunityPost = (id: string): Promise<CommunityPost> => call(() => api.get(`${BASE}/community/posts/${id}`));
export const createCommunityPost = (payload: {
  craft: string;
  text?: string;
  media: { kind: 'photo'; url: string }[];
  listing_id?: string;
}): Promise<CommunityPost> => call(() => api.post(`${BASE}/community/posts`, payload));
export const setPostLiked = (id: string, liked: boolean): Promise<{ like_count: number; liked_by_me: boolean }> =>
  call(() => (liked ? api.put(`${BASE}/community/posts/${id}/like`) : api.delete(`${BASE}/community/posts/${id}/like`)));
export const fetchPostComments = async (id: string): Promise<CommunityComment[]> => (await call<CommunityComment[]>(() => api.get(`${BASE}/community/posts/${id}/comments`))) ?? [];
export const addPostComment = (id: string, text: string): Promise<CommunityComment> => call(() => api.post(`${BASE}/community/posts/${id}/comments`, { text }));
export const reportContent = (payload: { target_kind: 'post' | 'comment' | 'user'; target_id: string; reason: string }): Promise<unknown> =>
  call(() => api.post(`${BASE}/community/reports`, payload));
export const setFollowing = async (userId: string, following: boolean): Promise<void> => {
  await call(() => (following ? api.put(`${BASE}/community/follow/${userId}`) : api.delete(`${BASE}/community/follow/${userId}`)));
};
export const setBlocked = async (userId: string, blocked: boolean): Promise<void> => {
  await call(() => (blocked ? api.put(`${BASE}/community/block/${userId}`) : api.delete(`${BASE}/community/block/${userId}`)));
};

// In-app messages only (a conversation is the pair of users) -----------------
export const fetchConversations = async (): Promise<Conversation[]> => (await call<Conversation[]>(() => api.get(`${BASE}/community/conversations`))) ?? [];
export const fetchConversation = async (userId: string): Promise<InAppMessage[]> => (await call<InAppMessage[]>(() => api.get(`${BASE}/community/messages/${userId}`))) ?? [];
export const sendMessage = (recipientId: string, text: string): Promise<InAppMessage> =>
  call(() => api.post(`${BASE}/community/messages`, { recipient_id: recipientId, text }));
