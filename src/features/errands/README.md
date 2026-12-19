# Errands — staged build (2026-12-19)

Task-based errands for Paytrume, built to Anthony's direction of
2026-12-19: users post errands they need run (shopping, pickups,
inspections) and other users — runners — pick them up and do them.
Errands sit under Paytrume Services. An errand is a task performed by a
person, not a MOWA gig: where something has to move, the delivery leg
runs through MOWA and the poster pays for it. Paytrume colours only
(burnt orange #D4672B, light #E38B5C, dark #B34A1A, off-white #F6F2EE,
dark text #090814 — green is MOWA's, never used here).

Design source: `~/workspace/paytrume/paytrume-errands-flow-sketch.md`
(all four decisions made 2026-12-19, plus dashboard section 6).

## What is here

| Route | Screen | What it does |
| --- | --- | --- |
| Tab: Errands | ErrandBrowseScreen | Browse open errands: map with pins + list, in sync |
| `/errands` | ErrandBrowseScreen | Same browse as a stack route |
| `/errand-post` | ErrandPostScreen | Post an errand (type, list/questions, goods estimate, time limits) |
| `/errand-detail` | ErrandDetailScreen | Accepted-errand detail: pick up, quote-first, accept quote, escrow hold |
| `/errand-run` | ErrandRunScreen | Running the errand with mandatory proof capture |
| `/errand-complete` | ErrandCompleteScreen | Completion and payment release (or dispute) |

Plus the dashboard errand map (`components/ErrandMapCard.tsx`), which
lands on the home/welcome screen under the slimmer balance cards.

## Decisions coded

- **Commission (decided 2026-12-19)** — ONE shared helper, `pricing.ts`:
  Paytrume takes 20% of the errand fee, taken from the runner's
  payment. Never on goods money — that is the requester's money
  passing through.
- **Subscription-only, both sides (decided 2026-12-19)** — `access.ts`:
  requester and runner must both hold the general Paytrume
  subscription (Basic ₦5,000/month, higher tier ₦10,000/month). No
  separate errands subscription — the one subscription covers rentals
  and errands.
- **Goods money (decided 2026-12-19)** — the requester prepays an
  estimated goods amount into Paytrume, separate from the fee. The
  receipt is mandatory; leftover returns to the requester on
  completion (`goodsLeftoverNaira` in `pricing.ts`).
- **Paytrume card — LATER PHASE ONLY.** Nothing here issues a card,
  shows card numbers, or builds a card flow. It needs a card-issuing
  route and the fund-holding question settled; design only for now.
- **Inspection reports (decided 2026-12-19)** — video + pictures +
  notes against the requester's questions; for electronics or similar
  devices an operational video showing the device working is required,
  enforced on the run screen.
- **Time limits (decided 2026-12-19)** — set by the requester at
  posting: the run window and the confirmation window before
  auto-release. The runner never sets them. A dispute freezes the
  confirmation clock.
- **Delivery (decided 2026-12-19)** — if an errand needs delivery,
  MOWA handles it and the poster pays.
- **Dashboard (decided 2026-12-19, sketch section 6)** — order is now:
  slimmer balance cards, the errand map with pins and a Post an
  errand button (empty state: "No errands near you yet — post the
  first one"), then Sell in the Shop. Recent Links is off the
  dashboard.
- **Bottom menu (decided 2026-12-19)** — the Links tab is removed and
  the links list lives under History (third mode: As a seller / As a
  buyer / Links). The Errands tab takes the Links slot. Tab order:
  Dashboard, Shop, Services, Errands, History, Profile.

## Staged limits (honest)

- **No backend endpoints.** Errands endpoints do not exist yet, so —
  exactly like the rentals build — the whole flow runs on local
  zustand state (`errands.store.ts`). The subscription plan picker
  stands in for the server's subscription status; the example errands
  in `errands.config.ts` are marked placeholder content, not live
  listings.
- **No real money movement.** Funding, releasing and leftover returns
  are state changes on this device only. Nothing calls Paystack,
  Stripe or any payment API.
- **Proof capture is staged.** Photo/video slots toggle local state
  (see `components/ErrandUi.tsx`); real capture wires to
  expo-image-picker plus upload when the backend lands. The flow rule
  is already enforced: no proof, no completion.
- **Android maps key.** The map uses react-native-maps (Google Maps on
  Android, Apple Maps on iPhone). iPhone needs no key; Android tiles
  need a Google Maps API key in app.json
  (`android.config.googleMaps.apiKey`) before the Android map renders
  live tiles — no key has been invented or borrowed here.
