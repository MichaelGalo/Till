export type GoalMode = "expenses" | "target";

export interface AgeSlot {
  age: number;
  color: string;
}

export interface CoastFireState {
  currentAge: number;
  currentPortfolio: number;
  monthlyContrib: number;
  nominalRate: number;
  inflationRate: number;
  swr: number;
  goalMode: GoalMode;
  retirementTarget: number;
  rr: number;
  ageSlots: AgeSlot[];
}

export interface CoastDataset {
  retAge: number;
  data: (number | null)[];
  color: string;
  crossAge: number | null;
  postCoastData: (number | null)[];
}

export interface CoastChartData {
  ages: number[];
  portfolioData: number[];
  coastDatasets: CoastDataset[];
}

/** Fisher equation: real rate from nominal and inflation rates (as decimals). */
export function toRealRate(nominal: number, inflation: number): number {
  return (1 + nominal) / (1 + inflation) - 1;
}

/** Future value of a lump sum plus regular monthly contributions. */
export function futureValue(
  pv: number,
  mRate: number,
  months: number,
  monthlyPmt: number
): number {
  if (Math.abs(mRate) < 1e-9) return pv + monthlyPmt * months;
  const factor = Math.pow(1 + mRate, months);
  return pv * factor + monthlyPmt * ((factor - 1) / mRate);
}

/** Convert annual rate to equivalent monthly rate (geometric). */
export function toMonthlyRate(annualRate: number): number {
  return Math.pow(1 + annualRate, 1 / 12) - 1;
}

/** Minimum portfolio needed today to reach `target` in `yearsAhead` years with zero contributions. */
export function coastNumber(
  target: number,
  realRate: number,
  yearsAhead: number
): number {
  if (yearsAhead <= 0) return target;
  return target / Math.pow(1 + realRate, yearsAhead);
}

/**
 * Nominal retirement target for a given retirement age.
 * In "expenses" mode the user's target is today's dollars, so we inflate it.
 * In "target" mode the user entered a nominal figure directly.
 */
export function nominalTarget(state: CoastFireState, retAge: number): number {
  const { currentAge, inflationRate, goalMode, retirementTarget } = state;
  if (goalMode === "target") return retirementTarget;
  return retirementTarget * Math.pow(1 + inflationRate, retAge - currentAge);
}

/** Generate portfolio trajectory and coast threshold datasets for the chart. */
export function buildChartData(state: CoastFireState): CoastChartData {
  const { currentAge, currentPortfolio, monthlyContrib, nominalRate, ageSlots } = state;

  const maxAge = ageSlots.length > 0
    ? Math.max(...ageSlots.map((s) => s.age)) + 3
    : 70;

  const ages: number[] = [];
  for (let a = currentAge; a <= maxAge; a++) ages.push(a);

  const nomMonthlyRate = nominalRate / 12;
  const portfolioData = ages.map((age) => {
    const months = (age - currentAge) * 12;
    return futureValue(currentPortfolio, nomMonthlyRate, months, monthlyContrib);
  });

  const coastDatasets: CoastDataset[] = ageSlots.map(({ age: retAge, color }) => {
    const nomRet = nominalTarget(state, retAge);
    const data = ages.map((age) => {
      if (age > retAge) return null;
      return nomRet / Math.pow(1 + nominalRate, retAge - age);
    });

    let crossAge: number | null = null;
    for (let i = 0; i < ages.length; i++) {
      if (ages[i] >= retAge) break;
      if (portfolioData[i] >= (data[i] ?? Infinity)) { crossAge = ages[i]; break; }
    }

    const postCoastData = ages.map((age) => {
      if (crossAge === null) return null;
      if (age < crossAge || age > retAge) return null;
      const crossIdx = ages.indexOf(crossAge);
      const months = (age - crossAge) * 12;
      return futureValue(portfolioData[crossIdx], nomMonthlyRate, months, 0);
    });

    return { retAge, data, color, crossAge, postCoastData };
  });

  return { ages, portfolioData, coastDatasets };
}
