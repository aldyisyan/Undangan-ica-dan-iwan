"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { adminHref, getApi, homeHref } from "@/lib/api";
import { useArtVersion } from "@/lib/art";
import {
  BUILTIN_PARALLAX_LIBRARY,
  DEFAULT_PARALLAX_ASSETS,
  PARALLAX_MOBILE_VIEWPORT,
  PARALLAX_SECTION_LABEL,
  PARALLAX_SECTIONS,
  PARALLAX_UPLOAD_BUCKET,
  PARALLAX_UPLOAD_FOLDER,
  PARALLAX_VIEWPORT_LABEL,
  createParallaxFromLibrary,
  duplicateParallaxAsset,
  sortParallaxAssets,
  type ParallaxAsset,
  type ParallaxSectionKey,
  type ParallaxViewportKey,
} from "@/lib/parallax";
import { forceInitSettings } from "@/lib/store";
import { DEFAULT_SETTINGS, mergeSettings, type Settings } from "@/lib/settings";
import type { WishDTO } from "@/lib/types";
import { ParallaxStudioCanvas, type StudioViewport, type StudioZoom } from "@/components/parallax";
import { AdminContext, C, Field, Pill, Seg, Slider, TextF, Toggle, prepareRaw, useToast, type TabProps } from "./ui";
import { AcaraTab, KoneksiTab, KontenTab, RingkasanTab, UcapanTab } from "./tabs-content";
import { AnimasiTab, GambarTab, TemaTab } from "./tabs-visual";
import { MusikTab, TamuTab } from "./tabs-audio-guests";

const PIN_KEY = "ii-admin-pin";

type TabId = "ringkasan" | "acara" | "gambar" | "animasi" | "tema" | "musik" | "tamu" | "konten" | "ucapan" | "koneksi";
type DrawerTab = "layers" | "inspector";

const TABS: { id: TabId; label: string }[] = [
  { id: "ringkasan", label: "Ringkasan" },
  { id: "acara", label: "Pasangan & Acara" },
  { id: "gambar", label: "Gambar" },
  { id: "animasi", label: "Animasi" },
  { id: "tema", label: "Tema & Font" },
  { id: "musik", label: "Musik & Voice" },
  { id: "tamu", label: "Tamu & Kirim" },
  { id: "konten", label: "Teks & Section" },
  { id: "ucapan", label: "Ucapan RSVP" },
  { id: "koneksi", label: "Koneksi" },
];

const focusToSection = (id: string): ParallaxSectionKey => {
  if (["mempelai"].includes(id)) return "couple";
  if (["acara", "tanggal"].includes(id)) return "event";
  if (["galeri", "cerita"].includes(id)) return "gallery";
  if (["penutup", "hadiah"].includes(id)) return "footer";
  return "hero";
};

function AssetModal({
  open,
  busy,
  library,
  section,
  onClose,
  onPick,
  onUpload,
}: {
  open: boolean;
  busy: boolean;
  library: { id: string; name: string; imageUrl: string; suggestedSection: ParallaxSectionKey; suggestedScale: number }[];
  section: ParallaxSectionKey;
  onClose: () => void;
  onPick: (imageUrl: string, name: string, scale: number) => void;
  onUpload: (files: FileList | null) => Promise<void>;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[400] grid place-items-center bg-black/45 p-4 backdrop-blur-sm">
      <div className="flex max-h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-[2rem] border border-stone-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-stone-200 px-6 py-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-stone-400">Unlimited Asset Modal</p>
            <h3 className="text-xl font-bold text-stone-900">Tambah layer ke {PARALLAX_SECTION_LABEL[section]}</h3>
          </div>
          <button type="button" onClick={onClose} className={`${C.btn} ${C.outline}`}>
            Tutup
          </button>
        </div>
        <div className="grid gap-6 overflow-y-auto p-6 lg:grid-cols-[280px_minmax(0,1fr)]">
          <div className="space-y-4">
            <div className="rounded-2xl border border-dashed border-terra/35 bg-terra/5 p-4">
              <p className="text-sm font-semibold text-stone-900">Bulk upload</p>
              <p className="mt-1 text-xs leading-5 text-stone-500">PNG, WEBP, JPG, atau SVG akan diunggah ke bucket invite yang sama dengan undangan, lalu disimpan rapi di folder layers/.</p>
              <label className="mt-4 inline-flex cursor-pointer items-center justify-center rounded-xl bg-terra px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:brightness-110">
                {busy ? "Mengunggah…" : "Pilih banyak file"}
                <input
                  type="file"
                  accept="image/*,.svg"
                  multiple
                  className="hidden"
                  onChange={(event) => {
                    void onUpload(event.target.files).finally(() => {
                      event.target.value = "";
                    });
                  }}
                />
              </label>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4 text-xs leading-5 text-stone-500">
              <p className="font-semibold text-stone-700">Penempatan otomatis</p>
              <p className="mt-1">Semua item baru ditempatkan di tengah canvas pada koordinat 50% / 50%, lalu bisa langsung Anda drag, scale, dan rotate.</p>
            </div>
          </div>
          <div>
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-stone-900">Asset library</p>
                <p className="text-xs text-stone-500">Built-in watercolor layers + aset yang sudah pernah dipakai.</p>
              </div>
              <Pill tone="terra">{library.length} aset</Pill>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {library.map((item) => (
                <button
                  key={`${item.id}-${item.imageUrl}`}
                  type="button"
                  onClick={() => onPick(item.imageUrl, item.name, item.suggestedScale)}
                  className="group overflow-hidden rounded-2xl border border-stone-200 bg-white text-left transition hover:-translate-y-0.5 hover:border-terra hover:shadow-lg"
                >
                  <div className="grid aspect-[4/3] place-items-center bg-[radial-gradient(circle_at_50%_20%,rgba(250,239,220,0.95),rgba(250,248,243,0.92),rgba(239,238,228,0.92))] p-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.imageUrl} alt={item.name} className="max-h-full w-auto max-w-full object-contain transition duration-500 group-hover:scale-105" />
                  </div>
                  <div className="space-y-1 px-4 py-3">
                    <p className="text-sm font-semibold text-stone-900">{item.name}</p>
                    <p className="text-[11px] uppercase tracking-[0.22em] text-stone-400">Saran: {PARALLAX_SECTION_LABEL[item.suggestedSection]}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function DrawerPanel({
  open,
  activeTab,
  setActiveTab,
  assets,
  section,
  viewport,
  selected,
  onSelect,
  onRename,
  onToggle,
  onZIndex,
  onUpdate,
  onClose,
}: {
  open: boolean;
  activeTab: DrawerTab;
  setActiveTab: (tab: DrawerTab) => void;
  assets: ParallaxAsset[];
  section: ParallaxSectionKey;
  viewport: ParallaxViewportKey;
  selected: ParallaxAsset | null;
  onSelect: (id: string) => void;
  onRename: (id: string, name: string) => void;
  onToggle: (id: string) => void;
  onZIndex: (id: string, delta: number) => void;
  onUpdate: (id: string, patch: Partial<ParallaxAsset>) => void;
  onClose: () => void;
}) {
  const current = assets.filter((asset) => asset.sectionKey === section && asset.viewport === viewport);
  const drawer = (
    <div className="flex h-full flex-col bg-white">
      <div className="flex items-center justify-between gap-3 border-b border-stone-200 px-4 py-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-stone-400">Studio Drawer</p>
          <p className="text-sm font-semibold text-stone-900">{PARALLAX_SECTION_LABEL[section]}</p>
          <p className="text-[11px] text-stone-400">{PARALLAX_VIEWPORT_LABEL[viewport]}</p>
        </div>
        <button type="button" onClick={onClose} className={`${C.btn} ${C.outline} xl:hidden`}>
          Tutup
        </button>
      </div>
      <div className="border-b border-stone-200 px-4 py-3">
        <Seg value={activeTab} onChange={setActiveTab} options={[{ id: "layers", label: "Layers" }, { id: "inspector", label: "Inspector" }]} />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        {activeTab === "layers" ? (
          current.length ? (
            <div className="space-y-3">
              {current.map((asset) => (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => onSelect(asset.id)}
                  className={`w-full rounded-2xl border p-3 text-left transition ${selected?.id === asset.id ? "border-terra bg-terra/5" : "border-stone-200 hover:border-stone-300"}`}
                >
                  <div className="flex items-center gap-3">
                    <div className="grid h-14 w-14 flex-none place-items-center overflow-hidden rounded-xl bg-stone-50">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={asset.imageUrl} alt={asset.assetName} className="max-h-full w-auto max-w-full object-contain" />
                    </div>
                    <div className="min-w-0 flex-1 space-y-2">
                      <input
                        value={asset.assetName}
                        onChange={(event) => onRename(asset.id, event.target.value)}
                        className="w-full rounded-lg border border-stone-200 bg-white px-2 py-1.5 text-sm font-semibold text-stone-900 focus:border-terra focus:outline-none focus:ring-2 focus:ring-terra/15"
                      />
                      <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-stone-400">
                        <span>Z {asset.zIndex}</span>
                        <span>·</span>
                        <span>{asset.isVisible ? "Visible" : "Hidden"}</span>
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <button type="button" onClick={(event) => { event.stopPropagation(); onToggle(asset.id); }} className={`${C.btn} ${C.outline} !px-2.5 !py-1`}>
                      {asset.isVisible ? "Hide" : "Show"}
                    </button>
                    <div className="flex items-center gap-2">
                      <button type="button" onClick={(event) => { event.stopPropagation(); onZIndex(asset.id, -1); }} className={`${C.btn} ${C.outline} !px-2.5 !py-1`}>
                        -1
                      </button>
                      <button type="button" onClick={(event) => { event.stopPropagation(); onZIndex(asset.id, 1); }} className={`${C.btn} ${C.outline} !px-2.5 !py-1`}>
                        +1
                      </button>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-stone-300 bg-stone-50 px-4 py-6 text-sm text-stone-500">
              Belum ada layer di section ini. Gunakan tombol <b>+ Add Asset</b> untuk mulai menyusun adegan.
            </div>
          )
        ) : selected ? (
          <div className="space-y-4">
            <Field label="Nama layer">
              <TextF value={selected.assetName} onChange={(value) => onUpdate(selected.id, { assetName: value })} />
            </Field>
            <Slider label="Scale" value={selected.scale} min={0.1} max={3} step={0.05} digits={2} unit="x" onChange={(value) => onUpdate(selected.id, { scale: value })} />
            <Slider label="Rotation" value={selected.rotate} min={-180} max={180} step={1} unit="°" onChange={(value) => onUpdate(selected.id, { rotate: value })} />
            <Slider label="Parallax speed" value={selected.parallaxSpeed} min={-1} max={1} step={0.05} digits={2} onChange={(value) => onUpdate(selected.id, { parallaxSpeed: value })} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="X%">
                <input
                  type="number"
                  step="0.1"
                  value={selected.posX}
                  onChange={(event) => onUpdate(selected.id, { posX: Number(event.target.value) })}
                  className={`${C.input} tabular-nums`}
                />
              </Field>
              <Field label="Y%">
                <input
                  type="number"
                  step="0.1"
                  value={selected.posY}
                  onChange={(event) => onUpdate(selected.id, { posY: Number(event.target.value) })}
                  className={`${C.input} tabular-nums`}
                />
              </Field>
            </div>
            <div className="flex items-center justify-between rounded-2xl border border-stone-200 px-3 py-3">
              <div>
                <p className="text-sm font-semibold text-stone-900">Ambient float</p>
                <p className="text-xs text-stone-500">Naik-turun lembut saat idle.</p>
              </div>
              <Toggle on={selected.ambientFloat} onChange={(value) => onUpdate(selected.id, { ambientFloat: value })} />
            </div>
            <div className="flex items-center justify-between rounded-2xl border border-stone-200 px-3 py-3">
              <div>
                <p className="text-sm font-semibold text-stone-900">Visible</p>
                <p className="text-xs text-stone-500">Sembunyikan tanpa menghapus layer.</p>
              </div>
              <Toggle on={selected.isVisible} onChange={(value) => onUpdate(selected.id, { isVisible: value })} />
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-stone-50 px-4 py-6 text-sm text-stone-500">
            Pilih salah satu layer di canvas atau tab <b>Layers</b> untuk membuka inspector.
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden h-[calc(100vh-56px)] border-l border-stone-200 bg-white xl:block xl:w-[300px]">{drawer}</aside>
      {open && (
        <div className="fixed inset-0 z-[360] bg-black/30 xl:hidden">
          <div className="ml-auto h-full w-[300px] max-w-full shadow-2xl">{drawer}</div>
        </div>
      )}
    </>
  );
}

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
  const [savedParallax, setSavedParallax] = useState<ParallaxAsset[]>(DEFAULT_PARALLAX_ASSETS);
  const [draftParallax, setDraftParallax] = useState<ParallaxAsset[]>(DEFAULT_PARALLAX_ASSETS);
  const [history, setHistory] = useState<ParallaxAsset[][]>([]);
  const [future, setFuture] = useState<ParallaxAsset[][]>([]);
  const [wishes, setWishes] = useState<WishDTO[]>([]);
  const [busy, setBusy] = useState(false);
  const [studioSection, setStudioSection] = useState<ParallaxSectionKey>("hero");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [viewport, setViewport] = useState<StudioViewport>("mobile");
  const [zoom, setZoom] = useState<StudioZoom>("fit");
  const [testParallax, setTestParallax] = useState(false);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>("layers");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [assetModalOpen, setAssetModalOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const { show, node } = useToast();

  const dirtySettings = useMemo(() => JSON.stringify(draft) !== JSON.stringify(saved), [draft, saved]);
  const dirtyLayout = useMemo(() => JSON.stringify(draftParallax) !== JSON.stringify(savedParallax), [draftParallax, savedParallax]);
  const dirty = dirtySettings || dirtyLayout;
  const selected = draftParallax.find((asset) => asset.id === selectedId && asset.viewport === (viewport as ParallaxViewportKey)) ?? null;

  useEffect(() => {
    if (authed) forceInitSettings(draft);
  }, [authed, draft]);

  useEffect(() => {
    const current = draftParallax.filter((asset) => asset.sectionKey === studioSection && asset.viewport === (viewport as ParallaxViewportKey));
    if (!current.some((asset) => asset.id === selectedId)) setSelectedId(current[0]?.id ?? null);
  }, [draftParallax, selectedId, studioSection, viewport]);

  const pushHistory = useCallback((snapshot?: ParallaxAsset[]) => {
    const base = snapshot ?? draftParallax;
    setHistory((items) => [...items.slice(-29), sortParallaxAssets(base)]);
    setFuture([]);
  }, [draftParallax]);

  const replaceLayout = useCallback((next: ParallaxAsset[]) => {
    setDraftParallax(sortParallaxAssets(next));
  }, []);

  const mutateLayout = useCallback(
    (recipe: (current: ParallaxAsset[]) => ParallaxAsset[]) => {
      pushHistory();
      replaceLayout(recipe(draftParallax));
    },
    [draftParallax, pushHistory, replaceLayout],
  );

  const updateAsset = useCallback((id: string, patch: Partial<ParallaxAsset>) => {
    setDraftParallax((current) => sortParallaxAssets(current.map((asset) => (asset.id === id ? { ...asset, ...patch } : asset))));
  }, []);

  const captureGesture = useCallback(() => pushHistory(), [pushHistory]);

  const set = useCallback((patch: Partial<Settings>) => setDraft((current) => ({ ...current, ...patch })), []);

  const loadWishes = useCallback(async () => {
    try {
      setWishes(await api.getWishes());
    } catch {
      /* no-op */
    }
  }, [api]);

  const login = useCallback(
    async (candidate: string, silent = false) => {
      setChecking(true);
      setLoginErr("");
      try {
        const value = candidate.trim();
        await api.login(value);
        const [settingsData, parallaxData] = await Promise.all([
          api.getSettings().catch(() => null),
          api.getParallaxAssets().catch(() => []),
        ]);
        const merged = mergeSettings(settingsData);
        const layout = sortParallaxAssets(parallaxData.length ? parallaxData : DEFAULT_PARALLAX_ASSETS);
        sessionStorage.setItem(PIN_KEY, value);
        setPin(value);
        setSaved(merged);
        setDraft(merged);
        setSavedParallax(layout);
        setDraftParallax(layout);
        setHistory([]);
        setFuture([]);
        setAuthed(true);
        setSelectedId(
          layout.find((asset) => asset.sectionKey === studioSection && asset.viewport === "mobile")?.id ??
            layout.find((asset) => asset.sectionKey === studioSection)?.id ??
            layout[0]?.id ??
            null,
        );
        void loadWishes();
      } catch (error) {
        if (!silent) setLoginErr(error instanceof Error ? error.message : "PIN salah. Coba lagi.");
        else sessionStorage.removeItem(PIN_KEY);
      } finally {
        setChecking(false);
      }
    },
    [api, loadWishes, studioSection],
  );

  useEffect(() => {
    const stored = sessionStorage.getItem(PIN_KEY);
    if (stored) void login(stored, true);
  }, [login]);

  useEffect(() => {
    if (!authed) return;
    const id = window.setInterval(() => void loadWishes(), 20_000);
    return () => window.clearInterval(id);
  }, [authed, loadWishes]);

  useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  const saveAll = async () => {
    setBusy(true);
    try {
      let nextSettings = saved;
      let nextLayout = savedParallax;
      const newPin = draft.adminPin.trim();
      if (dirtySettings) {
        nextSettings = await api.putSettings({ ...draft, updatedAt: Date.now() }, pin);
      }
      if (dirtyLayout) {
        nextLayout = await api.putParallaxAssets(pin, draftParallax);
      }
      setSaved(nextSettings);
      setDraft(nextSettings);
      setSavedParallax(nextLayout);
      setDraftParallax(nextLayout);
      setHistory([]);
      setFuture([]);
      if (newPin && newPin !== pin) {
        setPin(newPin);
        sessionStorage.setItem(PIN_KEY, newPin);
      }
      show("Layout parallax dan konten undangan berhasil disimpan.");
    } catch (error) {
      show(error instanceof Error ? error.message : "Gagal menyimpan studio.", "err");
    } finally {
      setBusy(false);
    }
  };

  const undoLayout = () => {
    if (!history.length) return;
    const previous = history[history.length - 1];
    setHistory((items) => items.slice(0, -1));
    setFuture((items) => [draftParallax, ...items].slice(0, 20));
    setDraftParallax(previous);
  };

  const resetLayout = () => {
    pushHistory();
    setDraftParallax(savedParallax);
  };

  const addAssets = (items: ParallaxAsset[]) => {
    if (!items.length) return;
    mutateLayout((current) => [...current, ...items]);
    setSelectedId(items[0].id);
    setDrawerTab("inspector");
    setDrawerOpen(true);
  };

  const uploadAssets = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    const created: ParallaxAsset[] = [];
    for (const file of Array.from(files)) {
      if (!(file.type.startsWith("image/") || file.name.toLowerCase().endsWith(".svg"))) continue;
      try {
        const blob = file.name.toLowerCase().endsWith(".svg") ? file : await prepareRaw(file, 2200);
        const url = await api.upload(pin, blob, `parallax-${Date.now()}`, {
          bucket: PARALLAX_UPLOAD_BUCKET,
          folder: PARALLAX_UPLOAD_FOLDER,
        });
        created.push(
          createParallaxFromLibrary(
            {
              id: `${Date.now()}-${file.name}`,
              name: file.name.replace(/\.[^.]+$/, "").slice(0, 42) || "Layer baru",
              imageUrl: url,
              suggestedScale: 0.7,
              suggestedSection: studioSection,
            },
            studioSection,
            viewport as ParallaxViewportKey,
          ),
        );
      } catch (error) {
        show(error instanceof Error ? error.message : `Gagal mengunggah ${file.name}.`, "err");
      }
    }
    if (created.length) {
      addAssets(created);
      show(`${created.length} aset ditambahkan ke canvas.`);
    }
    setUploading(false);
  };

  const library = useMemo(() => {
    const seen = new Set<string>();
    return [
      ...BUILTIN_PARALLAX_LIBRARY,
      ...draftParallax
        .filter((asset) => {
          const key = `${asset.imageUrl}::${asset.assetName}`;
          if (!asset.imageUrl || seen.has(key)) return false;
          seen.add(key);
          return true;
        })
        .map((asset, index) => ({
          id: `${asset.id}-${index}`,
          name: asset.assetName,
          imageUrl: asset.imageUrl,
          suggestedSection: asset.sectionKey,
          suggestedScale: asset.scale,
        })),
    ];
  }, [draftParallax]);

  const ctx = useMemo(
    () => ({
      pin,
      api,
      toast: show,
      focus: (id: string) => setStudioSection(focusToSection(id)),
    }),
    [api, pin, show],
  );

  const props: TabProps = { cfg: draft, set };

  if (!authed) {
    return (
      <main className="grid min-h-screen place-items-center bg-[radial-gradient(circle_at_top,#fdfaf4,#f1e6d8)] px-6">
        <form
          className="w-full max-w-sm rounded-[2rem] border border-white/70 bg-white/92 p-8 text-center shadow-2xl backdrop-blur"
          onSubmit={(event) => {
            event.preventDefault();
            void login(pinInput);
          }}
        >
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-terra/10 text-3xl">🪄</div>
          <h1 className="mt-4 text-2xl font-bold text-stone-900">Studio Admin Undangan</h1>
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
            onChange={(event) => setPinInput(event.target.value)}
            className="mt-6 w-full rounded-2xl border border-stone-200 p-3 text-center text-2xl tracking-[0.4em] focus:border-terra focus:outline-none focus:ring-2 focus:ring-terra/25"
          />
          {loginErr && <p className="mt-3 text-sm font-semibold text-red-600">{loginErr}</p>}
          <button type="submit" disabled={checking || !pinInput} className="mt-4 w-full rounded-2xl bg-terra py-3 font-bold text-white transition hover:brightness-110 disabled:opacity-50">
            {checking ? "Memeriksa…" : "Masuk"}
          </button>
          <a href={homeHref()} className="mt-4 inline-block text-sm text-stone-400 hover:text-terra">
            ← Lihat undangan
          </a>
        </form>
      </main>
    );
  }

  return (
    <AdminContext.Provider value={ctx}>
      <div className="min-h-screen bg-[#f5f1ea] text-stone-900">
        {node}
        <AssetModal
          open={assetModalOpen}
          busy={uploading}
          library={library}
          section={studioSection}
          onClose={() => setAssetModalOpen(false)}
          onPick={(imageUrl, name, scaleValue) => {
            addAssets([
              createParallaxFromLibrary(
                {
                  id: `${imageUrl}-${Date.now()}`,
                  imageUrl,
                  name,
                  suggestedScale: scaleValue,
                  suggestedSection: studioSection,
                },
                studioSection,
                viewport as ParallaxViewportKey,
              ),
            ]);
            setAssetModalOpen(false);
          }}
          onUpload={uploadAssets}
        />

        <header className="sticky top-0 z-[340] flex h-14 items-center gap-3 border-b border-stone-200 bg-white/92 px-3 backdrop-blur sm:px-4">
          <Seg value={studioSection} onChange={setStudioSection} options={PARALLAX_SECTIONS.map((id) => ({ id, label: PARALLAX_SECTION_LABEL[id] }))} />
          <button type="button" className={`${C.btn} ${C.primary}`} onClick={() => setAssetModalOpen(true)}>
            + Add Asset
          </button>
          <div className="hidden items-center gap-2 lg:flex">
            <Seg
              value={viewport}
              onChange={setViewport}
              options={[
                { id: "mobile", label: `Mobile ${PARALLAX_MOBILE_VIEWPORT.width}×${PARALLAX_MOBILE_VIEWPORT.height}` },
                { id: "desktop", label: "Desktop" },
              ]}
            />
            <Seg value={zoom} onChange={setZoom} options={[{ id: "fit", label: "Fit" }, { id: "75", label: "75%" }, { id: "100", label: "100%" }]} />
          </div>
          <div className="hidden items-center gap-2 lg:flex">
            <span className="text-xs font-semibold text-stone-500">Test Parallax</span>
            <Toggle on={testParallax} onChange={setTestParallax} label="Test Parallax" />
          </div>
          <span className={`ml-auto inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.18em] ${dirty ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-emerald-700"}`}>
            {busy ? "Menyimpan" : dirty ? "Unsaved" : "Saved"}
          </span>
          <button type="button" className={`${C.btn} ${C.outline}`} disabled={!history.length} onClick={undoLayout}>
            Undo
          </button>
          <button type="button" className={`${C.btn} ${C.outline}`} disabled={!dirtyLayout} onClick={resetLayout}>
            Reset
          </button>
          <button type="button" className={`${C.btn} ${C.outline} xl:hidden`} onClick={() => setDrawerOpen(true)}>
            Layers
          </button>
          <a href={homeHref()} target="_blank" rel="noreferrer" className={`${C.btn} ${C.outline} hidden sm:inline-flex`}>
            Preview /
          </a>
          <button type="button" className={`${C.btn} ${C.primary}`} disabled={busy || !dirty} onClick={saveAll}>
            {busy ? "Saving…" : "Save Layout"}
          </button>
        </header>

        <div className="grid gap-0 xl:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0 px-3 py-4 sm:px-4">
            <div className="grid gap-4 rounded-[2rem] border border-stone-200 bg-white/70 p-3 shadow-[0_20px_60px_rgba(34,28,22,0.06)] backdrop-blur lg:grid-cols-[minmax(0,1fr)_280px] xl:grid-cols-1">
              <div className="flex flex-wrap items-center gap-2 xl:hidden">
                <Seg value={viewport} onChange={setViewport} options={[{ id: "mobile", label: "Mobile 402×874" }, { id: "desktop", label: "Desktop" }]} />
                <Seg value={zoom} onChange={setZoom} options={[{ id: "fit", label: "Fit" }, { id: "75", label: "75%" }, { id: "100", label: "100%" }]} />
                <div className="ml-auto flex items-center gap-2">
                  <span className="text-xs font-semibold text-stone-500">Test Parallax</span>
                  <Toggle on={testParallax} onChange={setTestParallax} label="Test Parallax" />
                </div>
              </div>
              <ParallaxStudioCanvas
                assets={draftParallax}
                section={studioSection}
                selectedId={selectedId}
                viewport={viewport}
                zoom={zoom}
                testParallax={testParallax}
                onSelect={(id) => {
                  setSelectedId(id);
                  if (id) setDrawerTab("inspector");
                }}
                onBeginGesture={captureGesture}
                onAssetChange={updateAsset}
                onZIndex={(id, delta) => mutateLayout((current) => current.map((asset) => (asset.id === id ? { ...asset, zIndex: asset.zIndex + delta } : asset)))}
                onDuplicate={(id) => {
                  const original = draftParallax.find((asset) => asset.id === id);
                  if (!original) return;
                  const next = duplicateParallaxAsset(original);
                  addAssets([next]);
                }}
                onDelete={(id) => {
                  mutateLayout((current) => current.filter((asset) => asset.id !== id));
                  setSelectedId(null);
                }}
              />
              <div className="rounded-[1.75rem] border border-stone-200 bg-white">
                <div className="border-b border-stone-200 px-4 py-3">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-stone-400">Content Editors</p>
                  <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                    {TABS.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setTab(item.id)}
                        className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition ${tab === item.id ? "bg-terra text-white" : "bg-stone-100 text-stone-600 hover:bg-stone-200"}`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-5 px-4 py-5 sm:px-5">
                  {tab === "ringkasan" && <RingkasanTab {...props} wishes={wishes} goto={(target) => setTab(target as TabId)} />}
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
              </div>
            </div>
          </div>

          <DrawerPanel
            open={drawerOpen}
            activeTab={drawerTab}
            setActiveTab={setDrawerTab}
            assets={draftParallax}
            section={studioSection}
            viewport={viewport as ParallaxViewportKey}
            selected={selected}
            onSelect={(id) => {
              setSelectedId(id);
              setDrawerTab("inspector");
              setDrawerOpen(true);
            }}
            onRename={(id, name) => updateAsset(id, { assetName: name })}
            onToggle={(id) => mutateLayout((current) => current.map((asset) => (asset.id === id ? { ...asset, isVisible: !asset.isVisible } : asset)))}
            onZIndex={(id, delta) => mutateLayout((current) => current.map((asset) => (asset.id === id ? { ...asset, zIndex: asset.zIndex + delta } : asset)))}
            onUpdate={(id, patch) => {
              pushHistory();
              updateAsset(id, patch);
            }}
            onClose={() => setDrawerOpen(false)}
          />
        </div>

        <div className="flex items-center justify-between px-4 pb-6 pt-2 text-xs text-stone-400">
          <button
            type="button"
            className="transition hover:text-stone-700"
            onClick={() => {
              sessionStorage.removeItem(PIN_KEY);
              window.location.reload();
            }}
          >
            Keluar dari studio
          </button>
          <span>{adminHref()}</span>
        </div>
      </div>
    </AdminContext.Provider>
  );
}
