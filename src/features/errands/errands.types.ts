/**
 * Errands types.
 *
 * Errands are Paytrume's task-based service (Anthony, 2026-12-19): a
 * requester posts a one-off task — shopping, a pickup, an inspection —
 * and a runner picks it up and does it. An errand is a task performed by
 * a person, NOT a MOWA gig: where something has to physically move (the
 * shopping reaching the requester, a picked-up item being delivered),
 * that leg runs through MOWA and the poster pays for it. Errand state is
 * its own thing, separate from product listings and service listings.
 *
 * Errands are subscription-only on BOTH sides (decided 2026-12-19): the
 * requester posting and the runner picking up must both hold the general
 * Paytrume subscription — the same one that covers rentals. There is no
 * separate errands subscription. See access.ts.
 */

/** The errand types Anthony named for the pilot, plus "other". */
export type ErrandTypeId = 'shopping' | 'pickup' | 'inspection' | 'other';

export interface ErrandType {
  id: ErrandTypeId;
  label: string;
}

/**
 * Errand lifecycle, following the flow in the design sketch:
 * open → accepted (a runner picked it up) → funded (quote accepted and
 * the escrow hold taken) → running → awaiting_confirmation (proof in,
 * waiting on the requester) → completed (fee released) — or disputed
 * (fee frozen until settled).
 */
export type ErrandStatus =
  | 'open'
  | 'accepted'
  | 'funded'
  | 'running'
  | 'awaiting_confirmation'
  | 'completed'
  | 'disputed';

export interface ErrandCoordinate {
  latitude: number;
  longitude: number;
}

export interface Errand {
  id: string;
  type: ErrandTypeId;
  title: string;
  /** What needs doing, in the requester's own words. */
  description: string;
  /** Area label as the requester states it, e.g. 'Marina, Lagos Island'. */
  areaLabel: string;
  coordinate: ErrandCoordinate;
  /** True when this is placeholder example content, not a live errand. */
  isExample: boolean;
  /** Requester line for the cards, e.g. 'Verified requester · Ikoyi · ★ 4.8'. */
  requesterLabel: string;
  /** Shopping errands: the items and quantities the runner must buy. */
  shoppingList?: string[];
  /** Inspection errands: what is being inspected, e.g. 'Used 2.5kVA generator'. */
  inspectionSubject?: string;
  /**
   * Inspection errands: the questions the report must answer, set by the
   * requester at posting time. The runner's notes are written against
   * these, one by one.
   */
  inspectionQuestions?: string[];
  /**
   * Inspection errands: true when the item is an electronic or similar
   * device — the report must then include an operational video showing
   * it switched on and working (decided 2026-12-19).
   */
  inspectionNeedsOperationalVideo?: boolean;
  /**
   * Shopping errands: the goods money the requester prepays into
   * Paytrume on top of the errand fee (decided 2026-12-19, sketch
   * Option A). Kept separate from the fee — goods money is the
   * requester's money passing through, never earnings. Any leftover
   * comes back to the requester on completion. Null for non-shopping
   * errands and shopping errands posted without an estimate yet.
   */
  goodsEstimateNaira: number | null;
  /**
   * The runner's quoted fee (quote-first pricing, same default as
   * Services). Null until a runner quotes. The accepted quote fixes the
   * fee before any hold is taken — the hold is never open-ended.
   */
  quotedFeeNaira: number | null;
  /**
   * How long the errand may run, in hours — SET BY THE REQUESTER at
   * posting time (decided 2026-12-19). The runner never sets this.
   */
  runWindowHours: number;
  /**
   * How long the requester has to confirm after proof is submitted, in
   * hours, before the fee auto-releases — also set by the requester at
   * posting time. A dispute freezes this clock immediately.
   */
  confirmationWindowHours: number;
  /**
   * True when the errand produces something that must reach the
   * requester: the delivery leg runs as a MOWA gig, paid for by the
   * person who posted the errand (decided 2026-12-19).
   */
  needsDelivery: boolean;
  status: ErrandStatus;
  /** True for errands the signed-in user posted from this device (staged flow). */
  postedByMe?: boolean;
}

/**
 * Proof captured while running an errand. Proof is mandatory — no proof,
 * no completion (design sketch, section 1). What is required depends on
 * the errand type; the run screen enforces it before an errand can be
 * marked done.
 */
export interface ErrandProof {
  /** Shopping: the receipt photo — mandatory, it proves spend and items. */
  receiptCaptured: boolean;
  /** Shopping: what the runner actually spent, from the receipt (naira). */
  actualGoodsSpendNaira: number | null;
  /** Photo slots by label (items bought, item at collection, inspection pictures…). */
  photoSlots: Record<string, boolean>;
  /** Inspection: the inspection video. */
  inspectionVideoCaptured: boolean;
  /** Inspection of electronics/similar: the operational video (device working). */
  operationalVideoCaptured: boolean;
  /** Inspection: notes answering the requester's questions, by question index. */
  notesByQuestion: Record<number, string>;
  /** Free-form completion note for non-inspection errands. */
  completionNote: string;
}

/**
 * One live-location fix from the runner's phone while an errand is
 * running (2026-12-21). Recorded by runner-tracking.ts — see its
 * header for the scope rule: fixes exist only while the errand is in
 * the `running` state, never before, never after, never in the
 * background.
 */
export interface RunnerLocationFix {
  latitude: number;
  longitude: number;
  /** GPS accuracy in metres when the phone reports it. */
  accuracyM: number | null;
  /** Epoch milliseconds when the fix was taken. */
  updatedAt: number;
}

export const emptyProof = (): ErrandProof => ({
  receiptCaptured: false,
  actualGoodsSpendNaira: null,
  photoSlots: {},
  inspectionVideoCaptured: false,
  operationalVideoCaptured: false,
  notesByQuestion: {},
  completionNote: '',
});
