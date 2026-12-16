/**
 * Paytrume Services (home trades) + craftsman community — staged types.
 *
 * RECONCILED 2026-12-15 against the backend changeset: these are the wire
 * shapes the backend serializers actually return (shared contract:
 * ../../API-CONTRACT.md in the staging folder). `id`, not `_id`, on every
 * mobile-facing shape; no ratings, avatar, city, video-limit, offering or
 * thread fields the backend does not have.
 *
 * Scope (Anthony, 2026-12-15): Services start with HOME TRADES ONLY. A
 * trade is listed only when the server says it has verified live
 * providers. The community lives inside Paytrume only — no outside
 * social-media feeds, stories, or video feeds, and no phone/email
 * exposure anywhere.
 *
 * Money honesty: every amount, the services commission, and any payment
 * link come from the server. Pilot decisions (Anthony, 2026-12-15):
 * Lagos Island first, home trades in Services and cooking/related food
 * in Shop, services 15% and goods 12% (12% is NEVER the services rate),
 * auto-release food 24h / other goods 48h / home trades 72h, and the
 * public incentive terms below. The app shows those terms only when the
 * server config confirms them exactly; absent/invalid pilot config keeps
 * booking closed (see bookingGate). The server is the truth for money,
 * incentive eligibility, credits and badges — the app never computes a
 * final charge or promises eligibility/a balance. A release is a
 * recorded-pending-payout ledger record, not a payout.
 *
 * CONTRACT ASSUMPTIONS for the parallel backend (all optional and
 * backward compatible; see INTEGRATION-NOTES.md for reconciliation):
 * GET /config may add `pilot`, a public provider may add
 * `founding_badge`, an offering/booking may add `hourly_cap_naira`, and
 * a booking may add `completion_proof_recorded_at`, `auto_release_at`
 * and `commission_holiday_applied`.
 */

export interface HomeTrade {
  id: string;
  label: string;
  blurb: string;
  verified_provider_count: number;
}

/** Public pilot incentive terms only (server-sent). This shape carries
 *  no user eligibility, place count remaining, credit or balance, and
 *  mobile must not infer any. Semantics assumed for reconciliation:
 *  founding places = first sellers/providers combined; holiday = 0% for the days
 *  or completed orders/jobs limit, whichever comes first; buyer credit =
 *  delivery off a first completed Shop order OVER the minimum, one per
 *  verified phone, company-funded; referral credit only after the
 *  referred person's first paid completion; one cash-credits-only capped
 *  pool (buyer + referral credits), paused at the pause percent spent.
 *  Waived commission is separate forgone revenue and never counts toward
 *  the pool or its pause. No cash sign-up bonuses. */
export interface PilotIncentivesPublicSummary {
  founding_seller_provider_places?: number;
  commission_holiday_days?: number;
  commission_holiday_completed_limit?: number;
  buyer_delivery_credit_naira?: number;
  buyer_minimum_shop_order_naira?: number;
  referral_credit_naira?: number;
  pool_cap_naira?: number;
  pool_pause_percent?: number;
  paused?: boolean;
}

export interface PilotConfig {
  area?: string;
  services_commission_percent?: number;
  goods_commission_percent?: number;
  auto_release_hours?: { food?: number; other_goods?: number; home_trades?: number } | null;
  incentives?: PilotIncentivesPublicSummary | null;
}

export interface ServicesCommunityConfig {
  /** A config response is always enabled: the backend answers 503 for
   *  every route while the feature flag is off. No separate switches. */
  enabled: boolean;
  /** Home trades with at least one verified live provider. */
  active_trades: HomeTrade[];
  community_crafts: { id: string; label: string }[];
  /** Public services commission percent, server-set only. Booking opens
   *  only when this is 15 and agrees with the validated pilot config;
   *  null/absent/different keeps booking closed. A per-booking commission
   *  holiday must not change this public rate. */
  commission_percent: number | null;
  booking_funding_open: boolean;
  /** Explicit seam: no private upload storage / intent endpoint exists
   *  yet, so ID/selfie/certificate and video uploads fail closed. */
  upload_intents_enabled: boolean;
  pilot_product_focus: { enforced: boolean; categoryIds: string[]; note: string };
  /** Optional in the type for backward compatibility, but booking and
   *  pilot copy fail closed unless it validates exactly (helpers). */
  pilot?: PilotConfig | null;
}

export type ServicePriceModel = 'fixed' | 'hourly' | 'quote';

/** Provider-set offering; the only fixed/hourly price source. */
export interface ServiceOffering {
  id: string;
  trade: string;
  title: string;
  description: string | null;
  price_model: ServicePriceModel;
  /** Whole naira per job (fixed) or per hour (hourly); null for quote. */
  price_naira: number | null;
  /** Agreed hourly cap in whole naira, server-set before escrow can fund.
   *  Absent/null/invalid on an hourly offering = hourly booking closed. */
  hourly_cap_naira?: number | null;
  availability_note: string | null;
  listing_id: string | null;
  available: boolean;
}

/** Only admin-verified certificates ever appear publicly (title/trade). */
export interface PublicCertificate {
  title: string;
  trade: string | null;
}

/** Public provider shape. Deliberately no phone, email, address, rating. */
export interface ServiceProvider {
  id: string;
  user_id: string;
  display_name: string | null;
  bio: string | null;
  trades: string[];
  service_areas: string[];
  work_photo_urls: string[];
  jobs_completed: number;
  identity_verified: boolean;
  /** Founding badge only when the server sends exactly true. */
  founding_badge?: boolean;
  certificates: PublicCertificate[];
  offerings: ServiceOffering[];
  /** Detail response only. */
  follower_count?: number;
  is_following?: boolean;
  is_blocked?: boolean;
}

export type BookingStatus =
  | 'quote-requested'
  | 'quoted'
  | 'quote-declined'
  | 'awaiting-payment'
  | 'payment-in-escrow'
  | 'in-progress'
  | 'awaiting-final-confirmation'
  | 'complete'
  | 'cancelled'
  | 'refunded'
  | 'disputed'
  | 'admin-review';

export type StageStatus = 'pending' | 'marked-done' | 'confirmed';

export interface BookingStage {
  id: string;
  title: string;
  amount_naira: number;
  commission_naira: number;
  provider_amount_naira: number;
  status: StageStatus;
  marked_done_at: string | null;
  confirmed_at: string | null;
}

/** A recorded release, pending payout — never proof money was paid out. */
export interface BookingRelease {
  id: string;
  release_key: string;
  gross_amount_naira: number;
  commission_naira: number;
  provider_amount_naira: number;
  status: 'recorded-pending-payout';
  created_at: string | null;
}

export interface ServiceBooking {
  id: string;
  /** Decided by the server from the token. */
  role: 'customer' | 'provider' | 'admin';
  status: BookingStatus;
  trade: string;
  title: string;
  description: string | null;
  job_area: string | null;
  preferred_time_note: string | null;
  /** Exact location: customer always; provider only once funded. */
  job_location: string | null;
  provider_id: string;
  provider_user_id: string;
  offering_id: string | null;
  listing_id: string | null;
  provider: ServiceProvider | null;
  customer_display_name: string | null;
  price_model: ServicePriceModel;
  hourly_rate_naira: number | null;
  estimated_hours: number | null;
  /** Server-snapshotted agreed cap for hourly bookings, when present. */
  hourly_cap_naira?: number | null;
  quote: {
    amount_naira: number | null;
    message: string | null;
    stages: { title: string; amount_naira: number }[];
    quoted_at: string | null;
    accepted_at: string | null;
    declined_at: string | null;
  } | null;
  // Server-snapshotted money; null until money is fixed. The app never
  // recomputes a charge.
  job_amount_naira: number | null;
  escrow_hold_naira: number | null;
  paystack_fee_naira: number | null;
  charged_amount_naira: number | null;
  commission_percent: number | null;
  commission_amount_naira: number | null;
  provider_amount_naira: number | null;
  refund_amount_naira: number;
  paystack_fee_notice: string | null;
  stages: BookingStage[];
  releases: BookingRelease[];
  /** Customer only, only ever as returned by the server. */
  payment_link: string | null;
  dispute_reason: string | null;
  /** Server-recorded completion proof / scheduled auto-release (ISO).
   *  Absent means mobile shows no clock; a dispute freezes it. */
  completion_proof_recorded_at?: string | null;
  auto_release_at?: string | null;
  /** True only when the server applied a commission holiday here. */
  commission_holiday_applied?: boolean;
  started_at: string | null;
  completed_at: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export type VerificationStatus = 'not-submitted' | 'pending' | 'verified' | 'rejected';

/** GET /providers/mine (null when no profile). No document URLs. */
export interface MyProviderProfile {
  id: string;
  user_id: string;
  display_name: string | null;
  bio: string | null;
  trades: string[];
  service_areas: string[];
  work_photo_urls: string[];
  offerings: ServiceOffering[];
  verification: {
    status: VerificationStatus;
    rejection_reason: string | null;
    has_id_document: boolean;
    has_live_selfie: boolean;
  };
  certificates: { id: string; title: string; trade: string | null; status: 'pending' | 'verified' | 'rejected' }[];
  is_live: boolean;
  jobs_completed: number;
}

// ---------------------------------------------------------------------------
// Craftsman community (inside Paytrume only)
// ---------------------------------------------------------------------------

export type ContentStatus = 'visible' | 'hidden' | 'removed';

/** Public author: live provider profile, else first name only. */
export interface CommunityAuthor {
  id: string;
  display_name: string;
  avatar_url: string | null;
  identity_verified: boolean;
  certificates: PublicCertificate[];
  provider_id: string | null;
  is_following: boolean;
}

export interface CommunityPost {
  id: string;
  author: CommunityAuthor;
  /** A config community_crafts id (home trade, cooking, furniture-making). */
  craft: string;
  text: string | null;
  media: { kind: 'photo' | 'video'; url: string }[];
  listing_id: string | null;
  status: ContentStatus;
  like_count: number;
  liked_by_me: boolean;
  comment_count: number;
  is_mine: boolean;
  created_at: string | null;
  updated_at: string | null;
}

export interface CommunityComment {
  id: string;
  post_id: string;
  author: CommunityAuthor;
  text: string;
  status: ContentStatus;
  is_mine: boolean;
  created_at: string | null;
}

/** A conversation is the pair of users; there is no thread document. */
export interface Conversation {
  user_id: string;
  user: CommunityAuthor;
  last_message: string;
  last_message_at: string | null;
  unread_count: number;
}

export interface InAppMessage {
  id: string;
  sender_id: string;
  recipient_id: string;
  text: string;
  is_mine: boolean;
  read_at: string | null;
  created_at: string | null;
}
