"use client";

import type { SyncStatus } from "@/hooks/useScenarioSync";

interface SaveButtonProps {
  onClick: () => void;
  status: SyncStatus;
}

/** Explicit "Save" affordance for the auto-syncing tools (budget, coast-fire, debt-payoff). */
export function SaveButton({ onClick, status }: SaveButtonProps) {
  const saving = status === "saving";
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={saving}
      className="px-3 py-1 text-[0.72rem] font-semibold rounded-md bg-accent/15 border border-accent/30 text-accent-light hover:bg-accent/25 disabled:opacity-60 transition-colors"
    >
      {saving ? "Saving…" : status === "saved" ? "Saved ✓" : "Save"}
    </button>
  );
}
