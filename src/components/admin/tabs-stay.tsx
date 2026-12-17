"use client";

import type { StayItem } from "@/lib/settings";
import { Card, C, Field, ImageSlot, TextF, ToggleRow, type TabProps } from "./ui";

const newId = () => `st-${Date.now().toString(36)}${Math.floor(Math.random() * 1000).toString(36)}`;

/** Where to Stay: kumpulan gambar penginapan; kotaknya mengikuti rasio asli tiap gambar. */
export function StayTab({ cfg, set }: TabProps) {
  const items = cfg.stayItems;
  const upd = (i: number, p: Partial<StayItem>) => set({ stayItems: items.map((x, j) => (j === i ? { ...x, ...p } : x)) });
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const a = [...items];
    [a[i], a[j]] = [a[j], a[i]];
    set({ stayItems: a });
  };

  return (
    <>
      <Card title="Where to Stay" desc="Muncul setelah RSVP dan sebelum Ucapan. Section otomatis tersembunyi bila belum ada gambar.">
        <ToggleRow label="Tampilkan section Where to Stay" desc="Matikan untuk menyembunyikan walau sudah ada gambar." on={cfg.showStay} onChange={(v) => set({ showStay: v })} />
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Field label="Label kecil">
            <TextF value={cfg.stayKicker} onChange={(v) => set({ stayKicker: v })} />
          </Field>
          <Field label="Judul">
            <TextF value={cfg.stayTitle} onChange={(v) => set({ stayTitle: v })} />
          </Field>
        </div>
        <div className="mt-3">
          <Field label="Keterangan singkat">
            <TextF value={cfg.stayNote} onChange={(v) => set({ stayNote: v })} />
          </Field>
        </div>
      </Card>

      <Card title={`Gambar penginapan (${items.length})`} desc="Rasio kotak mengikuti gambar yang diunggah — potret, lanskap, atau persegi, semuanya tampil utuh tanpa terpotong.">
        <div className="space-y-4">
          {items.map((it, i) => (
            <div key={it.id} className="rounded-xl border border-stone-200 p-3">
              <div className="flex gap-3">
                <ImageSlot slot={`stay-${i}`} checker thumb="h-32 w-28" value={it.image} onChange={(v) => upd(i, { image: v })} hint="Poster/foto penginapan, peta, atau daftar harga." />
                <div className="min-w-0 flex-1 space-y-2">
                  <Field label="Keterangan (opsional)">
                    <TextF value={it.caption} onChange={(v) => upd(i, { caption: v })} placeholder="mis. Cipaku Garden Hotel — 200 m dari lokasi" />
                  </Field>
                  <Field label="Tautan saat diketuk (opsional)">
                    <TextF value={it.link} onChange={(v) => upd(i, { link: v })} placeholder="https://maps.app.goo.gl/…" />
                  </Field>
                </div>
                <div className="flex flex-none flex-col gap-1.5">
                  <button type="button" aria-label="Naikkan" className={`${C.btn} ${C.outline} !px-2.5 !py-1`} disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
                  <button type="button" aria-label="Turunkan" className={`${C.btn} ${C.outline} !px-2.5 !py-1`} disabled={i === items.length - 1} onClick={() => move(i, 1)}>↓</button>
                  <button type="button" aria-label="Hapus" className={`${C.btn} ${C.danger} !px-2.5 !py-1`} onClick={() => set({ stayItems: items.filter((_, j) => j !== i) })}>✕</button>
                </div>
              </div>
              {!it.image && <p className="mt-2 text-[11px] text-amber-700">Belum ada gambar — item ini tidak tampil di undangan.</p>}
            </div>
          ))}
          {items.length === 0 && <p className="text-sm text-stone-400">Belum ada gambar. Tambahkan gambar pertama di bawah.</p>}
        </div>
        <button type="button" className={`${C.btn} ${C.primary} mt-4`} onClick={() => set({ stayItems: [...items, { id: newId(), image: "", caption: "", link: "" }] })}>
          + Tambah gambar
        </button>
      </Card>
    </>
  );
}
