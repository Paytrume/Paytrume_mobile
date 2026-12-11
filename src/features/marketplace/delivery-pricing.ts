import { estimatePaystackFeeNaira } from './marketplace.config';
import type { DeliveryFeeQuote, MarketplaceConfig, MarketplaceOrder } from './marketplace.types';

type DeliveryFeeBasis = MarketplaceOrder['delivery_fee_basis'];

const hasDistance = (distanceKm?: number | null): distanceKm is number => typeof distanceKm === 'number' && Number.isFinite(distanceKm);

/**
 * A short, honest label for the backend's delivery-pricing basis.
 * Amounts and distances always come from the backend; this helper only
 * names what the backend said it priced. In particular, a haversine
 * fallback is never called road distance, and a road-priced order is
 * never called a flat fee.
 */
export const deliveryPricingLabel = (basis: DeliveryFeeBasis, distanceKm?: number | null): string => {
  switch (basis) {
    case 'mowa-road-distance':
      return hasDistance(distanceKm) ? `road distance, ${distanceKm.toFixed(2)} km` : 'road distance';
    case 'mowa-haversine-fallback':
      return hasDistance(distanceKm) ? `straight-line estimate, ${distanceKm.toFixed(2)} km` : 'straight-line estimate';
    case 'fallback-flat':
      return 'flat fee';
    case 'mowa-distance':
      // Orders priced before road/fallback bases were recorded. Do not
      // upgrade them to "road" or downgrade them to "flat" after the fact.
      return hasDistance(distanceKm) ? `distance, ${distanceKm.toFixed(2)} km` : 'distance-priced';
    default:
      return 'pricing basis unavailable';
  }
};

/** Cart explanation for a backend quote, including the fallback stop. */
export const deliveryPricingNote = (quote: DeliveryFeeQuote | null): string => {
  if (!quote) return 'Delivery pricing has not been confirmed by the server yet.';

  switch (quote.delivery_fee_basis) {
    case 'mowa-road-distance':
      return `Delivery is priced by ${deliveryPricingLabel(quote.delivery_fee_basis, quote.distance_km)} — the same price as the MOWA delivery gig that will bring your order.`;
    case 'mowa-haversine-fallback':
      return `Road pricing is unavailable right now. This quote uses a ${deliveryPricingLabel(quote.delivery_fee_basis, quote.distance_km)}, not road distance, so checkout will not proceed with these coordinates. Please try again shortly.`;
    case 'fallback-flat':
      return 'Flat delivery fee — no route distance was priced. Add your delivery location above for road-distance delivery when the store also has coordinates.';
  }
};

/**
 * Display estimate of MOWA's 10% delivery service fee (Anthony,
 * 2026-12-11), mirroring the server formula round(delivery_fee * 0.10).
 * The driver keeps 100% of the delivery fee; this sits on top of it,
 * inside the escrow hold. Used only before a server quote lands — the
 * server quotes and snapshots the exact figure, which always wins.
 */
export const estimateMowaServiceFeeNaira = (deliveryFeeNaira: number): number =>
  deliveryFeeNaira > 0 ? Math.round(deliveryFeeNaira * 0.1) : 0;

export interface CheckoutDisplayTotals {
  deliveryFee: number;
  mowaServiceFee: number;
  /** goods + service fee + delivery + MOWA 10% — the escrow hold. */
  escrowTotal: number;
  /** Buyer-carried Paystack fee, charged on top of the hold. */
  paystackFee: number;
  total: number;
}

/**
 * Cart display totals. The backend is the source of truth: a quote's
 * delivery fee, MOWA service fee and Paystack fee are shown exactly as
 * quoted (a quote without mowa_service_fee comes from a backend that
 * does not charge it yet, so it displays ₦0, never an invented fee).
 * Only before any quote lands does the display estimate, following the
 * existing pattern for delivery itself: the config fallback delivery
 * fee (₦3,400 by default), 10% of it for MOWA (₦340), and the Paystack
 * fee estimated on the escrow total including that 10%. No warehouse
 * handling fee belongs in direct checkout.
 */
export const checkoutDisplayTotals = ({
  config,
  goods,
  serviceFee,
  quote,
  hasItems,
}: {
  config: MarketplaceConfig;
  goods: number;
  serviceFee: number;
  quote: DeliveryFeeQuote | null;
  hasItems: boolean;
}): CheckoutDisplayTotals => {
  if (!hasItems) return { deliveryFee: 0, mowaServiceFee: 0, escrowTotal: goods + serviceFee, paystackFee: 0, total: goods + serviceFee };
  const deliveryFee = quote ? quote.delivery_fee : config.delivery_fee_naira;
  const mowaServiceFee = quote ? (quote.mowa_service_fee ?? 0) : estimateMowaServiceFeeNaira(deliveryFee);
  const escrowTotal = goods + serviceFee + deliveryFee + mowaServiceFee;
  const paystackFee = quote?.paystack_fee_naira ?? estimatePaystackFeeNaira(config, escrowTotal);
  return { deliveryFee, mowaServiceFee, escrowTotal, paystackFee, total: escrowTotal + paystackFee };
};

/**
 * Whether a fresh checkout re-quote differs from what the buyer just
 * reviewed — delivery fee, MOWA 10% service fee, Paystack fee (when
 * the fresh quote carries one), or pricing basis. Any difference stops
 * checkout for a re-review, so a fee can never change silently between
 * the reviewed total and the order.
 */
export const deliveryPricingChanged = (
  freshQuote: DeliveryFeeQuote,
  reviewedQuote: DeliveryFeeQuote | null,
  reviewed: Pick<CheckoutDisplayTotals, 'deliveryFee' | 'mowaServiceFee' | 'paystackFee'>,
): boolean =>
  freshQuote.delivery_fee !== reviewed.deliveryFee ||
  (freshQuote.mowa_service_fee ?? 0) !== reviewed.mowaServiceFee ||
  (freshQuote.paystack_fee_naira ?? reviewed.paystackFee) !== reviewed.paystackFee ||
  (!!reviewedQuote && freshQuote.delivery_fee_basis !== reviewedQuote.delivery_fee_basis);
