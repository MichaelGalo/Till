"use client";

import { useEffect, useId, useMemo } from "react";
import { ToolLayout, SideSection, FieldRow } from "@/components/shell/ToolLayout";
import { CurrencyInput } from "@/components/ui/CurrencyInput";
import { ChartCard } from "@/components/ui/ChartCard";
import { StatusPill } from "@/components/ui/StatusPill";
import { DoughnutChart } from "@/components/charts/DoughnutChart";
import { LineChart } from "@/components/charts/LineChart";
import { useNetWorthStore, LIST_CAT_IDS } from "@/stores/netWorthStore";
import { NET_WORTH_CATEGORIES, calcHomeEquity, calcNetWorth, sumLineItems } from "@/lib/finance/netWorth";
import { formatCurrency, formatCurrencyCompact } from "@/lib/format";

function todayYM() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

const SYNC_LABELS: Record<string, string> = {
  idle:    "",
  loading: "Loading…",
  saving:  "Saving…",
  saved:   "Saved ✓",
  error:   "API unavailable",
};

export default function NetWorthPage() {
  const store  = useNetWorthStore();
  const dateId = useId();

  const asOf = store.asOfDate || todayYM();

  // Load latest snapshot on mount
  useEffect(() => {
    store.loadFromApi();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const totals = useMemo(() => {
    const t: Record<string, number> = {};
    for (const id of LIST_CAT_IDS) {
      t[id] = sumLineItems(store.items[id] ?? []);
    }
    t.homeEquity = calcHomeEquity(store.homeValue, store.homeMortgage);
    return t;
  }, [store.items, store.homeValue, store.homeMortgage]);

  const netWorth = calcNetWorth(totals as unknown as Parameters<typeof calcNetWorth>[0]);

  const doughnutData = useMemo(() => {
    const slices = NET_WORTH_CATEGORIES
      .map((cat) => ({ cat, value: totals[cat.id] ?? 0 }))
      .filter((s) => s.value > 0);
    if (slices.length === 0) return null;
    return {
      labels: slices.map((s) => s.cat.label),
      datasets: [{
        data: slices.map((s) => s.value),
        backgroundColor: slices.map((s) => s.cat.color),
        borderColor: "#09090f",
        borderWidth: 2,
        hoverOffset: 6,
      }],
    };
  }, [totals]);

  // History line chart — net worth over time from saved snapshots
  const historyChartData = useMemo(() => {
    if (store.history.length < 2) return null;
    const sorted = [...store.history].sort((a, b) =>
      a.as_of_date.localeCompare(b.as_of_date)
    );
    return {
      labels: sorted.map((s) => s.as_of_date),
      datasets: [{
        label: "Net Worth",
        data: sorted.map((s) => s.net_worth),
        borderColor: "#34d399",
        backgroundColor: "rgba(52, 211, 153, 0.07)",
        fill: true,
        tension: 0.3,
        pointRadius: 4,
        pointHoverRadius: 6,
        borderWidth: 2,
      }],
    };
  }, [store.history]);

  const historyChartOptions = useMemo(() => ({
    scales: {
      x: { ticks: { font: { size: 10 } } },
      y: {
        ticks: {
          font: { size: 10 },
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          callback: (v: any) => formatCurrencyCompact(Number(v)),
        },
      },
    },
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          label: (ctx: any) => ` ${formatCurrency(ctx.parsed.y)}`,
        },
      },
    },
  }), []);

  const sidebar = (
    <>
      <SideSection label="Snapshot">
        <div className="mb-3">
          <label htmlFor={dateId} className="block text-[0.78rem] font-medium text-text-secondary mb-1.5">
            As of
          </label>
          <input
            id={dateId}
            type="month"
            value={asOf}
            onChange={(e) => store.setAsOfDate(e.target.value)}
            className="w-full px-2.5 py-1.5 bg-surface-raised border border-border rounded-md text-text text-[0.88rem] font-mono outline-none focus:border-accent focus:shadow-[0_0_0_2px_var(--accent-dim)]"
          />
        </div>
        <div className="bg-surface-raised rounded-md p-3 space-y-1">
          {NET_WORTH_CATEGORIES.map((cat) => (
            <div key={cat.id} className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: cat.color }} />
              <span className="flex-1 text-[0.72rem] text-text-secondary">{cat.label}</span>
              <span className="font-mono text-[0.72rem] tabular-nums text-text">
                {formatCurrencyCompact(totals[cat.id] ?? 0)}
              </span>
            </div>
          ))}
          <div className="border-t border-border-subtle pt-2 mt-2 flex justify-between">
            <span className="text-[0.72rem] font-semibold text-text-secondary">Net Worth</span>
            <span
              className="font-mono text-[0.82rem] font-bold tabular-nums"
              style={{ color: netWorth >= 0 ? "#34d399" : "#f43f5e" }}
            >
              {formatCurrencyCompact(netWorth)}
            </span>
          </div>
        </div>
      </SideSection>

      <SideSection label="Home Equity" last>
        <FieldRow label="Estimated Home Value">
          <CurrencyInput value={store.homeValue} onChange={store.setHomeValue} />
        </FieldRow>
        <FieldRow label="Remaining Mortgage">
          <CurrencyInput value={store.homeMortgage} onChange={store.setHomeMortgage} />
        </FieldRow>
        {(store.homeValue > 0 || store.homeMortgage > 0) && (
          <p className="text-[0.68rem] font-mono text-text-muted mt-1">
            Equity: {formatCurrencyCompact(calcHomeEquity(store.homeValue, store.homeMortgage))}
          </p>
        )}
      </SideSection>
    </>
  );

  return (
    <ToolLayout sidebar={sidebar}>
      {/* Banner */}
      <div className="flex items-center justify-between gap-4 px-6 py-3.5 border-b border-border bg-surface-raised/40">
        <div className="flex items-center gap-3">
          <p className="text-[0.85rem] text-text-secondary">Net Worth</p>
          <span className="text-[0.68rem] text-text-muted font-mono">{asOf}</span>
          {store.syncStatus !== "idle" && (
            <span
              className="text-[0.68rem] font-mono"
              style={{
                color: store.syncStatus === "error" ? "#f43f5e"
                     : store.syncStatus === "saved" ? "#34d399"
                     : "#7a839a",
              }}
            >
              {SYNC_LABELS[store.syncStatus]}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span
            className="text-[0.82rem] font-bold font-mono tabular-nums"
            style={{ color: netWorth >= 0 ? "#34d399" : "#f43f5e" }}
          >
            {formatCurrency(netWorth)}
          </span>
          <StatusPill
            variant={netWorth > 0 ? "positive" : netWorth < 0 ? "negative" : "neutral"}
            size="sm"
          >
            {netWorth > 0 ? "Positive" : netWorth < 0 ? "Negative" : "Zero"}
          </StatusPill>
          <button
            type="button"
            disabled={store.syncStatus === "saving" || store.syncStatus === "loading"}
            onClick={() => store.saveSnapshot(netWorth)}
            className="ml-1 px-3 py-1 text-[0.72rem] font-semibold bg-accent/15 border border-accent/30 text-accent-light rounded-md hover:bg-accent/25 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {store.syncStatus === "saving" ? "Saving…" : "Save Snapshot"}
          </button>
        </div>
      </div>

      <div className="p-5 flex flex-col gap-4">
        {/* Allocation chart */}
        <ChartCard title="Asset Allocation" description="Distribution across categories" height={280}>
          {doughnutData ? (
            <DoughnutChart data={doughnutData} />
          ) : (
            <div className="flex items-center justify-center h-full text-[0.82rem] text-text-muted">
              Add values to see your allocation chart
            </div>
          )}
        </ChartCard>

        {/* History chart — only when ≥2 snapshots */}
        {historyChartData && (
          <ChartCard
            title="Net Worth History"
            description={`${store.history.length} saved snapshot${store.history.length !== 1 ? "s" : ""}`}
            height={220}
          >
            <LineChart data={historyChartData} options={historyChartOptions} />
          </ChartCard>
        )}

        {/* Category cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {NET_WORTH_CATEGORIES.filter((cat) => cat.type === "list").map((cat) => {
            const items    = store.items[cat.id] ?? [];
            const catTotal = sumLineItems(items);
            return (
              <div key={cat.id} className="bg-surface border border-border rounded-lg overflow-hidden">
                <div className="h-[3px]" style={{ background: cat.color }} />
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div>
                      <p className="text-[0.72rem] font-semibold uppercase tracking-[0.08em] text-text-muted">
                        {cat.label}
                      </p>
                      <p className="text-xl font-bold font-mono tabular-nums text-text mt-0.5">
                        {formatCurrencyCompact(catTotal)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => store.addItem(cat.id)}
                      className="shrink-0 text-[0.72rem] px-2.5 py-1 bg-surface-raised border border-border rounded text-text-muted hover:text-accent-light hover:border-accent transition-colors"
                    >
                      + Add
                    </button>
                  </div>

                  <div className="space-y-2">
                    {items.map((item) => (
                      <div key={item.id} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={item.name}
                          placeholder={cat.placeholder ?? "Name"}
                          onChange={(e) => store.updateItem(cat.id, item.id, { name: e.target.value })}
                          className="flex-1 min-w-0 px-2 py-1 bg-surface-raised border border-border rounded text-[0.8rem] text-text outline-none focus:border-accent focus:shadow-[0_0_0_2px_var(--accent-dim)] placeholder:text-text-muted"
                        />
                        <div className="w-28 shrink-0">
                          <CurrencyInput
                            value={item.amount}
                            onChange={(v) => store.updateItem(cat.id, item.id, { amount: v })}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => store.removeItem(cat.id, item.id)}
                          disabled={items.length <= 1}
                          className="shrink-0 w-6 h-6 flex items-center justify-center text-text-muted hover:text-[#f43f5e] transition-colors disabled:opacity-20 disabled:cursor-not-allowed text-sm leading-none"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}

          {/* Home Equity card */}
          {(() => {
            const cat    = NET_WORTH_CATEGORIES.find((c) => c.id === "homeEquity")!;
            const equity = calcHomeEquity(store.homeValue, store.homeMortgage);
            return (
              <div className="bg-surface border border-border rounded-lg overflow-hidden">
                <div className="h-[3px]" style={{ background: cat.color }} />
                <div className="p-4">
                  <p className="text-[0.72rem] font-semibold uppercase tracking-[0.08em] text-text-muted mb-1">
                    {cat.label}
                  </p>
                  <p className="text-xl font-bold font-mono tabular-nums text-text">
                    {formatCurrencyCompact(equity)}
                  </p>
                  {(store.homeValue > 0 || store.homeMortgage > 0) && (
                    <p className="text-[0.68rem] text-text-muted font-mono mt-1">
                      {formatCurrencyCompact(store.homeValue)} value − {formatCurrencyCompact(store.homeMortgage)} mortgage
                    </p>
                  )}
                  <p className="text-[0.7rem] text-text-muted mt-3">{cat.desc}</p>
                  <p className="text-[0.65rem] text-text-muted mt-1 italic">Edit in the sidebar →</p>
                </div>
              </div>
            );
          })()}
        </div>
      </div>
    </ToolLayout>
  );
}
