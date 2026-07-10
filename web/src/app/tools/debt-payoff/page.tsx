"use client";

import { useMemo } from "react";
import { ToolLayout, SideSection, FieldRow } from "@/components/shell/ToolLayout";
import { CurrencyInput } from "@/components/ui/CurrencyInput";
import { PercentInput } from "@/components/ui/PercentInput";
import { ChartCard } from "@/components/ui/ChartCard";
import { StatCard } from "@/components/ui/StatCard";
import { StatusPill } from "@/components/ui/StatusPill";
import { SaveButton } from "@/components/ui/SaveButton";
import { SnapshotControls } from "@/components/ui/SnapshotControls";
import { LineChart } from "@/components/charts/LineChart";
import { useDebtPayoffStore } from "@/stores/debtPayoffStore";
import { buildSchedule, minimumPaymentFor, type AmortizationResult } from "@/lib/finance/amortization";
import { formatCurrency, formatCurrencyCompact, formatDuration } from "@/lib/format";
import { hexToRgba } from "@/lib/utils";
import { useScenarioSync, SYNC_LABEL, SYNC_COLOR } from "@/hooks/useScenarioSync";
import { useSnapshotHistory } from "@/hooks/useSnapshotHistory";

const PALETTE = ["#6366f1", "#34d399", "#f43f5e", "#f59e0b", "#a78bfa", "#06b6d4", "#ec4899", "#4ade80"];
const colorFor = (i: number) => PALETTE[i % PALETTE.length];
const MIN_HORIZON = 12;

// APR shown with up to 3 decimals, trailing zeros trimmed (2.375% not 2.375%0).
const fmtApr = (v: number) => `${Number(v.toFixed(3))}%`;

export default function DebtPayoffPage() {
  const { debts, setDebt, addDebt, removeDebt, loadAll } = useDebtPayoffStore();
  const payload = { debts };
  const { status: syncStatus, saveNow } = useScenarioSync("debt-payoff", payload, loadAll);
  const {
    history: snapshotHistory, saving: snapshotSaving, saveSnapshot, loadSnapshot,
  } = useSnapshotHistory<typeof payload>("debt-payoff");

  const schedulePairs = useMemo(
    () => debts.map((debt, i) => ({
      debt,
      schedule: buildSchedule(debt.balance, debt.apr, debt.payment),
      color: colorFor(i),
    })),
    [debts]
  );

  type ValidPair = { debt: (typeof schedulePairs)[0]["debt"]; schedule: AmortizationResult; color: string };
  const validPairs = schedulePairs.filter((p): p is ValidPair => p.debt.balance > 0 && p.schedule.valid === true);
  const maxMonths  = validPairs.length > 0
    ? Math.max(MIN_HORIZON, ...validPairs.map((p) => p.schedule.months))
    : MIN_HORIZON;

  const chartData = useMemo(() => ({
    labels: Array.from({ length: maxMonths + 1 }, (_, i) => String(i)),
    datasets: schedulePairs
      .filter((p) => p.debt.balance > 0)
      .map(({ debt, schedule, color }) => ({
        label: debt.name || `Debt ${debt.balance}`,
        data: schedule.valid
          ? schedule.balances.map((bal: number, idx: number) => ({ x: idx, y: bal }))
          : [{ x: 0, y: debt.balance }, { x: maxMonths, y: debt.balance }],
        borderColor: color,
        backgroundColor: hexToRgba(color, 0.07),
        fill: "origin",
        tension: 0.3,
        pointRadius: 0,
        pointHoverRadius: 5,
        borderWidth: 2.5,
        borderDash: schedule.valid ? [] : [6, 4],
      })),
  }), [schedulePairs, maxMonths]);

  const chartOptions = useMemo(() => ({
    interaction: { mode: "index" as const, intersect: false },
    scales: {
      x: {
        type: "linear" as const,
        title: { display: true, text: "Months", color: "#444b60", font: { size: 11 } },
        max: maxMonths,
        ticks: { font: { size: 10 } },
      },
      y: {
        ticks: {
          font: { size: 10 },
          callback: (v: number | string) => formatCurrencyCompact(Number(v)),
        },
      },
    },
    plugins: {
      tooltip: {
        callbacks: {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          title: (items: any[]) => `Month ${items[0].label}`,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          label: (ctx: any) => {
            if (ctx.parsed.y === null || ctx.parsed.y === undefined) return undefined;
            return ` ${ctx.dataset.label ?? ""}: ${formatCurrency(ctx.parsed.y)}`;
          },
        },
      },
    },
  }), [maxMonths]);

  const stalledCount = schedulePairs.filter((p) => p.debt.balance > 0 && !p.schedule.valid).length;
  const debtFreeIn   = validPairs.length > 0 ? Math.max(...validPairs.map((p) => p.schedule.months)) : 0;

  const sidebar = (
    <>
      {debts.map((debt, i) => (
        <SideSection key={debt.id} label={debt.name || `Debt ${i + 1}`}>
          <div className="flex items-center gap-2 mb-3">
            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: colorFor(i) }} />
            <input
              type="text"
              value={debt.name}
              placeholder={`Debt ${i + 1} name`}
              onChange={(e) => setDebt(debt.id, { name: e.target.value })}
              className="flex-1 min-w-0 px-2.5 py-1.5 bg-surface-raised border border-border rounded-md text-text text-[0.85rem] outline-none focus:border-accent focus:shadow-[0_0_0_2px_var(--accent-dim)] placeholder:text-text-muted"
            />
            <button
              type="button"
              onClick={() => removeDebt(debt.id)}
              aria-label={`Remove ${debt.name || `Debt ${i + 1}`}`}
              className="shrink-0 w-6 h-6 flex items-center justify-center rounded text-text-muted hover:text-negative hover:bg-surface-hover transition-colors"
            >
              ×
            </button>
          </div>
          <FieldRow label="Balance">
            <CurrencyInput value={debt.balance} onChange={(v) => setDebt(debt.id, { balance: v })} />
          </FieldRow>
          <FieldRow label="APR">
            <PercentInput value={debt.apr} onChange={(v) => setDebt(debt.id, { apr: v })} />
          </FieldRow>
          <FieldRow label="Monthly Payment">
            <CurrencyInput value={debt.payment} onChange={(v) => setDebt(debt.id, { payment: v })} />
          </FieldRow>
        </SideSection>
      ))}

      <div className="px-4 py-4">
        <button
          type="button"
          onClick={addDebt}
          className="w-full px-3 py-1.5 text-[0.8rem] font-medium rounded-md border border-border bg-surface-raised text-text-secondary hover:text-text hover:border-text-muted transition-colors"
        >
          + Add debt
        </button>
      </div>
    </>
  );

  return (
    <ToolLayout sidebar={sidebar}>
      {/* Banner */}
      <div className="flex items-center justify-between gap-4 px-6 py-3.5 border-b border-border bg-surface-raised/40">
        <div className="flex items-center gap-3">
          <p className="text-[0.85rem] text-text-secondary">Debt Payoff</p>
          {SYNC_LABEL[syncStatus] && (
            <span className="text-[0.68rem] font-mono" style={{ color: SYNC_COLOR[syncStatus] }}>
              {SYNC_LABEL[syncStatus]}
            </span>
          )}
          <SaveButton onClick={saveNow} status={syncStatus} />
          <SnapshotControls
            history={snapshotHistory}
            saving={snapshotSaving}
            onSave={() => saveSnapshot(payload)}
            onRestore={async (month) => {
              const snap = await loadSnapshot(month);
              if (snap) loadAll(snap);
            }}
          />
        </div>
        {stalledCount > 0 ? (
          <StatusPill variant="negative">{stalledCount} debt{stalledCount > 1 ? "s" : ""} stalled — payment too low</StatusPill>
        ) : debtFreeIn > 0 ? (
          <StatusPill variant="positive">Debt-free in {formatDuration(debtFreeIn)}</StatusPill>
        ) : (
          <StatusPill variant="neutral">Enter balances to calculate</StatusPill>
        )}
      </div>

      <div className="p-5 flex flex-col gap-4">
        {/* Chart */}
        <ChartCard title="Balance Payoff Curves" description="Balance over time · dashed = stalled" height={300}>
          <LineChart data={chartData} options={chartOptions} />
        </ChartCard>

        {/* Status cards */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {schedulePairs.map(({ debt, schedule, color }, i) => {
            if (debt.balance <= 0) return null;
            const stalled = !schedule.valid;
            const minPmt  = minimumPaymentFor(debt.balance, debt.apr);
            return (
              <StatCard
                key={debt.id}
                label={debt.name || `Debt ${i + 1}`}
                value={stalled ? "Stalled" : formatDuration(schedule.months)}
                subValue={stalled
                  ? `Min to cover interest: ${formatCurrencyCompact(minPmt)}/mo`
                  : `${formatCurrencyCompact(schedule.valid ? schedule.totalInterest : 0)} total interest`}
                accent={color}
                status={<StatusPill variant={stalled ? "negative" : "positive"} size="sm">{stalled ? "!" : "✓"}</StatusPill>}
              >
                <div className="space-y-1 pt-2 border-t border-border-subtle">
                  <div className="flex justify-between text-[0.72rem]">
                    <span className="text-text-muted">Balance</span>
                    <span className="font-mono text-text">{formatCurrencyCompact(debt.balance)}</span>
                  </div>
                  <div className="flex justify-between text-[0.72rem]">
                    <span className="text-text-muted">APR</span>
                    <span className="font-mono text-text">{fmtApr(debt.apr)}</span>
                  </div>
                  {!stalled && schedule.valid && (
                    <div className="flex justify-between text-[0.72rem]">
                      <span className="text-text-muted">Interest ratio</span>
                      <span className="font-mono text-text-secondary">
                        {Math.round((schedule.totalInterest / debt.balance) * 100)}%
                      </span>
                    </div>
                  )}
                </div>
              </StatCard>
            );
          })}

          {/* Combined card */}
          {validPairs.length > 0 && (
            <StatCard
              label="Combined"
              value={formatDuration(debtFreeIn)}
              subValue={`${formatCurrencyCompact(validPairs.reduce((s, p) => s + p.schedule.totalInterest, 0))} total interest`}
            >
              <div className="space-y-1 pt-2 border-t border-border-subtle">
                <div className="flex justify-between text-[0.72rem]">
                  <span className="text-text-muted">Total Balance</span>
                  <span className="font-mono text-text">
                    {formatCurrencyCompact(validPairs.reduce((s, p) => s + p.debt.balance, 0))}
                  </span>
                </div>
                <div className="flex justify-between text-[0.72rem]">
                  <span className="text-text-muted">Total Payment/mo</span>
                  <span className="font-mono text-text">
                    {formatCurrencyCompact(validPairs.reduce((s, p) => s + p.debt.payment, 0))}
                  </span>
                </div>
              </div>
            </StatCard>
          )}
        </div>
      </div>
    </ToolLayout>
  );
}
