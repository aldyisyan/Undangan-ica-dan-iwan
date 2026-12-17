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
import { SceneTab } from "./tabs-scene";
import { StayTab } from "./tabs-stay";
import { patchLayer } from "@/lib/scene";
import { patchEdit, type Bucket } from "@/lib/layout";
import { modeFlags, type InviteMode } from "@/lib/guest";
import type { PickInfo } from "../live-edit";
import { LayoutTab } from "./tabs-layout";
import { MusikTab, TamuTab } from "./tabs-audio-guests";

const PIN_KEY = "ii-admin-pin";

type TabId = "ringkasan" | "stay" | "acara" | "gambar" | "animasi" | "adegan" | "layout" | "tema" | "musik" | "tamu" | "konten" | "ucapan" | "koneksi";

const TABS: { id: TabId; label: string; icon: string; section: string; group: string }[] = [
  { id: "ringkasan", label: "Ringkasan", icon: "📊", section: "beranda", group: "Utama" },
  { id: "acara", label: "Pasangan & Acara", icon: "💍", section: "mempelai", group: "Konten" },
  { id: "konten", label: "Teks & Section", icon: "📝", section: "salam", group: "Konten" },
  { id: "stay", label: "Where to Stay", icon: "🏨", section: "stay", group: "Konten" },
  { id: "gambar", label: "Gambar", icon: "🖼️", section: "beranda", group: "Tampilan" },
  { id: "animasi", label: "Animasi", icon: "✨", section: "beranda", group: "Tampilan" },
  { id: "adegan", label: "Adegan 3D", icon: "🎬", section: "beranda", group: "Tampilan" },
  { id: "layout", label: "Edit Langsung", icon: "✏️", section: "beranda", group: "Tampilan" },
  { id: "tema", label: "Tema & Font", icon: "🎨", section: "salam", group: "Tampilan" },
  { id: "musik", label: "Musik & Voice Note", icon: "🎵", section: "voice", group: "Tampilan" },
  { id: "tamu", label: "Tamu & Kirim", icon: "✉️", section: "acara", group: "Tamu" },
  { id: "ucapan", label: "RSVP & Ucapan", icon: "💬", section: "rsvp", group: "Tamu" },
  { id: "koneksi", label: "Koneksi & Cadangan", icon: "☁️", section: "beranda", group: "Sistem" },
];

/* ═════════════ panel preview langsung ═════════════ */

interface SceneEditState {
  on: boolean;
  selected: string | null;
}
export interface LayoutEditState {
  on: boolean;
  target: "text" | "deco";
  selected: string | null;
  /** tampilkan sampul atau halaman utama saat mengedit */
  view: "cover" | "page";
}
export type Device = "hp" | "tablet" | "desktop";
export type PreviewSize = "normal" | "large" | "huge";
type Side = "left" | "right";

/** lebar logis iframe per perangkat (dikecilkan dengan scale agar muat, bukan dipotong) */
const DEVICE_W: Record<Device, number> = { hp: 390, tablet: 820, desktop: 1280 };
const PANE_W: Record<PreviewSize, string> = {
  normal: "430px",
  large: "min(900px, calc(100vw - 224px - 440px))",
  huge: "min(1320px, calc(100vw - 224px - 360px))",
};

function PreviewPane({
  draft,
  section,
  onClose,
  floating,
  sceneEdit,
  onScenePick,
  onSceneMove,
  layoutEdit,
  onElPick,
  onElMove,
  onElText,
  device,
  setDevice,
  size,
  setSize,
  side,
  onSwap,
}: {
  draft: Settings;
  section: string;
  onClose: () => void;
  floating: boolean;
  sceneEdit: SceneEditState;
  onScenePick: (id: string) => void;
  onSceneMove: (id: string, x: number, y: number) => void;
  layoutEdit: LayoutEditState;
  onElPick: (p: PickInfo | null) => void;
  onElMove: (key: string, bucket: Bucket, x: number, y: number, orig: string) => void;
  onElText: (key: string, text: string, orig: string) => void;
  device: Device;
  setDevice: (d: Device) => void;
  size: PreviewSize;
  setSize: (s: PreviewSize) => void;
  side: Side;
  onSwap: () => void;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [guestMode, setGuestMode] = useState<InviteMode>("both");
  const [dims, setDims] = useState({ w: 400, h: 600 });
  const post = useCallback((m: unknown) => frame.current?.contentWindow?.postMessage(m, "*"), []);

  const target = useMemo(() => ({ src: `/?preview=1&to=${encodeURIComponent("Bapak/Ibu Tamu Undangan")}` }), []);

  // ukuran area pratinjau → skala iframe
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setDims({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    setDims({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, [floating]);

  useEffect(() => {
    const on = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow) return;
      const d = e.data as { type?: string; id?: string; x?: number; y?: number; pick?: PickInfo | null; key?: string; bucket?: Bucket; text?: string; orig?: string } | null;
      if (!d) return;
      if (d.type === "ii:ready") setReady(true);
      else if (d.type === "ii:scenePick" && d.id) onScenePick(d.id);
      else if (d.type === "ii:sceneMove" && d.id && typeof d.x === "number" && typeof d.y === "number") onSceneMove(d.id, d.x, d.y);
      else if (d.type === "ii:elPick") onElPick(d.pick ?? null);
      else if (d.type === "ii:elMove" && d.key && d.bucket && typeof d.x === "number" && typeof d.y === "number") onElMove(d.key, d.bucket, d.x, d.y, d.orig ?? "");
      else if (d.type === "ii:elText" && d.key && typeof d.text === "string") onElText(d.key, d.text, d.orig ?? "");
    };
    window.addEventListener("message", on);
    return () => window.removeEventListener("message", on);
  }, [onScenePick, onSceneMove, onElPick, onElMove, onElText]);

  // sampul: tampil saat mengedit adegan 3D, atau saat mengedit sampul di Edit Langsung
  const wantCover = sceneEdit.on || (layoutEdit.on && layoutEdit.view === "cover");
  const wantPage = layoutEdit.on && layoutEdit.view === "page";
  useEffect(() => {
    if (!ready) return;
    if (wantCover) post({ type: "ii:cover", show: true });
    else if (wantPage) post({ type: "ii:cover", show: false });
  }, [ready, wantCover, wantPage, post]);

  useEffect(() => {
    if (!ready) return;
    const t = window.setTimeout(() => post({ type: "ii:sceneEdit", on: sceneEdit.on, selected: sceneEdit.selected }), sceneEdit.on ? 120 : 0);
    return () => window.clearTimeout(t);
  }, [ready, sceneEdit.on, sceneEdit.selected, post]);

  useEffect(() => {
    if (!ready) return;
    const t = window.setTimeout(() => post({ type: "ii:layoutEdit", on: layoutEdit.on, target: layoutEdit.target, selected: layoutEdit.selected }), layoutEdit.on ? 200 : 0);
    return () => window.clearTimeout(t);
  }, [ready, layoutEdit.on, layoutEdit.target, layoutEdit.selected, layoutEdit.view, post]);

  useEffect(() => {
    if (!ready) return;
    const t = window.setTimeout(() => post({ type: "ii:settings", settings: draft }), 90);
    return () => window.clearTimeout(t);
  }, [ready, draft, post]);

  useEffect(() => {
    if (ready) post({ type: "ii:vis", vis: modeFlags(guestMode) });
  }, [ready, guestMode, post]);

  useEffect(() => {
    if (!ready || !section) return;
    const t = window.setTimeout(() => post({ type: "ii:scroll", id: section }), 160);
    return () => window.clearTimeout(t);
  }, [ready, section, post]);

  const logicalW = DEVICE_W[device];
  const pad = 24;
  const scale = Math.min(1, Math.max(0.2, (dims.w - pad) / logicalW));
  const logicalH = Math.min(1100, Math.max(480, Math.round((dims.h - pad) / scale)));

  return (
    <div
      className={
        floating
          ? "fixed inset-0 z-[300] flex flex-col bg-stone-100"
          : `sticky top-14 hidden h-[calc(100vh-3.5rem)] flex-none flex-col border-stone-200 bg-stone-100 xl:flex ${side === "left" ? "border-r xl:order-2" : "border-l xl:order-3"}`
      }
      style={floating ? undefined : { width: PANE_W[size] }}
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
        <Seg small value={guestMode} onChange={setGuestMode} options={[{ id: "akad", label: "Akad" }, { id: "both", label: "Akad+Resepsi" }, { id: "resepsi", label: "Resepsi" }]} />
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
        {!floating && (
          <>
            <Seg small value={size} onChange={setSize} options={[{ id: "normal", label: "Normal" }, { id: "large", label: "Besar" }, { id: "huge", label: "Penuh" }]} />
            <button type="button" title="Tukar posisi preview dan editor" aria-label="Tukar posisi preview dan editor" className={`${C.btn} ${C.outline} !px-2.5 !py-1`} onClick={onSwap}>
              ⇄ Tukar
            </button>
          </>
        )}
        {floating && (
          <button type="button" className={`${C.btn} ${C.primary} !px-3 !py-1`} onClick={onClose}>
            Tutup
          </button>
        )}
      </div>
      <div ref={box} className="min-h-0 flex-1 overflow-auto p-3">
        <div className="mx-auto" style={{ width: logicalW * scale, height: logicalH * scale }}>
          <iframe
            ref={frame}
            src={target.src}
            title="Preview undangan"
            className="block rounded-xl border border-stone-300 bg-white shadow-lg"
            style={{ width: logicalW, height: logicalH, transform: `scale(${scale})`, transformOrigin: "top left" }}
          />
        </div>
      </div>
      <p className="border-t border-stone-200 bg-white px-3 py-1.5 text-[11px] text-stone-400">
        Perubahan tampil di sini seketika — belum terbit sebelum Anda klik Simpan.{scale < 1 ? ` · tampilan ${Math.round(scale * 100)}% dari ukuran asli` : ""}
      </p>
    </div>
  );
}

/* ═════════════ cangkang admin ═════════════ */

function readPref<T>(k: string, d: T): T {
  try {
    const v = typeof window === "undefined" ? null : window.localStorage.getItem(`ii-admin-prev-${k}`);
    return v ? (v as unknown as T) : d;
  } catch {
    return d;
  }
}
function writePref(k: string, v: string) {
  try {
    window.localStorage.setItem(`ii-admin-prev-${k}`, v);
  } catch {
    /* penyimpanan dinonaktifkan */
  }
}

export default function AdminApp() {
  const api = getApi();
  useArtVersion();
  const [pin, setPin] = useState("");
  const [authed, setAuthed] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [loginErr, setLoginErr] = useState("");
  const [checking, setChecking] = useState(false);
  const [defaultPin, setDefaultPin] = useState(false);
  const [showPin, setShowPin] = useState(false);
  const [tab, setTab] = useState<TabId>("ringkasan");
  const [saved, setSaved] = useState<Settings>(DEFAULT_SETTINGS);
  const [draft, setDraft] = useState<Settings>(DEFAULT_SETTINGS);
  const [wishes, setWishes] = useState<WishDTO[]>([]);
  const [busy, setBusy] = useState(false);
  const [section, setSection] = useState("beranda");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [sceneSel, setSceneSel] = useState<string | null>(null);
  // tata letak preview (disimpan di perangkat ini)
  const [device, setDevice] = useState<Device>("hp");
  const [sizePref, setSizePref] = useState<PreviewSize | null>(() => readPref<PreviewSize | null>("size", null));
  const [side, setSide] = useState<Side>(() => readPref<Side>("side", "right"));
  const pickSize = (s: PreviewSize) => {
    setSizePref(s);
    writePref("size", s);
  };
  const swapSide = () =>
    setSide((s) => {
      const n: Side = s === "right" ? "left" : "right";
      writePref("side", n);
      return n;
    });
  // edit langsung teks & dekorasi
  const [layoutTarget, setLayoutTarget] = useState<"text" | "deco">("text");
  const [layoutView, setLayoutView] = useState<"cover" | "page">("cover");
  const [layoutSel, setLayoutSel] = useState<PickInfo | null>(null);
  const onElPick = useCallback((p: PickInfo | null) => setLayoutSel(p), []);
  const onElMove = useCallback(
    (key: string, bucket: Bucket, x: number, y: number, orig: string) => setDraft((d) => ({ ...d, layout: patchEdit(d.layout ?? {}, key, { bucket, xf: { x, y }, o: orig }) })),
    [],
  );
  const onElText = useCallback((key: string, text: string, orig: string) => {
    setDraft((d) => ({ ...d, layout: patchEdit(d.layout ?? {}, key, { t: text, o: orig }) }));
    setLayoutSel((p) => (p && p.key === key ? { ...p, text } : p));
  }, []);
  const onScenePick = useCallback((id: string) => setSceneSel(id), []);
  const onSceneMove = useCallback((id: string, x: number, y: number) => setDraft((d) => ({ ...d, fx: patchLayer(d.fx, id, { x, y }) })), []);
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
        const info = await api.login(cand);
        setDefaultPin(info.defaultPin);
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
        setDefaultPin(false);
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

  // Ctrl/⌘ + S = Simpan & Terbitkan
  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  });
  useEffect(() => {
    if (!authed) return;
    const h = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (dirty && !busy) void saveRef.current();
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [authed, dirty, busy]);

  const ctx = useMemo(() => ({ pin, api, toast: show, focus: setSection }), [pin, api, show]);

  const switchTab = (t: TabId) => {
    setTab(t);
    if (t !== "layout") setLayoutSel(null);
    setSection(TABS.find((x) => x.id === t)?.section ?? "beranda");
  };

  /* ── layar masuk ── */
  if (!authed) {
    return (
      <main className="relative grid min-h-screen place-items-center overflow-hidden bg-gradient-to-br from-[#fdfbf7] to-[#f1e6d8] px-6">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/scene/gazebo.webp" alt="" aria-hidden="true" className="pointer-events-none absolute -bottom-6 left-1/2 w-[120vmin] max-w-none -translate-x-1/2 opacity-30" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/scene/bush-round.webp" alt="" aria-hidden="true" className="pointer-events-none absolute -bottom-4 -left-8 w-56 opacity-80 sm:w-80" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/scene/bush-leafy.webp" alt="" aria-hidden="true" className="pointer-events-none absolute -bottom-4 -right-8 w-56 -scale-x-100 opacity-80 sm:w-80" />
        <form
          className="relative w-full max-w-sm rounded-3xl bg-white/95 p-8 text-center shadow-2xl ring-1 ring-stone-900/5 backdrop-blur"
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
          <div className="relative mt-6">
          <input
            type={showPin ? "text" : "password"}
            inputMode="numeric"
            autoFocus
            autoComplete="current-password"
            placeholder="Masukkan PIN"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            aria-label="PIN admin"
            className="w-full rounded-xl border border-stone-200 p-3 text-center text-2xl tracking-[0.4em] focus:border-terra focus:outline-none focus:ring-2 focus:ring-terra/25"
          />
          <button type="button" onClick={() => setShowPin((v) => !v)} aria-label={showPin ? "Sembunyikan PIN" : "Tampilkan PIN"} className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-stone-400 hover:text-terra">
            {showPin ? "🙈" : "👁"}
          </button>
          </div>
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

        {defaultPin && (
          <div role="alert" className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900">
            <span className="font-bold">⚠ PIN masih bawaan (tercantum di README publik).</span>
            <span>Ganti sekarang agar orang lain tidak bisa mengubah undangan.</span>
            <button type="button" className="ml-auto rounded-lg bg-amber-600 px-3 py-1 font-bold text-white hover:bg-amber-700" onClick={() => switchTab("acara")}>
              Ganti PIN
            </button>
          </div>
        )}

        <div className="flex">
          {/* SIDEBAR */}
          <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-56 flex-none flex-col overflow-y-auto border-r border-stone-200 bg-white lg:order-1 lg:flex">
            <nav className="flex-1 py-3" aria-label="Menu admin">
              {TABS.map((t, i) => (
                <div key={t.id}>
                  {(i === 0 || TABS[i - 1].group !== t.group) && <p className="px-5 pb-1 pt-4 text-[10px] font-bold uppercase tracking-[0.18em] text-stone-400">{t.group}</p>}
                  <button
                    type="button"
                    onClick={() => switchTab(t.id)}
                    aria-current={tab === t.id ? "page" : undefined}
                    className={`relative flex w-full items-center gap-3 px-5 py-2.5 text-left text-sm transition ${tab === t.id ? "bg-terra/10 font-bold text-terra" : "text-stone-600 hover:bg-stone-50"}`}
                  >
                    {tab === t.id && <span className="absolute inset-y-1.5 left-0 w-1 rounded-r-full bg-terra" />}
                    <span className="w-5 text-center">{t.icon}</span>
                    {t.label}
                  </button>
                </div>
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
          <main className={`min-w-0 flex-1 px-4 py-6 ${side === "left" ? "xl:order-3" : "xl:order-2"}`}>
            <div className="mx-auto max-w-3xl space-y-5">
              {tab === "ringkasan" && <RingkasanTab {...props} wishes={wishes} goto={(t) => switchTab(t as TabId)} />}
              {tab === "acara" && <AcaraTab {...props} />}
              {tab === "gambar" && <GambarTab {...props} />}
              {tab === "stay" && <StayTab {...props} />}
              {tab === "animasi" && <AnimasiTab {...props} />}
              {tab === "adegan" && <SceneTab {...props} selected={sceneSel} onSelect={setSceneSel} />}
              {tab === "layout" && (
                <LayoutTab
                  {...props}
                  device={device}
                  target={layoutTarget}
                  setTarget={setLayoutTarget}
                  view={layoutView}
                  setView={setLayoutView}
                  selected={layoutSel}
                  onSelect={setLayoutSel}
                />
              )}
              {tab === "tema" && <TemaTab {...props} />}
              {tab === "musik" && <MusikTab {...props} />}
              {tab === "tamu" && <TamuTab {...props} wishes={wishes} />}
              {tab === "konten" && <KontenTab {...props} />}
              {tab === "ucapan" && <UcapanTab wishes={wishes} reload={loadWishes} />}
              {tab === "koneksi" && <KoneksiTab {...props} />}
            </div>
          </main>

          <PreviewPane
            draft={draft}
            section={section}
            floating={previewOpen}
            onClose={() => setPreviewOpen(false)}
            sceneEdit={{ on: tab === "adegan", selected: sceneSel }}
            onScenePick={onScenePick}
            onSceneMove={onSceneMove}
            layoutEdit={{ on: tab === "layout", target: layoutTarget, selected: layoutSel?.key ?? null, view: layoutView }}
            onElPick={onElPick}
            onElMove={onElMove}
            onElText={onElText}
            device={device}
            setDevice={setDevice}
            size={sizePref ?? (tab === "adegan" || tab === "layout" ? "large" : "normal")}
            setSize={pickSize}
            side={side}
            onSwap={swapSide}
          />
        </div>
      </div>
    </AdminContext.Provider>
  );
}
