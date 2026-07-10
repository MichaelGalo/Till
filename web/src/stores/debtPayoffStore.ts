import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface DebtInput {
  id: string;
  name: string;
  balance: number;
  apr: number;
  payment: number;
}

interface DebtPayoffState {
  debts: DebtInput[];
}

interface DebtPayoffActions {
  setDebt: (id: string, patch: Partial<Omit<DebtInput, "id">>) => void;
  addDebt: () => void;
  removeDebt: (id: string) => void;
  loadAll: (payload: { debts: DebtInput[] }) => void;
}

function makeId() {
  return typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2, 9);
}

/** Ensure every debt has a stable id (older saved data predates the id field). */
function normalizeDebts(debts: Array<Partial<DebtInput>> | undefined): DebtInput[] {
  if (!Array.isArray(debts)) return [];
  return debts.map((d) => ({
    id: d.id ?? makeId(),
    name: d.name ?? "",
    balance: d.balance ?? 0,
    apr: d.apr ?? 0,
    payment: d.payment ?? 0,
  }));
}

const DEFAULTS: DebtPayoffState = {
  debts: [
    { id: makeId(), name: "Credit Card", balance: 5_000,  apr: 22.9, payment: 250 },
    { id: makeId(), name: "Auto Loan",   balance: 15_000, apr: 6.9,  payment: 350 },
    { id: makeId(), name: "Mortgage",    balance: 45_000, apr: 6.0,  payment: 800 },
  ],
};

export const useDebtPayoffStore = create<DebtPayoffState & DebtPayoffActions>()(
  persist(
    (set) => ({
      ...DEFAULTS,
      setDebt: (id, patch) =>
        set((state) => ({
          debts: state.debts.map((d) => (d.id === id ? { ...d, ...patch } : d)),
        })),
      addDebt: () =>
        set((state) => ({
          debts: [...state.debts, { id: makeId(), name: "", balance: 0, apr: 0, payment: 0 }],
        })),
      removeDebt: (id) =>
        set((state) => ({ debts: state.debts.filter((d) => d.id !== id) })),
      // Server payloads may predate the id field — normalize on load.
      loadAll: (payload) => set({ debts: normalizeDebts(payload.debts) }),
    }),
    {
      name: "fd2-debt-payoff",
      version: 2,
      // v1 stored a fixed 3-tuple without ids; backfill ids on rehydrate.
      migrate: (persisted) => {
        const state = persisted as Partial<DebtPayoffState> | undefined;
        return { debts: normalizeDebts(state?.debts) } as DebtPayoffState;
      },
    }
  )
);
