import type { Errand, ErrandCoordinate, ErrandType } from './errands.types';

/**
 * Errands display config and placeholder content.
 *
 * The example errands below are placeholder content for the staged
 * screens, clearly marked as examples in the UI — NOT live errands and
 * NOT a real catalogue. When the errands backend lands, open errands
 * come from the server and these examples go away. Errands have no
 * backend endpoints yet; nothing here calls one.
 */

export const ERRAND_TYPES: ErrandType[] = [
  { id: 'shopping', label: 'Shopping' },
  { id: 'pickup', label: 'Pickup' },
  { id: 'inspection', label: 'Inspection' },
  { id: 'other', label: 'Other' },
];

export const errandTypeLabel = (id: Errand['type']): string => ERRAND_TYPES.find((t) => t.id === id)?.label ?? 'Errand';

/**
 * The pilot area is Lagos Island, same as Shop, Services and Rentals.
 * The maps centre here until live errands (and the user's own location)
 * drive it.
 */
export const PILOT_AREA_CENTER: ErrandCoordinate = { latitude: 6.4549, longitude: 3.4246 };

export const EXAMPLE_ERRANDS: Errand[] = [
  {
    id: 'example-shopping-groceries',
    type: 'shopping',
    title: 'Weekly groceries from the market',
    description: 'Buy the items on the list from the market at Marina and have them delivered to me in Ikoyi. Please keep perishables together.',
    areaLabel: 'Marina, Lagos Island',
    coordinate: { latitude: 6.4503, longitude: 3.3942 },
    isExample: true,
    requesterLabel: 'Verified requester · Ikoyi · ★ 4.8',
    shoppingList: ['Rice — 5kg bag', 'Tomatoes — 1 paint bucket', 'Onions — 1 bag (small)', 'Fresh fish — 2kg', 'Palm oil — 2 litres'],
    goodsEstimateNaira: 45000,
    quotedFeeNaira: null,
    runWindowHours: 6,
    confirmationWindowHours: 24,
    needsDelivery: true,
    status: 'open',
  },
  {
    id: 'example-pickup-parcel',
    type: 'pickup',
    title: 'Collect a parcel from a shop in Marina',
    description: 'Pick up a sealed parcel (order already paid) from the electronics shop on Broad Street and hand it over for delivery to me.',
    areaLabel: 'Broad Street, Lagos Island',
    coordinate: { latitude: 6.4526, longitude: 3.3968 },
    isExample: true,
    requesterLabel: 'Verified requester · Victoria Island · ★ 4.9',
    goodsEstimateNaira: null,
    quotedFeeNaira: null,
    runWindowHours: 4,
    confirmationWindowHours: 24,
    needsDelivery: true,
    status: 'open',
  },
  {
    id: 'example-inspection-generator',
    type: 'inspection',
    title: 'Inspect a used generator before I pay',
    description:
      'A seller in Apapa is offering a used 2.5kVA generator. Go and inspect it, answer my questions, and send video and pictures before I pay anything.',
    areaLabel: 'Apapa',
    coordinate: { latitude: 6.4489, longitude: 3.3958 },
    isExample: true,
    requesterLabel: 'Verified requester · Lagos Island · ★ 4.7',
    inspectionSubject: 'Used 2.5kVA petrol generator',
    inspectionQuestions: [
      'Does it start on the first pull?',
      'Does it power a load without the sound changing?',
      'Any oil leaks or smoke?',
      'Is the frame rusted or repaired?',
    ],
    inspectionNeedsOperationalVideo: true,
    goodsEstimateNaira: null,
    quotedFeeNaira: null,
    runWindowHours: 24,
    confirmationWindowHours: 48,
    needsDelivery: false,
    status: 'open',
  },
];
