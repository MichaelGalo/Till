import { describe, it, expect } from "vitest";
import {
  toRealRate,
  futureValue,
  toMonthlyRate,
  coastNumber,
  nominalTarget,
} from "@/lib/finance/coastFire";
import type { CoastFireState } from "@/lib/finance/coastFire";

describe("toRealRate", () => {
  it("applies the Fisher equation", () => {
    // (1.07/1.03) - 1 ≈ 0.038835
    expect(toRealRate(0.07, 0.03)).toBeCloseTo(0.038835, 5);
  });
  it("returns zero real rate when nominal equals inflation", () => {
    expect(toRealRate(0.05, 0.05)).toBeCloseTo(0, 10);
  });
  it("nominal of 0 and no inflation returns 0", () => {
    expect(toRealRate(0, 0)).toBe(0);
  });
});

describe("futureValue", () => {
  it("uses PV + PMT * months when rate is effectively zero", () => {
    expect(futureValue(100_000, 0, 120, 0)).toBeCloseTo(100_000, 5);
    expect(futureValue(0, 0, 60, 500)).toBeCloseTo(30_000, 5);
  });

  it("compounds a lump sum with no contributions", () => {
    // $100k at 1%/month for 12 months
    // FV = 100000 * (1.01)^12 ≈ 112682.50
    expect(futureValue(100_000, 0.01, 12, 0)).toBeCloseTo(112_682.50, 0);
  });

  it("accumulates contributions with no starting principal", () => {
    // 12 payments of $1000 at 1%/month
    // FV = 1000 * ((1.01)^12 - 1) / 0.01 ≈ 12682.50
    expect(futureValue(0, 0.01, 12, 1_000)).toBeCloseTo(12_682.50, 0);
  });

  it("combines PV and contributions", () => {
    // $10k lump sum + $500/month at 0.5%/month for 24 months
    const factor = Math.pow(1.005, 24);
    const expected = 10_000 * factor + 500 * ((factor - 1) / 0.005);
    expect(futureValue(10_000, 0.005, 24, 500)).toBeCloseTo(expected, 2);
  });
});

describe("toMonthlyRate", () => {
  it("converts 12% annual to ~0.9489%/month", () => {
    // (1.12)^(1/12) - 1 ≈ 0.009489
    expect(toMonthlyRate(0.12)).toBeCloseTo(0.009489, 5);
  });
  it("converts 0% annual to 0%/month", () => {
    expect(toMonthlyRate(0)).toBeCloseTo(0, 10);
  });
  it("round-trips back to annual rate", () => {
    const annual = 0.07;
    const monthly = toMonthlyRate(annual);
    expect(Math.pow(1 + monthly, 12) - 1).toBeCloseTo(annual, 8);
  });
});

describe("coastNumber", () => {
  it("returns target directly when yearsAhead is zero", () => {
    expect(coastNumber(1_000_000, 0.04, 0)).toBe(1_000_000);
  });
  it("discounts the target over 20 years at 4% real", () => {
    // 1000000 / (1.04)^20 ≈ 456,387
    expect(coastNumber(1_000_000, 0.04, 20)).toBeCloseTo(456_387, 0);
  });
  it("discounts the target over 10 years at 5% real", () => {
    // 500000 / (1.05)^10 ≈ 306,957
    expect(coastNumber(500_000, 0.05, 10)).toBeCloseTo(306_957, 0);
  });
  it("larger real rate = lower coast number (need less today)", () => {
    const low  = coastNumber(1_000_000, 0.03, 20);
    const high = coastNumber(1_000_000, 0.06, 20);
    expect(high).toBeLessThan(low);
  });
});

describe("nominalTarget", () => {
  const base: CoastFireState = {
    currentAge: 30, currentPortfolio: 0, monthlyContrib: 0,
    nominalRate: 0.07, inflationRate: 0.03, swr: 0.04,
    goalMode: "target", retirementTarget: 1_000_000,
    rr: 0, ageSlots: [],
  };

  it("returns retirementTarget as-is in target mode", () => {
    expect(nominalTarget(base, 60)).toBe(1_000_000);
    expect(nominalTarget(base, 65)).toBe(1_000_000);
  });

  it("inflates the target in expenses mode over 30 years", () => {
    const state = { ...base, goalMode: "expenses" as const, retirementTarget: 50_000 };
    // 50000 * (1.03)^30 ≈ 121,363
    expect(nominalTarget(state, 60)).toBeCloseTo(121_363, 0);
  });

  it("no inflation when retiring at current age", () => {
    const state = { ...base, goalMode: "expenses" as const, retirementTarget: 50_000 };
    expect(nominalTarget(state, 30)).toBeCloseTo(50_000, 5);
  });
});
