# Rentals — staged build (2026-12-19)

Peer-to-peer rentals for Paytrume, built to Anthony's direction of
2026-12-19: develop the rental pages now, code the decisions made, and
use Paytrume colours only (burnt orange #D4672B, light #E38B5C, dark
#B34A1A, off-white #F6F2EE, dark text #090814 — never MOWA green).

## What is here

Seven screens matching the Paytrume space design mockups, plus the
subscription tiers screen:

| Route | Screen | Mockup |
| --- | --- | --- |
| `/rentals` | RentalBrowseScreen | 1 — Listing & browse |
| `/rental-item` | RentalItemDetailScreen | 2 — Item detail |
| `/rental-book` | RentalBookingScreen | 3 — Booking & dates |
| `/rental-pay` | RentalPaymentScreen | 4 — Payment & deposit hold |
| `/rental-delivery-out` | RentalDeliveryOutScreen | 5 — Delivery out & handover |
| `/rental-return` | RentalReturnScreen | 6 — Return handover |
| `/rental-inspection` | RentalInspectionScreen | 7a — Inspection & outcomes |
| `/rental-release` | RentalReleaseScreen | 7b — Deposit release / partial refund |
| `/rental-tiers` | RentalTiersScreen | Subscription tiers (added 2026-12-19) |

## Decisions coded

- **Deposit (decided 2026-12-19)** — ONE shared helper, `deposit.ts`:
  30% of item value; electronics 40%; cheap items (books, party gear) a
  small flat amount; full deposit back after a clean inspection.
- **Subscription tiers (decided 2026-12-19; pricing model revised the
  same day)** — `subscription.ts`. Both payment options kept: per-rental,
  plus Basic ₦5,000/month (regular basic items: tools, books, party
  gear) and a higher tier ₦10,000/month (electronics and bigger,
  higher-value items), aimed at heavy day-to-day renters. A subscription
  is a MEMBERSHIP, not a fee replacement: it unlocks the tier's
  categories AND gives 10% off the rental fee. The rental fee is still
  charged on every rental, on every plan — the fee pays the owner. The
  fee maths and the discount run through ONE shared pricing helper,
  `rentalFeeQuote` in `subscription.ts`, used by the booking and payment
  screens; the payment screen shows the discount as its own line, and
  the booking screen shows the full fee struck through next to the
  discounted fee. The tier gates the item detail/booking flow;
  per-rental always remains available. The deposit applies per rental
  on every plan.
- **Physical only** — no digital-item rental flows (sketch section 4).
- **Photos gate the flow** — no condition photos, no confirm/release.

## Placeholders — undecided, no figures invented

- Flat deposit amount for books/party gear:
  `FLAT_DEPOSIT_AMOUNT_NAIRA = null` in `deposit.ts`; UI shows
  "Flat amount — to be decided".
- Late fee rate: no figure anywhere; the release screen carries the
  mockups' line "The late fee rate itself is still undecided."
- Rental commission rate: release screen shows "Minus commission
  (rate undecided)" — commission is on the rental fee only, never the
  deposit (sketch rule), rate open.
- Monthly value caps for both tiers: `monthlyValueCapNaira = null` in
  `subscription.ts`; UI shows "To be decided".
- Higher-tier active-rentals limit (5) is a STARTING VALUE in code,
  marked as such; the exact higher-tier limits are Anthony's to set.
  (Basic's limit of 2 is his starting limit.)
- Excluded items: undecided — no list is built or enforced anywhere.

## NOT wired — backend step still to come

No real money moves in this build. The deposit hold, subscription
billing, fee/deposit release and refunds are UI plus the deposit
calculation only. Still needed from a rentals backend:

- rental listings CRUD + live availability/dates;
- booking create/accept (owner-accept is the pilot start);
- escrow hold create (fee + deposit + delivery) and the Paystack fee line;
- MOWA createGig for delivery out and return pickup;
- condition-photo upload (slots here are local state; capture should
  use expo-image-picker) tied to handover/return/inspection records;
- inspection window + auto-release job, dispute freeze;
- release/refund execution (fee to owner minus commission, deposit back
  to renter, partial deductions for settled damage/late);
- subscription purchase/renewal and server-side tier/limit enforcement;
- the renter's real plan replacing the local `rentals.store` stand-in.
