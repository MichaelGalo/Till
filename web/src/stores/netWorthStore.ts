import { create } from "zustand";
import { persist } from "zustand/middleware";
import { snapshotsApi, type Snapshot } from "@/lib/api/snapshots";

export interface LineItem {
  id: string;
  name: string;
  amount: number;
}

export type SyncStatus = "idle" | "loading" | "saving" | "saved" | "error";

interface NetWorthState {
  asOfDate: string;
  items: Record<string, LineItem[]>;
  homeValue: number;
  homeMortgage: number;
  syncStatus: SyncStatus;
  history: Snapshot[];
}

interface NetWorthActions {
  setAsOfDate: (date: string) => void;
  setHomeValue: (v: number) => void;
  setHomeMortgage: (v: number) => void;
  addItem: (catId: string) => void;
  updateItem: (catId: string, id: string, patch: Partial<LineItem>) => void;
  removeItem: (catId: string, id: string) => void;
  loadFromApi: () => Promise<void>;
  saveSnapshot: (netWorth: number) => Promise<void>;
}

const LIST_CAT_IDS = ["sinkingFunds", "investments", "taxAdvantaged", "personalAssets"];

const DEFAULT_ITEMS: Record<string, LineItem[]> = {
  sinkingFunds:   [{ id: "sf1", name: "Emergency Fund", amount: 0 }],
  investments:    [{ id: "iv1", name: "Taxable Brokerage", amount: 0 }],
  taxAdvantaged:  [{ id: "ta1", name: "401(k)", amount: 0 }],
  personalAssets: [{ id: "pa1", name: "Vehicle", amount: 0 }],
};

function makeId() {
  return Math.random().toString(36).slice(2, 9);
}

function todayYM() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export const useNetWorthStore = create<NetWorthState & NetWorthActions>()(
  persist(
    (set, get) => ({
      asOfDate:     "",
      items:        DEFAULT_ITEMS,
      homeValue:    0,
      homeMortgage: 0,
      syncStatus:   "idle",
      history:      [],

      setAsOfDate:   (date) => set({ asOfDate: date }),
      setHomeValue:  (v) => set({ homeValue: v }),
      setHomeMortgage: (v) => set({ homeMortgage: v }),

      addItem: (catId) =>
        set((state) => ({
          items: {
            ...state.items,
            [catId]: [...(state.items[catId] ?? []), { id: makeId(), name: "", amount: 0 }],
          },
        })),

      updateItem: (catId, id, patch) =>
        set((state) => ({
          items: {
            ...state.items,
            [catId]: (state.items[catId] ?? []).map((item) =>
              item.id === id ? { ...item, ...patch } : item
            ),
          },
        })),

      removeItem: (catId, id) =>
        set((state) => ({
          items: {
            ...state.items,
            [catId]: (state.items[catId] ?? []).filter((item) => item.id !== id),
          },
        })),

      loadFromApi: async () => {
        set({ syncStatus: "loading" });
        try {
          const [latest, history] = await Promise.all([
            snapshotsApi.latest(),
            snapshotsApi.list(),
          ]);
          if (latest) {
            set({
              asOfDate:     latest.as_of_date,
              items:        latest.data.items as Record<string, LineItem[]>,
              homeValue:    latest.data.homeValue,
              homeMortgage: latest.data.homeMortgage,
            });
          }
          set({ history: history ?? [], syncStatus: "idle" });
        } catch {
          set({ syncStatus: "error" });
        }
      },

      saveSnapshot: async (netWorth: number) => {
        set({ syncStatus: "saving" });
        const state = get();
        const asOf  = state.asOfDate || todayYM();
        try {
          await snapshotsApi.upsert({
            as_of_date: asOf,
            data: {
              items:        state.items,
              homeValue:    state.homeValue,
              homeMortgage: state.homeMortgage,
            },
            net_worth: netWorth,
          });
          const history = await snapshotsApi.list();
          set({ syncStatus: "saved", history: history ?? [], asOfDate: asOf });
          setTimeout(() => set({ syncStatus: "idle" }), 3000);
        } catch {
          set({ syncStatus: "error" });
        }
      },
    }),
    {
      name: "fd2-net-worth",
      partialize: (state) => ({
        asOfDate:     state.asOfDate,
        items:        state.items,
        homeValue:    state.homeValue,
        homeMortgage: state.homeMortgage,
      }),
    }
  )
);

export { LIST_CAT_IDS };
