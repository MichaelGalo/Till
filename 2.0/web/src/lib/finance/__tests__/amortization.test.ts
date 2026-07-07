import { describe, it, expect } from "vitest";
import { monthlyRate, minimumPaymentFor, buildSchedule } from "@/lib/finance/amortization";

describe("monthlyRate", () => {
  it("converts APR % to monthly decimal", () => {
    expect(monthlyRate(12)).toBeCloseTo(0.01, 10);
    expect(monthlyRate(0)).toBe(0);
    expect(monthlyRate(24)).toBeCloseTo(0.02, 10);
  });
});

describe("minimumPaymentFor", () => {
  it("returns the monthly interest charge", () => {
    // $1000 at 12% APR → $10/month minimum
    expect(minimumPaymentFor(1000, 12)).toBeCloseTo(10, 5);
    expect(minimumPaymentFor(0, 12)).toBe(0);
  });
});

describe("buildSchedule", () => {
  it("returns paid-off immediately for zero balance", () => {
    const result = buildSchedule(0, 12, 100);
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.months).toBe(0);
      expect(result.totalInterest).toBe(0);
      expect(result.balances).toEqual([0]);
    }
  });

  it("returns invalid when payment is zero", () => {
    expect(buildSchedule(1000, 12, 0).valid).toBe(false);
  });

  it("returns invalid when payment does not exceed monthly interest", () => {
    // $1000 at 12% → min payment $10; a $10 payment should be invalid (not strictly greater)
    expect(buildSchedule(1000, 12, 10).valid).toBe(false);
  });

  it("accepts a payment just above the minimum", () => {
    expect(buildSchedule(1000, 12, 10.01).valid).toBe(true);
  });

  it("correctly amortizes $1000 at 12% APR with $100/month", () => {
    const result = buildSchedule(1000, 12, 100);
    expect(result.valid).toBe(true);
    if (!result.valid) return;

    // Hand-traced: 11 months, ~$58.99 total interest
    expect(result.months).toBe(11);
    expect(result.totalInterest).toBeCloseTo(58.98, 1);

    // Balances array has length months+1
    expect(result.balances).toHaveLength(12);
    expect(result.balances[0]).toBe(1000);
    expect(result.balances[result.balances.length - 1]).toBe(0);
  });

  it("zero-rate loan (interest-free) pays off in exact installments", () => {
    // $1200 at 0% APR, $100/month → exactly 12 months, $0 interest
    const result = buildSchedule(1200, 0, 100);
    expect(result.valid).toBe(true);
    if (!result.valid) return;
    expect(result.months).toBe(12);
    expect(result.totalInterest).toBeCloseTo(0, 5);
  });

  it("first balance is always the original principal", () => {
    const result = buildSchedule(5000, 8, 200);
    expect(result.valid).toBe(true);
    if (!result.valid) return;
    expect(result.balances[0]).toBe(5000);
  });

  it("final balance is zero (fully paid off)", () => {
    const result = buildSchedule(5000, 8, 200);
    expect(result.valid).toBe(true);
    if (!result.valid) return;
    const last = result.balances[result.balances.length - 1];
    expect(last).toBeLessThanOrEqual(0.005);
  });
});
