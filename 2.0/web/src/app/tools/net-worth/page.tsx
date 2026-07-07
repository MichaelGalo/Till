export default function NetWorthPage() {
  return (
    <div className="p-8">
      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-[var(--positive-dim)] border border-[var(--positive-ring)] text-positive text-[0.75rem] font-mono font-medium mb-6">
        Phase D
      </div>
      <h1 className="text-2xl font-bold tracking-tight text-text mb-2">Net Worth Tracker</h1>
      <p className="text-text-secondary text-[0.9rem]">
        Assets across sinking funds, investments, tax-advantaged accounts, personal assets, and home equity.
      </p>
    </div>
  );
}
