import { create } from "zustand";
import { persist } from "zustand/middleware";
import { CATEGORIES } from "@/lib/finance/budget";

interface BudgetTargets {
  needs: number;
  savings: number;
  lifestyle: number;
}

interface BudgetState {
  annualGross: number;
  federalRate: number;
  stateRate: number;
  monthly: Record<string, number>;
  targets: BudgetTargets;
}

interface BudgetActions {
  set: (patch: Partial<Omit<BudgetState, "monthly" | "targets">>) => void;
  setMonthly: (id: string, value: number) => void;
  setTarget: (gid: keyof BudgetTargets, value: number) => void;
  loadAll: (payload: BudgetState) => void;
}

const DEFAULT_MONTHLY = Object.fromEntries(CATEGORIES.map((c) => [c.id, 0]));

const DEFAULTS: BudgetState = {
  annualGross: 100_000,
  federalRate: 0,
  stateRate:   0,
  monthly:     DEFAULT_MONTHLY,
  targets:     { needs: 0, savings: 15, lifestyle: 0 },
};

export const useBudgetStore = create<BudgetState & BudgetActions>()(
  persist(
    (set) => ({
      ...DEFAULTS,
      set: (patch) => set(patch),
      setMonthly: (id, value) =>
        set((state) => ({ monthly: { ...state.monthly, [id]: value } })),
      setTarget: (gid, value) =>
        set((state) => ({ targets: { ...state.targets, [gid]: value } })),
      // Destructure so old payloads missing `targets` fall back to defaults
      loadAll: ({ targets, ...rest }) =>
        set({ ...rest, targets: targets ?? DEFAULTS.targets }),
    }),
    { name: "fd2-budget" }
  )
);
