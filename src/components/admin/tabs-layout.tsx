"use client";

import { useMemo } from "react";
import { patchEdit, type Bucket, type ElemEdit } from "@/lib/layout";
import type { PickInfo } from "../live-edit";
import { Card, C, Seg, Slider, Toggle, type TabProps } from "./ui";

interface LayoutTabProps extends TabProps {
  device: "hp" | "tablet" | "desktop";
  target: "text" | "deco";
  setTarget: (t: "text" | "deco") => void;
  view: "cover" | "page";
  setView: (v: "cover" | "page") => void;
  selected: PickInfo | null;
  onSelect: (p: PickInfo | null) => void;
}

const KIND_LABEL = { t: "Teks", i: "Gambar", d: "Dekorasi" } as const;

const parseKey = (key: string) => {
  const [scope = "", kind = "t", n = "0"] = key.split(":");
  return { scope, kind: kind as "t" | "i" | "d", n };
};

/** Ubah daftar edit menjadi informasi pilihan minimal (saat memilih dari daftar). */
const infoFromKey = (key: string, e: ElemEdit): PickInfo => {
  const { scope, kind } = parseKey(key);
  return { key, kind, scope, tag: "", label: e.t ?? key, text: e.t ?? "", editable: kind === "t", orig: e.o ?? "" };
};

/** Editor teks, dekorasi & ilustrasi langsung di pratinjau. */
export function LayoutTab({ cfg, set, device, target, setTarget, view, setView, selected, onSelect }: LayoutTabProps) {
  const layout = cfg.layout ?? {};
  const bucket: Bucket = device === "hp" ? "m" : "d";
  const cur: ElemEdit | undefined = selected ? layout[selected.key] : undefined;
  const xf = (selected && cur?.[bucket]) || {};
  const entries = useMemo(() => Object.entries(layout), [layout]);

  const upd = (p: Parameters<typeof patchEdit>[2]) => {
    if (!selected) return;
    set({ layout: patchEdit(layout, selected.key, { o: selected.orig, ...p }) });
  };
  const setXf = (p: { x?: number; y?: number; s?: number; r?: number }) => upd({ bucket, xf: p });
  const resetAll = () => {
    if (!window.confirm("Hapus semua perubahan teks & posisi?")) return;
    set({ layout: {} });
    onSelect(null);
  };

  return (
    <>
      <Card title="Edit langsung teks & dekorasi" desc="Klik elemen di pratinjau lalu seret untuk memindahkannya. Klik-ganda sebuah teks untuk mengetik langsung. Berlaku untuk sampul dan seluruh halaman.">
        <div className="flex flex-wrap items-center gap-3">
          <Seg
            value={target}
            onChange={setTarget}
            options={[
              { id: "text", label: "✏️ Teks" },
              { id: "deco", label: "🌿 Dekorasi & ilustrasi" },
            ]}
          />
          <Seg
            value={view}
            onChange={setView}
            options={[
              { id: "cover", label: "Sampul" },
              { id: "page", label: "Halaman" },
            ]}
          />
        </div>
        <ul className="mt-3 space-y-1 text-[13px] text-stone-600">
          <li>🖱️ <b>Seret</b> untuk memindah · <b>⌨️ panah</b> menggeser 1 px (Shift = 10 px) · <b>klik-ganda</b> untuk mengetik teks.</li>
          <li>📱 Posisi disimpan <b>terpisah</b> untuk HP dan layar lebar. Saat ini mengedit: <b className="text-terra">{bucket === "m" ? "tampilan HP" : "tampilan tablet/desktop"}</b> (ikuti pilihan HP/Tablet/Desktop di pratinjau).</li>
          <li>🌿 Mode <b>Dekorasi & ilustrasi</b> memilih bunga, sulur, stiker, burung, dan semua gambar di halaman; mode <b>Teks</b> hanya memilih tulisan.</li>
          <li>↔️ Tombol <b>⇄ Tukar</b> dan <b>Besar/Penuh</b> di atas pratinjau mengatur tata letak editor.</li>
        </ul>
      </Card>

      {selected ? (
        <Card title={`${KIND_LABEL[selected.kind]} terpilih`} desc={`${selected.scope === "cover" ? "Sampul" : selected.scope === "nav" ? "Menu atas" : `Bagian “${selected.scope}”`} · ${selected.key}`}>
          {selected.kind === "t" && (
            <div className="mb-4">
              <label className={C.label} htmlFor="le-text">Isi teks</label>
              {selected.editable ? (
                <textarea
                  id="le-text"
                  className={`${C.input} min-h-20`}
                  rows={3}
                  maxLength={600}
                  value={cur?.t ?? selected.text}
                  onChange={(e) => upd({ t: e.target.value })}
                />
              ) : (
                <p className="rounded-lg bg-amber-50 px-3 py-2 text-[13px] text-amber-900">
                  Teks ini gabungan beberapa bagian, jadi tidak bisa diketik di sini. Posisinya tetap bisa digeser; isinya diubah lewat tab <b>Pasangan & Acara</b> / <b>Teks & Section</b>.
                </p>
              )}
              {selected.editable && cur?.t != null && (
                <button type="button" className={`${C.btn} ${C.outline} mt-2`} onClick={() => upd({ t: null })}>↺ Kembalikan teks asli</button>
              )}
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <Slider label="Geser kiri ↔ kanan" value={xf.x ?? 0} min={-400} max={400} step={1} unit=" px" onChange={(v) => setXf({ x: v })} />
            <Slider label="Geser atas ↕ bawah" value={xf.y ?? 0} min={-400} max={400} step={1} unit=" px" onChange={(v) => setXf({ y: v })} />
            <Slider label="Ukuran" value={xf.s ?? 1} min={0.3} max={3} step={0.01} digits={2} unit="×" onChange={(v) => setXf({ s: v })} />
            <Slider label="Putar" value={xf.r ?? 0} min={-180} max={180} step={1} unit="°" onChange={(v) => setXf({ r: v })} />
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
            <label className="flex items-center gap-2 text-sm text-stone-700"><Toggle on={!!cur?.h} onChange={(v) => upd({ h: v })} /> Sembunyikan elemen ini</label>
          </div>
          <div className="mt-4 flex flex-wrap gap-2 border-t border-stone-100 pt-4">
            <button type="button" className={`${C.btn} ${C.outline}`} onClick={() => upd({ bucket, xf: { x: 0, y: 0, s: 1, r: 0 } })}>↺ Reset posisi ({bucket === "m" ? "HP" : "layar lebar"})</button>
            <button type="button" className={`${C.btn} ${C.outline}`} onClick={() => selected && set({ layout: patchEdit(layout, selected.key, { reset: true }) })} disabled={!cur}>🗑 Reset elemen ini</button>
            <button type="button" className={`${C.btn} ${C.outline}`} onClick={() => onSelect(null)}>Batal pilih</button>
          </div>
        </Card>
      ) : (
        <Card title="Belum ada elemen dipilih">
          <p className="text-sm text-stone-500">
            Klik sebuah {target === "text" ? "tulisan" : "dekorasi / gambar"} di pratinjau. {target === "text" ? "Tidak bisa memilih bunga atau gambar? Ganti mode ke “Dekorasi & ilustrasi”." : "Tidak bisa memilih tulisan? Ganti mode ke “Teks”."}
          </p>
        </Card>
      )}

      <Card title={`Daftar perubahan (${entries.length})`} desc="Semua teks dan posisi yang sudah Anda ubah.">
        {entries.length === 0 ? (
          <p className="text-sm text-stone-400">Belum ada perubahan.</p>
        ) : (
          <ul className="divide-y divide-stone-100">
            {entries.map(([key, e]) => {
              const { scope, kind } = parseKey(key);
              const on = selected?.key === key;
              return (
                <li key={key} className={`flex items-center gap-3 py-2 ${on ? "bg-terra/5" : ""}`}>
                  <button type="button" className="min-w-0 flex-1 text-left" onClick={() => onSelect(infoFromKey(key, e))}>
                    <p className={`truncate text-sm font-semibold ${on ? "text-terra" : "text-stone-800"}`}>
                      {KIND_LABEL[kind]} · {scope === "cover" ? "Sampul" : scope}
                      {e.t != null ? ` — “${e.t.slice(0, 32)}”` : ""}
                    </p>
                    <p className="text-[11px] text-stone-400">
                      {[e.t != null && "teks diubah", e.h && "disembunyikan", e.m && "posisi HP", e.d && "posisi layar lebar"].filter(Boolean).join(" · ")}
                    </p>
                  </button>
                  <button type="button" className="text-lg leading-none text-red-300 hover:text-red-600" aria-label="Hapus perubahan ini" onClick={() => set({ layout: patchEdit(layout, key, { reset: true }) })}>
                    ×
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {entries.length > 0 && (
          <button type="button" className={`${C.btn} ${C.outline} mt-3`} onClick={resetAll}>Reset semua perubahan</button>
        )}
      </Card>
    </>
  );
}
