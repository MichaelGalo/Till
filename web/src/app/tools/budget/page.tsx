"use client";

import { useMemo } from "react";
import { ToolLayout, SideSection, FieldRow } from "@/components/shell/ToolLayout";
import { CurrencyInput } from "@/components/ui/CurrencyInput";
import { SliderInput } from "@/components/ui/SliderInput";
import { ChartCard } from "@/components/ui/ChartCard";
import { StatusPill } from "@/components/ui/StatusPill";
import { DoughnutChart } from "@/components/charts/DoughnutChart";
import { useBudgetStore } from "@/stores/budgetStore";
import {
  CATEGORIES, GROUPS, getGroupStatus, buildTaxRates, estimatedTaxes,
} from "@/lib/finance/budget";
import { formatCurrencyCompact, formatPct } from "@/lib/format";
import { SaveButton } from "@/components/ui/SaveButton";
import { SnapshotControls } from "@/components/ui/SnapshotControls";
import { useScenarioSync, SYNC_LABEL, SYNC_COLOR } from "@/hooks/useScenarioSync";
import { useSnapshotHistory } from "@/hooks/useSnapshotHistory";

const GROUP_STATUS_LABELS: Record<string, string> = {
  good:    "On Track",
  caution: "Caution",
  over:    "Over",
  under:   "Under",
};

const GROUP_IDS = ["needs", "savings", "lifestyle"] as const;
type GroupId = typeof GROUP_IDS[number];

export default function BudgetPage() {
  const {
    annualGross, federalRate, stateRate, monthly, targets,
    set, setMonthly, setTarget, loadAll,
  } = useBudgetStore();

  const payload = { annualGross, federalRate, stateRate, monthly, targets };
  const { status: syncStatus, saveNow } = useScenarioSync("budget", payload, loadAll);
  const {
    history: snapshotHistory, saving: snapshotSaving, saveSnapshot, loadSnapshot,
  } = useSnapshotHistory<typeof payload>("budget");

  const taxRates  = buildTaxRates(federalRate, stateRate);
  const taxes     = estimatedTaxes(annualGross, taxRates);
  const netIncome = annualGross - taxes;

  const catData = useMemo(
    () =>
      CATEGORIES.map((cat) => {
        const annual = (monthly[cat.id] ?? 0) * 12;
        const pct    = annualGross > 0 ? annual / annualGross : 0;
        return { cat, annual, pct };
      }),
    [monthly, annualGross]
  );

  const totalAllocated = catData.reduce((s, c) => s + c.annual, 0);
  const unallocated    = Math.max(0, annualGross - taxes - totalAllocated);

  const doughnutData = useMemo(() => {
    const activeSlices = catData
      .filter((c) => c.annual > 0)
      .map((c) => ({ label: c.cat.label, value: c.annual, color: c.cat.color }));

    if (taxes > 0) activeSlices.unshift({ label: "Est. Taxes", value: taxes, color: "#374151" });
    if (unallocated > 1) activeSlices.push({ label: "Unallocated", value: unallocated, color: "#1e2030" });

    if (activeSlices.length === 0) return null;

    return {
      labels: activeSlices.map((s) => s.label),
      datasets: [{
        data: activeSlices.map((s) => s.value),
        backgroundColor: activeSlices.map((s) => s.color),
        borderColor: "#09090f",
        borderWidth: 2,
        hoverOffset: 6,
      }],
    };
  }, [catData, taxes, unallocated]);

  const groupData = useMemo(
    () =>
      GROUP_IDS.map((gid) => {
        const group     = GROUPS[gid];
        const groupCats = catData.filter((c) => c.cat.group === gid);
        const totalAnn  = groupCats.reduce((s, c) => s + c.annual, 0);
        const groupPct  = annualGross > 0 ? totalAnn / annualGross : 0;
        const status    = getGroupStatus(groupPct, targets[gid] / 100, group.statusType);
        return { gid, group, groupCats, totalAnn, groupPct, status };
      }),
    [catData, annualGross, targets]
  );

  const badGroups  = groupData.filter((g) => g.status === "over" || g.status === "under").length;
  const goodGroups = groupData.filter((g) => g.status === "good").length;

  const sidebar = (
    <>
      <SideSection label="Income">
        <FieldRow label="Annual Gross Income">
          <CurrencyInput value={annualGross} onChange={(v) => set({ annualGross: v })} />
        </FieldRow>
        <div className="space-y-4">
          <SliderInput label="Effective Federal Tax Rate" value={federalRate} min={0} max={40} step={0.5}
            onChange={(v) => set({ federalRate: v })} format={(v) => formatPct(v)} showBounds />
          <SliderInput label="State Tax Rate" value={stateRate} min={0} max={15} step={0.5}
            onChange={(v) => set({ stateRate: v })} format={(v) => formatPct(v)} showBounds />
        </div>
        {taxes > 0 && (
          <p className="mt-3 text-[0.68rem] text-text-muted font-mono">
            Est. taxes: {formatCurrencyCompact(taxes)} · Net: {formatCurrencyCompact(netIncome)}
          </p>
        )}
      </SideSection>

      <SideSection label="Targets">
        <div className="space-y-4">
          {GROUP_IDS.map((gid) => {
            const target = targets[gid];
            return (
              <div key={gid}>
                <SliderInput
                  label={GROUPS[gid].label}
                  value={target}
                  min={0} max={100} step={1}
                  onChange={(v) => setTarget(gid, v)}
                  format={(v) => v > 0 ? formatPct(v) : "No target"}
                  showBounds
                />
                {target > 0 && annualGross > 0 && (
                  <p className="mt-1 text-[0.65rem] text-text-muted font-mono">
                    ≈ {formatCurrencyCompact((target / 100) * annualGross / 12)} / mo
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </SideSection>

      {GROUP_IDS.map((gid) => {
        const { group, groupCats } = groupData.find((g) => g.gid === gid)!;
        return (
          <SideSection key={gid} label={group.label} last={gid === "lifestyle"}>
            <div className="space-y-2">
              {groupCats.map(({ cat, pct }) => (
                <div key={cat.id}>
                  <div className="flex items-center gap-1.5 mb-1">
                    <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: cat.color }} />
                    <label className="text-[0.75rem] font-medium text-text-secondary">{cat.label}</label>
                    {(monthly[cat.id] ?? 0) > 0 && annualGross > 0 && (
                      <span className="ml-auto text-[0.65rem] font-mono text-text-muted">
                        {formatPct(pct * 100)}
                      </span>
                    )}
                  </div>
                  <CurrencyInput
                    value={monthly[cat.id] ?? 0}
                    onChange={(v) => setMonthly(cat.id, v)}
                    placeholder="0 / month"
                  />
                </div>
              ))}
            </div>
          </SideSection>
        );
      })}
    </>
  );

  return (
    <ToolLayout sidebar={sidebar}>
      {/* Banner */}
      <div className="flex items-center justify-between gap-4 px-6 py-3.5 border-b border-border bg-surface-raised/40">
        <div className="flex items-center gap-3">
          <p className="text-[0.85rem] text-text-secondary">Budget</p>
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
        {badGroups > 0 ? (
          <StatusPill variant="negative">{badGroups} group{badGroups > 1 ? "s" : ""} off target</StatusPill>
        ) : goodGroups > 0 ? (
          <StatusPill variant="positive">All targets on track</StatusPill>
        ) : (
          <StatusPill variant="neutral">Enter monthly spending to get started</StatusPill>
        )}
      </div>

      <div className="p-5 flex flex-col gap-4">
        {/* Chart */}
        <ChartCard
          title="Spending Allocation"
          description={`${formatCurrencyCompact(totalAllocated)} allocated of ${formatCurrencyCompact(annualGross)} gross`}
          height={280}
        >
          {doughnutData ? (
            <DoughnutChart data={doughnutData} />
          ) : (
            <div className="flex items-center justify-center h-full text-[0.82rem] text-text-muted">
              Enter monthly amounts to see your allocation
            </div>
          )}
        </ChartCard>

        {/* Group cards */}
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
          {groupData.map(({ gid, group, groupCats, groupPct, totalAnn, status }) => {
            const target = targets[gid as GroupId];
            const pillVariant =
              status === "good"                         ? "positive" :
              status === "caution"                      ? "amber"    :
              status === "over" || status === "under"   ? "negative" : "neutral";

            return (
              <div key={gid} className="bg-surface border border-border rounded-lg overflow-hidden">
                <div className="px-4 pt-4 pb-3 border-b border-border-subtle">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <p className="text-[0.72rem] font-semibold uppercase tracking-[0.08em] text-text-muted">
                      {group.label}
                    </p>
                    {status && (
                      <StatusPill variant={pillVariant} size="sm">
                        {GROUP_STATUS_LABELS[status] ?? status}
                      </StatusPill>
                    )}
                  </div>
                  <p className="text-2xl font-bold font-mono tabular-nums text-text leading-none">
                    {formatPct(groupPct * 100)}
                  </p>
                  <p className="text-[0.7rem] text-text-muted mt-1 font-mono">
                    {formatCurrencyCompact(totalAnn)} · {target > 0 ? `target ${formatPct(target)}` : "no target set"}
                  </p>
                </div>

                <div className="divide-y divide-border-subtle">
                  {groupCats.map(({ cat, pct }) => (
                    <div key={cat.id} className="px-4 py-2 flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: cat.color }} />
                      <span className="flex-1 text-[0.75rem] text-text-secondary">{cat.label}</span>
                      <span className="font-mono text-[0.75rem] text-text tabular-nums">{formatPct(pct * 100)}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <p className="text-[0.68rem] text-text-muted px-1">
          <span style={{ color: "#34d399" }}>■</span> On Track &nbsp;
          <span style={{ color: "#f59e0b" }}>■</span> Caution &nbsp;
          <span style={{ color: "#f43f5e" }}>■</span> Over / Under
        </p>
      </div>
    </ToolLayout>
  );
}
