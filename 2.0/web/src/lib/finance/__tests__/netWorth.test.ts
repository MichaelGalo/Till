import { describe, it, expect } from "vitest";
import {
  calcHomeEquity,
  calcNetWorth,
  sumLineItems,
  NET_WORTH_CATEGORIES,
} from "@/lib/finance/netWorth";
import type { NetWorthTotals } from "@/lib/finance/netWorth";

describe("calcHomeEquity", () => {
  it("returns value minus mortgage when positive", () => {
    expect(calcHomeEquity(500_000, 350_000)).toBe(150_000);
    expect(calcHomeEquity(400_000, 0)).toBe(400_000);
  });
  it("clamps to zero when mortgage exceeds value (underwater)", () => {
    expect(calcHomeEquity(200_000, 250_000)).toBe(0);
    expect(calcHomeEquity(300_000, 300_000)).toBe(0);
  });
});

describe("calcNetWorth", () => {
  it("sums all five categories", () => {
    const totals: NetWorthTotals = {
      sinkingFunds:   10_000,
      investments:    50_000,
      taxAdvantaged: 100_000,
      personalAssets: 20_000,
      homeEquity:    150_000,
    };
    expect(calcNetWorth(totals)).toBe(330_000);
  });
  it("returns zero when all categories are zero", () => {
    const totals: NetWorthTotals = {
      sinkingFunds: 0, investments: 0, taxAdvantaged: 0,
      personalAssets: 0, homeEquity: 0,
    };
    expect(calcNetWorth(totals)).toBe(0);
  });
});

describe("sumLineItems", () => {
  it("sums all item amounts", () => {
    const items = [
      { id: "1", name: "Emergency Fund", amount: 5_000 },
      { id: "2", name: "Car Fund",       amount: 3_000 },
    ];
    expect(sumLineItems(items)).toBe(8_000);
  });
  it("returns zero for an empty list", () => {
    expect(sumLineItems([])).toBe(0);
  });
});

describe("NET_WORTH_CATEGORIES", () => {
  it("has exactly 5 categories", () => {
    expect(NET_WORTH_CATEGORIES).toHaveLength(5);
  });
  it("homeEquity has type home; others have type list", () => {
    const home = NET_WORTH_CATEGORIES.find(c => c.id === "homeEquity")!;
    expect(home.type).toBe("home");
    const lists = NET_WORTH_CATEGORIES.filter(c => c.type === "list");
    expect(lists).toHaveLength(4);
  });
  it("categories are in the expected order", () => {
    const ids = NET_WORTH_CATEGORIES.map(c => c.id);
    expect(ids).toEqual([
      "sinkingFunds", "investments", "taxAdvantaged", "personalAssets", "homeEquity",
    ]);
  });
});
