"use client";

/**
 * Store konfigurasi di sisi klien.
 *
 * PERBAIKAN utama:
 *  - Saat mount, fetch settings terbaru dari Supabase (/api/settings) secara
 *    client-side — tidak bergantung pada SSR yang mungkin ter-cache oleh Vercel CDN.
 *  - Jika settings di Supabase lebih baru (updatedAt lebih tinggi), langsung ganti.
 *  - Ini memastikan gambar/foto yang baru diupload admin langsung terlihat
 *    tanpa perlu redeploy atau clear cache Vercel.
 */
import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import { DEFAULT_SETTINGS, mergeSettings, type Settings } from "@/lib/settings";
import type { Guest } from "@/lib/guest";

let _settings: Settings = DEFAULT_SETTINGS;
const _subs = new Set<() => void>();
function emit() { _subs.forEach((f) => f()); }

export function initSettings(next: Partial<Settings> | null | undefined) {
  const merged = mergeSettings(next ?? null);
  // Hanya update jika lebih baru atau sama sekali belum ada data
  if (merged.updatedAt >= _settings.updatedAt || _settings.updatedAt === 0) {
    _settings = merged;
    emit();
  }
}

export function forceInitSettings(next: Partial<Settings> | null | undefined) {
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

/**
 * Hook yang otomatis re-fetch settings dari Supabase saat komponen mount.
 * Dipasang di root undangan agar gambar baru langsung terlihat.
 */
export function useLiveSettings() {
  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/settings", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { settings?: Settings };
      if (data.settings) {
        // Selalu pakai versi dari Supabase karena ini yang paling fresh
        forceInitSettings(data.settings);
      }
    } catch {
      /* abaikan — pakai settings SSR */
    }
  }, []);

  useEffect(() => {
    void refresh();
    // Polling setiap 30 detik agar gambar baru langsung muncul tanpa reload
    const id = window.setInterval(() => void refresh(), 30_000);
    return () => window.clearInterval(id);
  }, [refresh]);
}

export async function saveSettings(patch: Partial<Settings>): Promise<boolean> {
  const next: Settings = { ..._settings, ...patch, updatedAt: Date.now() };
  _settings = next;
  emit();
  try {
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(next),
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

export function useGuestRecord(_gid: string | null, _to: string | null): Guest | null {
  return null;
}

export function useEventVisibility(guest: Guest | null): { showAkad: boolean; showResepsi: boolean } {
  const cfg = useSettings();
  return useMemo(() => {
    const p = getUrlParams();
    const ea = p.get("ea");
    const er = p.get("er");
    if (guest) return { showAkad: guest.showAkad, showResepsi: guest.showResepsi };
    return {
      showAkad: ea !== null ? ea !== "0" : cfg.globalShowAkad,
      showResepsi: er !== null ? er !== "0" : cfg.globalShowResepsi,
    };
  }, [guest, cfg.globalShowAkad, cfg.globalShowResepsi]);
}

export function useGuestName(_guest: Guest | null, fallback: string): string {
  return fallback || "";
}
