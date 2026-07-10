import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface CoastFireState {
  currentAge: number;
  currentPortfolio: number;
  monthlyContrib: number;
  nominalRate: number;
  inflationRate: number;
  swr: number;
  goalMode: "expenses" | "target";
  annualExpenses: number;
  retirementTarget: number;
  retAge1: number;
  retAge2: number;
  retAge3: number;
}

interface CoastFireActions {
  set: (patch: Partial<CoastFireState>) => void;
  loadAll: (payload: CoastFireState) => void;
}

const DEFAULTS: CoastFireState = {
  currentAge:       30,
  currentPortfolio: 50_000,
  monthlyContrib:   1_000,
  nominalRate:      7,
  inflationRate:    3,
  swr:              4,
  goalMode:         "expenses",
  annualExpenses:   60_000,
  retirementTarget: 1_500_000,
  retAge1:          55,
  retAge2:          60,
  retAge3:          65,
};

export const useCoastFireStore = create<CoastFireState & CoastFireActions>()(
  persist(
    (set) => ({
      ...DEFAULTS,
      set: (patch) => set(patch),
      loadAll: (payload) => set({ ...payload }),
    }),
    { name: "fd2-coast-fire" }
  )
);
