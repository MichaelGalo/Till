"use client";

import { useMemo } from "react";
import { ToolLayout, SideSection, FieldRow } from "@/components/shell/ToolLayout";
import { CurrencyInput } from "@/components/ui/CurrencyInput";
import { SliderInput } from "@/components/ui/SliderInput";
import { ChartCard } from "@/components/ui/ChartCard";
import { StatCard } from "@/components/ui/StatCard";
import { StatusPill } from "@/components/ui/StatusPill";
import { SegmentedToggle } from "@/components/ui/SegmentedToggle";
import { LineChart } from "@/components/charts/LineChart";
import { useCoastFireStore, type CoastFireState } from "@/stores/coastFireStore";
import {
  toRealRate, coastNumber, buildChartData,
} from "@/lib/finance/coastFire";
import type { CoastFireState as LibState } from "@/lib/finance/coastFire";
import { formatCurrency, formatCurrencyCompact, formatPct } from "@/lib/format";
import { hexToRgba } from "@/lib/utils";
import { SaveButton } from "@/components/ui/SaveButton";
import { SnapshotControls } from "@/components/ui/SnapshotControls";
import { useScenarioSync, SYNC_LABEL, SYNC_COLOR } from "@/hooks/useScenarioSync";
import { useSnapshotHistory } from "@/hooks/useSnapshotHistory";

const SLOT_COLORS = ["#f59e0b", "#f43f5e", "#a78bfa"];

export default function CoastFirePage() {
  const s = useCoastFireStore();

  // Scenario sync — payload is all raw store inputs
  const payload: CoastFireState = {
    currentAge: s.currentAge, currentPortfolio: s.currentPortfolio,
    monthlyContrib: s.monthlyContrib, nominalRate: s.nominalRate,
    inflationRate: s.inflationRate, swr: s.swr, goalMode: s.goalMode,
    annualExpenses: s.annualExpenses, retirementTarget: s.retirementTarget,
    retAge1: s.retAge1, retAge2: s.retAge2, retAge3: s.retAge3,
  };
  const { status: syncStatus, saveNow } = useScenarioSync("coast-fire", payload, s.loadAll);
  const {
    history: snapshotHistory, saving: snapshotSaving, saveSnapshot, loadSnapshot,
  } = useSnapshotHistory<CoastFireState>("coast-fire");

  // Build the state object the lib functions expect
  const state = useMemo<LibState>(() => {
    const nominalRate  = s.nominalRate / 100;
    const inflationRate = s.inflationRate / 100;
    const swr          = s.swr / 100;
    const rr           = toRealRate(nominalRate, inflationRate);
    const retirementTarget = s.goalMode === "target"
      ? s.retirementTarget
      : swr > 0 ? s.annualExpenses / swr : 0;

    const ages = [s.retAge1, s.retAge2, s.retAge3];
    const ageSlots = ages
      .map((age, i) => ({ age, color: SLOT_COLORS[i] }))
      .filter((slot) => !isNaN(slot.age) && slot.age > s.currentAge && slot.age <= 80);

    return {
      currentAge: s.currentAge,
      currentPortfolio: s.currentPortfolio,
      monthlyContrib: s.monthlyContrib,
      nominalRate,
      inflationRate,
      swr,
      goalMode: s.goalMode,
      retirementTarget,
      rr,
      ageSlots,
    };
  }, [s]);

  const { ages, portfolioData, coastDatasets } = useMemo(
    () => buildChartData(state),
    [state]
  );

  // Per-slot status
  const slotStatuses = useMemo(
    () =>
      state.ageSlots.map(({ age: retAge }) => {
        const needed   = coastNumber(state.retirementTarget, state.rr, retAge - state.currentAge);
        const achieved = state.currentPortfolio >= needed;
        const gap      = needed - state.currentPortfolio;
        const cd       = coastDatasets.find((d) => d.retAge === retAge);
        const projIdx  = ages.indexOf(retAge);
        const projValue = projIdx >= 0 ? portfolioData[projIdx] : portfolioData[portfolioData.length - 1];
        return { retAge, needed, achieved, gap, crossAge: cd?.crossAge ?? null, projValue };
      }),
    [state, coastDatasets, ages, portfolioData]
  );

  const achievedCount = slotStatuses.filter((s) => s.achieved).length;
  const totalSlots    = slotStatuses.length;

  // Chart datasets
  const crossAgeSet = new Set(coastDatasets.map((d) => d.crossAge).filter(Boolean) as number[]);
  const pointRadii  = ages.map((age) => (crossAgeSet.has(age) ? 8 : 0));

  const chartData = useMemo(() => ({
    labels: ages.map(String),
    datasets: [
      {
        label: "Your Portfolio (with contributions)",
        data: portfolioData,
        borderColor: "#34d399",
        backgroundColor: hexToRgba("#34d399", 0.07),
        fill: true,
        tension: 0.35,
        pointRadius: pointRadii,
        pointHoverRadius: ages.map((a) => (crossAgeSet.has(a) ? 10 : 5)),
        pointBackgroundColor: "#34d399",
        pointBorderColor: ages.map((a) => (crossAgeSet.has(a) ? "#09090f" : "transparent")),
        pointBorderWidth: 2,
        borderWidth: 2.5,
        order: 0,
      },
      ...coastDatasets.map(({ retAge, data, color }) => ({
        label: `Coast threshold → retire ${retAge}`,
        data,
        borderColor: color,
        backgroundColor: "transparent",
        fill: false,
        tension: 0.2,
        pointRadius: 0,
        pointHoverRadius: 4,
        borderWidth: 1.5,
        borderDash: [5, 4],
        spanGaps: false,
        order: 1,
      })),
      ...coastDatasets
        .filter((d) => d.crossAge !== null)
        .map(({ retAge, postCoastData, color }) => ({
          label: `Compound growth only → ${retAge}`,
          data: postCoastData,
          borderColor: color,
          backgroundColor: "transparent",
          fill: false,
          tension: 0.2,
          pointRadius: 0,
          pointHoverRadius: 4,
          borderWidth: 2.5,
          borderDash: [],
          spanGaps: false,
          order: 0,
        })),
    ],
  }), [ages, portfolioData, coastDatasets, pointRadii, crossAgeSet]);

  const chartOptions = useMemo(() => ({
    interaction: { mode: "index" as const, intersect: false },
    scales: {
      x: {
        title: { display: true, text: "Age", color: "#444b60", font: { size: 11 } },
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
          title: (items: any[]) => `Age ${items[0].label}`,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          label: (ctx: any) => {
            if (ctx.parsed.y === null || ctx.parsed.y === undefined) return undefined;
            return ` ${ctx.dataset.label ?? ""}: ${formatCurrency(ctx.parsed.y)}`;
          },
        },
      },
    },
  }), []);

  // Banner
  let bannerText = "Enter a retirement age to see your Coast FIRE status";
  let bannerVariant: "positive" | "accent" | "negative" | "neutral" = "neutral";
  if (totalSlots > 0) {
    if (achievedCount === totalSlots) { bannerText = "Fully Coasted — compound interest takes it from here"; bannerVariant = "positive"; }
    else if (achievedCount > 0)       { bannerText = `${achievedCount} of ${totalSlots} ages coasted`; bannerVariant = "accent"; }
    else                               { bannerText = "Building to Coast"; bannerVariant = "negative"; }
  }

  const sidebar = (
    <>
      <SideSection label="Your Profile">
        <FieldRow label="Current Age">
          <input
            type="number" min={18} max={75} value={s.currentAge}
            onChange={(e) => s.set({ currentAge: parseInt(e.target.value) || 30 })}
            className="w-full px-2.5 py-1.5 bg-surface-raised border border-border rounded-md text-text text-[0.88rem] font-mono outline-none focus:border-accent focus:shadow-[0_0_0_2px_var(--accent-dim)]"
          />
        </FieldRow>
        <FieldRow label="Current Portfolio">
          <CurrencyInput value={s.currentPortfolio} onChange={(v) => s.set({ currentPortfolio: v })} />
        </FieldRow>
        <FieldRow label="Monthly Contribution">
          <CurrencyInput value={s.monthlyContrib} onChange={(v) => s.set({ monthlyContrib: v })} />
        </FieldRow>
      </SideSection>

      <SideSection label="Market Assumptions">
        <div className="space-y-4">
          <SliderInput label="Nominal Return" value={s.nominalRate} min={1} max={15} step={0.5}
            onChange={(v) => s.set({ nominalRate: v })}
            format={(v) => formatPct(v)} showBounds />
          <SliderInput label="Inflation Rate" value={s.inflationRate} min={0} max={8} step={0.5}
            onChange={(v) => s.set({ inflationRate: v })}
            format={(v) => formatPct(v)} showBounds />
          <SliderInput label="Safe Withdrawal Rate" value={s.swr} min={2} max={6} step={0.25}
            onChange={(v) => s.set({ swr: v })}
            format={(v) => formatPct(v)} showBounds />
        </div>
        <p className="mt-3 text-[0.68rem] text-text-muted">
          Real rate: {formatPct(toRealRate(s.nominalRate / 100, s.inflationRate / 100) * 100)}
        </p>
      </SideSection>

      <SideSection label="Retirement Goal">
        <div className="mb-3">
          <SegmentedToggle
            options={[{ value: "expenses", label: "Annual Expenses" }, { value: "target", label: "Target Portfolio" }]}
            value={s.goalMode}
            onChange={(v) => s.set({ goalMode: v })}
          />
        </div>
        {s.goalMode === "expenses" ? (
          <>
            <FieldRow label="Annual Expenses (today's $)">
              <CurrencyInput value={s.annualExpenses} onChange={(v) => s.set({ annualExpenses: v })} />
            </FieldRow>
            <p className="text-[0.68rem] text-text-muted mt-1">
              Target: {formatCurrencyCompact(state.retirementTarget)} at {formatPct(s.swr)} SWR
            </p>
          </>
        ) : (
          <FieldRow label="Target Portfolio">
            <CurrencyInput value={s.retirementTarget} onChange={(v) => s.set({ retirementTarget: v })} />
          </FieldRow>
        )}
      </SideSection>

      <SideSection label="Retirement Ages" last>
        <div className="space-y-2">
          {([s.retAge1, s.retAge2, s.retAge3] as const).map((age, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full shrink-0" style={{ background: SLOT_COLORS[i] }} />
              <input
                type="number" min={s.currentAge + 1} max={80} value={age}
                onChange={(e) => s.set({ [`retAge${i + 1}` as "retAge1" | "retAge2" | "retAge3"]: parseInt(e.target.value) || (55 + i * 5) })}
                className="flex-1 px-2.5 py-1.5 bg-surface-raised border border-border rounded-md text-text text-[0.88rem] font-mono outline-none focus:border-accent focus:shadow-[0_0_0_2px_var(--accent-dim)]"
              />
            </div>
          ))}
        </div>
      </SideSection>
    </>
  );

  return (
    <ToolLayout sidebar={sidebar}>
      {/* Banner */}
      <div className="flex items-center justify-between gap-4 px-6 py-3.5 border-b border-border bg-surface-raised/40">
        <div className="flex items-center gap-3">
          <p className="text-[0.85rem] text-text-secondary">Coast FIRE</p>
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
              if (snap) s.loadAll(snap);
            }}
          />
        </div>
        <StatusPill variant={bannerVariant}>{bannerText}</StatusPill>
      </div>

      <div className="p-5 flex flex-col gap-4">
        {/* Chart */}
        <ChartCard title="Portfolio Projection" description="Nominal future dollars · cross the threshold line to coast" height={300}>
          <LineChart data={chartData} options={chartOptions} />
        </ChartCard>

        {/* Status cards */}
        {slotStatuses.length === 0 ? (
          <p className="text-text-muted text-sm px-1">Enter a retirement age above to see your Coast FIRE status.</p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {slotStatuses.map(({ retAge, needed, achieved, gap, crossAge, projValue }, i) => (
              <StatCard
                key={retAge}
                label={`Retire at ${retAge}`}
                value={achieved ? "Coasted ✓" : crossAge ? `Coast at ${crossAge}` : "—"}
                subValue={achieved
                  ? `Surplus: ${formatCurrencyCompact(Math.abs(gap))}`
                  : `Gap: ${formatCurrencyCompact(gap)}`}
                accent={SLOT_COLORS[i]}
                status={<StatusPill variant={achieved ? "positive" : "neutral"} size="sm">{achieved ? "✓" : "Building"}</StatusPill>}
              >
                <div className="space-y-1 pt-2 border-t border-border-subtle">
                  <div className="flex justify-between text-[0.72rem]">
                    <span className="text-text-muted">Coast Number</span>
                    <span className="font-mono text-text">{formatCurrencyCompact(needed)}</span>
                  </div>
                  <div className="flex justify-between text-[0.72rem]">
                    <span className="text-text-muted">Projected at {retAge}</span>
                    <span className="font-mono text-text-secondary">{formatCurrencyCompact(projValue)}</span>
                  </div>
                  {!achieved && crossAge && (
                    <div className="flex justify-between text-[0.72rem]">
                      <span className="text-text-muted">No contrib needed after</span>
                      <span className="font-mono text-accent-light">age {crossAge}</span>
                    </div>
                  )}
                </div>
              </StatCard>
            ))}
          </div>
        )}
      </div>
    </ToolLayout>
  );
}
