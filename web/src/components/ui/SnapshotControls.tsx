"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/Modal";

interface SnapshotControlsProps {
  history: string[];
  saving: boolean;
  onSave: () => void;
  onRestore: (month: string) => void;
}

/** "Save Snapshot" + history dropdown, shared by Budget, Coast FIRE, and Debt Payoff. */
export function SnapshotControls({ history, saving, onSave, onRestore }: SnapshotControlsProps) {
  const [pending, setPending] = useState<string | null>(null);

  return (
    <>
      <button
        type="button"
        onClick={onSave}
        disabled={saving}
        className="px-3 py-1 text-[0.72rem] font-semibold rounded-md border border-border bg-surface-raised text-text-secondary hover:text-text hover:border-text-muted disabled:opacity-60 transition-colors"
      >
        {saving ? "Saving…" : "Save Snapshot"}
      </button>

      {history.length > 0 && (
        <select
          value=""
          onChange={(e) => e.target.value && setPending(e.target.value)}
          className="px-2 py-1 text-[0.72rem] bg-surface-raised border border-border rounded-md text-text-secondary outline-none focus:border-accent"
        >
          <option value="">Restore snapshot…</option>
          {history.map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>
      )}

      <Modal open={pending !== null} onClose={() => setPending(null)} title="Restore snapshot?">
        <p className="text-[0.85rem] text-text-secondary mb-4">
          This replaces your current working state with the snapshot from{" "}
          <span className="font-mono text-text">{pending}</span>. This can&apos;t be undone.
        </p>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setPending(null)}
            className="px-3 py-1.5 text-[0.78rem] font-medium rounded-md border border-border text-text-secondary hover:text-text transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              if (pending) onRestore(pending);
              setPending(null);
            }}
            className="px-3 py-1.5 text-[0.78rem] font-semibold rounded-md bg-accent/15 border border-accent/30 text-accent-light hover:bg-accent/25 transition-colors"
          >
            Restore
          </button>
        </div>
      </Modal>
    </>
  );
}
