"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { DEFAULT_SETTINGS, mergeSettings, type Settings } from "@/lib/settings";
import type { Guest } from "@/lib/guest";

let _settings: Settings = DEFAULT_SETTINGS;
const _subs = new Set<() => void>();
function emit() { _subs.forEach((f) => f()); }

export function initSettings(next: Partial<Settings> | null | undefined) {
  _settings = mergeSettings(next ?? null);
  emit();
}

export function getSettings(): Settings { return _settings; }

export function useSettings(): Settings {
  return useSyncExternalStore(
    (cb) => { _subs.add(cb); return () => _subs.delete(cb); },
    () => _settings,
    () => _settings,
  );
}

export async function saveSettings(patch: Partial<Settings>): Promise<boolean> {
  const next = mergeSettings({ ..._settings, ...patch, updatedAt: Date.now() });
  _settings = next;
  emit();
  try {
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(patch),
    });
    const data = (await res.json()) as { settings?: Settings };
    if (data.settings) { _settings = data.settings; emit(); }
    return res.ok;
  } catch {
    return false;
  }
}

export function getUrlParams(): URLSearchParams {
  if (typeof window === "undefined") return new URLSearchParams();
  return new URLSearchParams(window.location.search);
}

export function useGuestRecord(gid: string | null, to: string | null): Guest | null {
  return null; // tamu lookup tidak lagi perlu database
}

export function useEventVisibility(guest: Guest | null): { showAkad: boolean; showResepsi: boolean } {
  const cfg = useSettings();
  return useMemo(() => {
    const p = getUrlParams();
    const ea = p.get("ea");
    const er = p.get("er");
    return {
      showAkad: ea !== null ? ea !== "0" : cfg.globalShowAkad,
      showResepsi: er !== null ? er !== "0" : cfg.globalShowResepsi,
    };
  }, [cfg.globalShowAkad, cfg.globalShowResepsi]);
}

export function useGuestName(guest: Guest | null, fallback: string): string {
  return fallback || "";
}
