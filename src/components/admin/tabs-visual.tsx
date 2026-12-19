"use client";

import { useEffect, useRef, useState } from "react";
import { ART_KEYS, ART_META, DECOR_KEYS, DECOR_META, useArt, useDecor, type ArtKey } from "@/lib/art";
import { SCENE_KEYS, SCENE_FILES } from "@/lib/scene";
import { FONT_OPTIONS, FONT_PRESETS, FONT_ROLE_INFO, fontStack, loadFonts, type FontRole } from "@/lib/fonts";
import { mediaSrc } from "@/lib/media";
import {
  DEFAULT_CALENDAR_PHOTO,
  DEFAULT_CALENDAR_THREAD,
  DEFAULT_FONTS,
  DEFAULT_FX,
  DEFAULT_GALLERY_ITEMS,
  DEFAULT_THEME,
  FRAME_KINDS,
  FX_PRESETS,
  type FrameKind,
  type FxSettings,
  type GalleryItem,
  type PetalKind,
  type RevealStyle,
  type StoryItem,
  type ThemeSettings,
} from "@/lib/settings";
import { Card, C, ColorF, Field, ImageSlot, prepareRaw, SelectF, Seg, Slider, TextF, AreaF, Toggle, ToggleRow, useAdmin, type TabProps } from "./ui";

/* ═════════════ GAMBAR ═════════════ */

const STORY_ART: ArtKey[] = ["meet", "picnic", "trip", "proposal", "closing"];
const STICKER_KEYS = ART_KEYS.filter((k) => !["hero", "bride", "groom", "closing"].includes(k));
const TILTS = [-2, 1.6, -1.2, 2, -1.8, 1.2];

function Move({ i, n, onMove, onRemove }: { i: number; n: number; onMove: (d: number) => void; onRemove: () => void }) {
  return (
    <div className="flex flex-none flex-col gap-1">
      <button type="button" aria-label="Naikkan" disabled={i === 0} onClick={() => onMove(-1)} className={`${C.btn} ${C.outline} !px-2.5 !py-1`}>
        ↑
      </button>
      <button type="button" aria-label="Turunkan" disabled={i === n - 1} onClick={() => onMove(1)} className={`${C.btn} ${C.outline} !px-2.5 !py-1`}>
        ↓
      </button>
      <button type="button" aria-label="Hapus" onClick={onRemove} className={`${C.btn} ${C.danger} !px-2.5 !py-1`}>
        ✕
      </button>
    </div>
  );
}

function reorder<T>(list: T[], i: number, d: number): T[] {
  const j = i + d;
  if (j < 0 || j >= list.length) return list;
  const a = [...list];
  [a[i], a[j]] = [a[j], a[i]];
  return a;
}

export function GambarTab({ cfg, set }: TabProps) {
  const A = useArt();
  const D = useDecor();
  const { api, pin, toast } = useAdmin();
  const cfgRef = useRef(cfg);
  cfgRef.current = cfg;
  const [busy, setBusy] = useState(false);
  const files = useRef<HTMLInputElement>(null);

  const setAsset = (k: string, v: string) => {
    const a = { ...cfg.assets };
    if (v) a[k] = v;
    else delete a[k];
    set({ assets: a });
  };
  const updStory = (i: number, p: Partial<StoryItem>) => set({ stories: cfg.stories.map((s, j) => (j === i ? { ...s, ...p } : s)) });
  const updGal = (i: number, p: Partial<GalleryItem>) => set({ gallery: cfg.gallery.map((g, j) => (j === i ? { ...g, ...p } : g)) });

  const addPhotos = async (list: FileList | null) => {
    if (!list?.length) return;
    setBusy(true);
    const added: GalleryItem[] = [];
    for (const f of Array.from(list)) {
      if (!f.type.startsWith("image/")) continue;
      try {
        const blob = await prepareRaw(f, 1600);
        if (blob.size > api.limits.image) {
          toast(`${f.name}: ukuran terlalu besar.`, "err");
          continue;
        }
        const src = await api.upload(pin, blob, `gallery-${Date.now()}`);
        const n = cfgRef.current.gallery.length + added.length;
        added.push({ src, caption: f.name.replace(/\.[^.]+$/, "").slice(0, 40), kind: FRAME_KINDS[n % FRAME_KINDS.length].id, tilt: TILTS[n % TILTS.length] });
      } catch (e) {
        toast(e instanceof Error ? e.message : `Gagal mengunggah ${f.name}`, "err");
      }
    }
    if (added.length) {
      set({ gallery: [...cfgRef.current.gallery, ...added] });
      toast(`${added.length} foto ditambahkan ke galeri.`);
    }
    setBusy(false);
  };

  return (
    <>
      <Card title="Sampul & foto utama" desc="Foto yang pertama kali dilihat tamu." focusId="beranda">
        <div className="grid gap-5">
          <ImageSlot label="Sampul & hero" slot="hero" aspect={3 / 4} value={cfg.heroCoverPhoto} onChange={(v) => set({ heroCoverPhoto: v })} fallback={A.hero} hint="Potret 3:4 — dipakai di sampul klasik (lingkaran) dan gambar pratinjau saat link dibagikan." />
          <ImageSlot label="Foto penutup" slot="closing" aspect={3 / 2} value={cfg.closingPhoto} onChange={(v) => set({ closingPhoto: v })} fallback={A.closing} hint="Lanskap 3:2 — bagian paling bawah undangan." />
          <ImageSlot label="Foto kalender (opsional)" slot="calendar" aspect={1} value={cfg.calendarPhoto} fallback={DEFAULT_CALENDAR_PHOTO} onChange={(v) => set({ calendarPhoto: v })} hint="Menggantikan ilustrasi kalender di section hitung mundur. Kosongkan untuk memakai ilustrasi bawaan (tanggal 16 dilingkari)." resetLabel="Pakai gambar bawaan" />
          <div className="grid gap-4 sm:col-span-2 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <ToggleRow label="Animasi benang tarik-menarik" desc="Benang yang ditarik dua tangan menggantung di tepi atas kalender dan bergerak bolak-balik." on={cfg.showCalendarThread} onChange={(v) => set({ showCalendarThread: v })} />
            </div>
            <ImageSlot label="Gambar benang" slot="calendar-thread" checker thumb="h-24 w-24" value={cfg.calendarThread} fallback={DEFAULT_CALENDAR_THREAD} onChange={(v) => set({ calendarThread: v })} hint="PNG/WebP bertransparan, tangan di kiri-kanan. Kosongkan untuk memakai gambar bawaan." resetLabel="Pakai gambar bawaan" />
          </div>
        </div>
      </Card>

      <Card title="Mempelai" focusId="mempelai">
        <div className="grid gap-5 sm:grid-cols-2">
          <ImageSlot label="Mempelai wanita" slot="bride" aspect={1} value={cfg.bridePhoto} onChange={(v) => set({ bridePhoto: v })} fallback={A.bride} />
          <ImageSlot label="Mempelai pria" slot="groom" aspect={1} value={cfg.groomPhoto} onChange={(v) => set({ groomPhoto: v })} fallback={A.groom} />
          <ImageSlot label="Foto asli wanita (saat ditahan)" slot="bride-real" aspect={1} value={cfg.bridePhotoReal} onChange={(v) => set({ bridePhotoReal: v })} hint="Tampil selama foto ditahan tamu, kembali saat dilepas." resetLabel="Hapus foto asli" />
          <ImageSlot label="Foto asli pria (saat ditahan)" slot="groom-real" aspect={1} value={cfg.groomPhotoReal} onChange={(v) => set({ groomPhotoReal: v })} hint="Tampil selama foto ditahan tamu, kembali saat dilepas." resetLabel="Hapus foto asli" />
        </div>
      </Card>

      <Card title="Peta lokasi" desc="Gambar peta/denah di kartu “Lokasi Acara”. Bila diketuk tamu, Google Maps terbuka." focusId="acara">
        <ImageSlot slot="maps" thumb="h-28 w-40" value={cfg.mapsPhoto} onChange={(v) => set({ mapsPhoto: v })} resetLabel="Hapus gambar peta" hint="Rasio bebas — screenshot Google Maps atau denah gedung." />
      </Card>

      <Card
        title="Love Story"
        desc="Teks dan foto tiap babak. Susun urutan dengan tombol panah."
        focusId="cerita"
        right={
          <button type="button" className={`${C.btn} ${C.outline}`} onClick={() => set({ stories: [...cfg.stories, { date: "Tanggal", title: "Babak baru", text: "", caption: "", img: `art:${STORY_ART[cfg.stories.length % 5]}` }] })}>
            + Babak
          </button>
        }
      >
        <div className="space-y-4">
          {cfg.stories.map((st, i) => (
            <div key={i} className="rounded-xl border border-stone-200 p-4">
              <div className="flex gap-3">
                <div className="min-w-0 flex-1 space-y-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Penanda waktu">
                      <TextF value={st.date} onChange={(v) => updStory(i, { date: v })} />
                    </Field>
                    <Field label="Judul">
                      <TextF value={st.title} onChange={(v) => updStory(i, { title: v })} />
                    </Field>
                  </div>
                  <Field label="Cerita">
                    <AreaF rows={3} value={st.text} onChange={(v) => updStory(i, { text: v })} />
                  </Field>
                  <Field label="Keterangan foto">
                    <TextF value={st.caption} onChange={(v) => updStory(i, { caption: v })} />
                  </Field>
                  <ImageSlot
                    label="Foto"
                    slot={`story-${i}`}
                    aspect={5 / 4}
                    thumb="h-20 w-24"
                    value={st.img.startsWith("art:") ? "" : st.img}
                    fallback={mediaSrc(st.img) || A[STORY_ART[i % 5]]}
                    onChange={(v) => updStory(i, { img: v || `art:${STORY_ART[i % 5]}` })}
                  />
                </div>
                <Move i={i} n={cfg.stories.length} onMove={(d) => set({ stories: reorder(cfg.stories, i, d) })} onRemove={() => set({ stories: cfg.stories.filter((_, j) => j !== i) })} />
              </div>
            </div>
          ))}
          {cfg.stories.length === 0 && <p className="text-sm text-stone-400">Belum ada babak. Section Love Story akan tersembunyi otomatis.</p>}
        </div>
      </Card>

      <Card
        title="Galeri foto"
        desc="Tambah banyak foto sekaligus, ganti bingkai, miringkan, dan susun urutannya."
        focusId="galeri"
        right={
          <div className="flex gap-2">
            <button type="button" className={`${C.btn} ${C.primary}`} disabled={busy} onClick={() => files.current?.click()}>
              {busy ? "Mengunggah…" : "+ Tambah foto"}
            </button>
          </div>
        }
      >
        <input
          ref={files}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => {
            void addPhotos(e.target.files);
            e.target.value = "";
          }}
        />
        <div className="mb-4 rounded-xl border border-dashed border-terra/40 bg-terra/5 p-3">
          <p className="mb-2 text-xs font-bold text-stone-700">🗺️ Gambar peta lokasi</p>
          <ImageSlot slot="maps" thumb="h-24 w-36" value={cfg.mapsPhoto} onChange={(v) => set({ mapsPhoto: v })} resetLabel="Pakai peta bawaan" hint="Unggah screenshot Google Maps atau denah gedung — tampil di kartu “Lokasi Acara”. Kosong = ilustrasi peta bawaan." />
        </div>
        <div className="space-y-3">
          {cfg.gallery.map((g, i) => (
            <div key={i} className="flex gap-3 rounded-xl border border-stone-200 p-3">
              <ImageSlot slot={`gallery-${i}`} checker thumb="h-28 w-24" value={g.src.startsWith("art:") ? "" : g.src} fallback={mediaSrc(g.src)} onChange={(v) => updGal(i, { src: v || DEFAULT_GALLERY_ITEMS[i % DEFAULT_GALLERY_ITEMS.length].src })} />
              <div className="min-w-0 flex-1 space-y-2">
                <TextF value={g.caption} onChange={(v) => updGal(i, { caption: v })} placeholder="Keterangan foto" />
                <div className="grid grid-cols-2 gap-2">
                  <SelectF<FrameKind> value={g.kind} options={FRAME_KINDS} onChange={(v) => updGal(i, { kind: v })} />
                  <Slider label="Miring" value={g.tilt} min={-4} max={4} step={0.2} digits={1} unit="°" onChange={(v) => updGal(i, { tilt: v })} />
                </div>
              </div>
              <Move i={i} n={cfg.gallery.length} onMove={(d) => set({ gallery: reorder(cfg.gallery, i, d) })} onRemove={() => set({ gallery: cfg.gallery.filter((_, j) => j !== i) })} />
            </div>
          ))}
          {cfg.gallery.length === 0 && <p className="text-sm text-stone-400">Galeri kosong — section Galeri tersembunyi otomatis.</p>}
        </div>
        <button type="button" className={`${C.btn} ${C.ghost} mt-3`} onClick={() => set({ gallery: DEFAULT_GALLERY_ITEMS })}>
          ↺ Kembalikan galeri bawaan
        </button>
      </Card>

      <Card title="Ilustrasi pelengkap" desc="Dipakai pada stiker melayang, babak cerita bawaan, dan galeri bawaan. Stiker tampil tanpa border/bingkai dengan rasio asli gambar — gunakan PNG/WebP bertransparan.">
        <div className="grid gap-5 sm:grid-cols-2">
          {STICKER_KEYS.map((k) => (
            <ImageSlot key={k} label={ART_META[k].label} slot={`art-${k}`} checker thumb="h-20 w-20" value={cfg.assets[k] ?? ""} fallback={A[k]} onChange={(v) => setAsset(k, v)} />
          ))}
        </div>
      </Card>

      <Card title="Adegan sampul 3D" desc="Lapisan gambar parallax di halaman pembuka. Gunakan PNG/WebP bertransparan; ukuran sama dengan bawaan memberi hasil terbaik. Kosongkan untuk memakai gambar bawaan.">
        <div className="grid gap-5 sm:grid-cols-2">
          {SCENE_KEYS.map((k) => (
            <ImageSlot
              key={k}
              label={SCENE_FILES[k].label}
              hint={SCENE_FILES[k].hint}
              slot={`scene-${k}`}
              checker
              thumb="h-24 w-24"
              value={cfg.assets[`scene:${k}`] ?? ""}
              fallback={SCENE_FILES[k].path}
              onChange={(v) => setAsset(`scene:${k}`, v)}
            />
          ))}
        </div>
      </Card>

      <Card title="Dekorasi bergerak" desc="Gambar bertransparan (PNG/WebP) — jangan pakai JPG agar latar tidak putih. Unggahan tidak dipotong sehingga transparansi tetap utuh.">
        <div className="grid gap-5 sm:grid-cols-2">
          {DECOR_KEYS.map((k) => (
            <ImageSlot key={k} label={DECOR_META[k].label} hint={DECOR_META[k].hint} slot={`decor-${k}`} checker thumb="h-24 w-24" value={cfg.assets[k] ?? ""} fallback={D[k]} onChange={(v) => setAsset(k, v)} />
          ))}
        </div>
      </Card>
    </>
  );
}

/* ═════════════ ANIMASI ═════════════ */

const MICRO: { key: keyof FxSettings; label: string; desc: string }[] = [
  { key: "sway", label: "Goyang daun & sulur", desc: "Ranting dan karangan bunga bergoyang pelan" },
  { key: "float", label: "Melayang", desc: "Stiker, ranting, dan warna palet naik-turun" },
  { key: "beat", label: "Detak hati", desc: "Simbol & dan ikon hati berdenyut" },
  { key: "ripple", label: "Riak lingkaran", desc: "Cincin yang memancar dari foto & ikon" },
  { key: "spin", label: "Berputar", desc: "Lingkaran bunga mengelilingi foto, bunga kecil" },
  { key: "shine", label: "Kilau tombol", desc: "Kilatan cahaya di tombol utama" },
  { key: "ken", label: "Zoom foto (Ken Burns)", desc: "Foto sampul & penutup bergerak perlahan" },
];

const STRUCT: { key: keyof FxSettings; label: string; desc: string }[] = [
  { key: "edgeVines", label: "Sulur di tepi layar", desc: "Menempel di sudut layar saat menggulir" },
  { key: "vines", label: "Sulur di tiap section", desc: "Menjuntai & bergeser mengikuti scroll" },
  { key: "garland", label: "Pembatas karangan bunga", desc: "Garis dekoratif antar section" },
  { key: "sprigs", label: "Ranting melayang", desc: "Ranting kecil di pinggir section" },
  { key: "stickers", label: "Stiker ilustrasi", desc: "Ilustrasi pelengkap melayang di pinggir layar lebar" },
  { key: "twinkles", label: "Bintang berkelip", desc: "Kilau kecil di latar section" },
  { key: "heartsRise", label: "Hati yang naik", desc: "Hati kecil naik dari foto & burung cinta" },
  { key: "scrollBar", label: "Bilah progres scroll", desc: "Garis di atas layar dengan hati berjalan" },
];

export function AnimasiTab({ cfg, set }: TabProps) {
  const fx = cfg.fx;
  const F = (p: Partial<FxSettings>) => set({ fx: { ...fx, ...p } });
  const kinds: { id: PetalKind; label: string }[] = [
    { id: "petal", label: "Kelopak" },
    { id: "leaf", label: "Daun" },
    { id: "heart", label: "Hati" },
  ];
  const toggleKind = (k: PetalKind) => {
    const has = fx.petalKinds.includes(k);
    const next = has ? fx.petalKinds.filter((x) => x !== k) : [...fx.petalKinds, k];
    if (next.length) F({ petalKinds: next });
  };
  const matches = (p: FxSettings) => JSON.stringify(p) === JSON.stringify(fx);

  return (
    <>
      <Card title="Gaya gerak" desc="Pilih satu paket, lalu sesuaikan detailnya di bawah. Hasilnya langsung tampil di panel preview.">
        <div className="grid gap-2 sm:grid-cols-5">
          {FX_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => F(p.fx)}
              className={`rounded-xl border p-3 text-left transition ${matches(p.fx) ? "border-terra bg-terra/5 ring-2 ring-terra/25" : "border-stone-200 hover:border-terra"}`}
            >
              <p className="text-sm font-bold">{p.label}</p>
              <p className="mt-0.5 text-[11px] leading-4 text-stone-500">{p.desc}</p>
            </button>
          ))}
        </div>
        <div className="mt-4 divide-y divide-stone-100">
          <ToggleRow label="Aktifkan semua animasi" desc="Matikan untuk tampilan benar-benar statis (cocok bagi perangkat lama)." on={fx.master} onChange={(v) => F({ master: v })} />
        </div>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <Slider label="Kecepatan gerak" value={fx.speed} min={0.4} max={2} step={0.05} digits={2} unit="×" onChange={(v) => F({ speed: v })} />
          <Slider label="Intensitas dekorasi" value={fx.intensity} min={0} max={1.3} step={0.05} digits={2} unit="×" onChange={(v) => F({ intensity: v })} />
        </div>
      </Card>

      <Card title="Sampul parallax 3D" desc="Halaman pembuka berlapis: gapura, pengantin, semak & bunga bergerak mengikuti kursor, sentuhan, atau kemiringan ponsel. Saat undangan dibuka, kamera maju menembus gapura.">
        <div className="divide-y divide-stone-100">
          <ToggleRow label="Aktifkan sampul 3D" desc="Matikan untuk memakai sampul klasik." on={fx.scene3d} onChange={(v) => F({ scene3d: v })} />
          {fx.scene3d && <ToggleRow label="Ikuti kemiringan ponsel" desc="Gerak 3D mengikuti sensor gyro (iPhone akan meminta izin lewat tombol kecil)." on={fx.sceneTilt} onChange={(v) => F({ sceneTilt: v })} />}
          {fx.scene3d && <ToggleRow label="Daun berjatuhan" desc="Lembar daun melayang pada beberapa kedalaman." on={fx.sceneLeaves} onChange={(v) => F({ sceneLeaves: v })} />}
        </div>
        {fx.scene3d && <Slider label="Kedalaman 3D" value={fx.sceneStrength} min={0.3} max={2} step={0.1} digits={1} unit="×" onChange={(v) => F({ sceneStrength: v })} />}
      </Card>

      <Card title="Animasi muncul saat menggulir">
        <div className="mb-4">
          <p className={C.label}>Gaya</p>
          <Seg<RevealStyle>
            value={fx.reveal}
            onChange={(v) => F({ reveal: v })}
            options={[
              { id: "original", label: "Bervariasi (asli)" },
              { id: "slide", label: "Geser naik" },
              { id: "fade", label: "Pudar" },
              { id: "zoom", label: "Zoom" },
              { id: "none", label: "Tanpa" },
            ]}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Slider label="Durasi" value={fx.revealDuration} min={200} max={2200} step={50} unit=" ms" onChange={(v) => F({ revealDuration: v })} />
          <Slider label="Jarak geser" value={fx.revealDistance} min={0} max={2} step={0.1} digits={1} unit="×" onChange={(v) => F({ revealDistance: v })} />
        </div>
        <div className="mt-2 divide-y divide-stone-100">
          <ToggleRow label="Parallax" desc="Dekorasi bergeser sedikit berbeda saat scroll." on={fx.parallax} onChange={(v) => F({ parallax: v })} />
        </div>
        {fx.parallax && <Slider label="Kekuatan parallax" value={fx.parallaxStrength} min={0.2} max={2} step={0.1} digits={1} unit="×" onChange={(v) => F({ parallaxStrength: v })} />}
      </Card>

      <Card title="Kelopak & hati jatuh">
        <ToggleRow label="Tampilkan kelopak jatuh" on={fx.petals} onChange={(v) => F({ petals: v })} />
        {fx.petals && (
          <div className="mt-2 space-y-4">
            <div>
              <p className={C.label}>Bentuk</p>
              <div className="flex flex-wrap gap-2">
                {kinds.map((k) => (
                  <button key={k.id} type="button" onClick={() => toggleKind(k.id)} className={`${C.btn} ${fx.petalKinds.includes(k.id) ? C.primary : C.outline}`}>
                    {k.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <Slider label="Jumlah" value={fx.petalCount} min={2} max={40} onChange={(v) => F({ petalCount: v })} />
              <Slider label="Kecepatan jatuh" value={fx.petalSpeed} min={0.4} max={2.5} step={0.1} digits={1} unit="×" onChange={(v) => F({ petalSpeed: v })} />
              <Slider label="Ukuran" value={fx.petalSize} min={0.6} max={2} step={0.1} digits={1} unit="×" onChange={(v) => F({ petalSize: v })} />
            </div>
          </div>
        )}
      </Card>

      <Card title="Sentuhan & tekstur">
        <ToggleRow label="Hati beterbangan saat disentuh" desc="Ledakan hati kecil di titik yang diketuk tamu." on={fx.tapBurst} onChange={(v) => F({ tapBurst: v })} />
        {fx.tapBurst && <Slider label="Jumlah hati per sentuhan" value={fx.tapBurstCount} min={2} max={16} onChange={(v) => F({ tapBurstCount: v })} />}
        <div className="mt-2 divide-y divide-stone-100">
          <ToggleRow label="Tekstur kertas" desc="Butiran halus di seluruh halaman." on={fx.paperGrain} onChange={(v) => F({ paperGrain: v })} />
        </div>
        {fx.paperGrain && <Slider label="Kekuatan tekstur" value={fx.grainOpacity} min={0.05} max={0.9} step={0.05} digits={2} onChange={(v) => F({ grainOpacity: v })} />}
      </Card>

      <Card title="Dekorasi">
        <div className="divide-y divide-stone-100">
          <ToggleRow label="Karangan bunga di sudut" desc="Mekar saat section terlihat." on={fx.flora} onChange={(v) => F({ flora: v })} />
        </div>
        {fx.flora && <Slider label="Ukuran karangan bunga" value={fx.floraScale} min={0.4} max={1.6} step={0.05} digits={2} unit="×" onChange={(v) => F({ floraScale: v })} />}
        <div className="mt-2 divide-y divide-stone-100">
          {STRUCT.map((s) => (
            <ToggleRow key={s.key} label={s.label} desc={s.desc} on={fx[s.key] as boolean} onChange={(v) => F({ [s.key]: v } as Partial<FxSettings>)} />
          ))}
        </div>
      </Card>

      <Card title="Gerakan kecil" desc="Nyalakan/matikan tiap jenis gerakan secara terpisah.">
        <div className="divide-y divide-stone-100">
          {MICRO.map((m) => (
            <div key={m.key} className="flex items-center justify-between gap-4 py-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-stone-800">{m.label}</p>
                <p className="text-xs text-stone-500">{m.desc}</p>
              </div>
              <Toggle on={fx[m.key] as boolean} onChange={(v) => F({ [m.key]: v } as Partial<FxSettings>)} label={m.label} />
            </div>
          ))}
        </div>
        <button type="button" className={`${C.btn} ${C.ghost} mt-3`} onClick={() => F(DEFAULT_FX)}>
          ↺ Kembalikan ke standar
        </button>
      </Card>
    </>
  );
}

/* ═════════════ TEMA & FONT ═════════════ */

const PALETTES: { id: string; label: string; theme: ThemeSettings }[] = [
  { id: "adegan", label: "Adegan Ilustratif", theme: DEFAULT_THEME },
  { id: "bawaan", label: "Terakota & Sage", theme: { terra: "#b5533c", navy: "#2c3e63", sage: "#7d8471", ink: "#1e1b18", paper: "#fdfbf7", paper2: "#f6f1e7", nude: "#e7d3be" } },
  { id: "dusty", label: "Dusty Rose", theme: { terra: "#b4636f", navy: "#4a3b52", sage: "#8f9a86", ink: "#2a2125", paper: "#fdf9f8", paper2: "#f6ecea", nude: "#ecd5d0" } },
  { id: "gold", label: "Navy & Emas", theme: { terra: "#a8873a", navy: "#1f2f54", sage: "#6f7f78", ink: "#171a22", paper: "#fbf9f3", paper2: "#f2eee2", nude: "#e8dcc0" } },
  { id: "forest", label: "Hijau Hutan", theme: { terra: "#9c5a3c", navy: "#27443a", sage: "#6f8a6a", ink: "#1b2420", paper: "#fbfaf5", paper2: "#f1efe3", nude: "#dfd6bd" } },
  { id: "lavender", label: "Lavender Lembut", theme: { terra: "#8e5fa8", navy: "#3a3d6b", sage: "#8a9a8f", ink: "#221f2b", paper: "#fcfaff", paper2: "#f3eefa", nude: "#e6dcf0" } },
];

const COLOR_LABEL: Record<keyof ThemeSettings, string> = {
  terra: "Aksen utama (tombol, hati)",
  navy: "Aksen tua (label, ranting)",
  sage: "Aksen lembut (daun)",
  ink: "Teks",
  paper: "Latar kertas",
  paper2: "Latar section lembut",
  nude: "Semburat hangat",
};

export function TemaTab({ cfg, set }: TabProps) {
  const [ready, setReady] = useState(0);
  useEffect(() => {
    loadFonts([...FONT_PRESETS.flatMap((p) => Object.values(p.fonts)), ...Object.values(FONT_OPTIONS).flat()]);
    const t = window.setTimeout(() => setReady((n) => n + 1), 1200);
    return () => window.clearTimeout(t);
  }, []);
  const roles = Object.keys(FONT_ROLE_INFO) as FontRole[];
  const sameFonts = (f: typeof cfg.fonts) => roles.every((r) => f[r] === cfg.fonts[r]);

  return (
    <>
      <Card title="Pasangan font" desc="Pilih satu paket yang serasi, atau atur font per peran di bawahnya.">
        <div className="grid gap-3 sm:grid-cols-2" key={ready}>
          {FONT_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => set({ fonts: p.fonts })}
              className={`rounded-xl border p-4 text-left transition ${sameFonts(p.fonts) ? "border-terra bg-terra/5 ring-2 ring-terra/25" : "border-stone-200 hover:border-terra"}`}
            >
              <p className="text-4xl leading-none text-terra" style={{ fontFamily: fontStack(p.fonts.hand, "hand") }}>
                Ica & Iwan
              </p>
              <p className="mt-2 text-sm italic text-stone-700" style={{ fontFamily: fontStack(p.fonts.serif, "serif") }}>
                “Ketenangan hati dan kasih sayang.”
              </p>
              <p className="mt-1 text-xs text-stone-500" style={{ fontFamily: fontStack(p.fonts.sans, "sans") }}>
                Sabtu, 21 November 2026
              </p>
              <p className="mt-2 text-[11px] font-bold text-stone-800">
                {p.label} <span className="font-normal text-stone-400">· {p.desc}</span>
              </p>
            </button>
          ))}
        </div>
      </Card>

      <Card title="Font per peran" focusId="salam">
        <div className="grid gap-4">
          {roles.map((r) => (
            <div key={r} className="rounded-xl border border-stone-200 p-3">
              <Field label={FONT_ROLE_INFO[r].label} hint={FONT_ROLE_INFO[r].desc}>
                <SelectF
                  value={cfg.fonts[r]}
                  options={FONT_OPTIONS[r].map((n) => ({ id: n, label: n }))}
                  onChange={(v) => {
                    loadFonts([v]);
                    set({ fonts: { ...cfg.fonts, [r]: v } });
                  }}
                />
              </Field>
              <p className="mt-3 truncate text-2xl text-stone-800" style={{ fontFamily: fontStack(cfg.fonts[r], r) }}>
                {FONT_ROLE_INFO[r].sample}
              </p>
            </div>
          ))}
        </div>
        <button type="button" className={`${C.btn} ${C.ghost} mt-3`} onClick={() => set({ fonts: DEFAULT_FONTS })}>
          ↺ Kembalikan font bawaan
        </button>
      </Card>

      <Card title="Palet warna" desc="Warna mengikuti seluruh undangan: tombol, hati, label, latar kertas, dan bayangan.">
        <div className="mb-4 flex flex-wrap gap-2">
          {PALETTES.map((p) => (
            <button key={p.id} type="button" onClick={() => set({ theme: p.theme })} className={`${C.btn} ${C.outline} !gap-2`}>
              <span className="flex">
                {[p.theme.terra, p.theme.navy, p.theme.sage, p.theme.nude].map((c) => (
                  <span key={c} className="-ml-1 h-4 w-4 rounded-full border border-white first:ml-0" style={{ background: c }} />
                ))}
              </span>
              {p.label}
            </button>
          ))}
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {(Object.keys(COLOR_LABEL) as (keyof ThemeSettings)[]).map((k) => (
            <ColorF key={k} label={COLOR_LABEL[k]} value={cfg.theme[k]} onChange={(v) => set({ theme: { ...cfg.theme, [k]: v } })} />
          ))}
        </div>
      </Card>
    </>
  );
}
