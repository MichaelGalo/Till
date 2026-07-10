"use client";

import { useMemo, useState } from "react";
import { ToolLayout, SideSection, FieldRow } from "@/components/shell/ToolLayout";
import { CurrencyInput } from "@/components/ui/CurrencyInput";
import { SegmentedToggle } from "@/components/ui/SegmentedToggle";
import { Checkbox } from "@/components/ui/Checkbox";
import { StatCard } from "@/components/ui/StatCard";
import { StatusPill } from "@/components/ui/StatusPill";
import { ChartCard } from "@/components/ui/ChartCard";
import { Modal } from "@/components/ui/Modal";
import { DoughnutChart } from "@/components/charts/DoughnutChart";
import { useMonthlyBucketsStore } from "@/stores/monthlyBucketsStore";
import { useMonthlyBucketsSync } from "@/hooks/useMonthlyBucketsSync";
import { SYNC_LABEL, SYNC_COLOR } from "@/hooks/useScenarioSync";
import {
  rowTarget,
  monthSummary,
  byAccount,
  plannedProgressPct,
  monthMatchesTemplate,
  nextMonth,
  accountColor,
  formatMonthLabel,
  type IncomeMode,
} from "@/lib/finance/monthlyBuckets";
import { formatCurrency, formatPct } from "@/lib/format";

const INCOME_OPTIONS: { value: IncomeMode; label: string }[] = [
  { value: "dual", label: "Dual" },
  { value: "single", label: "Single" },
];

const selectClass =
  "w-full bg-surface-raised border border-border rounded-md px-2.5 py-1.5 text-[0.82rem] text-text " +
  "outline-none focus:border-accent focus:shadow-[0_0_0_2px_var(--accent-dim)]";
const textInputClass =
  "w-full bg-surface-raised border border-border rounded-md px-2.5 py-1.5 text-[0.82rem] text-text " +
  "placeholder:text-text-muted outline-none focus:border-accent focus:shadow-[0_0_0_2px_var(--accent-dim)]";

export default function MonthlyBucketsPage() {
  const {
    template, currentMonth, monthsCache, monthList,
    setAccounts, addBucket, updateBucket, removeBucket,
    setIncomeMode, setNetPay, togglePlanned, toggleDone, setActual, setRowNote,
    syncCurrentMonthToTemplate, selectMonth, startNewMonth,
  } = useMonthlyBucketsStore();

  const syncStatus = useMonthlyBucketsSync();
  const [newAccount, setNewAccount] = useState("");
  const [noteRowId, setNoteRowId] = useState<string | null>(null);

  const month = monthsCache[currentMonth];
  const mode: IncomeMode = month?.incomeMode ?? "dual";

  const summary  = useMemo(() => (month ? monthSummary(month) : null), [month]);
  const accounts = useMemo(() => (month ? byAccount(month) : []), [month]);
  const pct      = month ? plannedProgressPct(month) : 0;
  const needsSync = month ? !monthMatchesTemplate(month, template) : false;
  const noteRow   = month?.rows.find((r) => r.bucketId === noteRowId) ?? null;

  const doughnutData = useMemo(() => {
    const slices = accounts
      .filter((a) => a.target > 0)
      .map((a) => ({ label: a.account, value: a.target, color: accountColor(a.account, template.accounts) }));
    if (slices.length === 0) return null;
    return {
      labels: slices.map((s) => s.label),
      datasets: [{
        data: slices.map((s) => s.value),
        backgroundColor: slices.map((s) => s.color),
        borderColor: "#09090f",
        borderWidth: 2,
        hoverOffset: 6,
      }],
    };
  }, [accounts, template.accounts]);

  // ---- Sidebar ------------------------------------------------------------
  const sidebar = (
    <>
      <SideSection label="Month">
        <FieldRow label="Viewing">
          <input
            type="month"
            value={currentMonth}
            onChange={(e) => e.target.value && selectMonth(e.target.value)}
            className={selectClass}
          />
        </FieldRow>
        {monthList.length > 1 && (
          <FieldRow label="Jump to month">
            <select value={currentMonth} onChange={(e) => selectMonth(e.target.value)} className={selectClass}>
              {monthList.map((m) => (
                <option key={m} value={m}>{formatMonthLabel(m)}</option>
              ))}
            </select>
          </FieldRow>
        )}
        <button
          type="button"
          onClick={() => {
            const latest = [currentMonth, ...monthList].sort((a, b) => b.localeCompare(a))[0];
            startNewMonth(nextMonth(latest));
          }}
          className="mt-1 w-full px-3 py-1.5 text-[0.78rem] font-medium rounded-md border border-border bg-surface-raised text-text-secondary hover:text-text hover:border-text-muted transition-colors"
        >
          + Start new month
        </button>
      </SideSection>

      <SideSection label="Income Mode">
        <SegmentedToggle options={INCOME_OPTIONS} value={mode} onChange={(v) => setIncomeMode(v)} />
        <p className="mt-2 text-[0.68rem] text-text-muted leading-snug">
          Switches which target applies — dual- vs. single-income.
        </p>
      </SideSection>

      <SideSection label="Paycheck">
        <FieldRow label="Net Pay (after benefits)">
          <CurrencyInput value={month?.netPay ?? 0} onChange={setNetPay} />
        </FieldRow>
        <p className="text-[0.68rem] text-text-muted leading-snug">
          Carries forward to new months automatically.
        </p>
      </SideSection>

      <SideSection label="Buckets">
        <div className="space-y-3">
          {template.buckets.map((b) => (
            <div key={b.id} className="rounded-md border border-border-subtle bg-surface-raised/40 p-2.5">
              <div className="flex items-center gap-1.5 mb-2">
                <input
                  value={b.name}
                  onChange={(e) => updateBucket(b.id, { name: e.target.value })}
                  placeholder="Bucket name"
                  className={textInputClass}
                />
                <button
                  type="button"
                  onClick={() => removeBucket(b.id)}
                  aria-label={`Remove ${b.name || "bucket"}`}
                  className="shrink-0 w-6 h-6 flex items-center justify-center rounded text-text-muted hover:text-negative hover:bg-surface-hover transition-colors"
                >
                  ×
                </button>
              </div>
              <select
                value={b.account}
                onChange={(e) => updateBucket(b.id, { account: e.target.value })}
                className={`${selectClass} mb-2`}
              >
                {template.accounts.map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-1.5">
                <div className="min-w-0">
                  <label className="block text-[0.62rem] uppercase tracking-[0.08em] text-text-muted mb-1">Dual</label>
                  <CurrencyInput value={b.targetDual} onChange={(v) => updateBucket(b.id, { targetDual: v })} />
                </div>
                <div className="min-w-0">
                  <label className="block text-[0.62rem] uppercase tracking-[0.08em] text-text-muted mb-1">Single</label>
                  <CurrencyInput value={b.targetSingle} onChange={(v) => updateBucket(b.id, { targetSingle: v })} />
                </div>
              </div>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={addBucket}
          className="mt-3 w-full px-3 py-1.5 text-[0.78rem] font-medium rounded-md border border-border bg-surface-raised text-text-secondary hover:text-text hover:border-text-muted transition-colors"
        >
          + Add bucket
        </button>
      </SideSection>

      <SideSection label="Accounts" last>
        <div className="flex flex-wrap gap-1.5 mb-2">
          {template.accounts.map((a) => (
            <span
              key={a}
              className="inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-full text-[0.7rem] border border-border bg-surface-raised"
            >
              <span className="w-1.5 h-1.5 rounded-full" style={{ background: accountColor(a, template.accounts) }} />
              {a}
              <button
                type="button"
                onClick={() => setAccounts(template.accounts.filter((x) => x !== a))}
                aria-label={`Remove ${a}`}
                className="w-4 h-4 flex items-center justify-center rounded text-text-muted hover:text-negative"
              >
                ×
              </button>
            </span>
          ))}
        </div>
        <div className="flex gap-1.5">
          <input
            value={newAccount}
            onChange={(e) => setNewAccount(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && newAccount.trim() && !template.accounts.includes(newAccount.trim())) {
                setAccounts([...template.accounts, newAccount.trim()]);
                setNewAccount("");
              }
            }}
            placeholder="Add account…"
            className={textInputClass}
          />
        </div>
      </SideSection>
    </>
  );

  // ---- Banner pill --------------------------------------------------------
  const bannerPill = (() => {
    if (!summary || summary.totalCount === 0)
      return <StatusPill variant="neutral">Add buckets to get started</StatusPill>;
    if (summary.plannedCount > 0 && summary.unfunded === 0)
      return <StatusPill variant="positive">All funded</StatusPill>;
    return <StatusPill variant="accent">{summary.doneCount}/{summary.totalCount} funded</StatusPill>;
  })();

  return (
    <>
    <ToolLayout sidebar={sidebar}>
      {/* Banner */}
      <div className="flex items-center justify-between gap-4 px-6 py-3.5 border-b border-border bg-surface-raised/40">
        <div className="flex items-center gap-3">
          <p className="text-[0.85rem] text-text-secondary">Monthly Buckets</p>
          {SYNC_LABEL[syncStatus] && (
            <span className="text-[0.68rem] font-mono" style={{ color: SYNC_COLOR[syncStatus] }}>
              {SYNC_LABEL[syncStatus]}
            </span>
          )}
        </div>
        {bannerPill}
      </div>

      <div className="p-5 flex flex-col gap-4">
        {!month || !summary ? (
          <div className="flex items-center justify-center h-40 text-[0.85rem] text-text-muted">
            Loading month…
          </div>
        ) : (
          <>
            {/* Summary stats */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <StatCard label="Planned" value={formatCurrency(summary.totalPlanned)}
                subValue={`${summary.plannedCount}/${summary.totalCount} buckets`} accent="#818cf8" />
              <StatCard label="Funded" value={formatCurrency(summary.totalDone)}
                subValue={`${summary.doneCount}/${summary.totalCount} done`} accent="#34d399" />
              <StatCard label="Unfunded" value={formatCurrency(summary.unfunded)}
                subValue={`${formatPct(pct)} of planned funded`} accent="#f59e0b" />
              <StatCard label="Leftover" value={formatCurrency(summary.leftover)}
                subValue={`of ${formatCurrency(month.netPay)} net pay`}
                accent={summary.leftover < 0 ? "#f43f5e" : "#34d399"} />
            </div>

            {/* Progress bar */}
            <div className="bg-surface border border-border rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <p className="text-[0.78rem] font-semibold text-text">{formatMonthLabel(currentMonth)}</p>
                <p className="text-[0.72rem] font-mono tabular-nums text-text-muted">
                  {formatCurrency(summary.totalDone)} / {formatCurrency(summary.totalPlanned)} planned
                </p>
              </div>
              <div className="h-2 rounded-full bg-surface-raised overflow-hidden">
                <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: "#34d399" }} />
              </div>
            </div>

            {/* Checklist */}
            <div className="bg-surface border border-border rounded-lg overflow-hidden">
              <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-border-subtle">
                <p className="font-semibold text-text tracking-tight">Allocation checklist</p>
                {needsSync && (
                  <button
                    type="button"
                    onClick={syncCurrentMonthToTemplate}
                    className="px-2.5 py-1 text-[0.7rem] font-medium rounded-md border border-amber/30 bg-[var(--amber-dim)] text-amber hover:brightness-110 transition"
                  >
                    Sync to template
                  </button>
                )}
              </div>

              {month.rows.length === 0 ? (
                <div className="px-4 py-10 text-center text-[0.82rem] text-text-muted">
                  No buckets yet — add some in the sidebar.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-[0.82rem] border-collapse">
                    <thead>
                      <tr className="text-[0.62rem] uppercase tracking-[0.08em] text-text-muted">
                        <th className="text-left font-semibold px-4 py-2">Bucket</th>
                        <th className="text-left font-semibold px-3 py-2">Account</th>
                        <th className="text-right font-semibold px-3 py-2">Target</th>
                        <th className="text-center font-semibold px-3 py-2">Plan</th>
                        <th className="text-center font-semibold px-3 py-2">Done</th>
                        <th className="text-right font-semibold px-3 py-2">Actual</th>
                        <th className="text-left font-semibold px-3 py-2">Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle">
                      {month.rows.map((row) => {
                        const target = rowTarget(row, mode);
                        return (
                          <tr key={row.bucketId} className="hover:bg-surface-hover/40">
                            <td className="px-4 py-2.5 text-text font-medium">{row.name || "—"}</td>
                            <td className="px-3 py-2.5">
                              <span className="inline-flex items-center gap-1.5 text-text-secondary">
                                <span className="w-1.5 h-1.5 rounded-full shrink-0"
                                  style={{ background: accountColor(row.account, month.accounts) }} />
                                {row.account}
                              </span>
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono tabular-nums text-text-secondary">
                              {formatCurrency(target)}
                            </td>
                            <td className="px-3 py-2.5">
                              <div className="flex justify-center">
                                <Checkbox variant="plan" checked={row.planned}
                                  onChange={() => togglePlanned(row.bucketId)}
                                  aria-label={`Plan ${row.name}`} />
                              </div>
                            </td>
                            <td className="px-3 py-2.5">
                              <div className="flex justify-center">
                                <Checkbox variant="done" checked={row.done}
                                  onChange={() => toggleDone(row.bucketId)}
                                  aria-label={`Mark ${row.name} done`} />
                              </div>
                            </td>
                            <td className="px-3 py-2.5">
                              <div className="w-28 ml-auto">
                                <CurrencyInput value={row.actual} onChange={(v) => setActual(row.bucketId, v)} />
                              </div>
                            </td>
                            <td className="px-3 py-2.5">
                              <button
                                type="button"
                                onClick={() => setNoteRowId(row.bucketId)}
                                className={[
                                  "inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[0.75rem] border transition-colors",
                                  row.notes
                                    ? "border-accent/30 bg-[var(--accent-dim)] text-accent-light hover:brightness-110"
                                    : "border-border bg-surface-raised text-text-muted hover:text-text-secondary hover:border-text-muted",
                                ].join(" ")}
                              >
                                {row.notes ? "Note ✓" : "+ Note"}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* By-account rollup */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <ChartCard title="Target by account" description="Where this month's plan sends money" height={260}>
                {doughnutData ? (
                  <DoughnutChart data={doughnutData} />
                ) : (
                  <div className="flex items-center justify-center h-full text-[0.82rem] text-text-muted">
                    Set bucket targets to see the breakdown
                  </div>
                )}
              </ChartCard>

              <div className="bg-surface border border-border rounded-lg overflow-hidden">
                <div className="px-4 py-3 border-b border-border-subtle">
                  <p className="font-semibold text-text tracking-tight">Transfers &amp; totals</p>
                </div>
                <div className="divide-y divide-border-subtle">
                  {accounts.filter((a) => a.target > 0 || a.done > 0).map((a) => (
                    <div key={a.account} className="px-4 py-2.5 flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: accountColor(a.account, month.accounts) }} />
                      <span className="flex-1 text-[0.8rem] text-text-secondary">{a.account}</span>
                      <span className="font-mono text-[0.78rem] tabular-nums text-text">
                        {formatCurrency(a.done)}
                      </span>
                      <span className="font-mono text-[0.72rem] tabular-nums text-text-muted w-20 text-right">
                        / {formatCurrency(a.target)}
                      </span>
                    </div>
                  ))}
                  <div className="px-4 py-2.5 flex items-center gap-2 bg-surface-raised/40">
                    <span className="flex-1 text-[0.78rem] font-semibold text-text">Total</span>
                    <span className="font-mono text-[0.8rem] tabular-nums font-semibold text-positive">
                      {formatCurrency(summary.totalDone)}
                    </span>
                    <span className="font-mono text-[0.72rem] tabular-nums text-text-muted w-20 text-right">
                      / {formatCurrency(summary.totalTarget)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </ToolLayout>

    <Modal open={noteRow !== null} onClose={() => setNoteRowId(null)} title={noteRow ? `Notes — ${noteRow.name || "Bucket"}` : undefined}>
      {noteRow && (
        <textarea
          autoFocus
          value={noteRow.notes}
          onChange={(e) => setRowNote(noteRow.bucketId, e.target.value)}
          placeholder="Add a note…"
          rows={6}
          className="w-full bg-surface-raised border border-border rounded-md px-3 py-2 text-[0.85rem] text-text placeholder:text-text-muted outline-none focus:border-accent focus:shadow-[0_0_0_2px_var(--accent-dim)] resize-y"
        />
      )}
    </Modal>
    </>
  );
}
