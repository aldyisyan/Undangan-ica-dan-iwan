"use client";

import { useEffect, useState } from "react";
import { C } from "./ui";

/** Buat gambar QR (data URL) — pustaka dimuat hanya saat dibutuhkan. */
export async function qrDataUrl(text: string, size = 512): Promise<string> {
  const QR = (await import("qrcode")).default;
  return QR.toDataURL(text, { width: size, margin: 2, errorCorrectionLevel: "M", color: { dark: "#1e1b18", light: "#ffffff" } });
}

export function useQr(text: string, size = 360): string {
  const [state, setState] = useState<{ text: string; url: string }>({ text: "", url: "" });
  useEffect(() => {
    let alive = true;
    qrDataUrl(text, size)
      .then((u) => alive && setState({ text, url: u }))
      .catch(() => alive && setState({ text, url: "" }));
    return () => {
      alive = false;
    };
  }, [text, size]);
  return state.text === text ? state.url : "";
}

/** Unduh QR sebagai PNG beresolusi tinggi lengkap dengan keterangan di bawahnya (siap cetak). */
export async function downloadQrPng(text: string, caption: string, sub: string, filename: string) {
  const qr = await qrDataUrl(text, 1000);
  const img = await new Promise<HTMLImageElement>((res, rej) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = () => rej(new Error("QR gagal dibuat"));
    im.src = qr;
  });
  const pad = 60;
  const band = 190;
  const c = document.createElement("canvas");
  c.width = img.width + pad * 2;
  c.height = img.height + pad + band;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("Canvas tidak tersedia");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(img, pad, pad);
  ctx.fillStyle = "#1e1b18";
  ctx.textAlign = "center";
  ctx.font = "700 54px system-ui, sans-serif";
  ctx.fillText(caption, c.width / 2, img.height + pad + 82);
  ctx.fillStyle = "#6b645c";
  ctx.font = "34px system-ui, sans-serif";
  ctx.fillText(sub, c.width / 2, img.height + pad + 138);
  const blob = await new Promise<Blob | null>((res) => c.toBlob(res, "image/png"));
  if (!blob) throw new Error("PNG gagal dibuat");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename.replace(/[^\w.-]+/g, "-").toLowerCase();
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

/** Satu kartu barcode: gambar QR + link + tombol salin & unduh. */
export function QrTile({ title, desc, url, sub, filename, onCopied, size = 168 }: { title: string; desc?: string; url: string; sub: string; filename: string; onCopied: (msg: string, tone?: "ok" | "err") => void; size?: number }) {
  const img = useQr(url, 360);
  return (
    <div className="flex flex-col items-center rounded-xl border border-stone-200 bg-white p-4 text-center">
      <p className="text-sm font-bold text-stone-800">{title}</p>
      {desc && <p className="mt-0.5 min-h-8 text-[11px] leading-4 text-stone-500">{desc}</p>}
      <div className="mt-2 grid place-items-center rounded-lg border border-stone-100 bg-white p-1" style={{ width: size + 10, height: size + 10 }}>
        {img ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={img} alt={`Barcode ${title}`} width={size} height={size} />
        ) : (
          <span className="text-xs text-stone-300">membuat…</span>
        )}
      </div>
      <p className="mt-2 w-full truncate font-mono text-[10px] text-stone-400" title={url}>{url}</p>
      <div className="mt-3 flex flex-wrap justify-center gap-2">
        <button
          type="button"
          className={`${C.btn} ${C.outline} !py-1.5`}
          onClick={() => {
            void navigator.clipboard?.writeText(url);
            onCopied("Link disalin.");
          }}
        >
          Salin link
        </button>
        <button
          type="button"
          className={`${C.btn} ${C.primary} !py-1.5`}
          onClick={() => downloadQrPng(url, title, sub, filename).catch((e) => onCopied(e instanceof Error ? e.message : "Gagal mengunduh.", "err"))}
        >
          ⬇ Unduh PNG
        </button>
      </div>
    </div>
  );
}

/** Dialog barcode untuk satu tamu. */
export function QrDialog({ title, sub, url, filename, onClose, onCopied }: { title: string; sub: string; url: string; filename: string; onClose: () => void; onCopied: (msg: string, tone?: "ok" | "err") => void }) {
  return (
    <div className="fixed inset-0 z-[320] grid place-items-center overflow-y-auto bg-black/60 p-4" role="dialog" aria-modal="true" aria-label={`Barcode ${title}`} onClick={onClose}>
      <div className="my-auto w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400">Barcode undangan</p>
          <button type="button" onClick={onClose} aria-label="Tutup" className="text-2xl leading-none text-stone-400 hover:text-stone-800">
            ×
          </button>
        </div>
        <QrTile title={title} desc={sub} url={url} sub={sub} filename={filename} onCopied={onCopied} size={220} />
      </div>
    </div>
  );
}
