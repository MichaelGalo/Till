export type BenchmarkType = "max" | "min";

export interface Benchmark {
  type: BenchmarkType;
  value: number;
  label: string;
}

export type CategoryStatus = "good" | "caution" | "over" | "under" | "empty";
export type GroupStatus    = "good" | "caution" | "over" | "under" | "";

export interface BudgetCategory {
  id: string;
  label: string;
  group: "needs" | "savings" | "lifestyle";
  hint: string;
  benchmark: Benchmark;
  color: string;
}

export interface BudgetGroup {
  label: string;
  target: number;
  targetLabel: string;
  description: string;
  statusType: BenchmarkType;
}

export const CATEGORIES: BudgetCategory[] = [
  // Needs
  { id: "housing",       label: "Housing",             group: "needs",     hint: "Mortgage or rent",                                            benchmark: { type: "max", value: 0.28, label: "≤ 28%"          }, color: "#6366f1" },
  { id: "utilities",     label: "Utilities",           group: "needs",     hint: "Electric, gas, water, internet, phone",                       benchmark: { type: "max", value: 0.08, label: "≤ 8%"           }, color: "#818cf8" },
  { id: "transportation",label: "Transportation",       group: "needs",     hint: "Car payment, gas, insurance, maintenance",                    benchmark: { type: "max", value: 0.15, label: "≤ 15%"          }, color: "#f59e0b" },
  { id: "groceries",     label: "Groceries",           group: "needs",     hint: "Food & household supplies",                                   benchmark: { type: "max", value: 0.12, label: "10–12%"         }, color: "#34d399" },
  { id: "healthcare",    label: "Healthcare",          group: "needs",     hint: "Insurance premiums, copays, prescriptions",                   benchmark: { type: "max", value: 0.10, label: "≤ 10%"          }, color: "#06b6d4" },
  { id: "homerepair",    label: "Home Maintenance",    group: "needs",     hint: "Repairs, upkeep, home goods & supplies",                      benchmark: { type: "max", value: 0.03, label: "1–3%"           }, color: "#2dd4bf" },
  // Savings
  { id: "retirement",    label: "Retirement",          group: "savings",   hint: "401(k), IRA, pension contributions",                          benchmark: { type: "min", value: 0.15, label: "≥ 15%"          }, color: "#f43f5e" },
  { id: "savings",       label: "Savings / Emergency", group: "savings",   hint: "Liquid savings & emergency fund (3–6 months expenses)",       benchmark: { type: "min", value: 0.05, label: "≥ 5%"           }, color: "#fb923c" },
  { id: "debt",          label: "Debt Payments",       group: "savings",   hint: "Student loans, credit cards, personal loans (non-mortgage)",  benchmark: { type: "max", value: 0.10, label: "≤ 10%"          }, color: "#f97316" },
  // Lifestyle
  { id: "dining",        label: "Dining & Entertainment", group: "lifestyle", hint: "Restaurants, bars, events, concerts",                     benchmark: { type: "max", value: 0.10, label: "≤ 10%"          }, color: "#ec4899" },
  { id: "personal",      label: "Personal & Shopping", group: "lifestyle", hint: "Clothing, personal care, gifts",                             benchmark: { type: "max", value: 0.08, label: "≤ 8%"           }, color: "#a855f7" },
  { id: "travel",        label: "Travel",              group: "lifestyle", hint: "Vacations, flights, hotels, trips",                          benchmark: { type: "max", value: 0.10, label: "7–10%"          }, color: "#4ade80" },
  { id: "subscriptions", label: "Subscriptions",       group: "lifestyle", hint: "Streaming, software, memberships",                           benchmark: { type: "max", value: 0.03, label: "≤ 3%"           }, color: "#38bdf8" },
  { id: "philanthropy",  label: "Philanthropy",        group: "lifestyle", hint: "Charitable giving, donations, tithing",                      benchmark: { type: "max", value: 0.05, label: "2–5% suggested" }, color: "#c084fc" },
  { id: "misc",          label: "Miscellaneous",       group: "lifestyle", hint: "Hobbies, personal development, other",                       benchmark: { type: "max", value: 0.05, label: "≤ 5%"           }, color: "#64748b" },
];

export const GROUPS: Record<string, BudgetGroup> = {
  needs: {
    label:       "Needs",
    target:      0.50,
    targetLabel: "≈ 50% target",
    description: "Housing, utilities, transportation, food, healthcare",
    statusType:  "max",
  },
  savings: {
    label:       "Savings & Debt",
    target:      0.20,
    targetLabel: "≈ 20% target",
    description: "Retirement, emergency fund, debt payoff",
    statusType:  "min",
  },
  lifestyle: {
    label:       "Lifestyle",
    target:      0.30,
    targetLabel: "≈ 30% target",
    description: "Dining, personal spending, entertainment",
    statusType:  "max",
  },
};

/**
 * Per-category status based on the category's benchmark.
 * `pct` is the fraction of annual gross income (0–1).
 */
export function getStatus(pct: number, benchmark: Benchmark): CategoryStatus {
  if (pct === 0) return "empty";
  if (benchmark.type === "max") {
    if (pct <= benchmark.value)              return "good";
    if (pct <= benchmark.value * 1.33)       return "caution";
    return "over";
  }
  // min type (retirement, savings)
  if (pct >= benchmark.value)               return "good";
  if (pct >= benchmark.value * 0.50)        return "caution";
  return "under";
}

/**
 * Group-level status for a 50/30/20 group.
 * `pct` is the fraction of annual gross income (0–1).
 */
export function getGroupStatus(pct: number, group: BudgetGroup): GroupStatus {
  if (pct === 0) return "";
  if (group.statusType === "max") {
    if (pct <= group.target)              return "good";
    if (pct <= group.target * 1.2)        return "caution";
    return "over";
  }
  // min (savings)
  if (pct >= group.target)               return "good";
  if (pct >= group.target * 0.5)         return "caution";
  return "under";
}

export interface TaxRates {
  federal: number;
  state: number;
  combined: number;
}

export function buildTaxRates(federalPct: number, statePct: number): TaxRates {
  const federal  = federalPct / 100;
  const state    = statePct / 100;
  return { federal, state, combined: federal + state };
}

export function estimatedTaxes(annualGross: number, taxRates: TaxRates): number {
  return annualGross * taxRates.combined;
}
