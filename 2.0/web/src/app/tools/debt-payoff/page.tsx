export default function DebtPayoffPage() {
  return (
    <div className="p-8">
      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-[var(--accent-dim)] border border-accent/25 text-accent-light text-[0.75rem] font-mono font-medium mb-6">
        Phase D
      </div>
      <h1 className="text-2xl font-bold tracking-tight text-text mb-2">Debt Payoff</h1>
      <p className="text-text-secondary text-[0.9rem]">
        Amortize up to 3 debts simultaneously. Compare payoff timelines and total interest cost.
      </p>
    </div>
  );
}
