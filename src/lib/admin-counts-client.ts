"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import type { AdminCounts } from "@/lib/admin-alerts";

// Admin ke number (nav + tabs) — ek hi jagah se: jitne bhi component dekhein, poll ek hi chalta hai
// (20 second, sirf jab tab nazar mein ho; focus / tab wapas aane par foran). Kaam ke baad (jawab, approve, faisla)
// refreshAdminCounts() → number foran kam.

const POLL_MS = 20_000;

let counts: AdminCounts | null = null;
let inflight: Promise<void> | null = null;
let queued = false;
let subscribers = 0;
let timer: ReturnType<typeof setInterval> | null = null;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

export function refreshAdminCounts(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (inflight) {
    // Chalti request se pehle ka haal ho sakta hai — khatam hote hi ek dafa aur.
    queued = true;
    return inflight;
  }
  inflight = (async () => {
    try {
      const response = await fetch("/api/admin/nav-counts", { cache: "no-store" });
      if (response.ok) {
        counts = (await response.json()) as AdminCounts;
        emit();
      }
    } catch {
      // network — purane number rehne dein
    } finally {
      inflight = null;
      if (queued) {
        queued = false;
        void refreshAdminCounts();
      }
    }
  })();
  return inflight;
}

function onVisible() {
  if (document.visibilityState === "visible") void refreshAdminCounts();
}

function start() {
  void refreshAdminCounts();
  timer = setInterval(() => {
    if (document.visibilityState === "visible") void refreshAdminCounts();
  }, POLL_MS);
  window.addEventListener("focus", onVisible);
  document.addEventListener("visibilitychange", onVisible);
}

function stop() {
  if (timer) clearInterval(timer);
  timer = null;
  window.removeEventListener("focus", onVisible);
  document.removeEventListener("visibilitychange", onVisible);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useAdminCounts(enabled = true): AdminCounts | null {
  const value = useSyncExternalStore(
    subscribe,
    () => counts,
    () => null
  );
  useEffect(() => {
    if (!enabled) return;
    subscribers += 1;
    if (subscribers === 1) start();
    return () => {
      subscribers -= 1;
      if (subscribers === 0) stop();
    };
  }, [enabled]);
  return enabled ? value : null;
}

// Number badalne par (misal nayi payment aayi) khuli list chupke se taaza karne ke liye.
export function useCountChange(value: number | undefined, onChange: () => void) {
  const previous = useRef<number | undefined>(undefined);
  const callback = useRef(onChange);
  useEffect(() => {
    callback.current = onChange;
  }, [onChange]);
  useEffect(() => {
    if (value === undefined) return;
    const before = previous.current;
    previous.current = value;
    if (before !== undefined && before !== value) callback.current();
  }, [value]);
}
