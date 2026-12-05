# Marketplace

The Paytrume marketplace (Lagos pilot): buyers order from verified stores,
and every order is funded into Paytrume's **existing escrow core** — the
seller only starts preparing once the buyer's payment is confirmed in
escrow, and funds release on buyer confirmation (or automatically after
the category window: 24h food/groceries, 48h retail).

## Pieces

- `marketplace.types.ts` — Store, Listing, Order, CartItem, config shapes.
- `marketplace.config.ts` — launch defaults for display estimates
  (categories, 12% commission, auto-release windows). The backend is the
  source of truth: it snapshots commission/fees onto each order and serves
  live values from `GET /marketplace/config`.
- `marketplace.api.ts` — calls under `/marketplace/*`. Fails closed with
  `MarketplaceNotConfiguredError` until the backend change set is applied
  and `MARKETPLACE_ENABLED=true` (see `marketplace-backend-changeset` in
  the Paytrume workspace folder); screens then show a "coming soon" state
  instead of dead buttons.
- `marketplace.store.ts` — browse, buyer orders, seller orders, checkout,
  confirm/cancel.
- `cart.store.ts` — persisted cart. One store per cart: an order is
  fulfilled by a single store, so adding another store's item asks the
  buyer to start a new cart.
- `screens/` — browse (also the Marketplace tab), store page, item detail,
  cart + escrow checkout, my orders, order tracking with confirm/dispute,
  and the seller dashboard (store onboarding, listings, order fulfilment,
  sales totals).

## Flow

Browse → cart → checkout creates the order + escrow deal on the backend →
buyer pays through the existing Paystack payment page → order tracks the
escrow/fulfilment status → buyer confirms with the code from their payment
email (or opens a dispute, which freezes the hold) → seller is credited
goods minus commission. Confirm/dispute reuse the existing escrow
machinery; nothing here fakes a payment state.
