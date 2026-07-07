const MAX_MONTHS = 600;

export interface AmortizationResult {
  balances: number[];
  totalInterest: number;
  months: number;
  valid: true;
}

export interface InvalidAmortization {
  valid: false;
}

export function monthlyRate(aprPct: number): number {
  return aprPct / 100 / 12;
}

export function minimumPaymentFor(balance: number, aprPct: number): number {
  return balance * monthlyRate(aprPct);
}

export function buildSchedule(
  balance: number,
  aprPct: number,
  monthlyPayment: number
): AmortizationResult | InvalidAmortization {
  if (balance <= 0) {
    return { balances: [0], totalInterest: 0, months: 0, valid: true };
  }

  if (monthlyPayment <= 0) return { valid: false };

  const rate = monthlyRate(aprPct);
  if (rate > 0 && monthlyPayment <= balance * rate) return { valid: false };

  const balances: number[] = [balance];
  let current = balance;
  let totalInterest = 0;

  while (current > 0.005 && balances.length <= MAX_MONTHS) {
    const interest  = current * rate;
    const principal = Math.min(current, monthlyPayment - interest);
    totalInterest  += interest;
    current         = Math.max(0, current - principal);
    balances.push(current);
  }

  return { balances, totalInterest, months: balances.length - 1, valid: true };
}
