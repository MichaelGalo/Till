"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { scenariosApi } from "@/lib/api/scenarios";

export type SyncStatus = "idle" | "loading" | "saving" | "saved" | "error";

export interface ScenarioSync {
  status: SyncStatus;
  /** Force an immediate save, bypassing the debounce (for an explicit Save button). */
  saveNow: () => Promise<void>;
}

/**
 * Loads the "default" scenario for a tool on mount, then auto-saves
 * the current payload whenever it changes (debounced).
 *
 * - Returns the current sync status plus a `saveNow` for explicit saves.
 * - Uses JSON.stringify to detect real payload changes (avoids saves on re-render).
 * - Skips the first save cycle after loading to avoid round-tripping data just fetched.
 */
export function useScenarioSync<T extends object>(
  toolSlug: string,
  payload: T,
  onLoad: (p: T) => void,
  debounceMs = 800
): ScenarioSync {
  const [status, setStatus] = useState<SyncStatus>("idle");
  const isReadyRef   = useRef(false);
  const lastSavedRef = useRef<string | null>(null);
  // Keep the latest payload in a ref so `saveNow` stays stable across renders.
  const payloadRef   = useRef(payload);
  payloadRef.current = payload;

  // Load on mount
  useEffect(() => {
    let cancelled = false;
    setStatus("loading");

    scenariosApi
      .get<T>(toolSlug, "default")
      .then((scenario) => {
        if (cancelled) return;
        if (scenario) {
          onLoad(scenario.payload);
          lastSavedRef.current = JSON.stringify(scenario.payload);
        }
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      })
      .finally(() => {
        if (!cancelled) {
          isReadyRef.current = true;
          setStatus("idle");
        }
      });

    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Debounced auto-save when payload changes
  const payloadStr = JSON.stringify(payload);

  useEffect(() => {
    if (!isReadyRef.current) return;
    if (payloadStr === lastSavedRef.current) return;

    const timer = setTimeout(async () => {
      setStatus("saving");
      try {
        await scenariosApi.upsert(toolSlug, {
          name: "default",
          payload: JSON.parse(payloadStr) as T,
        });
        lastSavedRef.current = payloadStr;
        setStatus("saved");
        setTimeout(() => setStatus("idle"), 2000);
      } catch {
        setStatus("error");
      }
    }, debounceMs);

    return () => clearTimeout(timer);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payloadStr]);

  const saveNow = useCallback(async () => {
    const str = JSON.stringify(payloadRef.current);
    setStatus("saving");
    try {
      await scenariosApi.upsert(toolSlug, { name: "default", payload: JSON.parse(str) as T });
      lastSavedRef.current = str;
      setStatus("saved");
      setTimeout(() => setStatus("idle"), 2000);
    } catch {
      setStatus("error");
    }
  }, [toolSlug]);

  return { status, saveNow };
}

export const SYNC_LABEL: Record<SyncStatus, string> = {
  idle:    "",
  loading: "Loading…",
  saving:  "Saving…",
  saved:   "Saved ✓",
  error:   "API unavailable",
};

export const SYNC_COLOR: Record<SyncStatus, string> = {
  idle:    "transparent",
  loading: "#7a839a",
  saving:  "#7a839a",
  saved:   "#34d399",
  error:   "#f43f5e",
};
