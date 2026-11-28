"use client";

import {
  useCallback, useEffect, useRef, useState, type ChangeEvent,
} from "react";
import { forceInitSettings, saveSettings, useSettings } from "@/lib/store";
import type { WishDTO } from "@/lib/types";
import type { Settings } from "@/lib/settings";
import { mergeSettings } from "@/lib/settings";
import { ATTENDANCE_LABEL } from "@/lib/types";
import {
  buildInviteLink, buildWaUrl, DEFAULT_WA_TEMPLATE,
  hasResponded, normalizeWaPhone, renderWaMessage, type Guest,
} from "@/lib/guest";
import { art } from "@/lib/config";

/* ═══════════════════════════════════════════════════════════════
   HELPER TYPES & UTILS
═══════════════════════════════════════════════════════════════ */

type TabId = "stats" | "mempelai" | "acara" | "media" | "sections" | "tamu" | "ucapan" | "koneksi";

const TABS: { id: TabId; label: string; icon: string }[] = [
  { id: "stats",    label: "Statistik",    icon: "📊" },
  { id: "mempelai", label: "Mempelai",     icon: "💍" },
  { id: "acara",    label: "Acara",        icon: "📅" },
  { id: "media",    label: "Foto & Media", icon: "🖼️" },
  { id: "sections", label: "Tampilan",     icon: "👁️" },
  { id: "tamu",     label: "Tamu & WA",   icon: "✉️" },
  { id: "ucapan",   label: "Ucapan",       icon: "💬" },
  { id: "koneksi",  label: "Koneksi",      icon: "☁️" },
];

/* kelas UI */
const C = {
  card:  "bg-white border border-gray-200 rounded-xl p-5",
  label: "block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1",
  input: "w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-terra/40 focus:border-terra transition",
  btn:   "inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold uppercase tracking-wider rounded-lg transition",
  btnPrimary: "bg-terra text-white hover:bg-terra/90 disabled:opacity-50",
  btnOutline: "border border-gray-300 text-gray-700 hover:border-terra hover:text-terra",
  btnDanger:  "border border-red-200 text-red-500 hover:bg-red-50",
};

const terra = "#b5533c";

function useToast() {
  const [msg, setMsg] = useState<{ text: string; tone: "ok" | "err" | "info" } | null>(null);
  const show = (text: string, tone: "ok" | "err" | "info" = "ok") => {
    setMsg({ text, tone });
    window.setTimeout(() => setMsg(null), 3800);
  };
  const Toast = msg ? (
    <div className={`fixed bottom-6 left-1/2 z-[200] -translate-x-1/2 rounded-xl px-5 py-3 text-sm font-semibold shadow-xl text-white ${
      msg.tone === "ok" ? "bg-green-600" : msg.tone === "err" ? "bg-red-600" : "bg-blue-600"
    }`}>
      {msg.text}
    </div>
  ) : null;
  return { show, Toast };
}

function usePIN() {
  const [pin, setPin] = useState("");
  useEffect(() => {
    const saved = typeof sessionStorage !== "undefined" ? sessionStorage.getItem("ica-admin-pin") : null;
    if (saved) setPin(saved);
  }, []);
  const save = (p: string) => {
    setPin(p);
    try { sessionStorage.setItem("ica-admin-pin", p); } catch { /**/ }
  };
  const h = { "content-type": "application/json", "x-admin-pin": pin };
  return { pin, save, headers: h };
}

/* ═══════════════════════════════════════════════════════════════
   IMAGE CROP COMPONENT
═══════════════════════════════════════════════════════════════ */

interface CropperProps {
  aspect: number; // lebar/tinggi, mis 1 untuk kotak, 4/3 untuk landscape
  onDone: (blob: Blob) => void;
  onCancel: () => void;
  hint?: string;
}

function ImageCropper({ aspect, onDone, onCancel, hint }: CropperProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);
  const [ox, setOx] = useState(0); // offset x dalam gambar
  const [oy, setOy] = useState(0); // offset y
  const [scale, setScale] = useState(1);
  const dragStart = useRef<{ mx: number; my: number; ox: number; oy: number } | null>(null);

  const PREVIEW = 300; // px preview

  const drawPreview = useCallback((offX: number, offY: number, sc: number) => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const h = PREVIEW / aspect;
    canvas.width = PREVIEW;
    canvas.height = h;
    ctx.clearRect(0, 0, PREVIEW, h);
    const scaledW = img.naturalWidth * sc;
    const scaledH = img.naturalHeight * sc;
    ctx.drawImage(img, offX, offY, scaledW, scaledH);
  }, [aspect]);

  const reset = useCallback((img: HTMLImageElement) => {
    const sc = Math.max(PREVIEW / img.naturalWidth, (PREVIEW / aspect) / img.naturalHeight);
    setScale(sc);
    setOx(0);
    setOy(0);
    drawPreview(0, 0, sc);
  }, [aspect, drawPreview]);

  const onFile = (file: File) => {
    const url = URL.createObjectURL(file);
    setSrc(url);
    const img = new Image();
    img.onload = () => { imgRef.current = img; reset(img); };
    img.src = url;
  };

  const handleFile = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) onFile(f);
  };

  const onMouseDown = (e: React.MouseEvent) => {
    setDrag(true);
    dragStart.current = { mx: e.clientX, my: e.clientY, ox, oy };
  };
  const onMouseMove = (e: React.MouseEvent) => {
    if (!drag || !dragStart.current) return;
    const dx = e.clientX - dragStart.current.mx;
    const dy = e.clientY - dragStart.current.my;
    const nx = dragStart.current.ox + dx;
    const ny = dragStart.current.oy + dy;
    setOx(nx);
    setOy(ny);
    drawPreview(nx, ny, scale);
  };
  const onMouseUp = () => setDrag(false);

  const onWheel = (e: React.WheelEvent) => {
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    setScale((s) => { const ns = Math.max(0.3, Math.min(5, s * delta)); drawPreview(ox, oy, ns); return ns; });
  };

  const apply = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => { if (blob) onDone(blob); }, "image/jpeg", 0.9);
  };

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
        <h3 className="mb-3 font-bold text-lg">Crop Gambar</h3>
        {hint && <p className="mb-3 text-xs text-gray-500">{hint}</p>}

        {!src ? (
          <div
            className="flex h-40 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 hover:border-terra"
            onClick={() => fileRef.current?.click()}
          >
            <span className="text-3xl">📁</span>
            <p className="mt-2 text-sm text-gray-500">Klik untuk pilih gambar</p>
            <p className="text-xs text-gray-400">JPG, PNG, WEBP · maks 5 MB</p>
          </div>
        ) : (
          <div
            className="relative overflow-hidden rounded-xl bg-gray-100 cursor-grab active:cursor-grabbing"
            style={{ width: PREVIEW, height: PREVIEW / aspect, touchAction: "none" }}
            onMouseDown={onMouseDown}
            onMouseMove={onMouseMove}
            onMouseUp={onMouseUp}
            onMouseLeave={onMouseUp}
            onWheel={onWheel}
          >
            <canvas ref={canvasRef} className="pointer-events-none" />
            <div className="pointer-events-none absolute inset-0 ring-2 ring-terra/60 rounded-xl" />
          </div>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          {src && (
            <>
              <input
                type="range" min={0.3} max={3} step={0.05} value={scale}
                onChange={(e) => { const ns = Number(e.target.value); setScale(ns); drawPreview(ox, oy, ns); }}
                className="w-full"
              />
              <button onClick={() => fileRef.current?.click()} className={`${C.btn} ${C.btnOutline}`}>Ganti</button>
              <button onClick={apply} className={`${C.btn} ${C.btnPrimary}`}>Simpan</button>
            </>
          )}
          <button onClick={onCancel} className={`${C.btn} ${C.btnDanger}`}>Batal</button>
        </div>

        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   PHOTO SLOT — satu slot gambar dengan crop + upload
═══════════════════════════════════════════════════════════════ */

interface PhotoSlotProps {
  label: string;
  hint?: string;
  slot: string;        // nama unik slot (mis 'hero', 'bride')
  current: string;     // URL saat ini dari settings
  aspect?: number;     // default 1 (kotak)
  pin: string;
  onChange: (url: string) => void;
  onSaveAfterUpload?: (url: string) => Promise<void>; // auto-save ke Supabase setelah upload
}

function PhotoSlot({ label, hint, slot, current, aspect = 1, pin, onChange, onSaveAfterUpload }: PhotoSlotProps) {
  const [cropping, setCropping] = useState(false);
  const [uploading, setUploading] = useState(false);
  const { show, Toast } = useToast();

  const upload = async (blob: Blob) => {
    setCropping(false);
    setUploading(true);
    try {
      const res = await fetch(`/api/upload?slot=${slot}`, {
        method: "POST",
        headers: { "content-type": "image/jpeg", "x-admin-pin": pin },
        body: blob,
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (data.url) {
        onChange(data.url);
        // Auto-save URL ke Supabase agar langsung terlihat di undangan
        if (onSaveAfterUpload) {
          await onSaveAfterUpload(data.url);
        }
        show("✅ Gambar diupload & langsung tampil di undangan!");
      } else {
        show(data.error ?? "Upload gagal.", "err");
      }
    } catch { show("Upload gagal.", "err"); }
    finally { setUploading(false); }
  };

  return (
    <>
      {Toast}
      {cropping && (
        <ImageCropper
          aspect={aspect}
          hint={hint}
          onDone={upload}
          onCancel={() => setCropping(false)}
        />
      )}
      <div>
        <label className={C.label}>{label}</label>
        {hint && <p className="mb-2 text-xs text-gray-400">{hint}</p>}
        <div className="flex items-start gap-3">
          {current ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={current} alt={label} className="h-20 w-20 rounded-lg object-cover border border-gray-200" />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-lg border-2 border-dashed border-gray-200 text-2xl bg-gray-50">🖼️</div>
          )}
          <div className="flex flex-col gap-2">
            <button
              type="button"
              className={`${C.btn} ${C.btnOutline} text-xs`}
              onClick={() => setCropping(true)}
              disabled={uploading}
            >
              {uploading ? "Mengupload…" : current ? "Ganti Foto" : "Upload Foto"}
            </button>
            {current && (
              <button type="button" className={`${C.btn} ${C.btnDanger} text-xs`} onClick={() => onChange("")}>
                Hapus
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

/* ═══════════════════════════════════════════════════════════════
   FIELD COMPONENTS
═══════════════════════════════════════════════════════════════ */

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className={C.label}>{label}</label>
      {children}
      {hint && <p className="mt-1 text-xs text-gray-400">{hint}</p>}
    </div>
  );
}

function TextF({ value, onChange, placeholder, type = "text" }: {
  value: string; onChange: (v: string) => void; placeholder?: string; type?: string;
}) {
  return (
    <input type={type} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={C.input} />
  );
}

function TextAreaF({ value, onChange, rows = 3, placeholder }: {
  value: string; onChange: (v: string) => void; rows?: number; placeholder?: string;
}) {
  return <textarea value={value} onChange={(e) => onChange(e.target.value)} rows={rows} placeholder={placeholder} className={`${C.input} resize-y`} />;
}

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!on)}
      aria-label={label}
      className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 transition-colors ${on ? "border-terra bg-terra" : "border-gray-300 bg-gray-200"}`}
    >
      <span className={`pointer-events-none h-4.5 w-4.5 my-auto rounded-full bg-white shadow transition-transform ${on ? "translate-x-5" : "translate-x-0.5"}`} />
    </button>
  );
}

function ToggleRow({ label, desc, on, onChange }: { label: string; desc?: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div>
        <p className="text-sm font-semibold">{label}</p>
        {desc && <p className="text-xs text-gray-500">{desc}</p>}
      </div>
      <Toggle on={on} onChange={onChange} label={label} />
    </div>
  );
}

function SaveBar({ onSave, busy }: { onSave: () => void; busy: boolean }) {
  return (
    <div className="sticky top-14 z-10 -mx-5 mb-5 flex items-center justify-between gap-3 border-b border-gray-100 bg-white/95 px-5 pb-3 pt-2 backdrop-blur">
      <p className="text-xs text-gray-400">Perubahan belum disimpan</p>
      <button onClick={onSave} disabled={busy} className={`${C.btn} ${C.btnPrimary}`}>
        {busy ? "Menyimpan…" : "💾 Simpan"}
      </button>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   TAB: STATISTIK
═══════════════════════════════════════════════════════════════ */

function TabStats({ wishes }: { wishes: WishDTO[] }) {
  const hadir = wishes.filter((w) => w.attendance === "hadir").reduce((n, w) => n + w.guests, 0);
  const ragu = wishes.filter((w) => w.attendance === "ragu").length;
  const tidak = wishes.filter((w) => w.attendance === "tidak").length;
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { n: wishes.length, l: "Total Respons", c: "text-terra" },
          { n: hadir, l: "Tamu Hadir", c: "text-green-600" },
          { n: ragu, l: "Masih Ragu", c: "text-blue-600" },
          { n: tidak, l: "Berhalangan", c: "text-gray-500" },
        ].map((s) => (
          <div key={s.l} className={`${C.card} text-center`}>
            <p className={`text-4xl font-bold ${s.c}`}>{s.n}</p>
            <p className="mt-1 text-xs text-gray-500">{s.l}</p>
          </div>
        ))}
      </div>
      <div className={C.card}>
        <h3 className="mb-3 font-bold">5 Ucapan Terbaru</h3>
        {wishes.slice(0, 5).map((w) => (
          <div key={w.id} className="border-b border-gray-100 py-2 last:border-0">
            <p className="text-sm font-semibold">{w.name} <span className="font-normal text-gray-400">— {ATTENDANCE_LABEL[w.attendance]}</span></p>
            {w.message && <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">{w.message}</p>}
          </div>
        ))}
        {wishes.length === 0 && <p className="text-sm text-gray-400">Belum ada ucapan masuk.</p>}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   TAB: MEMPELAI
═══════════════════════════════════════════════════════════════ */

function TabMempelai({ cfg, pin, setF }: { cfg: Settings; pin: string; setF: (p: Partial<Settings>) => void }) {
  return (
    <div className="space-y-6">
      <div className={C.card}>
        <h3 className="mb-4 font-bold text-base">💍 Mempelai Wanita</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nama lengkap"><TextF value={cfg.brideName} onChange={(v) => setF({ brideName: v })} /></Field>
          <Field label="Nama panggilan"><TextF value={cfg.brideNick} onChange={(v) => setF({ brideNick: v })} /></Field>
          <Field label="Orang tua" hint="Tampil di section mempelai" ><TextF value={cfg.brideParents} onChange={(v) => setF({ brideParents: v })} /></Field>
          <PhotoSlot label="Foto Mempelai Wanita" hint="Rasio 1:1 (kotak)" slot="bride" current={cfg.bridePhoto} aspect={1} pin={pin} onChange={(v) => setF({ bridePhoto: v })} />
        </div>
      </div>
      <div className={C.card}>
        <h3 className="mb-4 font-bold text-base">💍 Mempelai Pria</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nama lengkap"><TextF value={cfg.groomName} onChange={(v) => setF({ groomName: v })} /></Field>
          <Field label="Nama panggilan"><TextF value={cfg.groomNick} onChange={(v) => setF({ groomNick: v })} /></Field>
          <Field label="Orang tua"><TextF value={cfg.groomParents} onChange={(v) => setF({ groomParents: v })} /></Field>
          <PhotoSlot label="Foto Mempelai Pria" hint="Rasio 1:1 (kotak)" slot="groom" current={cfg.groomPhoto} aspect={1} pin={pin} onChange={(v) => setF({ groomPhoto: v })} />
        </div>
      </div>
      <div className={C.card}>
        <h3 className="mb-4 font-bold text-base">🔒 Admin</h3>
        <Field label="PIN Admin" hint="PIN untuk masuk halaman admin ini">
          <TextF value={cfg.adminPin} onChange={(v) => setF({ adminPin: v })} type="text" />
        </Field>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   TAB: ACARA
═══════════════════════════════════════════════════════════════ */

function TabAcara({ cfg, setF }: { cfg: Settings; setF: (p: Partial<Settings>) => void }) {
  return (
    <div className="space-y-6">
      <div className={C.card}>
        <h3 className="mb-4 font-bold">📅 Tanggal & Waktu</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Tanggal (ISO)" hint="Format: 2026-11-21T09:00:00+07:00"><TextF value={cfg.weddingDate} onChange={(v) => setF({ weddingDate: v })} /></Field>
          <Field label="Label tanggal" hint="Tampil di undangan"><TextF value={cfg.weddingDateLabel} onChange={(v) => setF({ weddingDateLabel: v })} /></Field>
        </div>
      </div>
      <div className={C.card}>
        <h3 className="mb-4 font-bold">📍 Lokasi</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nama venue"><TextF value={cfg.venue} onChange={(v) => setF({ venue: v })} /></Field>
          <Field label="Alamat lengkap"><TextF value={cfg.address} onChange={(v) => setF({ address: v })} /></Field>
          <Field label="URL Google Maps"><TextF value={cfg.mapsUrl} onChange={(v) => setF({ mapsUrl: v })} /></Field>
          <Field label="Iframe Maps (opsional)" hint="Aktifkan toggle Maps Embed di tab Tampilan"><TextAreaF value={cfg.mapsEmbed} onChange={(v) => setF({ mapsEmbed: v })} rows={2} placeholder="https://www.google.com/maps/embed?..." /></Field>
        </div>
      </div>
      <div className={`${C.card} space-y-4`}>
        <h3 className="font-bold">🕌 Akad Nikah</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Jam"><TextF value={cfg.akadTime} onChange={(v) => setF({ akadTime: v })} /></Field>
          <Field label="Tempat"><TextF value={cfg.akadPlace} onChange={(v) => setF({ akadPlace: v })} /></Field>
        </div>
      </div>
      <div className={`${C.card} space-y-4`}>
        <h3 className="font-bold">🥂 Resepsi</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Jam"><TextF value={cfg.resepsiTime} onChange={(v) => setF({ resepsiTime: v })} /></Field>
          <Field label="Tempat"><TextF value={cfg.resepsiPlace} onChange={(v) => setF({ resepsiPlace: v })} /></Field>
          <div className="sm:col-span-2">
            <Field label="Catatan dress code"><TextF value={cfg.resepsiNote} onChange={(v) => setF({ resepsiNote: v })} /></Field>
          </div>
        </div>
      </div>
      <div className={`${C.card} space-y-4`}>
        <h3 className="font-bold">📮 Amplop Digital</h3>
        {cfg.gifts.map((g, i) => (
          <div key={i} className="rounded-lg border border-gray-100 p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Bank / Platform"><TextF value={g.bank} onChange={(v) => setF({ gifts: cfg.gifts.map((x, j) => j === i ? { ...x, bank: v } : x) })} /></Field>
              <Field label="Nomor Rekening"><TextF value={g.number} onChange={(v) => setF({ gifts: cfg.gifts.map((x, j) => j === i ? { ...x, number: v } : x) })} /></Field>
              <Field label="Atas Nama"><TextF value={g.holder} onChange={(v) => setF({ gifts: cfg.gifts.map((x, j) => j === i ? { ...x, holder: v } : x) })} /></Field>
              <Field label="Keterangan"><TextF value={g.kind} onChange={(v) => setF({ gifts: cfg.gifts.map((x, j) => j === i ? { ...x, kind: v } : x) })} /></Field>
            </div>
            <button className={`mt-3 ${C.btn} ${C.btnDanger} text-xs`} onClick={() => setF({ gifts: cfg.gifts.filter((_, j) => j !== i) })}>Hapus</button>
          </div>
        ))}
        <button className={`${C.btn} ${C.btnOutline}`} onClick={() => setF({ gifts: [...cfg.gifts, { bank: "", number: "", holder: "", kind: "Rekening Tabungan" }] })}>+ Tambah Rekening</button>
        <Field label="Alamat kirim hadiah fisik"><TextAreaF value={cfg.kadoAddress} onChange={(v) => setF({ kadoAddress: v })} rows={2} /></Field>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   TAB: MEDIA & FOTO
═══════════════════════════════════════════════════════════════ */

function TabMedia({ cfg, pin, setF, onAutoSave }: {
  cfg: Settings; pin: string;
  setF: (p: Partial<Settings>) => void;
  onAutoSave: (patch: Partial<Settings>) => Promise<void>;
}) {
  return (
    <div className="space-y-6">
      <div className="rounded-xl border-2 border-dashed border-blue-200 bg-blue-50 px-5 py-3">
        <p className="text-sm font-semibold text-blue-700">💡 Upload gambar langsung tersimpan ke undangan — tidak perlu klik Simpan lagi.</p>
      </div>

      <div className={`${C.card} space-y-5`}>
        <h3 className="font-bold">🌟 Gambar Utama</h3>
        <PhotoSlot label="Cover / Hero" hint="Gambar di sampul undangan. Rasio 3:4 (portrait)" slot="hero" current={cfg.heroCoverPhoto} aspect={3 / 4} pin={pin}
          onChange={(v) => setF({ heroCoverPhoto: v })}
          onSaveAfterUpload={async (v) => onAutoSave({ heroCoverPhoto: v })} />
        <PhotoSlot label="Foto Penutup" hint="Bagian paling bawah undangan. Rasio 3:2 (landscape)" slot="closing" current={cfg.closingPhoto} aspect={3 / 2} pin={pin}
          onChange={(v) => setF({ closingPhoto: v })}
          onSaveAfterUpload={async (v) => onAutoSave({ closingPhoto: v })} />
        <PhotoSlot label="Foto Kalender" hint="Opsional — tampil di section countdown. Rasio 1:1" slot="calendar" current={cfg.calendarPhoto} aspect={1} pin={pin}
          onChange={(v) => setF({ calendarPhoto: v })}
          onSaveAfterUpload={async (v) => onAutoSave({ calendarPhoto: v })} />
      </div>

      <div className={`${C.card} space-y-4`}>
        <h3 className="font-bold">💍 Foto Mempelai</h3>
        <PhotoSlot label="Mempelai Wanita" hint="Rasio 1:1 (kotak)" slot="bride" current={cfg.bridePhoto} aspect={1} pin={pin}
          onChange={(v) => setF({ bridePhoto: v })}
          onSaveAfterUpload={async (v) => onAutoSave({ bridePhoto: v })} />
        <PhotoSlot label="Mempelai Pria" hint="Rasio 1:1 (kotak)" slot="groom" current={cfg.groomPhoto} aspect={1} pin={pin}
          onChange={(v) => setF({ groomPhoto: v })}
          onSaveAfterUpload={async (v) => onAutoSave({ groomPhoto: v })} />
      </div>

      <div className={`${C.card} space-y-4`}>
        <h3 className="font-bold">📸 Galeri Foto</h3>
        <p className="text-xs text-gray-500">Upload hingga 6 foto. Rasio 4:5 (portrait).</p>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <PhotoSlot
            key={i}
            label={`Foto Galeri ${i + 1}`}
            slot={`gallery-${i}`}
            current={cfg.galleryPhotos[i] ?? ""}
            aspect={4 / 5}
            pin={pin}
            onChange={(v) => {
              const next = [...(cfg.galleryPhotos ?? [])];
              if (v) next[i] = v; else next.splice(i, 1);
              setF({ galleryPhotos: next.filter(Boolean) });
            }}
            onSaveAfterUpload={async (v) => {
              const next = [...(cfg.galleryPhotos ?? [])];
              next[i] = v;
              await onAutoSave({ galleryPhotos: next.filter(Boolean) });
            }}
          />
        ))}
      </div>

      <div className={`${C.card} space-y-4`}>
        <h3 className="font-bold">📖 Foto Love Story</h3>
        <p className="text-xs text-gray-500">5 foto, satu per babak cerita. Rasio 5:4 (landscape).</p>
        {["Pertama Bertemu", "Mulai Serius", "Liburan Pertama", "Lamaran", "Hari Bahagia"].map((title, i) => (
          <PhotoSlot
            key={i}
            label={`${i + 1}. ${title}`}
            slot={`story-${i}`}
            current={cfg.storyPhotos?.[i] ?? ""}
            aspect={5 / 4}
            pin={pin}
            onChange={(v) => {
              const next = [...(cfg.storyPhotos ?? [])];
              next[i] = v;
              setF({ storyPhotos: next });
            }}
            onSaveAfterUpload={async (v) => {
              const next = [...(cfg.storyPhotos ?? [])];
              next[i] = v;
              await onAutoSave({ storyPhotos: next });
            }}
          />
        ))}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   TAB: SECTIONS (show/hide)
═══════════════════════════════════════════════════════════════ */

const SECTION_LIST: { key: keyof Settings; label: string; desc: string }[] = [
  { key: "showStory", label: "Love Story", desc: "Timeline perjalanan cinta dengan foto." },
  { key: "showGallery", label: "Galeri Foto", desc: "Grid foto lightbox." },
  { key: "showDressCode", label: "Dress Code", desc: "Panduan warna & busana tamu." },
  { key: "showRsvp", label: "RSVP & Ucapan", desc: "Form konfirmasi kehadiran." },
  { key: "showGifts", label: "Amplop Digital", desc: "Nomor rekening & e-wallet." },
  { key: "showSaveCalendar", label: "Simpan ke Kalender", desc: "Tombol Google/iCal." },
  { key: "showMapsEmbed", label: "Peta Embed", desc: "Google Maps iframe (perlu isi iframe src di tab Acara)." },
  { key: "showVoiceNote", label: "Voice Note", desc: "Audio pesan dari mempelai." },
];

function TabSections({ cfg, setF }: { cfg: Settings; setF: (p: Partial<Settings>) => void }) {
  return (
    <div className="space-y-6">
      <div className={C.card}>
        <h3 className="mb-1 font-bold">👁️ Tampilkan / Sembunyikan Section</h3>
        <p className="mb-4 text-xs text-gray-500">Section yang dimatikan tidak dihapus, bisa dinyalakan kapan saja.</p>
        <div className="divide-y divide-gray-100">
          {SECTION_LIST.map(({ key, label, desc }) => (
            <ToggleRow
              key={key}
              label={label}
              desc={desc}
              on={!!cfg[key]}
              onChange={(v) => setF({ [key]: v } as Partial<Settings>)}
            />
          ))}
        </div>
      </div>

      <div className={C.card}>
        <h3 className="mb-1 font-bold">🕌 Tampilkan Acara per Global</h3>
        <p className="mb-4 text-xs text-gray-500">Setting ini bisa di-override per tamu di tab Tamu & WA.</p>
        <div className="divide-y divide-gray-100">
          <ToggleRow label="Tampilkan Akad Nikah" desc="Default untuk semua tamu" on={cfg.globalShowAkad} onChange={(v) => setF({ globalShowAkad: v })} />
          <ToggleRow label="Tampilkan Resepsi" desc="Default untuk semua tamu" on={cfg.globalShowResepsi} onChange={(v) => setF({ globalShowResepsi: v })} />
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   TAB: TAMU & WA
═══════════════════════════════════════════════════════════════ */

function TabTamu({ cfg, wishes, pin }: { cfg: Settings; wishes: WishDTO[]; pin: string }) {
  const [guests, setGuests] = useState<Guest[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [waTemplate, setWaTemplate] = useState(cfg.waTemplate || DEFAULT_WA_TEMPLATE);
  const [expanded, setExpanded] = useState<string | null>(null);
  const { show, Toast } = useToast();
  const h = { "content-type": "application/json", "x-admin-pin": pin };

  const load = useCallback(async () => {
    const res = await fetch("/api/guests", { headers: h }).catch(() => null);
    if (!res) return;
    const d = (await res.json()) as { guests?: Guest[] };
    if (d.guests) setGuests(d.guests);
  }, [pin]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { void load(); }, [load]);

  const addGuest = async () => {
    if (!name.trim()) return show("Nama wajib diisi.", "err");
    const res = await fetch("/api/guests", { method: "POST", headers: h, body: JSON.stringify({ name, phone }) });
    const d = (await res.json()) as { guest?: Guest; error?: string };
    if (!res.ok || !d.guest) return show(d.error ?? "Gagal.", "err");
    setName(""); setPhone("");
    show("Tamu ditambahkan.");
    void load();
  };

  const remove = async (id: string) => {
    if (!confirm("Hapus tamu ini?")) return;
    await fetch(`/api/guests?id=${id}`, { method: "DELETE", headers: h });
    void load();
  };

  const patch = async (id: string, patch: Partial<Guest>) => {
    await fetch("/api/guests", { method: "PATCH", headers: h, body: JSON.stringify({ id, ...patch }) });
    void load();
  };

  const sendWa = async (g: Guest) => {
    const link = buildInviteLink(g);
    const msg = renderWaMessage(waTemplate, {
      nama: g.name,
      link,
      mempelai: `${cfg.brideName} & ${cfg.groomName}`,
      tanggal: cfg.weddingDateLabel,
      lokasi: `${cfg.venue}, ${cfg.address}`,
    });
    window.open(buildWaUrl(g.phone, msg), "_blank", "noopener");
    await patch(g.id, { sentAt: new Date().toISOString() });
  };

  const copy = (g: Guest) => {
    navigator.clipboard?.writeText(buildInviteLink(g));
    show("Link tersalin!");
  };

  return (
    <div className="space-y-6">
      {Toast}
      {/* Add guest */}
      <div className={C.card}>
        <h3 className="mb-4 font-bold">➕ Tambah Tamu</h3>
        <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <Field label="Nama tamu">
            <TextF value={name} onChange={setName} placeholder="Bapak Budi Santoso" />
          </Field>
          <Field label="No. WhatsApp" hint="Format 08xx atau 62xx">
            <TextF value={phone} onChange={setPhone} placeholder="0812 3456 7890" />
          </Field>
          <div className="flex items-end">
            <button onClick={addGuest} className={`${C.btn} ${C.btnPrimary} h-[42px]`}>+ Tambah</button>
          </div>
        </div>
      </div>

      {/* Guest list */}
      <div className={C.card}>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-bold">Daftar Tamu ({guests.length})</h3>
          <button onClick={load} className={`${C.btn} ${C.btnOutline} text-xs`}>Muat Ulang</button>
        </div>
        {guests.length === 0 && <p className="text-sm text-gray-400 py-4 text-center">Belum ada tamu.</p>}
        <div className="space-y-2">
          {guests.map((g) => {
            const responded = hasResponded(g.name, wishes);
            const link = buildInviteLink(g);
            return (
              <div key={g.id} className="rounded-xl border border-gray-100 bg-gray-50">
                <div className="flex flex-wrap items-center gap-2 p-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-sm truncate">{g.name}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${g.showAkad ? "bg-blue-100 text-blue-700" : "bg-gray-200 text-gray-400 line-through"}`}>Akad</span>
                      <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${g.showResepsi ? "bg-terra/15 text-terra" : "bg-gray-200 text-gray-400 line-through"}`}>Resepsi</span>
                      {responded && <span className="text-[10px] font-bold text-green-600">✓ Respons</span>}
                      {g.sentAt && <span className="text-[10px] text-gray-400">✓ Terkirim</span>}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button onClick={() => copy(g)} className={`${C.btn} ${C.btnOutline} text-xs py-1.5 px-3`}>Salin Link</button>
                    <button onClick={() => sendWa(g)} className={`${C.btn} ${C.btnPrimary} text-xs py-1.5 px-3`}>Kirim WA</button>
                    <button onClick={() => setExpanded(expanded === g.id ? null : g.id)} className={`${C.btn} ${C.btnOutline} text-xs py-1.5 px-3`}>{expanded === g.id ? "▲" : "⚙"}</button>
                    <button onClick={() => remove(g.id)} className={`${C.btn} ${C.btnDanger} text-xs py-1.5 px-3`}>✕</button>
                  </div>
                </div>

                {expanded === g.id && (
                  <div className="border-t border-gray-200 p-3">
                    <p className="mb-2 text-xs font-bold text-gray-500 uppercase tracking-wider">Visibilitas Acara</p>
                    <div className="flex gap-3">
                      <button
                        onClick={() => patch(g.id, { showAkad: !g.showAkad })}
                        className={`${C.btn} text-xs py-1.5 ${g.showAkad ? C.btnPrimary : C.btnOutline}`}
                      >{g.showAkad ? "✓ Akad Aktif" : "Akad Nonaktif"}</button>
                      <button
                        onClick={() => patch(g.id, { showResepsi: !g.showResepsi })}
                        className={`${C.btn} text-xs py-1.5 ${g.showResepsi ? C.btnPrimary : C.btnOutline}`}
                      >{g.showResepsi ? "✓ Resepsi Aktif" : "Resepsi Nonaktif"}</button>
                      <button
                        onClick={() => patch(g.id, { showAkad: cfg.globalShowAkad, showResepsi: cfg.globalShowResepsi })}
                        className={`${C.btn} ${C.btnOutline} text-xs py-1.5`}
                      >↺ Reset</button>
                    </div>
                    <p className="mt-3 text-xs font-mono text-gray-400 break-all">{link}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* WA Template */}
      <div className={C.card}>
        <h3 className="mb-3 font-bold">📝 Template Pesan WhatsApp</h3>
        <p className="mb-2 text-xs text-gray-400">Placeholder: <code>{"{nama}"}</code> <code>{"{mempelai}"}</code> <code>{"{tanggal}"}</code> <code>{"{lokasi}"}</code> <code>{"{link}"}</code></p>
        <TextAreaF value={waTemplate} onChange={setWaTemplate} rows={10} />
        <div className="mt-3 flex gap-2">
          <button onClick={async () => { const ok = await saveSettings({ waTemplate }); show(ok ? "Template disimpan." : "Gagal.", ok ? "ok" : "err"); }} className={`${C.btn} ${C.btnPrimary}`}>Simpan Template</button>
          <button onClick={() => setWaTemplate(DEFAULT_WA_TEMPLATE)} className={`${C.btn} ${C.btnOutline}`}>Reset</button>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   TAB: UCAPAN & RSVP
═══════════════════════════════════════════════════════════════ */

function TabUcapan({ wishes, onDelete, onReload }: { wishes: WishDTO[]; onDelete: (id: number) => void; onReload: () => void }) {
  const [filter, setFilter] = useState<"all" | "hadir" | "ragu" | "tidak">("all");
  const rows = filter === "all" ? wishes : wishes.filter((w) => w.attendance === filter);
  const hadir = wishes.filter((w) => w.attendance === "hadir").reduce((n, w) => n + w.guests, 0);

  const exportCsv = () => {
    const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
    const lines = ["id,nama,kehadiran,jumlah,ucapan,waktu",
      ...wishes.map((w) => [w.id, esc(w.name), ATTENDANCE_LABEL[w.attendance], w.guests, esc(w.message), w.createdAt].join(","))];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "rsvp.csv"; a.click();
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-3">
        {[{ n: wishes.length, l: "Total", c: "text-terra" }, { n: hadir, l: "Hadir", c: "text-green-600" }, { n: wishes.filter((w) => w.attendance === "ragu").length, l: "Ragu", c: "text-blue-600" }].map((s) => (
          <div key={s.l} className={`${C.card} text-center`}><p className={`text-3xl font-bold ${s.c}`}>{s.n}</p><p className="text-xs text-gray-500">{s.l}</p></div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {(["all", "hadir", "ragu", "tidak"] as const).map((k) => (
          <button key={k} onClick={() => setFilter(k)} className={`${C.btn} py-1.5 ${filter === k ? C.btnPrimary : C.btnOutline}`}>
            {k === "all" ? "Semua" : ATTENDANCE_LABEL[k]}
          </button>
        ))}
        <button onClick={onReload} className={`${C.btn} ${C.btnOutline} ml-auto`}>↺ Reload</button>
        <button onClick={exportCsv} className={`${C.btn} ${C.btnOutline}`}>⬇ CSV</button>
      </div>
      {rows.length === 0 && <div className="rounded-xl border-2 border-dashed border-gray-200 py-12 text-center text-gray-400">Belum ada ucapan.</div>}
      <div className="space-y-3">
        {rows.map((w) => (
          <div key={w.id} className={`${C.card} flex gap-4`}>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{w.name} <span className="ml-2 rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-500">{ATTENDANCE_LABEL[w.attendance]} · {w.guests} tamu</span></p>
              <p className="text-xs text-gray-400">{new Date(w.createdAt).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })}</p>
              {w.message && <p className="mt-2 whitespace-pre-wrap text-sm text-gray-700">{w.message}</p>}
            </div>
            <button onClick={() => onDelete(w.id)} className="text-red-400 hover:text-red-600 text-lg leading-none">×</button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   TAB: KONEKSI SUPABASE
═══════════════════════════════════════════════════════════════ */

function TabKoneksi() {
  const [status, setStatus] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);

  const check = useCallback(() => {
    setLoading(true);
    fetch("/api/health", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setStatus(d as Record<string, unknown>))
      .catch(() => setStatus({ ok: false, hint: "Gagal terhubung ke server." }))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { check(); }, [check]);

  return (
    <div className="space-y-5">
      <div className={C.card}>
        <h3 className="mb-4 font-bold">☁️ Status Koneksi Supabase</h3>
        {loading ? (
          <div className="flex items-center gap-3 text-gray-500"><span className="animate-spin">⟳</span> Memeriksa…</div>
        ) : (
          <div className={`rounded-xl p-5 ${status?.ok ? "bg-green-50 border border-green-200" : "bg-red-50 border border-red-200"}`}>
            <p className="text-lg font-bold">{status?.ok ? "✅ Terhubung & Siap" : "❌ Belum Terhubung"}</p>
            <p className="mt-2 text-sm">{String(status?.hint ?? "")}</p>
          </div>
        )}
        <button onClick={check} className={`mt-4 ${C.btn} ${C.btnOutline}`}>↺ Cek Ulang</button>
      </div>

      <div className={C.card}>
        <h3 className="mb-3 font-bold">🛠️ Cara Setup (3 langkah)</h3>
        <ol className="list-decimal pl-5 space-y-3 text-sm text-gray-700">
          <li>
            Vercel → <strong>Settings → Environment Variables</strong>, tambahkan:
            <div className="mt-2 rounded-lg bg-gray-900 p-3 font-mono text-xs text-green-400">
              NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co<br />
              NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...
            </div>
          </li>
          <li>
            Supabase → <strong>Storage → New bucket</strong><br />
            Nama: <code className="bg-gray-100 px-1 rounded">invite</code> · aktifkan <strong>Public bucket</strong>
          </li>
          <li>
            Supabase → <strong>SQL Editor</strong>, jalankan:
            <div className="mt-2 rounded-lg bg-gray-900 p-3 font-mono text-xs text-green-400 overflow-x-auto whitespace-pre">{`CREATE POLICY "allow_read" ON storage.objects FOR SELECT TO anon USING (bucket_id = 'invite');
CREATE POLICY "allow_insert" ON storage.objects FOR INSERT TO anon WITH CHECK (bucket_id = 'invite');
CREATE POLICY "allow_update" ON storage.objects FOR UPDATE TO anon USING (bucket_id = 'invite');
CREATE POLICY "allow_delete" ON storage.objects FOR DELETE TO anon USING (bucket_id = 'invite');`}</div>
          </li>
        </ol>
        <p className="mt-4 text-xs text-gray-400">Setelah langkah di atas, lakukan <strong>Redeploy</strong> di Vercel (tanpa cache).</p>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   ROOT ADMIN PAGE
═══════════════════════════════════════════════════════════════ */

export default function AdminPage() {
  const { pin, save: savePin, headers } = usePIN();
  const [pinInput, setPinInput] = useState("");
  const [authed, setAuthed] = useState(false);
  const [tab, setTab] = useState<TabId>("stats");
  const [wishes, setWishes] = useState<WishDTO[]>([]);
  const [busy, setSaveBusy] = useState(false);
  const cfg = useSettings();
  const [localCfg, setLocalCfg] = useState<Settings>(cfg);
  const { show, Toast } = useToast();

  const patchLocal = (p: Partial<Settings>) => setLocalCfg((c) => ({ ...c, ...p }));

  const loadWishes = useCallback(async () => {
    const res = await fetch("/api/wishes", { cache: "no-store" }).catch(() => null);
    if (!res) return;
    const d = (await res.json()) as { wishes?: WishDTO[] };
    if (d.wishes) setWishes(d.wishes);
  }, []);

  const loadSettings = useCallback(async () => {
    const res = await fetch("/api/settings", { cache: "no-store" }).catch(() => null);
    if (!res) return;
    const d = (await res.json()) as { settings?: Settings };
    if (d.settings) { forceInitSettings(d.settings); setLocalCfg(d.settings); }
  }, []);

  useEffect(() => {
    if (!authed) return;
    void loadWishes();
    void loadSettings();
  }, [authed, loadWishes, loadSettings]);

  useEffect(() => { setLocalCfg(cfg); }, [cfg]);

  const doLogin = async () => {
    try {
      const res = await fetch("/api/settings");
      const d = (await res.json()) as { settings?: Settings };
      const expected = d.settings?.adminPin || "140626";
      if (pinInput === expected) { savePin(pinInput); setAuthed(true); if (d.settings) forceInitSettings(d.settings); }
      else alert("PIN salah.");
    } catch {
      if (pinInput === "140626") { savePin(pinInput); setAuthed(true); }
      else alert("Gagal cek PIN.");
    }
  };

  const saveAll = async () => {
    setSaveBusy(true);
    try {
      // Langsung PUT penuh ke Supabase, lalu update store + localCfg
      // dengan data yang dikembalikan server (URL gambar yang sudah benar)
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(localCfg),
      });
      const data = (await res.json()) as { settings?: Settings; error?: string };
      if (res.ok && data.settings) {
        forceInitSettings(data.settings);
        setLocalCfg(data.settings);
        show("✅ Tersimpan! Gambar sudah update di undangan.", "ok");
      } else {
        show(data.error ?? "❌ Gagal menyimpan.", "err");
      }
    } catch {
      show("❌ Gagal terhubung ke server.", "err");
    } finally {
      setSaveBusy(false);
    }
  };

  /**
   * Auto-save hanya patch tertentu (misalnya URL gambar setelah upload)
   * tanpa harus simpan seluruh localCfg.
   * Ini yang membuat gambar langsung muncul di undangan setelah upload.
   */
  const autoSave = async (patch: Partial<Settings>): Promise<void> => {
    try {
      const merged = { ...localCfg, ...patch, updatedAt: Date.now() };
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(merged),
      });
      const data = (await res.json()) as { settings?: Settings };
      if (data.settings) {
        setLocalCfg(data.settings);
        forceInitSettings(data.settings);
      }
    } catch { /* ignore auto-save errors */ }
  };

  const deleteWish = async (id: number) => {
    if (!confirm("Hapus ucapan ini?")) return;
    await fetch(`/api/wishes?id=${id}`, { method: "DELETE", headers });
    setWishes((w) => w.filter((x) => x.id !== id));
  };

  /* ── LOGIN SCREEN ── */
  if (!authed) {
    return (
      <main className="grid min-h-screen place-items-center bg-gradient-to-br from-[#fdfbf7] to-[#f5ede4] px-6">
        <div className="w-full max-w-sm rounded-2xl bg-white p-8 text-center shadow-xl">
          <div className="mb-4 text-5xl">💍</div>
          <h1 className="text-2xl font-bold">Admin Panel</h1>
          <p className="mt-1 text-sm text-gray-500">Undangan {cfg.brideNick} & {cfg.groomNick}</p>
          <input
            type="password"
            inputMode="numeric"
            placeholder="Masukkan PIN"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && doLogin()}
            className="mt-6 w-full rounded-xl border border-gray-200 p-3 text-center text-2xl tracking-[0.4em] focus:border-terra focus:outline-none focus:ring-2 focus:ring-terra/30"
            autoFocus
          />
          <button
            onClick={doLogin}
            className="mt-4 w-full rounded-xl py-3 font-bold text-white"
            style={{ background: terra }}
          >
            Masuk
          </button>
          <a href="/" className="mt-4 inline-block text-sm text-gray-400 hover:text-terra">← Lihat Undangan</a>
        </div>
      </main>
    );
  }

  /* ── ADMIN SHELL ── */
  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      {Toast}

      {/* SIDEBAR */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-56 flex-col border-r border-gray-200 bg-white shadow-sm lg:flex">
        <div className="border-b border-gray-100 p-5">
          <p className="font-bold text-base">Admin Panel</p>
          <p className="mt-0.5 text-xs text-gray-400">{cfg.brideNick} & {cfg.groomNick}</p>
        </div>
        <nav className="flex-1 overflow-y-auto py-3">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex w-full items-center gap-3 px-5 py-2.5 text-left text-sm transition ${tab === t.id ? "font-bold text-terra" : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"}`}
            >
              <span>{t.icon}</span>
              <span>{t.label}</span>
              {tab === t.id && <span className="ml-auto h-4 w-1 rounded-full bg-terra" />}
            </button>
          ))}
        </nav>
        <div className="border-t border-gray-100 p-4">
          <a href="/" className="block text-center text-xs text-gray-400 hover:text-terra">← Lihat Undangan</a>
          <button onClick={() => { sessionStorage.removeItem("ica-admin-pin"); setAuthed(false); }} className="mt-2 block w-full text-center text-xs text-gray-300 hover:text-gray-500">Keluar</button>
        </div>
      </aside>

      {/* HEADER mobile */}
      <header className="sticky top-0 z-20 border-b border-gray-200 bg-white/95 backdrop-blur lg:pl-56">
        <div className="flex items-center justify-between gap-2 px-4 py-3">
          <div className="lg:hidden overflow-x-auto no-scrollbar flex gap-1">
            {TABS.map((t) => (
              <button key={t.id} onClick={() => setTab(t.id)} className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold transition ${tab === t.id ? "bg-terra text-white" : "text-gray-500"}`}>
                {t.icon} {t.label}
              </button>
            ))}
          </div>
          <div className="hidden items-center gap-3 lg:flex">
            <span className="text-sm font-bold">{TABS.find((t) => t.id === tab)?.label}</span>
          </div>
          <a href="/" className="shrink-0 text-xs text-gray-400 hover:text-terra">Lihat →</a>
        </div>
      </header>

      {/* MAIN */}
      <main className="lg:pl-56">
        <div className="mx-auto max-w-3xl px-4 py-6">
          {/* Save bar hanya untuk tab yang butuh manual save (bukan tab yang auto-save) */}
          {!["stats", "tamu", "ucapan", "koneksi", "media"].includes(tab) && (
            <SaveBar onSave={saveAll} busy={busy} />
          )}

          {tab === "stats"    && <TabStats wishes={wishes} />}
          {tab === "mempelai" && <TabMempelai cfg={localCfg} pin={pin} setF={patchLocal} />}
          {tab === "acara"    && <TabAcara cfg={localCfg} setF={patchLocal} />}
          {tab === "media"    && <TabMedia cfg={localCfg} pin={pin} setF={patchLocal} onAutoSave={autoSave} />}
          {tab === "sections" && <TabSections cfg={localCfg} setF={patchLocal} />}
          {tab === "tamu"     && <TabTamu cfg={localCfg} wishes={wishes} pin={pin} />}
          {tab === "ucapan"   && <TabUcapan wishes={wishes} onDelete={deleteWish} onReload={loadWishes} />}
          {tab === "koneksi"  && <TabKoneksi />}
        </div>
      </main>
    </div>
  );
}
