import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  SEED_TEMPLATE,
  newMonthFromTemplate,
  reconcileMonth,
  rowTarget,
  currentMonthKey,
  type BucketDef,
  type IncomeMode,
  type MonthPayload,
  type TemplatePayload,
} from "@/lib/finance/monthlyBuckets";

interface MonthlyBucketsState {
  template: TemplatePayload;
  currentMonth: string;                     // selected "YYYY-MM"
  monthsCache: Record<string, MonthPayload>; // loaded/edited months
  monthList: string[];                      // known month keys (desc), for the switcher
}

interface MonthlyBucketsActions {
  // template editing
  setTemplate: (template: TemplatePayload) => void;
  setAccounts: (accounts: string[]) => void;
  addBucket: () => void;
  updateBucket: (id: string, patch: Partial<Omit<BucketDef, "id">>) => void;
  removeBucket: (id: string) => void;
  // current-month editing
  setIncomeMode: (mode: IncomeMode) => void;
  setNetPay: (value: number) => void;
  togglePlanned: (bucketId: string) => void;
  toggleDone: (bucketId: string) => void;
  setActual: (bucketId: string, value: number) => void;
  setRowNote: (bucketId: string, note: string) => void;
  syncCurrentMonthToTemplate: () => void;
  // month management
  selectMonth: (month: string) => void;
  startNewMonth: (month: string) => void;
  // hydration (from the API sync hook)
  loadTemplate: (template: TemplatePayload) => void;
  putMonth: (month: string, payload: MonthPayload) => void;
  setMonthList: (months: string[]) => void;
}

type Store = MonthlyBucketsState & MonthlyBucketsActions;

const INITIAL_MONTH = currentMonthKey();

const DEFAULTS: MonthlyBucketsState = {
  template: SEED_TEMPLATE,
  currentMonth: INITIAL_MONTH,
  monthsCache: {},
  monthList: [],
};

/** Immutably map over the current month's rows. */
function editCurrentRows(
  state: Store,
  fn: (row: MonthPayload["rows"][number]) => MonthPayload["rows"][number]
): Partial<Store> {
  const month = state.monthsCache[state.currentMonth];
  if (!month) return {};
  const updated: MonthPayload = { ...month, rows: month.rows.map(fn) };
  return { monthsCache: { ...state.monthsCache, [state.currentMonth]: updated } };
}

function mergeMonthList(list: string[], month: string): string[] {
  if (list.includes(month)) return list;
  return [...list, month].sort((a, b) => b.localeCompare(a)); // desc
}

export const useMonthlyBucketsStore = create<Store>()(
  persist(
    (set, get) => ({
      ...DEFAULTS,

      setTemplate: (template) => set({ template }),

      setAccounts: (accounts) =>
        set((s) => ({ template: { ...s.template, accounts } })),

      addBucket: () =>
        set((s) => {
          const bucket: BucketDef = {
            id: crypto.randomUUID(),
            name: "",
            account: s.template.accounts[0] ?? "",
            targetDual: 0,
            targetSingle: 0,
            notes: "",
          };
          return { template: { ...s.template, buckets: [...s.template.buckets, bucket] } };
        }),

      updateBucket: (id, patch) =>
        set((s) => ({
          template: {
            ...s.template,
            buckets: s.template.buckets.map((b) => (b.id === id ? { ...b, ...patch } : b)),
          },
        })),

      removeBucket: (id) =>
        set((s) => ({
          template: {
            ...s.template,
            buckets: s.template.buckets.filter((b) => b.id !== id),
          },
        })),

      setIncomeMode: (mode) =>
        set((s) => {
          const month = s.monthsCache[s.currentMonth];
          if (!month) return {};
          return {
            monthsCache: { ...s.monthsCache, [s.currentMonth]: { ...month, incomeMode: mode } },
          };
        }),

      setNetPay: (value) =>
        set((s) => {
          const month = s.monthsCache[s.currentMonth];
          if (!month) return {};
          return {
            monthsCache: { ...s.monthsCache, [s.currentMonth]: { ...month, netPay: value } },
          };
        }),

      togglePlanned: (bucketId) =>
        set((s) =>
          editCurrentRows(s, (r) =>
            r.bucketId === bucketId ? { ...r, planned: !r.planned } : r
          )
        ),

      toggleDone: (bucketId) =>
        set((s) => {
          const month = s.monthsCache[s.currentMonth];
          if (!month) return {};
          return editCurrentRows(s, (r) => {
            if (r.bucketId !== bucketId) return r;
            const done = !r.done;
            // Auto-fill the actual with the applied target when marking done,
            // if nothing has been entered yet.
            const actual = done && r.actual === 0 ? rowTarget(r, month.incomeMode) : r.actual;
            return { ...r, done, actual };
          });
        }),

      setActual: (bucketId, value) =>
        set((s) =>
          editCurrentRows(s, (r) => (r.bucketId === bucketId ? { ...r, actual: value } : r))
        ),

      setRowNote: (bucketId, note) =>
        set((s) =>
          editCurrentRows(s, (r) => (r.bucketId === bucketId ? { ...r, notes: note } : r))
        ),

      syncCurrentMonthToTemplate: () =>
        set((s) => {
          const month = s.monthsCache[s.currentMonth];
          if (!month) return {};
          return {
            monthsCache: {
              ...s.monthsCache,
              [s.currentMonth]: reconcileMonth(month, s.template),
            },
          };
        }),

      selectMonth: (month) =>
        set((s) => ({ currentMonth: month, monthList: mergeMonthList(s.monthList, month) })),

      startNewMonth: (month) =>
        set((s) => {
          // Net pay typically stays similar month to month — carry it forward
          // from the most recently known other month, so it's not re-entered.
          // (Not simply s.currentMonth: by the time this runs from the month
          // picker, currentMonth may already point at the new, uncreated month.)
          const priorMonth = [s.currentMonth, ...s.monthList].find(
            (m) => m !== month && s.monthsCache[m]
          );
          const carriedNetPay = priorMonth ? s.monthsCache[priorMonth].netPay : 0;
          const payload = newMonthFromTemplate(s.template, month, "dual", carriedNetPay);
          return {
            currentMonth: month,
            monthsCache: { ...s.monthsCache, [month]: payload },
            monthList: mergeMonthList(s.monthList, month),
          };
        }),

      loadTemplate: (template) => set({ template }),

      putMonth: (month, payload) =>
        set((s) => ({
          // Older saved months predate `netPay` — default it so summaries don't break.
          monthsCache: { ...s.monthsCache, [month]: { ...payload, netPay: payload.netPay ?? 0 } },
          monthList: mergeMonthList(s.monthList, month),
        })),

      setMonthList: (months) =>
        set(() => ({ monthList: [...months].sort((a, b) => b.localeCompare(a)) })),
    }),
    { name: "fd2-monthly-buckets" }
  )
);
