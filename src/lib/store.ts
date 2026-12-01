"use client";

/**
 * Store konfigurasi di sisi klien.
 *  - Mode normal : ambil settings terbaru lewat getApi() saat mount + polling 30 dtk.
 *  - Mode preview (?preview=1, dipakai iframe di Admin): settings datang lewat postMessage,
 *    sehingga perubahan admin terlihat langsung SEBELUM disimpan.
 */
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { DEFAULT_SETTINGS, mergeSettings, type Settings } from "@/lib/settings";
import type { Guest } from "@/lib/guest";
import { getApi } from "@/lib/api";
import { preloadLocalMedia } from "@/lib/local-media";

let _settings: Settings = DEFAULT_SETTINGS;
const _subs = new Set<() => void>();
function emit() {
  _subs.forEach((f) => f());
}

export function initSettings(next: Partial<Settings> | null | undefined) {
  const merged = mergeSettings(next ?? null);
  if (merged.updatedAt >= _settings.updatedAt || _settings.updatedAt === 0) {
    _settings = merged;
    emit();
  }
}

export function forceInitSettings(next: Partial<Settings> | null | undefined) {
  const merged = mergeSettings(next ?? null);
  // hindari render ulang sia-sia saat polling menghasilkan data yang sama
  if (merged.updatedAt !== 0 && merged.updatedAt === _settings.updatedAt && JSON.stringify(merged) === JSON.stringify(_settings)) return;
  _settings = merged;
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

export function getUrlParams(): URLSearchParams {
  if (typeof window === "undefined") return new URLSearchParams();
  // preview berbasis srcdoc membawa parameter lewat window.__II_QUERY__
  const injected = (window as unknown as { __II_QUERY__?: string }).__II_QUERY__;
  return new URLSearchParams(typeof injected === "string" ? injected : window.location.search);
}

export function isPreview(): boolean {
  return getUrlParams().get("preview") === "1";
}

/* ───────── visibilitas acara khusus preview ───────── */
type Vis = { showAkad: boolean; showResepsi: boolean };
let _previewVis: Vis | null = null;
function setPreviewVis(v: Vis | null) {
  _previewVis = v;
  emit();
}

/**
 * Settings terbaru. Mengembalikan `loaded` agar halaman bisa menahan render
 * sampai data pertama tiba (mencegah kilasan teks bawaan).
 */
export function useLiveSettings(hasInitial = false): boolean {
  const [loaded, setLoaded] = useState(hasInitial);

  const refresh = useCallback(async () => {
    try {
      const s = await getApi().getSettings();
      if (s) forceInitSettings(s);
    } catch {
      /* abaikan — pakai settings yang ada */
    }
  }, []);

  useEffect(() => {
    if (isPreview()) {
      const onMsg = async (e: MessageEvent) => {
        const d = e.data as { type?: string; settings?: Settings; vis?: Vis } | null;
        if (!d || typeof d !== "object") return;
        if (d.type === "ii:settings" && d.settings) {
          await preloadLocalMedia();
          forceInitSettings(d.settings);
          setLoaded(true);
        } else if (d.type === "ii:vis" && d.vis) {
          setPreviewVis(d.vis);
        }
      };
      window.addEventListener("message", onMsg);
      window.parent?.postMessage({ type: "ii:ready" }, "*");
      const fallback = window.setTimeout(() => setLoaded(true), 2500);
      return () => {
        window.removeEventListener("message", onMsg);
        window.clearTimeout(fallback);
      };
    }
    let alive = true;
    void (async () => {
      await refresh();
      if (alive) setLoaded(true);
    })();
    const id = window.setInterval(() => void refresh(), 30_000);
    return () => {
      alive = false;
      window.clearInterval(id);
    };
  }, [refresh]);

  return loaded;
}

export async function saveSettings(patch: Partial<Settings>, pin: string): Promise<boolean> {
  const next: Settings = { ..._settings, ...patch, updatedAt: Date.now() };
  _settings = next;
  emit();
  try {
    _settings = await getApi().putSettings(next, pin);
    emit();
    return true;
  } catch {
    return false;
  }
}

export function useGuestRecord(_gid: string | null, _to: string | null): Guest | null {
  return null;
}

export function useEventVisibility(guest: Guest | null): Vis {
  const cfg = useSettings();
  const pv = useSyncExternalStore(
    (cb) => {
      _subs.add(cb);
      return () => _subs.delete(cb);
    },
    () => _previewVis,
    () => null,
  );
  return useMemo(() => {
    let v: Vis;
    if (guest) {
      v = { showAkad: guest.showAkad, showResepsi: guest.showResepsi };
    } else if (pv && isPreview()) {
      v = pv;
    } else {
      const p = getUrlParams();
      const ea = p.get("ea");
      const er = p.get("er");
      v = {
        showAkad: ea !== null ? ea !== "0" : cfg.globalShowAkad,
        showResepsi: er !== null ? er !== "0" : cfg.globalShowResepsi,
      };
    }
    // minimal satu acara harus tampil
    return !v.showAkad && !v.showResepsi ? { showAkad: true, showResepsi: true } : v;
  }, [guest, pv, cfg.globalShowAkad, cfg.globalShowResepsi]);
}

export function useGuestName(_guest: Guest | null, fallback: string): string {
  return fallback || "";
}
