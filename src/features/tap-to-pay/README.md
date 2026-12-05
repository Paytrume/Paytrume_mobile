# Tap to Pay (in-person collection)

Seller's phone becomes the card terminal: buyer taps a contactless card or
phone wallet, Stripe processes the card-present payment, and the money lands
in the Paytrume **escrow hold** (created by the backend webhook — see
`~/workspace/paytrume/tap-to-pay-backend-changeset/`). Release happens only
when the buyer confirms satisfaction, exactly like an online payment.

## Pieces

- `tap-to-pay.config.ts` — feature flag + publishable key, fail-closed.
- `tap-to-pay.api.ts` — backend calls (connection token, PaymentIntent).
- `use-tap-to-pay.ts` — Terminal SDK flow: initialize → Terminal Location →
  easyConnect (tapToPay) → collect → confirm.
- `screens/CollectInPersonScreen.tsx` — amount confirmation (locked to the
  deal), tap states, fallbacks to the payment link.
- Route: `src/app/tap-to-pay.tsx` (wraps the screen in
  `StripeTerminalProvider`). Entry point: **Collect in person — Tap to Pay**
  on Transaction Detail, shown only while a transaction is `pending` and the
  feature is configured.

## Build config (EAS dev build required — Expo Go cannot run the native SDK)

Set as EAS environment variables / local `.env` (never commit real keys):

```bash
EXPO_PUBLIC_TAP_TO_PAY_ENABLED=true
EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
EXPO_PUBLIC_TAP_TO_PAY_SIMULATED=true   # test mode only: simulated reader
```

```bash
eas build --profile development --platform android   # or ios
eas build:run / install on the seller's phone, then open a pending deal →
Collect in person.
```

## Platform notes

- **Android:** phone must have NFC; Stripe also requires location permission
  (requested by the SDK flow). The config plugin (`app.plugin.js` from the
  SDK) is registered in `app.json` with `tapToPayCheck`.
- **iPhone:** Tap to Pay on iPhone needs Apple's
  `com.apple.developer.proximity-reader.payment.acceptance` entitlement,
  which Stripe requests on the developer's behalf during Stripe Tap to Pay
  activation. Do NOT add the entitlement to the project before Apple grants
  it — signing will fail. Once granted, add it via an `expo-build-properties`
  / entitlements step at build time.
- **Stripe account:** needs at least one Terminal **Location**
  (dashboard → Terminal → Locations) — the app uses the first one and says
  so clearly if none exists.
- Amounts are bound to the deal server-side; the app never sends an amount.
