"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { adminHref, getApi, homeHref } from "@/lib/api";
import { useArtVersion } from "@/lib/art";
import { forceInitSettings } from "@/lib/store";
import { DEFAULT_SETTINGS, mergeSettings, type Settings } from "@/lib/settings";
import type { WishDTO } from "@/lib/types";
import { AdminContext, C, Seg, useToast, type TabProps } from "./ui";
import { AcaraTab, KoneksiTab, KontenTab, RingkasanTab, UcapanTab } from "./tabs-content";
import { AnimasiTab, GambarTab, TemaTab } from "./tabs-visual";
import { MusikTab, TamuTab } from "./tabs-audio-guests";

const PIN_KEY = "ii-admin-pin";

type TabId = "ringkasan" | "acara" | "gambar" | "animasi" | "tema" | "musik" | "tamu" | "konten" | "ucapan" | "koneksi";

const TABS: { id: TabId; label: string; icon: string; section: string }[] = [
  { id: "ringkasan", label: "Ringkasan", icon: "📊", section: "beranda" },
  { id: "acara", label: "Pasangan & Acara", icon: "💍", section: "mempelai" },
  { id: "gambar", label: "Gambar", icon: "🖼️", section: "beranda" },
  { id: "animasi", label: "Animasi", icon: "✨", section: "beranda" },
  { id: "tema", label: "Tema & Font", icon: "🎨", section: "salam" },
  { id: "musik", label: "Musik & Voice Note", icon: "🎵", section: "voice" },
  { id: "tamu", label: "Tamu & Kirim", icon: "✉️", section: "acara" },
  { id: "konten", label: "Teks & Section", icon: "📝", section: "salam" },
  { id: "ucapan", label: "Ucapan RSVP", icon: "💬", section: "rsvp" },
  { id: "koneksi", label: "Koneksi & Cadangan", icon: "☁️", section: "beranda" },
];

/* ═════════════ panel preview langsung ═════════════ */

function PreviewPane({ draft, section, onClose, floating }: { draft: Settings; section: string; onClose: () => void; floating: boolean }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [ready, setReady] = useState(false);
  const [device, setDevice] = useState<"hp" | "tablet" | "desktop">("hp");
  const [guestMode, setGuestMode] = useState<"both" | "resepsi">("both");
  const post = useCallback((m: unknown) => frame.current?.contentWindow?.postMessage(m, "*"), []);

  const target = useMemo(() => ({ src: `/?preview=1&to=${encodeURIComponent("Bapak/Ibu Tamu Undangan")}` }), []);

  useEffect(() => {
    const on = (e: MessageEvent) => {
      if (e.source === frame.current?.contentWindow && (e.data as { type?: string } | null)?.type === "ii:ready") setReady(true);
    };
    window.addEventListener("message", on);
    return () => window.removeEventListener("message", on);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const t = window.setTimeout(() => post({ type: "ii:settings", settings: draft }), 90);
    return () => window.clearTimeout(t);
  }, [ready, draft, post]);

  useEffect(() => {
    if (ready) post({ type: "ii:vis", vis: { showAkad: guestMode === "both", showResepsi: true } });
  }, [ready, guestMode, post]);

  useEffect(() => {
    if (!ready || !section) return;
    const t = window.setTimeout(() => post({ type: "ii:scroll", id: section }), 160);
    return () => window.clearTimeout(t);
  }, [ready, section, post]);

  const width = device === "hp" ? 390 : device === "tablet" ? 768 : undefined;

  return (
    <div
      className={
        floating
          ? "fixed inset-0 z-[300] flex flex-col bg-stone-100"
          : "sticky top-14 hidden h-[calc(100vh-3.5rem)] w-[430px] flex-none flex-col border-l border-stone-200 bg-stone-100 xl:flex"
      }
    >
      <div className="flex flex-wrap items-center gap-2 border-b border-stone-200 bg-white px-3 py-2">
        <span className="mr-auto flex items-center gap-1.5 text-xs font-bold text-stone-700">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          Preview langsung
        </span>
        <Seg small value={device} onChange={setDevice} options={[{ id: "hp", label: "HP" }, { id: "tablet", label: "Tablet" }, { id: "desktop", label: "Desktop" }]} />
        <Seg small value={guestMode} onChange={setGuestMode} options={[{ id: "both", label: "Akad+Resepsi" }, { id: "resepsi", label: "Resepsi saja" }]} />
        <button type="button" className={`${C.btn} ${C.outline} !px-2.5 !py-1`} onClick={() => post({ type: "ii:cover", show: true })}>
          Sampul
        </button>
        <button
          type="button"
          className={`${C.btn} ${C.outline} !px-2.5 !py-1`}
          onClick={() => {
            setReady(false);
            frame.current?.contentWindow?.location.reload();
          }}
        >
          ↻
        </button>
        {floating && (
          <button type="button" className={`${C.btn} ${C.primary} !px-3 !py-1`} onClick={onClose}>
            Tutup
          </button>
        )}
      </div>
      <div className="flex min-h-0 flex-1 justify-center overflow-auto p-3">
        <iframe ref={frame} src={target.src}
          title="Preview undangan"
          className="h-full max-w-full rounded-xl border border-stone-300 bg-white shadow-lg"
          style={{ width: width ?? "100%", minHeight: 480 }}
        />
      </div>
      <p className="border-t border-stone-200 bg-white px-3 py-1.5 text-[11px] text-stone-400">Perubahan tampil di sini seketika — belum terbit sebelum Anda klik Simpan.</p>
    </div>
  );
}

/* ═════════════ cangkang admin ═════════════ */

export default function AdminApp() {
  const api = getApi();
  useArtVersion();
  const [pin, setPin] = useState("");
  const [authed, setAuthed] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [loginErr, setLoginErr] = useState("");
  const [checking, setChecking] = useState(false);
  const [tab, setTab] = useState<TabId>("ringkasan");
  const [saved, setSaved] = useState<Settings>(DEFAULT_SETTINGS);
  const [draft, setDraft] = useState<Settings>(DEFAULT_SETTINGS);
  const [wishes, setWishes] = useState<WishDTO[]>([]);
  const [busy, setBusy] = useState(false);
  const [section, setSection] = useState("beranda");
  const [previewOpen, setPreviewOpen] = useState(false);
  const { show, node } = useToast();

  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(saved), [draft, saved]);

  // draft juga dimasukkan ke store global agar seluruh helper (art:, assets) membaca data yang sedang diedit
  useEffect(() => {
    if (authed) forceInitSettings(draft);
  }, [draft, authed]);

  const set = useCallback((p: Partial<Settings>) => setDraft((d) => ({ ...d, ...p })), []);

  const loadWishes = useCallback(async () => {
    try {
      setWishes(await api.getWishes());
    } catch {
      /* abaikan */
    }
  }, [api]);

  const login = useCallback(
    async (candidate: string, silent = false) => {
      setChecking(true);
      setLoginErr("");
      try {
        const cand = candidate.trim();
        await api.login(cand);
        const merged = mergeSettings(await api.getSettings().catch(() => null));
        try {
          sessionStorage.setItem(PIN_KEY, cand);
        } catch {
          /* abaikan */
        }
        setPin(cand);
        setSaved(merged);
        setDraft(merged);
        setAuthed(true);
        void loadWishes();
      } catch (e) {
        if (!silent) setLoginErr(e instanceof Error ? e.message : "PIN salah. Coba lagi.");
        else {
          try {
            sessionStorage.removeItem(PIN_KEY);
          } catch {
            /* abaikan */
          }
        }
      } finally {
        setChecking(false);
      }
    },
    [api, loadWishes],
  );

  useEffect(() => {
    try {
      const p = sessionStorage.getItem(PIN_KEY);
      if (p) void login(p, true);
    } catch {
      /* abaikan */
    }
  }, [login]);

  // tarik ulang ucapan/RSVP berkala → perubahan dari link tamu muncul tanpa muat ulang
  useEffect(() => {
    if (!authed) return;
    const id = window.setInterval(() => void loadWishes(), 20_000);
    return () => window.clearInterval(id);
  }, [authed, loadWishes]);

  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const save = async () => {
    setBusy(true);
    try {
      const newPin = draft.adminPin.trim();
      const next = await api.putSettings({ ...draft, updatedAt: Date.now() }, pin);
      setSaved(next);
      setDraft(next);
      if (newPin && newPin !== pin) {
        setPin(newPin);
        try {
          sessionStorage.setItem(PIN_KEY, newPin);
        } catch {
          /* abaikan */
        }
      }
      show("✅ Tersimpan & terbit — undangan sudah memakai pengaturan terbaru.");
    } catch (e) {
      show(e instanceof Error ? e.message : "Gagal menyimpan.", "err");
    } finally {
      setBusy(false);
    }
  };

  const ctx = useMemo(() => ({ pin, api, toast: show, focus: setSection }), [pin, api, show]);

  const switchTab = (t: TabId) => {
    setTab(t);
    setSection(TABS.find((x) => x.id === t)?.section ?? "beranda");
  };

  /* ── layar masuk ── */
  if (!authed) {
    return (
      <main className="grid min-h-screen place-items-center bg-gradient-to-br from-[#fdfbf7] to-[#f1e6d8] px-6">
        <form
          className="w-full max-w-sm rounded-3xl bg-white p-8 text-center shadow-2xl"
          onSubmit={(e) => {
            e.preventDefault();
            void login(pinInput);
          }}
        >
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-terra/10 text-3xl">💍</div>
          <h1 className="mt-4 text-2xl font-bold text-stone-900">Admin Undangan</h1>
          <p className="mt-1 text-sm text-stone-500">
            {DEFAULT_SETTINGS.brideNick} & {DEFAULT_SETTINGS.groomNick}
          </p>
          <input
            type="password"
            inputMode="numeric"
            autoFocus
            autoComplete="current-password"
            placeholder="Masukkan PIN"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            aria-label="PIN admin"
            className="mt-6 w-full rounded-xl border border-stone-200 p-3 text-center text-2xl tracking-[0.4em] focus:border-terra focus:outline-none focus:ring-2 focus:ring-terra/25"
          />
          {loginErr && (
            <p role="alert" className="mt-3 text-sm font-semibold text-red-600">
              {loginErr}
            </p>
          )}
          <button type="submit" disabled={checking || !pinInput} className="mt-4 w-full rounded-xl bg-terra py-3 font-bold text-white transition hover:brightness-110 disabled:opacity-50">
            {checking ? "Memeriksa…" : "Masuk"}
          </button>
          <a href={homeHref()} className="mt-4 inline-block text-sm text-stone-400 hover:text-terra">
            ← Lihat undangan
          </a>
        </form>
      </main>
    );
  }

  const props: TabProps = { cfg: draft, set };
  const current = TABS.find((t) => t.id === tab)!;

  return (
    <AdminContext.Provider value={ctx}>
      <div className="min-h-screen bg-stone-100 text-stone-900">
        {node}

        {/* TOP BAR */}
        <header className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-stone-200 bg-white/95 px-4 backdrop-blur">
          <p className="hidden text-sm font-bold sm:block">
            {draft.brideNick} & {draft.groomNick}
          </p>
          <span className="hidden text-stone-300 sm:block">/</span>
          <p className="truncate text-sm font-semibold text-stone-600">{current.label}</p>
          <div className="ml-auto flex items-center gap-2">
            {dirty ? (
              <span className="hidden items-center gap-1.5 text-xs font-semibold text-amber-600 md:flex">
                <span className="h-2 w-2 rounded-full bg-amber-500" /> Belum disimpan
              </span>
            ) : (
              <span className="hidden text-xs font-semibold text-emerald-600 md:block">✓ Tersimpan</span>
            )}
            {dirty && (
              <button type="button" className={`${C.btn} ${C.outline}`} onClick={() => setDraft(saved)}>
                Batalkan
              </button>
            )}
            <button type="button" className={`${C.btn} ${C.outline} xl:hidden`} onClick={() => setPreviewOpen(true)}>
              👁 Preview
            </button>
            <a href={homeHref()} target="_blank" rel="noreferrer" className={`${C.btn} ${C.outline} hidden sm:inline-flex`}>
              Buka undangan ↗
            </a>
            <button type="button" className={`${C.btn} ${C.primary} !px-4`} onClick={save} disabled={busy || !dirty}>
              {busy ? "Menyimpan…" : "💾 Simpan & Terbitkan"}
            </button>
          </div>
        </header>

        {/* TAB mobile */}
        <nav className="no-scrollbar sticky top-14 z-30 flex gap-1 overflow-x-auto border-b border-stone-200 bg-white px-3 py-2 lg:hidden" aria-label="Menu admin">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => switchTab(t.id)}
              className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold ${tab === t.id ? "bg-terra text-white" : "text-stone-500"}`}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </nav>

        <div className="flex">
          {/* SIDEBAR */}
          <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-56 flex-none flex-col overflow-y-auto border-r border-stone-200 bg-white lg:flex">
            <nav className="flex-1 py-3" aria-label="Menu admin">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => switchTab(t.id)}
                  className={`flex w-full items-center gap-3 px-5 py-2.5 text-left text-sm transition ${tab === t.id ? "bg-terra/10 font-bold text-terra" : "text-stone-600 hover:bg-stone-50"}`}
                >
                  <span className="w-5 text-center">{t.icon}</span>
                  {t.label}
                </button>
              ))}
            </nav>
            <div className="border-t border-stone-100 p-4 text-center">
              <button
                type="button"
                className="text-xs text-stone-400 hover:text-stone-700"
                onClick={() => {
                  try {
                    sessionStorage.removeItem(PIN_KEY);
                  } catch {
                    /* abaikan */
                  }
                  window.location.reload();
                }}
              >
                Keluar
              </button>
              <p className="mt-1 text-[10px] text-stone-300">{adminHref()}</p>
            </div>
          </aside>

          {/* KONTEN */}
          <main className="min-w-0 flex-1 px-4 py-6">
            <div className="mx-auto max-w-3xl space-y-5">
              {tab === "ringkasan" && <RingkasanTab {...props} wishes={wishes} goto={(t) => switchTab(t as TabId)} />}
              {tab === "acara" && <AcaraTab {...props} />}
              {tab === "gambar" && <GambarTab {...props} />}
              {tab === "animasi" && <AnimasiTab {...props} />}
              {tab === "tema" && <TemaTab {...props} />}
              {tab === "musik" && <MusikTab {...props} />}
              {tab === "tamu" && <TamuTab {...props} wishes={wishes} />}
              {tab === "konten" && <KontenTab {...props} />}
              {tab === "ucapan" && <UcapanTab wishes={wishes} reload={loadWishes} />}
              {tab === "koneksi" && <KoneksiTab {...props} />}
            </div>
          </main>

          <PreviewPane draft={draft} section={section} floating={previewOpen} onClose={() => setPreviewOpen(false)} />
        </div>
      </div>
    </AdminContext.Provider>
  );
}
