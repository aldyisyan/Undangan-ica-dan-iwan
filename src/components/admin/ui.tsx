"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type PointerEvent as RPointerEvent,
  type ReactNode,
} from "react";
import type { Api } from "@/lib/api";
import { baseType } from "@/lib/api";
import { mediaSrc } from "@/lib/media";
import type { Settings } from "@/lib/settings";

export type Tone = "ok" | "err" | "info";

export interface AdminCtx {
  pin: string;
  api: Api;
  toast: (text: string, tone?: Tone) => void;
  /** minta panel preview menggulir ke section tertentu */
  focus: (id: string) => void;
}
export const AdminContext = createContext<AdminCtx | null>(null);
export function useAdmin(): AdminCtx {
  const c = useContext(AdminContext);
  if (!c) throw new Error("AdminContext belum dipasang");
  return c;
}

export interface TabProps {
  cfg: Settings;
  set: (p: Partial<Settings>) => void;
}

/* ───────── gaya ───────── */
export const C = {
  card: "rounded-2xl border border-stone-200 bg-white p-5 shadow-sm",
  label: "mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-stone-500",
  input:
    "w-full rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-sm text-stone-900 placeholder:text-stone-300 transition focus:border-terra focus:outline-none focus:ring-2 focus:ring-terra/25",
  btn: "inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold tracking-wide transition disabled:pointer-events-none disabled:opacity-50",
  primary: "bg-terra text-white shadow-sm hover:brightness-110",
  outline: "border border-stone-300 bg-white text-stone-700 hover:border-terra hover:text-terra",
  danger: "border border-red-200 bg-white text-red-600 hover:bg-red-50",
  ghost: "text-stone-500 hover:text-terra",
};

/* ───────── toast ───────── */
export function useToast() {
  const [msg, setMsg] = useState<{ text: string; tone: Tone } | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const show = useCallback((text: string, tone: Tone = "ok") => {
    setMsg({ text, tone });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMsg(null), 4200);
  }, []);
  const node = msg ? (
    <div
      role="status"
      className={`fixed bottom-5 left-1/2 z-[400] max-w-[92vw] -translate-x-1/2 rounded-xl px-5 py-3 text-sm font-semibold text-white shadow-2xl ${
        msg.tone === "ok" ? "bg-emerald-600" : msg.tone === "err" ? "bg-red-600" : "bg-sky-600"
      }`}
    >
      {msg.text}
    </div>
  ) : null;
  return { show, node };
}

/* ───────── blok dasar ───────── */
export function Card({
  title,
  desc,
  right,
  children,
  className = "",
  focusId,
}: {
  title?: string;
  desc?: string;
  right?: ReactNode;
  children: ReactNode;
  className?: string;
  focusId?: string;
}) {
  const { focus } = useAdmin();
  return (
    <section className={`${C.card} ${className}`} onPointerDown={focusId ? () => focus(focusId) : undefined}>
      {(title || right) && (
        <header className="mb-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-[15px] font-bold text-stone-900">{title}</h3>
            {desc && <p className="mt-0.5 text-xs leading-5 text-stone-500">{desc}</p>}
          </div>
          {right}
        </header>
      )}
      {children}
    </section>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <label className={C.label}>{label}</label>
      {children}
      {hint && <p className="mt-1 text-xs leading-5 text-stone-400">{hint}</p>}
    </div>
  );
}

export function TextF({ value, onChange, placeholder, type = "text" }: { value: string; onChange: (v: string) => void; placeholder?: string; type?: string }) {
  return <input type={type} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={C.input} />;
}

export function AreaF({ value, onChange, rows = 3, placeholder }: { value: string; onChange: (v: string) => void; rows?: number; placeholder?: string }) {
  return <textarea value={value} rows={rows} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={`${C.input} resize-y leading-6`} />;
}

export function SelectF<T extends string>({ value, options, onChange }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value as T)} className={C.input}>
      {options.map((o) => (
        <option key={o.id} value={o.id}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`relative inline-flex h-6 w-11 flex-none items-center rounded-full transition-colors ${on ? "bg-terra" : "bg-stone-300"}`}
    >
      <span className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${on ? "translate-x-[22px]" : "translate-x-0.5"}`} />
    </button>
  );
}

export function ToggleRow({ label, desc, on, onChange }: { label: string; desc?: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-stone-800">{label}</p>
        {desc && <p className="text-xs leading-5 text-stone-500">{desc}</p>}
      </div>
      <Toggle on={on} onChange={onChange} label={label} />
    </div>
  );
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  unit = "",
  digits = 0,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  unit?: string;
  digits?: number;
}) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-stone-600">{label}</span>
        <span className="text-xs font-bold tabular-nums text-terra">
          {value.toFixed(digits)}
          {unit}
        </span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-terra" />
    </div>
  );
}

export function Seg<T extends string>({ value, options, onChange, small }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void; small?: boolean }) {
  return (
    <div role="radiogroup" className="inline-flex flex-wrap rounded-lg bg-stone-100 p-0.5">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          onClick={() => onChange(o.id)}
          className={`rounded-md font-bold transition ${small ? "px-2.5 py-1 text-[11px]" : "px-3.5 py-1.5 text-xs"} ${value === o.id ? "bg-white text-terra shadow-sm" : "text-stone-500 hover:text-stone-800"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function ColorF({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-stone-200 bg-white px-3 py-2 transition hover:border-terra">
      <input
        type="color"
        value={/^#[0-9a-f]{6}$/i.test(value) ? value : "#000000"}
        onChange={(e) => onChange(e.target.value)}
        className="h-8 w-10 flex-none cursor-pointer rounded border-0 bg-transparent p-0"
      />
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-bold text-stone-700">{label}</span>
        <span className="block font-mono text-[11px] uppercase text-stone-400">{value}</span>
      </span>
    </label>
  );
}

export function Pill({ children, tone = "gray" }: { children: ReactNode; tone?: "gray" | "green" | "terra" | "blue" }) {
  const t = { gray: "bg-stone-100 text-stone-500", green: "bg-emerald-50 text-emerald-700", terra: "bg-terra/10 text-terra", blue: "bg-sky-50 text-sky-700" }[tone];
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${t}`}>{children}</span>;
}

/* ═════════ gambar: proses, crop, upload ═════════ */

/** Perkecil gambar besar tanpa merusak transparansi (PNG/WebP) */
export async function prepareRaw(file: File, maxDim = 1800): Promise<Blob> {
  if (file.type === "image/gif" || file.type === "image/svg+xml") return file;
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = () => rej(new Error("decode"));
      im.src = url;
    });
    const k = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
    if (k === 1 && file.size < 1.5 * 1024 * 1024) return file;
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * k);
    c.height = Math.round(img.naturalHeight * k);
    const ctx = c.getContext("2d");
    if (!ctx) return file;
    const alpha = file.type === "image/png" || file.type === "image/webp";
    if (!alpha) {
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, c.width, c.height);
    }
    ctx.drawImage(img, 0, 0, c.width, c.height);
    const type = alpha ? "image/webp" : "image/jpeg";
    const blob = await new Promise<Blob | null>((res) => c.toBlob(res, type, 0.9));
    return blob && blob.size < file.size ? blob : file;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function Cropper({ file, aspect, onDone, onCancel }: { file: File; aspect: number; onDone: (b: Blob) => void; onCancel: () => void }) {
  let fw = 300;
  let fh = fw / aspect;
  if (fh > 340) {
    fh = 340;
    fw = fh * aspect;
  }
  const [url, setUrl] = useState("");
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(null);

  useEffect(() => {
    const u = URL.createObjectURL(file);
    setUrl(u);
    const im = new Image();
    im.onload = () => setImg(im);
    im.src = u;
    return () => URL.revokeObjectURL(u);
  }, [file]);

  const base = img ? Math.max(fw / img.naturalWidth, fh / img.naturalHeight) : 1;
  const s = base * zoom;
  const clamp = (p: { x: number; y: number }, z: number) => {
    if (!img) return p;
    const mx = Math.max(0, (img.naturalWidth * base * z - fw) / 2);
    const my = Math.max(0, (img.naturalHeight * base * z - fh) / 2);
    return { x: Math.min(mx, Math.max(-mx, p.x)), y: Math.min(my, Math.max(-my, p.y)) };
  };

  const down = (e: RPointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, px: pos.x, py: pos.y };
  };
  const move = (e: RPointerEvent) => {
    const d = drag.current;
    if (d) setPos(clamp({ x: d.px + e.clientX - d.x, y: d.py + e.clientY - d.y }, zoom));
  };
  const up = () => {
    drag.current = null;
  };
  const changeZoom = (z: number) => {
    setZoom(z);
    setPos((p) => clamp(p, z));
  };

  const apply = () => {
    if (!img) return;
    const long = 1400;
    const outW = aspect >= 1 ? long : Math.round(long * aspect);
    const outH = aspect >= 1 ? Math.round(long / aspect) : long;
    const c = document.createElement("canvas");
    c.width = outW;
    c.height = outH;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, outW, outH);
    const k = outW / fw;
    ctx.drawImage(img, (fw / 2 + pos.x - (img.naturalWidth * s) / 2) * k, (fh / 2 + pos.y - (img.naturalHeight * s) / 2) * k, img.naturalWidth * s * k, img.naturalHeight * s * k);
    c.toBlob((b) => b && onDone(b), "image/jpeg", 0.88);
  };

  return (
    <div className="fixed inset-0 z-[350] grid place-items-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-label="Potong gambar">
      <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl">
        <h3 className="text-base font-bold">Atur potongan gambar</h3>
        <p className="mb-3 text-xs text-stone-500">Geser untuk memosisikan, gunakan slider untuk memperbesar.</p>
        <div
          className="relative mx-auto touch-none overflow-hidden rounded-xl bg-stone-200 ring-2 ring-terra/50"
          style={{ width: fw, height: fh, cursor: "grab" }}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
        >
          {url && img && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={url}
              alt=""
              draggable={false}
              className="pointer-events-none absolute select-none"
              style={{
                left: "50%",
                top: "50%",
                width: img.naturalWidth,
                height: img.naturalHeight,
                maxWidth: "none",
                transform: `translate(-50%, -50%) translate(${pos.x}px, ${pos.y}px) scale(${s})`,
              }}
            />
          )}
          {!img && <div className="grid h-full place-items-center text-xs text-stone-500">Memuat…</div>}
        </div>
        <input type="range" min={1} max={4} step={0.02} value={zoom} onChange={(e) => changeZoom(Number(e.target.value))} className="mt-4 w-full accent-terra" aria-label="Zoom" />
        <div className="mt-3 flex justify-end gap-2">
          <button type="button" className={`${C.btn} ${C.outline}`} onClick={onCancel}>
            Batal
          </button>
          <button type="button" className={`${C.btn} ${C.primary}`} onClick={apply} disabled={!img}>
            Pakai gambar ini
          </button>
        </div>
      </div>
    </div>
  );
}

export function ImageSlot({
  label,
  hint,
  value,
  onChange,
  slot,
  aspect,
  fallback,
  checker,
  thumb = "h-24 w-24",
  resetLabel = "Kembalikan bawaan",
}: {
  label?: string;
  hint?: string;
  value: string;
  onChange: (v: string) => void;
  slot: string;
  /** lebar/tinggi → muncul dialog potong; kosong = unggah apa adanya */
  aspect?: number;
  fallback?: string;
  /** latar kotak-kotak untuk gambar transparan */
  checker?: boolean;
  thumb?: string;
  resetLabel?: string;
}) {
  const { api, pin, toast } = useAdmin();
  const input = useRef<HTMLInputElement>(null);
  const [crop, setCrop] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const [urlMode, setUrlMode] = useState(false);
  const [urlText, setUrlText] = useState("");
  const shown = mediaSrc(value) || fallback || "";

  const send = async (blob: Blob) => {
    if (blob.size > api.limits.image) {
      toast(`Ukuran ${(blob.size / 1048576).toFixed(1)} MB melebihi batas ${(api.limits.image / 1048576).toFixed(0)} MB. Kecilkan gambar dulu.`, "err");
      return;
    }
    setBusy(true);
    try {
      onChange(await api.upload(pin, blob, slot));
      toast("Gambar diganti — terlihat di preview. Klik Simpan untuk menerbitkan.", "ok");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Upload gagal.", "err");
    } finally {
      setBusy(false);
    }
  };

  const pick = async (f?: File | null) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) {
      toast("File harus berupa gambar (JPG, PNG, WEBP).", "err");
      return;
    }
    if (aspect) {
      setCrop(f);
      return;
    }
    try {
      await send(await prepareRaw(f, 1800));
    } catch {
      toast("Gambar tidak dapat dibaca.", "err");
    }
  };

  return (
    <div>
      {label && <p className={C.label}>{label}</p>}
      <div className="flex gap-3">
        <div
          className={`relative flex-none overflow-hidden rounded-xl border-2 transition ${over ? "border-terra" : "border-stone-200"} ${thumb}`}
          style={checker ? { backgroundImage: "repeating-conic-gradient(#e7e5e4 0 25%, #fff 0 50%)", backgroundSize: "14px 14px" } : { background: "#f5f5f4" }}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            void pick(e.dataTransfer.files?.[0]);
          }}
        >
          {shown ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={shown} alt={label ?? "Gambar"} className={`h-full w-full ${checker ? "object-contain" : "object-cover"}`} />
          ) : (
            <div className="grid h-full w-full place-items-center text-2xl text-stone-300">🖼️</div>
          )}
          {busy && <div className="absolute inset-0 grid place-items-center bg-white/80 text-[11px] font-bold text-terra">Mengunggah…</div>}
        </div>
        <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
          {hint && <p className="text-xs leading-5 text-stone-400">{hint}</p>}
          <div className="flex flex-wrap gap-2">
            <button type="button" className={`${C.btn} ${C.outline}`} disabled={busy} onClick={() => input.current?.click()}>
              {value && !value.startsWith("art:") ? "Ganti gambar" : "Unggah gambar"}
            </button>
            {value && !value.startsWith("art:") && (
              <button type="button" className={`${C.btn} ${C.danger}`} onClick={() => onChange("")}>
                {resetLabel}
              </button>
            )}
            <button type="button" className={`${C.btn} ${C.ghost}`} onClick={() => setUrlMode((v) => !v)}>
              Pakai URL
            </button>
          </div>
          {urlMode && (
            <div className="flex w-full gap-2">
              <input className={C.input} placeholder="https://…/gambar.jpg" value={urlText} onChange={(e) => setUrlText(e.target.value)} />
              <button
                type="button"
                className={`${C.btn} ${C.primary}`}
                onClick={() => {
                  if (/^https?:\/\//i.test(urlText.trim())) {
                    onChange(urlText.trim());
                    setUrlText("");
                    setUrlMode(false);
                  } else toast("URL harus diawali http:// atau https://", "err");
                }}
              >
                OK
              </button>
            </div>
          )}
        </div>
      </div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          void pick(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {crop && (
        <Cropper
          file={crop}
          aspect={aspect ?? 1}
          onCancel={() => setCrop(null)}
          onDone={(b) => {
            setCrop(null);
            void send(b);
          }}
        />
      )}
    </div>
  );
}

/* ═════════ audio: unggah + rekam ═════════ */

const AUDIO_EXT: Record<string, string> = { mp3: "audio/mpeg", m4a: "audio/mp4", aac: "audio/aac", wav: "audio/wav", ogg: "audio/ogg", webm: "audio/webm" };

export function AudioSlot({
  label,
  hint,
  value,
  onChange,
  slot,
  recordable,
  emptyNote,
}: {
  label: string;
  hint?: string;
  value: string;
  onChange: (v: string) => void;
  slot: string;
  recordable?: boolean;
  emptyNote?: string;
}) {
  const { api, pin, toast } = useAdmin();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [rec, setRec] = useState<{ start: number } | null>(null);
  const [secs, setSecs] = useState(0);
  const recorder = useRef<MediaRecorder | null>(null);
  const canRecord = !!recordable && typeof navigator !== "undefined" && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== "undefined";

  useEffect(() => {
    if (!rec) return;
    const id = window.setInterval(() => setSecs(Math.floor((Date.now() - rec.start) / 1000)), 250);
    return () => window.clearInterval(id);
  }, [rec]);

  const send = async (blob: Blob) => {
    if (blob.size > api.limits.audio) {
      toast(`Ukuran ${(blob.size / 1048576).toFixed(1)} MB melebihi batas ${(api.limits.audio / 1048576).toFixed(0)} MB. Kompres audio (mis. MP3 128 kbps) lalu coba lagi.`, "err");
      return;
    }
    setBusy(true);
    try {
      onChange(await api.upload(pin, blob, slot));
      toast("Audio diunggah — klik Simpan untuk menerbitkan.", "ok");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Upload gagal.", "err");
    } finally {
      setBusy(false);
    }
  };

  const pick = (f?: File | null) => {
    if (!f) return;
    const ext = f.name.split(".").pop()?.toLowerCase() ?? "";
    const type = f.type.startsWith("audio/") ? baseType(f.type) : AUDIO_EXT[ext];
    if (!type) {
      toast("Format tidak didukung. Gunakan MP3, M4A, WAV, OGG, atau AAC.", "err");
      return;
    }
    void send(f.type === type ? f : new Blob([f], { type }));
  };

  const start = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"].find((m) => MediaRecorder.isTypeSupported(m)) ?? "";
      const mr = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      const chunks: Blob[] = [];
      mr.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        setRec(null);
        void send(new Blob(chunks, { type: mr.mimeType || mime || "audio/webm" }));
      };
      mr.start();
      recorder.current = mr;
      setSecs(0);
      setRec({ start: Date.now() });
    } catch {
      toast("Mikrofon tidak dapat diakses. Izinkan akses mikrofon pada browser.", "err");
    }
  };

  const src = mediaSrc(value);
  return (
    <div>
      <p className={C.label}>{label}</p>
      {hint && <p className="mb-2 text-xs leading-5 text-stone-400">{hint}</p>}
      {src ? <audio controls src={src} className="mb-3 w-full" /> : emptyNote && <p className="mb-3 rounded-lg bg-stone-50 px-3 py-2 text-xs text-stone-500">{emptyNote}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={`${C.btn} ${C.outline}`} disabled={busy || !!rec} onClick={() => input.current?.click()}>
          {busy ? "Mengunggah…" : value ? "Ganti file audio" : "Unggah file audio"}
        </button>
        {canRecord &&
          (rec ? (
            <button type="button" className={`${C.btn} bg-red-600 text-white`} onClick={() => recorder.current?.stop()}>
              ■ Berhenti ({Math.floor(secs / 60)}:{String(secs % 60).padStart(2, "0")})
            </button>
          ) : (
            <button type="button" className={`${C.btn} ${C.outline}`} disabled={busy} onClick={start}>
              ● Rekam langsung
            </button>
          ))}
        {value && (
          <button type="button" className={`${C.btn} ${C.danger}`} onClick={() => onChange("")}>
            Hapus audio
          </button>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept="audio/*,.mp3,.m4a,.aac,.wav,.ogg"
        hidden
        onChange={(e) => {
          pick(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </div>
  );
}
