import { describe, it, expect } from "vitest";
import { getStatus, getGroupStatus, CATEGORIES, GROUPS, buildTaxRates, estimatedTaxes } from "@/lib/finance/budget";
import type { Benchmark, BudgetGroup } from "@/lib/finance/budget";

const maxBenchmark: Benchmark = { type: "max", value: 0.28, label: "≤ 28%" };
const minBenchmark: Benchmark = { type: "min", value: 0.15, label: "≥ 15%" };

describe("getStatus — max benchmark", () => {
  it("returns empty for zero spending", () => {
    expect(getStatus(0, maxBenchmark)).toBe("empty");
  });
  it("returns good at or below the benchmark", () => {
    expect(getStatus(0.28, maxBenchmark)).toBe("good");
    expect(getStatus(0.10, maxBenchmark)).toBe("good");
  });
  it("returns caution within 33% over benchmark", () => {
    // 0.28 * 1.33 = 0.3724 — anything between 0.28 and 0.3724 is caution
    expect(getStatus(0.30, maxBenchmark)).toBe("caution");
    expect(getStatus(0.37, maxBenchmark)).toBe("caution");
  });
  it("returns over beyond 133% of benchmark", () => {
    expect(getStatus(0.38, maxBenchmark)).toBe("over");
    expect(getStatus(0.50, maxBenchmark)).toBe("over");
  });
});

describe("getStatus — min benchmark", () => {
  it("returns empty for zero spending", () => {
    expect(getStatus(0, minBenchmark)).toBe("empty");
  });
  it("returns good at or above the benchmark", () => {
    expect(getStatus(0.15, minBenchmark)).toBe("good");
    expect(getStatus(0.20, minBenchmark)).toBe("good");
  });
  it("returns caution between 50% and 100% of minimum", () => {
    // 0.15 * 0.5 = 0.075 — between 0.075 and 0.15 is caution
    expect(getStatus(0.10, minBenchmark)).toBe("caution");
    expect(getStatus(0.08, minBenchmark)).toBe("caution");
  });
  it("returns under below 50% of minimum", () => {
    expect(getStatus(0.05, minBenchmark)).toBe("under");
    expect(getStatus(0.01, minBenchmark)).toBe("under");
  });
});

describe("getGroupStatus — max type (needs, lifestyle)", () => {
  const needsGroup: BudgetGroup = GROUPS.needs;

  it("returns empty string for zero", () => {
    expect(getGroupStatus(0, needsGroup)).toBe("");
  });
  it("returns good at or below target (0.50)", () => {
    expect(getGroupStatus(0.50, needsGroup)).toBe("good");
    expect(getGroupStatus(0.40, needsGroup)).toBe("good");
  });
  it("returns caution within 20% of target (0.50–0.60)", () => {
    expect(getGroupStatus(0.55, needsGroup)).toBe("caution");
    expect(getGroupStatus(0.59, needsGroup)).toBe("caution");
  });
  it("returns over beyond 120% of target (>0.60)", () => {
    expect(getGroupStatus(0.65, needsGroup)).toBe("over");
    expect(getGroupStatus(0.80, needsGroup)).toBe("over");
  });
});

describe("getGroupStatus — min type (savings)", () => {
  const savingsGroup: BudgetGroup = GROUPS.savings;

  it("returns good at or above target (0.20)", () => {
    expect(getGroupStatus(0.20, savingsGroup)).toBe("good");
    expect(getGroupStatus(0.25, savingsGroup)).toBe("good");
  });
  it("returns caution between 50% and 100% of target (0.10–0.20)", () => {
    expect(getGroupStatus(0.12, savingsGroup)).toBe("caution");
    expect(getGroupStatus(0.15, savingsGroup)).toBe("caution");
  });
  it("returns under below 50% of target (<0.10)", () => {
    expect(getGroupStatus(0.05, savingsGroup)).toBe("under");
  });
});

describe("CATEGORIES", () => {
  it("has exactly 15 categories", () => {
    expect(CATEGORIES).toHaveLength(15);
  });
  it("has 6 needs, 3 savings, 6 lifestyle categories", () => {
    expect(CATEGORIES.filter(c => c.group === "needs")).toHaveLength(6);
    expect(CATEGORIES.filter(c => c.group === "savings")).toHaveLength(3);
    expect(CATEGORIES.filter(c => c.group === "lifestyle")).toHaveLength(6);
  });
  it("housing benchmark is max 0.28", () => {
    const housing = CATEGORIES.find(c => c.id === "housing")!;
    expect(housing.benchmark.type).toBe("max");
    expect(housing.benchmark.value).toBe(0.28);
  });
  it("retirement benchmark is min 0.15", () => {
    const ret = CATEGORIES.find(c => c.id === "retirement")!;
    expect(ret.benchmark.type).toBe("min");
    expect(ret.benchmark.value).toBe(0.15);
  });
});

describe("tax helpers", () => {
  it("buildTaxRates combines federal and state", () => {
    const rates = buildTaxRates(22, 5);
    expect(rates.federal).toBeCloseTo(0.22, 5);
    expect(rates.state).toBeCloseTo(0.05, 5);
    expect(rates.combined).toBeCloseTo(0.27, 5);
  });
  it("estimatedTaxes multiplies gross by combined rate", () => {
    const rates = buildTaxRates(22, 5);
    expect(estimatedTaxes(100_000, rates)).toBeCloseTo(27_000, 2);
  });
});
