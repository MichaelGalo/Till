export interface LineItem {
  id: string;
  name: string;
  amount: number;
}

export interface NetWorthCategory {
  id: string;
  label: string;
  desc: string;
  color: string;
  type: "list" | "home";
  placeholder?: string;
}

export const NET_WORTH_CATEGORIES: NetWorthCategory[] = [
  {
    id:    "sinkingFunds",
    label: "Sinking Funds",
    desc:  "Cash savings, emergency fund, short-term buckets",
    color: "#34d399",
    type:  "list",
    placeholder: "e.g. Emergency Fund",
  },
  {
    id:    "investments",
    label: "Investment Portfolio",
    desc:  "Taxable brokerage & investment accounts",
    color: "#6366f1",
    type:  "list",
    placeholder: "e.g. Taxable Brokerage",
  },
  {
    id:    "taxAdvantaged",
    label: "Tax-Advantaged Accounts",
    desc:  "401(k), Roth IRA, HSA, pension",
    color: "#f59e0b",
    type:  "list",
    placeholder: "e.g. Roth 401(k)",
  },
  {
    id:    "personalAssets",
    label: "Personal Assets",
    desc:  "Vehicles, jewelry, collectibles, other valuables",
    color: "#ec4899",
    type:  "list",
    placeholder: "e.g. Vehicle",
  },
  {
    id:    "homeEquity",
    label: "Home Equity",
    desc:  "Estimated home value minus remaining mortgage balance",
    color: "#3b82f6",
    type:  "home",
  },
];

export interface NetWorthTotals {
  sinkingFunds: number;
  investments: number;
  taxAdvantaged: number;
  personalAssets: number;
  homeEquity: number;
}

export function calcHomeEquity(homeValue: number, mortgage: number): number {
  return Math.max(0, homeValue - mortgage);
}

export function calcNetWorth(totals: NetWorthTotals): number {
  return Object.values(totals).reduce((sum, v) => sum + v, 0);
}

export function sumLineItems(items: LineItem[]): number {
  return items.reduce((sum, item) => sum + item.amount, 0);
}
