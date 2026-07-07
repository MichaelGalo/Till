import { describe, it, expect } from "vitest";
import {
  formatCurrency,
  formatCurrencyCompact,
  formatWithCommas,
  parseCurrency,
  formatPct,
  formatDuration,
} from "@/lib/format";

describe("formatCurrency", () => {
  it("formats whole dollar amounts", () => {
    expect(formatCurrency(1234)).toBe("$1,234");
    expect(formatCurrency(1000000)).toBe("$1,000,000");
  });
  it("rounds fractional values", () => {
    expect(formatCurrency(1234.56)).toBe("$1,235");
  });
  it("formats zero", () => {
    expect(formatCurrency(0)).toBe("$0");
  });
  it("formats negative values", () => {
    expect(formatCurrency(-500)).toBe("-$500");
  });
});

describe("formatCurrencyCompact", () => {
  it("uses M suffix for millions", () => {
    expect(formatCurrencyCompact(1_500_000)).toBe("$1.50M");
    expect(formatCurrencyCompact(2_000_000)).toBe("$2.00M");
  });
  it("uses K suffix for thousands", () => {
    expect(formatCurrencyCompact(1_500)).toBe("$1.5K");
    expect(formatCurrencyCompact(10_000)).toBe("$10.0K");
  });
  it("falls back to rounded dollars below 1K", () => {
    expect(formatCurrencyCompact(999)).toBe("$999");
    expect(formatCurrencyCompact(0)).toBe("$0");
  });
  it("handles negative values with sign prefix", () => {
    expect(formatCurrencyCompact(-1_500_000)).toBe("-$1.50M");
    expect(formatCurrencyCompact(-2_500)).toBe("-$2.5K");
  });
});

describe("formatWithCommas", () => {
  it("adds commas to large integers", () => {
    expect(formatWithCommas(1234567)).toBe("1,234,567");
  });
  it("rounds decimals", () => {
    expect(formatWithCommas(1234.7)).toBe("1,235");
  });
  it("clamps negative values to zero", () => {
    expect(formatWithCommas(-100)).toBe("0");
  });
  it("returns 0 for zero", () => {
    expect(formatWithCommas(0)).toBe("0");
  });
});

describe("parseCurrency", () => {
  it("strips dollar sign and commas", () => {
    expect(parseCurrency("$1,234")).toBe(1234);
    expect(parseCurrency("$1,234.56")).toBe(1234.56);
  });
  it("parses plain numbers", () => {
    expect(parseCurrency("500")).toBe(500);
  });
  it("returns 0 for empty/invalid strings", () => {
    expect(parseCurrency("")).toBe(0);
    expect(parseCurrency("abc")).toBe(0);
  });
  it("handles formatted values from formatWithCommas", () => {
    expect(parseCurrency("1,234,567")).toBe(1234567);
  });
});

describe("formatPct", () => {
  it("formats with default 1 decimal", () => {
    expect(formatPct(7.5)).toBe("7.5%");
    expect(formatPct(10)).toBe("10.0%");
  });
  it("respects decimals param", () => {
    expect(formatPct(7.567, 2)).toBe("7.57%");
    expect(formatPct(50, 0)).toBe("50%");
  });
});

describe("formatDuration", () => {
  it("returns Paid Off for zero months", () => {
    expect(formatDuration(0)).toBe("Paid Off");
  });
  it("shows months only when under a year", () => {
    expect(formatDuration(6)).toBe("6mo");
  });
  it("shows years only when evenly divisible", () => {
    expect(formatDuration(24)).toBe("2yr");
  });
  it("shows years and months for mixed values", () => {
    expect(formatDuration(14)).toBe("1yr 2mo");
    expect(formatDuration(37)).toBe("3yr 1mo");
  });
});
