import type {
  BookingStatus,
  CommunityPost,
  HomeTrade,
  PublicCertificate,
  PilotConfig,
  ServiceBooking,
  ServiceOffering,
  ServicePriceModel,
  ServiceProvider,
  ServicesCommunityConfig,
} from './services-community.types';

/**
 * Pure helpers (no React Native imports) so they can be tested with plain
 * Node. See tests/services-community.helpers.test.ts.
 */

export const formatNaira = (amount: number): string => `₦${Math.round(amount).toLocaleString('en-US')}`;

/** Exact backend home-trade ids (config/services_community.ts). The server
 *  list is the truth for labels/availability; this is a belt-and-braces
 *  client check that a professional/personal category can never render. */
export const HOME_TRADE_IDS = [
  'plumbing',
  'electrical',
  'carpentry-furniture-repair',
  'painting',
  'cleaning',
  'ac-refrigeration-repair',
  'generator-repair',
  'appliance-repair',
  'borehole-water-systems',
  'tiling-interior-fitting',
] as const;

/** Server already lists only trades with a verified live provider. */
export const visibleTrades = (trades: HomeTrade[] | null | undefined): HomeTrade[] =>
  (trades ?? []).filter((t) => (HOME_TRADE_IDS as readonly string[]).includes(t.id) && t.verified_provider_count > 0);

export type BookingGate =
  | { open: true; commissionPercent: number; pilot: ValidatedPilot }
  | { open: false; reason: 'disabled' | 'commission-unset' | 'pilot-invalid' };

export interface ValidatedPilot {
  area: 'Lagos Island';
  servicesCommissionPercent: 15;
  goodsCommissionPercent: 12;
  autoReleaseHours: { food: 24; other_goods: 48; home_trades: 72 };
  incentives: PilotConfig['incentives'];
}

/**
 * Exact pilot validation (Anthony, 2026-12-15). The terms are displayed
 * from the server config, never from local defaults: this only checks
 * that the server confirmed the decided Lagos Island pilot (services
 * 15%, goods 12%, auto-release 24/48/72h). Absent, partial, inconsistent
 * or different values return null and booking/pilot copy fail closed.
 * Widening gates are operational only and deliberately not in mobile.
 */
export const validatedPilot = (config: ServicesCommunityConfig | null | undefined): ValidatedPilot | null => {
  const p = config?.pilot;
  const hours = p?.auto_release_hours;
  if (
    !p || p.area !== 'Lagos Island' ||
    p.services_commission_percent !== 15 || p.goods_commission_percent !== 12 ||
    config?.commission_percent !== 15 ||
    !hours || hours.food !== 24 || hours.other_goods !== 48 || hours.home_trades !== 72
  ) return null;
  return {
    area: 'Lagos Island',
    servicesCommissionPercent: 15,
    goodsCommissionPercent: 12,
    autoReleaseHours: { food: 24, other_goods: 48, home_trades: 72 },
    incentives: p.incentives ?? null,
  };
};

export const pilotSummaryCopy = (config: ServicesCommunityConfig | null | undefined): string | null => {
  const p = validatedPilot(config);
  return p
    ? `${p.area} pilot. Services are home trades; cooking and related food stay in Shop. Paytrume services commission is ${p.servicesCommissionPercent}% (goods in Shop are ${p.goodsCommissionPercent}%). Home-trade escrow auto-release is ${p.autoReleaseHours.home_trades} hours after completion proof if the customer neither confirms nor disputes; a dispute freezes the clock.`
    : null;
};

const positiveWhole = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n > 0;

/**
 * Public incentive terms, all-or-nothing from the server summary. Never
 * a claim that this user is eligible, has a founding place, or holds a
 * credit/balance; no referral or credit screen/endpoint is invented.
 * Buyer-credit application at Shop checkout is a backend/Shop gap.
 */
export const incentiveSummaryLines = (config: ServicesCommunityConfig | null | undefined): string[] => {
  const pilot = validatedPilot(config);
  const i = pilot?.incentives;
  if (!pilot || !i) return [];
  const fields = [
    i.founding_seller_provider_places, i.commission_holiday_days,
    i.commission_holiday_completed_limit, i.buyer_delivery_credit_naira,
    i.buyer_minimum_shop_order_naira, i.referral_credit_naira,
    i.pool_cap_naira, i.pool_pause_percent,
  ];
  if (!fields.every(positiveWhole) || (i.pool_pause_percent as number) > 100 || (i.paused !== undefined && typeof i.paused !== 'boolean')) return [];
  const founding = `First ${i.founding_seller_provider_places} sellers/providers combined: 0% commission for ${i.commission_holiday_days} days or ${i.commission_holiday_completed_limit} completed orders/jobs, whichever comes first, plus a Founding badge.`;
  // The pool is buyer/referral cash credits only; its pause never
  // pauses the commission holiday, so the holiday terms stay visible.
  if (i.paused) return [founding, 'Buyer and referral cash credits are paused right now. This does not confirm eligibility or any credit balance; Paytrume decides that on the server.'];
  return [
    founding,
    `Buyers: ${formatNaira(i.buyer_delivery_credit_naira as number)} off delivery on a first completed Shop order over ${formatNaira(i.buyer_minimum_shop_order_naira as number)}, one per verified phone, company-funded.`,
    `Referrals: ${formatNaira(i.referral_credit_naira as number)} in-app credit only after the referred person completes a first paid order or job. No cash sign-up bonuses.`,
    `Buyer and referral cash credits come from one pilot pool capped at ${formatNaira(i.pool_cap_naira as number)}, paused at ${i.pool_pause_percent}% spent; waived commission does not count toward that pool. Public pilot terms only — this does not confirm you are eligible or have any credit; the Paytrume server decides that.`,
  ];
};

/**
 * Fail-closed booking gate. The enable flag, funding flag, services
 * commission and exact pilot config must all come from the server.
 * Unset/invalid means booking is not open yet in the app (the backend
 * also refuses funding). The 12% goods rate is never substituted, and a
 * commission holiday on one booking does not change the public 15% rate.
 */
export const bookingGate = (config: ServicesCommunityConfig | null | undefined): BookingGate => {
  if (!config || config.enabled !== true) return { open: false, reason: 'disabled' };
  const rate = config.commission_percent;
  if (typeof rate !== 'number' || !Number.isFinite(rate) || rate < 0 || rate > 100 || config.booking_funding_open !== true) return { open: false, reason: 'commission-unset' };
  const pilot = validatedPilot(config);
  if (!pilot) return { open: false, reason: 'pilot-invalid' };
  return { open: true, commissionPercent: pilot.servicesCommissionPercent, pilot };
};

/** Founding badge only on an exact server true; never inferred. */
export const foundingBadgeLabel = (provider: Pick<ServiceProvider, 'founding_badge'> | null | undefined): string | null =>
  provider?.founding_badge === true ? 'Founding provider' : null;

export const communityOpen = (config: ServicesCommunityConfig | null | undefined): boolean => config?.enabled === true;

export const BOOKING_NOT_OPEN_COPY = 'Booking is not open yet. You can look through providers, and booking will open here once Paytrume switches it on.';

/** The server only ever sends admin-verified certificates publicly, so a
 *  present certificate may be badged; absent means no badge, ever. */
export const certificateBadgeLabels = (certs: PublicCertificate[] | null | undefined): string[] =>
  (certs ?? []).filter((c) => c.title?.trim()).map((c) => `Verified certificate: ${c.title.trim()}`);

/** Quote-first is the trades default (Anthony, 2026-12-15). Provider
 *  profile creation/editing UI is not built yet, so any future pricing
 *  form must start here; existing offerings are also listed quote-first.
 *  Fixed suits standard jobs; hourly needs an agreed cap before escrow. */
export const DEFAULT_SERVICE_PRICE_MODEL: ServicePriceModel = 'quote';
export const SERVICE_PRICE_MODEL_OPTIONS: { id: ServicePriceModel; label: string; note: string }[] = [
  { id: 'quote', label: 'Quote first', note: 'Default for trades: the provider quotes before any escrow payment.' },
  { id: 'fixed', label: 'Fixed price', note: 'For standard jobs with a known price.' },
  { id: 'hourly', label: 'Hourly with agreed cap', note: 'Only with an agreed cap before escrow funds, so the held amount is never open-ended.' },
];
export const defaultOfferingPriceModel = (model?: ServicePriceModel | null): ServicePriceModel =>
  model === 'fixed' || model === 'hourly' || model === 'quote' ? model : DEFAULT_SERVICE_PRICE_MODEL;

/** Stable quote-first ordering; server order is kept within each model. */
export const sortOfferingsQuoteFirst = (offerings: ServiceOffering[] | null | undefined): ServiceOffering[] => {
  const rank: Record<ServicePriceModel, number> = { quote: 0, fixed: 1, hourly: 2 };
  return [...(offerings ?? [])].sort((a, b) => rank[defaultOfferingPriceModel(a.price_model)] - rank[defaultOfferingPriceModel(b.price_model)]);
};

export const validHourlyCapNaira = (offering: Pick<ServiceOffering, 'price_model' | 'hourly_cap_naira'> | null | undefined): number | null =>
  offering?.price_model === 'hourly' && positiveWhole(offering.hourly_cap_naira) ? offering.hourly_cap_naira : null;

export const offeringPriceLabel = (offering: Pick<ServiceOffering, 'price_model' | 'price_naira' | 'hourly_cap_naira'>): string => {
  if (offering.price_model === 'quote' || offering.price_naira == null) return 'Get a quote';
  if (offering.price_model !== 'hourly') return `${formatNaira(offering.price_naira)} per job`;
  const cap = validHourlyCapNaira(offering);
  return cap ? `${formatNaira(offering.price_naira)}/hr · agreed cap ${formatNaira(cap)}` : `${formatNaira(offering.price_naira)}/hr · cap not set yet`;
};

/** Display estimate only; the server snapshot on the booking always wins. */
export const hourlyEstimateNaira = (rateNaira: number | null | undefined, hours: number): number | null =>
  typeof rateNaira === 'number' && rateNaira > 0 && Number.isFinite(hours) && hours > 0 ? Math.round(rateNaira * hours) : null;

export type HourlyBookingCheck =
  | { ok: true; estimateNaira: number; capNaira: number }
  | { ok: false; reason: 'not-hourly' | 'cap-missing' | 'hours-invalid' | 'estimate-over-cap'; estimateNaira: number | null; capNaira: number | null };

/** No valid agreed cap = hourly booking closed. An estimate over the cap
 *  cannot be submitted; mobile never trims it or computes final money. */
export const hourlyBookingCheck = (
  offering: Pick<ServiceOffering, 'price_model' | 'price_naira' | 'hourly_cap_naira'>,
  hours: number,
): HourlyBookingCheck => {
  if (offering.price_model !== 'hourly') return { ok: false, reason: 'not-hourly', estimateNaira: null, capNaira: null };
  const capNaira = validHourlyCapNaira(offering);
  const estimateNaira = hourlyEstimateNaira(offering.price_naira, hours);
  if (!capNaira) return { ok: false, reason: 'cap-missing', estimateNaira, capNaira: null };
  if (estimateNaira == null) return { ok: false, reason: 'hours-invalid', estimateNaira: null, capNaira };
  if (estimateNaira > capNaira) return { ok: false, reason: 'estimate-over-cap', estimateNaira, capNaira };
  return { ok: true, estimateNaira, capNaira };
};

const validServerDate = (value: string | null | undefined): Date | null => {
  if (typeof value !== 'string' || !value.trim()) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

/**
 * Auto-release copy from server fields only. No fields = no invented
 * clock. A dispute freezes the clock immediately, so a previously
 * scheduled time is stated as no longer applying until resolution.
 * Reminder delivery itself is backend work; this is copy on the booking.
 */
export const autoReleaseCopy = (
  booking: Pick<ServiceBooking, 'status' | 'completion_proof_recorded_at' | 'auto_release_at'>,
): string | null => {
  const proof = validServerDate(booking.completion_proof_recorded_at);
  const release = validServerDate(booking.auto_release_at);
  if (booking.status === 'disputed') {
    return proof || release
      ? 'Auto-release is frozen because this booking is disputed. Any earlier scheduled release time no longer applies until Paytrume resolves the dispute.'
      : null;
  }
  if (booking.status !== 'awaiting-final-confirmation' || !release) return null;
  const proofCopy = proof ? `Completion proof was recorded ${proof.toLocaleString('en-US')}. ` : '';
  return `${proofCopy}If the customer neither confirms nor disputes, escrow auto-release is scheduled for ${release.toLocaleString('en-US')}. Reminders are sent before that time. Opening a dispute freezes the clock immediately.`;
};

/** Server-confirmed holiday on this booking only; amounts stay server-set. */
export const commissionHolidayCopy = (booking: Pick<ServiceBooking, 'commission_holiday_applied'>): string | null =>
  booking.commission_holiday_applied === true
    ? 'Commission holiday applied by Paytrume on this booking. The server amounts above are the amounts that count.'
    : null;

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  'quote-requested': 'Quote requested',
  quoted: 'Quote ready to review',
  'quote-declined': 'Quote declined',
  'awaiting-payment': 'Awaiting payment into escrow',
  'payment-in-escrow': 'Payment held in escrow',
  'in-progress': 'Work in progress',
  'awaiting-final-confirmation': 'Awaiting final confirmation',
  complete: 'Complete',
  cancelled: 'Cancelled',
  // Backend status after a funded pre-work cancellation records a pending
  // refund of the hold; do not claim the bank refund has landed.
  refunded: 'Cancelled — escrow refund recorded',
  disputed: 'Disputed — escrow frozen',
  'admin-review': 'Under admin review',
};

/** Escrow state in plain words, derived only from server status/releases.
 *  A release is recorded pending payout, never a payout claim. */
export const escrowLabel = (b: Pick<ServiceBooking, 'status' | 'releases' | 'refund_amount_naira'>): string => {
  switch (b.status) {
    case 'quote-requested':
    case 'quoted':
    case 'quote-declined':
      return 'No money fixed or held yet';
    case 'awaiting-payment':
      return 'Not funded yet — no work should start';
    case 'payment-in-escrow':
      return 'Held in escrow';
    case 'in-progress':
    case 'awaiting-final-confirmation':
      return b.releases.length ? 'Held in escrow; confirmed stages recorded pending payout' : 'Held in escrow';
    case 'complete':
      return 'Release recorded, pending payout';
    case 'disputed':
      return 'Frozen while a dispute is reviewed';
    case 'admin-review':
      return 'Held while an admin reviews it';
    case 'refunded':
      return `Refund of the escrow hold recorded${b.refund_amount_naira ? ` (${formatNaira(b.refund_amount_naira)})` : ''} — not yet a bank refund`;
    case 'cancelled':
      return 'Nothing was held';
  }
};

const WORK_STARTED: BookingStatus[] = ['in-progress', 'awaiting-final-confirmation', 'complete', 'admin-review'];
export const workHasStarted = (booking: Pick<ServiceBooking, 'status' | 'started_at'>): boolean => Boolean(booking.started_at) || WORK_STARTED.includes(booking.status);

/** Backend allows a dispute only on a funded booking. */
export const canDispute = (status: BookingStatus): boolean =>
  ['payment-in-escrow', 'in-progress', 'awaiting-final-confirmation'].includes(status);

/**
 * Cancellation copy (Anthony's rule, stated before anyone confirms):
 * the escrow hold refund is recorded, the Paystack processing fee is not
 * refundable, and once work has started there is no automatic refund —
 * admin review. Customer-only on the backend.
 */
export const cancellationCopy = (booking: Pick<ServiceBooking, 'status' | 'started_at'>): string => {
  if (workHasStarted(booking)) {
    return 'Work has already started, so this cancellation goes to admin review. There is no automatic refund; Paytrume reviews the stages done and both sides before any money moves. The Paystack processing fee is non-refundable.';
  }
  if (booking.status === 'payment-in-escrow') {
    return 'A refund of the amount held in escrow will be recorded for the customer. The refund excludes the non-refundable Paystack processing fee, which stays with Paystack.';
  }
  return 'No payment is held in escrow for this booking yet, so there is nothing to refund. If a payment was started, the Paystack processing fee is non-refundable.';
};

export const PAYSTACK_FEE_COPY = 'Paystack processing fee (non-refundable, including if the booking is cancelled)';

/** Only open a payment/media link the server returned, and only over https. */
export const isSafeServerLink = (url: string | null | undefined): url is string => typeof url === 'string' && /^https:\/\/[^\s]+$/i.test(url.trim());

/**
 * In-app contact only. Client-side warning/block for obvious phone numbers,
 * emails, and chat-app links in posts, comments, and messages. The server
 * enforces the same rule (and more) — this is a courtesy check.
 * Plain prices and short numbers are deliberately not flagged.
 */
export const containsContactDetails = (text: string): boolean => {
  const t = text ?? '';
  if (/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(t)) return true;
  if (/\b(?:wa\.me|whatsapp|t\.me|telegram|instagram\.com|facebook\.com|https?:\/\/|www\.)/i.test(t)) return true;
  // Nigerian / international numbers, with or without spaces or dashes.
  const compact = t.replace(/[\s()-]/g, '');
  if (/(?:\+?234|0)[789]\d{9}\b/.test(compact)) return true;
  if (/\+\d{10,15}\b/.test(compact)) return true;
  return false;
};

export const CONTACT_WARNING = 'Keep contact inside Paytrume. Please remove phone numbers, email addresses, and outside chat links — messaging here keeps your escrow protection.';

/** Backend feed is visible-only; your own hidden post can still be opened
 *  directly. Removed is never shown in a list. */
export const visiblePosts = (posts: CommunityPost[] | null | undefined): CommunityPost[] =>
  (posts ?? []).filter((p) => p.status === 'visible' || (p.is_mine && p.status === 'hidden'));

export const moderationNote = (post: Pick<CommunityPost, 'is_mine' | 'status'>): string | null =>
  post.is_mine && post.status === 'hidden' ? 'Hidden by moderation — only you can see this post.' : null;

/** Sum of provider quote stages; null if any stage is incomplete. */
export const quoteTotalNaira = (stages: { title: string; amount_naira: number }[]): number | null =>
  stages.length > 0 && stages.every((s) => s.title.trim().length > 0 && Number.isInteger(s.amount_naira) && s.amount_naira > 0)
    ? stages.reduce((sum, s) => sum + s.amount_naira, 0)
    : null;

/** Merge the customer and provider booking lists, newest first. */
export const mergeBookings = (mine: ServiceBooking[], provider: ServiceBooking[]): ServiceBooking[] => {
  const byId = new Map<string, ServiceBooking>();
  for (const b of [...mine, ...provider]) if (!byId.has(b.id)) byId.set(b.id, b);
  return [...byId.values()].sort((a, b) => String(b.created_at ?? '').localeCompare(String(a.created_at ?? '')));
};
