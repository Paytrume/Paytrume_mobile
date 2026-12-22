import { create } from 'zustand';
import type { ErrandAccessPlan } from './access';
import { EXAMPLE_ERRANDS } from './errands.config';
import { emptyProof, type Errand, type ErrandProof, type RunnerLocationFix } from './errands.types';

/**
 * Local errands UI state for the staged screens.
 *
 * Errands have NO backend endpoints yet, so — exactly like the rentals
 * build — the flow runs on local state only: `plan` stands in for the
 * user's general subscription status (the real plan will come from the
 * server's subscription status), and the errand list starts from the
 * marked example errands in errands.config.ts. NO real money moves
 * anywhere in this store: funding an errand, releasing a fee and
 * returning leftover goods money are state changes on this device only,
 * standing in for the escrow endpoints that land later.
 */
export interface ErrandsState {
  plan: ErrandAccessPlan;
  setPlan: (plan: ErrandAccessPlan) => void;
  errands: Errand[];
  selectedErrandId: string | null;
  selectErrand: (id: string | null) => void;
  postErrand: (errand: Errand) => void;
  acceptErrand: (id: string) => void;
  setQuote: (id: string, feeNaira: number) => void;
  fundErrand: (id: string) => void;
  startErrand: (id: string) => void;
  submitProof: (id: string) => void;
  confirmRelease: (id: string) => void;
  raiseDispute: (id: string) => void;
  proofByErrand: Record<string, ErrandProof>;
  updateProof: (id: string, patch: Partial<ErrandProof>) => void;
  /**
   * Latest live-location fix per errand, written only by
   * runner-tracking.ts while that errand is running. Errands have no
   * backend yet, so this local record is the report sink today — it
   * is the one place the future errands endpoint will be fed from.
   */
  runnerLocationByErrand: Record<string, RunnerLocationFix>;
  setRunnerLocation: (id: string, fix: RunnerLocationFix) => void;
}

const patchErrand = (errands: Errand[], id: string, patch: Partial<Errand>): Errand[] => errands.map((e) => (e.id === id ? { ...e, ...patch } : e));

export const useErrandsStore = create<ErrandsState>()((set) => ({
  plan: 'none',
  setPlan: (plan) => set({ plan }),
  errands: EXAMPLE_ERRANDS,
  selectedErrandId: null,
  selectErrand: (id) => set({ selectedErrandId: id }),
  postErrand: (errand) =>
    set((s) => ({
      errands: [errand, ...s.errands],
      selectedErrandId: errand.id,
      proofByErrand: { ...s.proofByErrand, [errand.id]: emptyProof() },
    })),
  acceptErrand: (id) => set((s) => ({ errands: patchErrand(s.errands, id, { status: 'accepted' }) })),
  setQuote: (id, feeNaira) => set((s) => ({ errands: patchErrand(s.errands, id, { quotedFeeNaira: feeNaira }) })),
  fundErrand: (id) => set((s) => ({ errands: patchErrand(s.errands, id, { status: 'funded' }) })),
  startErrand: (id) => set((s) => ({ errands: patchErrand(s.errands, id, { status: 'running' }) })),
  submitProof: (id) => set((s) => ({ errands: patchErrand(s.errands, id, { status: 'awaiting_confirmation' }) })),
  confirmRelease: (id) => set((s) => ({ errands: patchErrand(s.errands, id, { status: 'completed' }) })),
  raiseDispute: (id) => set((s) => ({ errands: patchErrand(s.errands, id, { status: 'disputed' }) })),
  proofByErrand: Object.fromEntries(EXAMPLE_ERRANDS.map((e) => [e.id, emptyProof()])),
  updateProof: (id, patch) =>
    set((s) => ({
      proofByErrand: { ...s.proofByErrand, [id]: { ...(s.proofByErrand[id] ?? emptyProof()), ...patch } },
    })),
  runnerLocationByErrand: {},
  setRunnerLocation: (id, fix) =>
    set((s) => ({
      runnerLocationByErrand: { ...s.runnerLocationByErrand, [id]: fix },
    })),
}));

/** The errand the detail/run/complete screens act on. */
export const useSelectedErrand = (): Errand | null => useErrandsStore((s) => s.errands.find((e) => e.id === s.selectedErrandId) ?? null);
