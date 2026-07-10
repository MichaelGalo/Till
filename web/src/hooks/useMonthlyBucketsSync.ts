"use client";

import { useEffect, useRef, useState } from "react";
import { scenariosApi } from "@/lib/api/scenarios";
import { useMonthlyBucketsStore } from "@/stores/monthlyBucketsStore";
import type { MonthPayload, TemplatePayload } from "@/lib/finance/monthlyBuckets";
import type { SyncStatus } from "@/hooks/useScenarioSync";

const SLUG = "monthly-buckets";
const TEMPLATE_NAME = "template";

/**
 * Syncs the Monthly Buckets store with the generic scenarios API.
 *
 * Unlike `useScenarioSync` (which is hardcoded to a single "default" scenario),
 * this manages one "template" scenario plus one scenario per month (named
 * "YYYY-MM"). On mount it hydrates the template and the selected month; it then
 * debounce-saves the template and the current month independently as they change.
 */
export function useMonthlyBucketsSync(): SyncStatus {
  const template     = useMonthlyBucketsStore((s) => s.template);
  const currentMonth = useMonthlyBucketsStore((s) => s.currentMonth);
  const monthsCache  = useMonthlyBucketsStore((s) => s.monthsCache);

  const currentPayload = monthsCache[currentMonth] as MonthPayload | undefined;

  const [status, setStatus] = useState<SyncStatus>("idle");
  const readyRef        = useRef(false);
  const lastTemplateRef = useRef<string | null>(null);
  const lastMonthRef    = useRef<Record<string, string>>({});
  const fetchedRef      = useRef<Set<string>>(new Set());

  // ---- Load on mount ------------------------------------------------------
  useEffect(() => {
    let cancelled = false;
    setStatus("loading");

    (async () => {
      try {
        const list = await scenariosApi.list<Record<string, unknown>>(SLUG);
        if (cancelled) return;
        const store = useMonthlyBucketsStore.getState();

        // Template: load from server, or seed the server with what we have.
        const tpl = list.find((s) => s.name === TEMPLATE_NAME);
        if (tpl) {
          store.loadTemplate(tpl.payload as unknown as TemplatePayload);
          lastTemplateRef.current = JSON.stringify(tpl.payload);
        } else {
          const current = useMonthlyBucketsStore.getState().template;
          await scenariosApi.upsert(SLUG, { name: TEMPLATE_NAME, payload: current });
          lastTemplateRef.current = JSON.stringify(current);
        }

        // Month list from the server (everything that isn't the template).
        const serverMonths = list.map((s) => s.name).filter((n) => n !== TEMPLATE_NAME);
        store.setMonthList(serverMonths);

        // Decide which month to show: keep the persisted selection if it exists
        // on the server or locally; otherwise fall back to the latest server month.
        const after = useMonthlyBucketsStore.getState();
        let target = after.currentMonth;
        const inServer = serverMonths.includes(target);
        const inCache = Boolean(after.monthsCache[target]);
        if (!inServer && !inCache && serverMonths.length > 0) {
          target = [...serverMonths].sort((a, b) => b.localeCompare(a))[0];
        }

        // Hydrate the target month's payload.
        const found = list.find((s) => s.name === target);
        if (found) {
          store.putMonth(target, found.payload as unknown as MonthPayload);
          lastMonthRef.current[target] = JSON.stringify(found.payload);
        }
        fetchedRef.current.add(target);
        store.selectMonth(target);

        // Nothing anywhere for this month → create it fresh from the template.
        if (!useMonthlyBucketsStore.getState().monthsCache[target]) {
          useMonthlyBucketsStore.getState().startNewMonth(target);
        }
      } catch {
        if (!cancelled) setStatus("error");
      } finally {
        if (!cancelled) {
          readyRef.current = true;
          setStatus("idle");
        }
      }
    })();

    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---- Fetch a month's payload when switching to it -----------------------
  useEffect(() => {
    if (!readyRef.current) return;
    const store = useMonthlyBucketsStore.getState();
    if (store.monthsCache[currentMonth]) return;   // already loaded/created
    if (fetchedRef.current.has(currentMonth)) return;

    let cancelled = false;
    fetchedRef.current.add(currentMonth);
    setStatus("loading");

    (async () => {
      try {
        const sc = await scenariosApi.get<MonthPayload>(SLUG, currentMonth);
        if (cancelled) return;
        if (sc) {
          useMonthlyBucketsStore.getState().putMonth(currentMonth, sc.payload);
          lastMonthRef.current[currentMonth] = JSON.stringify(sc.payload);
        } else {
          useMonthlyBucketsStore.getState().startNewMonth(currentMonth);
        }
        setStatus("idle");
      } catch {
        if (!cancelled) setStatus("error");
      }
    })();

    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentMonth]);

  // ---- Debounced save: template ------------------------------------------
  const templateStr = JSON.stringify(template);
  useEffect(() => {
    if (!readyRef.current) return;
    if (templateStr === lastTemplateRef.current) return;

    const timer = setTimeout(async () => {
      setStatus("saving");
      try {
        await scenariosApi.upsert(SLUG, { name: TEMPLATE_NAME, payload: JSON.parse(templateStr) });
        lastTemplateRef.current = templateStr;
        setStatus("saved");
        setTimeout(() => setStatus("idle"), 2000);
      } catch {
        setStatus("error");
      }
    }, 800);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [templateStr]);

  // ---- Debounced save: current month -------------------------------------
  const monthStr = currentPayload ? JSON.stringify(currentPayload) : null;
  useEffect(() => {
    if (!readyRef.current) return;
    if (monthStr === null) return;
    if (monthStr === lastMonthRef.current[currentMonth]) return;

    const timer = setTimeout(async () => {
      setStatus("saving");
      try {
        await scenariosApi.upsert(SLUG, { name: currentMonth, payload: JSON.parse(monthStr) });
        lastMonthRef.current[currentMonth] = monthStr;
        setStatus("saved");
        setTimeout(() => setStatus("idle"), 2000);
      } catch {
        setStatus("error");
      }
    }, 800);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [monthStr, currentMonth]);

  return status;
}
