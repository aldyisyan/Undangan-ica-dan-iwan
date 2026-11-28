"use client";

/**
 * Store konfigurasi + tamu di sisi klien (useSyncExternalStore).
 * Diisi dari server saat hydration lewat initSettings(), lalu diperbarui
 * oleh tab admin dan polling cloud.
 */
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { DEFAULT_SETTINGS, mergeSettings, type Settings } from "@/lib/settings";
import type { Guest } from "@/lib/guest";

/* ───────── settings ───────── */

let _settings: Settings = DEFAULT_SETTINGS;
const _subs = new Set<() => void>();

function emit() {
  _subs.forEach((f) => f());
}

export function initSettings(next: Partial<Settings> | null | undefined) {
  _settings = mergeSettings(next ?? null);
  emit();
}

export function getSettings(): Settings {
  return _settings;
}

export function useSettings(): Settings {
  return useSyncExternalStore(
    (cb) => {
      _subs.add(cb);
      return () => _subs.delete(cb);
    },
    () => _settings,
    () => _settings,
  );
}

/** Simpan perubahan config (optimistik) + POST ke server. */
export async function saveSettings(patch: Partial<Settings>): Promise<boolean> {
  const next: Settings = { ..._settings, ...patch, updatedAt: Date.now() };
  _settings = next;
  emit();
  try {
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { settings?: Settings };
    if (data.settings) {
      _settings = data.settings;
      emit();
    }
    return true;
  } catch {
    return false;
  }
}

/* ───────── tamu dari URL ───────── */

export function getUrlParams(): URLSearchParams {
  if (typeof window === "undefined") return new URLSearchParams();
  return new URLSearchParams(window.location.search);
}

export function readGuestQuery(): { gid: string | null; to: string | null } {
  const p = getUrlParams();
  return {
    gid: p.get("gid")?.trim() || null,
    to: p.get("to")?.trim() || null,
  };
}

/** Ambil catatan tamu dari server berdasarkan ?gid= (fallback ?to=). */
export function useGuestRecord(gid: string | null, to: string | null): Guest | null {
  const [guest, setGuest] = useState<Guest | null>(null);

  const fetchGuest = useCallback(async () => {
    if (!gid && !to) {
      setGuest(null);
      return;
    }
    try {
      const params = new URLSearchParams();
      if (gid) params.set("gid", gid);
      if (to) params.set("to", to);
      const res = await fetch(`/api/guest?${params.toString()}`, { cache: "no-store" });
      const data = (await res.json()) as { guest?: Guest | null };
      setGuest(data.guest ?? null);
    } catch {
      setGuest(null);
    }
  }, [gid, to]);

  useEffect(() => {
    void fetchGuest();
    const onFocus = () => void fetchGuest();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [fetchGuest]);

  return guest;
}

/**
 * Visibilitas acara per tamu — prioritas:
 *  1. override tamu (gid),  2. param URL ea/er,  3. setting global admin.
 */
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

/** Nama tamu: catatan server (gid) → param ?to= → default. */
export function useGuestName(guest: Guest | null, fallback: string): string {
  return guest?.name || fallback || "";
}
