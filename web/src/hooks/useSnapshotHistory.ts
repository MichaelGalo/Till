"use client";

import { useCallback, useEffect, useState } from "react";
import { scenariosApi } from "@/lib/api/scenarios";

const DEFAULT_NAME = "default";

function currentMonth(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export interface SnapshotHistory<T> {
  history: string[];
  saving: boolean;
  saveSnapshot: (payload: T, month?: string) => Promise<void>;
  loadSnapshot: (month: string) => Promise<T | null>;
}

/**
 * Point-in-time snapshots for a tool, layered on top of the existing
 * "default" live-save scenario (see useScenarioSync). A snapshot is named
 * "YYYY-MM" and is only ever created by explicit user action (never by
 * autosave), so it doesn't grow the history on every keystroke.
 */
export function useSnapshotHistory<T extends object>(toolSlug: string): SnapshotHistory<T> {
  const [history, setHistory] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const refresh = useCallback(async () => {
    const list = await scenariosApi.list<T>(toolSlug);
    const months = list.map((s) => s.name).filter((n) => n !== DEFAULT_NAME);
    setHistory(months.sort((a, b) => b.localeCompare(a)));
  }, [toolSlug]);

  useEffect(() => {
    refresh().catch(() => {});
  }, [refresh]);

  const saveSnapshot = useCallback(
    async (payload: T, month: string = currentMonth()) => {
      setSaving(true);
      try {
        await scenariosApi.upsert(toolSlug, { name: month, payload });
        await refresh();
      } finally {
        setSaving(false);
      }
    },
    [toolSlug, refresh]
  );

  const loadSnapshot = useCallback(
    async (month: string) => {
      const scenario = await scenariosApi.get<T>(toolSlug, month);
      return scenario ? scenario.payload : null;
    },
    [toolSlug]
  );

  return { history, saving, saveSnapshot, loadSnapshot };
}
