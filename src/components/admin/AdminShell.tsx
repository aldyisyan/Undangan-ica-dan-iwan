"use client";

import { useCallback, useEffect, useState } from "react";
import { getSettings, saveSettings, useSettings } from "@/lib/store";
import { Btn, EmptyState, Field, Panel, Pill, TabHeading, TabIcon, TextArea, TextInput, Toast, Toggle, ToggleRow } from "./ui";
import type { Settings } from "@/lib/settings";

const KEY = "ica-iwan-admin-pin";

type TabId = "stats" | "settings" | "sections" | "dress" | "gifts" | "guests" | "wishes" | "cloud" | "danger";

const NAV: { group: string; items: { id: TabId; label: string; icon: string }[] }[] = [
  { group: "Ringkasan", items: [{ id: "stats", label: "Statistik", icon: "stats" }] },
  {
    group: "Isi Undangan",
    items: [
      { id: "settings", label: "Pengaturan Acara", icon: "settings" },
      { id: "sections", label: "Tampilan Section", icon: "sections" },
      { id: "dress", label: "Dress Code", icon: "dress" },
      { id: "gifts", label: "Amplop Digital", icon: "gifts" },
    ],
  },
  {
    group: "Tamu",
    items: [
      { id: "guests", label: "Daftar Tamu", icon: "guests" },
      { id: "wishes", label: "Ucapan & RSVP", icon: "wishes" },
    ],
  },
  {
    group: "Sistem",
    items: [
      { id: "cloud", label: "Cloud Sync", icon: "cloud" },
      { id: "danger", label: "Zona Berbahaya", icon: "danger" },
    ],
  },
];

export const PIN_KEY = KEY;

export function useAdminHeaders() {
  const [pin, setPin] = useState("");
  useEffect(() => {
    const saved = typeof sessionStorage !== "undefined" ? sessionStorage.getItem(KEY) : null;
    if (saved) setPin(saved);
  }, []);
  const savePin = useCallback((p: string) => {
    setPin(p);
    try {
      sessionStorage.setItem(KEY, p);
    } catch {
      /* ignore */
    }
  }, []);
  const headers = useCallback(
    (extra: Record<string, string> = {}) => ({ "content-type": "application/json", "x-admin-pin": pin, ...extra }),
    [pin],
  );
  return { pin, savePin, headers };
}

/* ═══════════ LOGIN ═══════════ */

export function AdminLogin({ pin, onSave }: { pin: string; onSave: (p: string) => void }) {
  const [val, setVal] = useState(pin);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      const res = await fetch("/api/settings");
      const data = (await res.json()) as { settings?: Settings };
      const expected = data.settings?.adminPin || "140626";
      if (val === expected) {
        onSave(val);
      } else {
        setErr("PIN salah. Coba lagi.");
      }
    } catch {
      setErr("Gagal memeriksa PIN.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-paper px-6">
      <form onSubmit={submit} className="w-full max-w-sm border border-ink/15 bg-[#fffdf8] p-8 text-center shadow-lg">
        <p className="font-note text-xs uppercase tracking-[0.3em] text-navy/70">Admin Panel</p>
        <h1 className="mt-1 font-hand text-4xl">Undangan Digital</h1>
        <label htmlFor="pin" className="mt-6 block text-left text-sm text-ink/70">
          Masukkan PIN Admin
        </label>
        <input
          id="pin"
          type="password"
          inputMode="numeric"
          value={val}
          onChange={(e) => setVal(e.target.value)}
          className="input mt-1 text-center tracking-[0.4em]"
          autoFocus
        />
        {err && <p className="mt-3 text-sm text-terra">{err}</p>}
        <Btn type="submit" tone="solid" disabled={busy} className="mt-5 w-full justify-center">
          {busy ? "Memeriksa…" : "Masuk"}
        </Btn>
        <a href="/" className="mt-4 inline-block text-xs uppercase tracking-widest text-ink/45 hover:text-terra">
          ← Lihat Undangan
        </a>
      </form>
    </main>
  );
}

/* ═══════════ SHELL ═══════════ */

export default function AdminShell({
  children,
  tab,
  setTab,
  status,
  onLogout,
}: {
  children: React.ReactNode;
  tab: TabId;
  setTab: (t: TabId) => void;
  status: { tone: "ok" | "warn" | "info" | "muted" | "bad"; label: string };
  onLogout: () => void;
}) {
  const cfg = useSettings();
  return (
    <div className="min-h-screen bg-paper text-ink">
      <div className="paper-grain" aria-hidden />

      {/* sidebar desktop */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col border-r border-dashed border-ink/20 bg-paper2/50 lg:flex">
        <div className="px-5 py-5">
          <p className="font-hand text-2xl leading-none">Admin Panel</p>
          <p className="mt-0.5 truncate text-[9px] font-bold uppercase tracking-[0.2em] text-navy/60">
            {cfg.brideNick} &amp; {cfg.groomNick} · {cfg.weddingDateLabel}
          </p>
        </div>
        <nav className="flex-1 overflow-y-auto pb-6">
          {NAV.map((g) => (
            <div key={g.group} className="mb-4">
              <p className="px-4 pb-1 text-[9px] font-bold uppercase tracking-[0.22em] text-ink/35">{g.group}</p>
              {g.items.map((it) => {
                const active = tab === it.id;
                return (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() => setTab(it.id)}
                    aria-current={active ? "page" : undefined}
                    className={`flex w-full items-center gap-3 border-l-2 px-4 py-2.5 text-left text-[13.5px] transition-all duration-200 ${
                      active
                        ? "border-terra bg-paper2 font-semibold text-terra"
                        : `border-transparent text-ink/60 hover:border-ink/25 hover:bg-paper2/60 hover:text-ink ${it.id === "danger" ? "text-terra/55 hover:text-terra" : ""}`
                    }`}
                  >
                    <TabIcon name={it.icon} className="h-4 w-4 shrink-0 opacity-80" />
                    <span className="truncate">{it.label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="border-t border-dashed border-ink/20 px-4 py-4">
          <a href="/" className="btn w-full !py-2">← Lihat Undangan</a>
          <button onClick={onLogout} className="mt-2 w-full text-center text-[11px] uppercase tracking-widest text-ink/45 hover:text-terra">
            Keluar
          </button>
        </div>
      </aside>

      <div className="lg:pl-60">
        <header className="sticky top-0 z-30 border-b border-dashed border-ink/20 bg-paper/92 backdrop-blur">
          <div className="flex items-center justify-between gap-4 px-5 py-3">
            <div className="min-w-0">
              <p className="truncate font-hand text-2xl leading-none">Undangan {cfg.brideNick} &amp; {cfg.groomNick}</p>
              <p className="text-[10px] uppercase tracking-[0.2em] text-ink/45">{cfg.weddingDateLabel}</p>
            </div>
            <div className="flex items-center gap-3">
              <Pill tone={status.tone}>{status.label}</Pill>
              <a href="/" className="btn !px-3 !py-1.5">Lihat →</a>
            </div>
          </div>
          {/* nav mobile */}
          <div className="no-scrollbar flex gap-1 overflow-x-auto border-t border-ink/10 px-3 lg:hidden">
            {NAV.flatMap((g) => g.items).map((it) => (
              <button
                key={it.id}
                type="button"
                onClick={() => setTab(it.id)}
                className={`shrink-0 border-b-2 px-3 py-2.5 text-[11px] font-bold uppercase tracking-[0.1em] transition-colors ${
                  tab === it.id ? "border-terra text-terra" : it.id === "danger" ? "border-transparent text-terra/50" : "border-transparent text-ink/50"
                }`}
              >
                {it.label}
              </button>
            ))}
          </div>
        </header>
        <main className="mx-auto max-w-4xl px-5 py-8">{children}</main>
      </div>
    </div>
  );
}

export type { TabId };
export { getSettings, saveSettings };
export { Btn, EmptyState, Field, Panel, Pill, TabHeading, TabIcon, TextArea, TextInput, Toast, Toggle, ToggleRow };
