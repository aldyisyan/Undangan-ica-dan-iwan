"use client";

import { useMemo, useState } from "react";
import { LAYER_NAMES, patchLayer, resolveLayers, SCENE_FILES, SCENE_KEYS, SCENE_LAYERS, sceneSrc, type ResolvedLayer, type SceneKey } from "@/lib/scene";
import type { FxSettings } from "@/lib/settings";
import { Card, C, ImageSlot, SelectF, Slider, Toggle, type TabProps } from "./ui";

interface SceneTabProps extends TabProps {
  selected: string | null;
  onSelect: (id: string | null) => void;
}

const nameOf = (l: ResolvedLayer) => (l.extra ? `${SCENE_FILES[l.key].label} (tambahan)` : (LAYER_NAMES[l.id] ?? SCENE_FILES[l.key].label));

/** Editor adegan sampul 3D: pilih lapisan → geser langsung di pratinjau atau pakai slider. */
export function SceneTab({ cfg, set, selected, onSelect }: SceneTabProps) {
  const fx = cfg.fx;
  const F = (p: Partial<FxSettings>) => set({ fx: { ...fx, ...p } });
  const layers = useMemo(() => resolveLayers(fx), [fx]);
  const ordered = useMemo(() => [...layers].sort((a, b) => b.z - a.z), [layers]);
  const cur = layers.find((l) => l.id === selected) ?? null;
  const [newKey, setNewKey] = useState<SceneKey>("bushRound");

  const patch = (id: string, p: Parameters<typeof patchLayer>[2]) => set({ fx: patchLayer(fx, id, p) });
  const setAsset = (key: string, v: string) => {
    const assets = { ...cfg.assets };
    if (v) assets[`scene:${key}`] = v;
    else delete assets[`scene:${key}`];
    set({ assets });
  };
  const baseLabel = (id: string) => SCENE_LAYERS.find((l) => l.id === id)?.id ?? id;

  const add = () => {
    const id = `x-${Date.now().toString(36)}`;
    F({ sceneExtra: [...(fx.sceneExtra ?? []), { id, key: newKey, x: 0, y: 0.3, w: 0.5, z: 0, par: 1 }] });
    onSelect(id);
  };
  const duplicate = (l: ResolvedLayer) => {
    const id = `x-${Date.now().toString(36)}`;
    F({ sceneExtra: [...(fx.sceneExtra ?? []), { id, key: l.key, x: l.x + 0.12, y: l.y + 0.02, w: l.w, z: l.z + 1, par: l.par, rot: l.rot, blur: l.blur, alpha: l.alpha, flip: l.flip, wide: l.wide }] });
    onSelect(id);
  };
  const remove = (l: ResolvedLayer) => {
    F({ sceneExtra: (fx.sceneExtra ?? []).filter((e) => e.id !== l.id) });
    onSelect(null);
  };
  const resetLayer = (l: ResolvedLayer) => {
    const next = { ...(fx.sceneLayers ?? {}) };
    delete next[l.id];
    F({ sceneLayers: next });
  };
  const resetAll = () => {
    if (!window.confirm("Kembalikan semua lapisan ke posisi bawaan dan hapus lapisan tambahan?")) return;
    F({ sceneLayers: {}, sceneExtra: [] });
    onSelect(null);
  };
  const edited = Object.keys(fx.sceneLayers ?? {}).length + (fx.sceneExtra?.length ?? 0);

  return (
    <>
      <Card title="Editor adegan 3D" desc="Klik lapisan di pratinjau lalu seret untuk memindahkannya. Slider di bawah mengatur ukuran, kedalaman, dan efeknya. Semua tampil seketika; baru terbit setelah Simpan & Terbitkan.">
        <ul className="space-y-1 text-[13px] text-stone-600">
          <li>🖱️ <b>Seret</b> lapisan di pratinjau untuk menggeser posisinya (kamera dikunci selama mengedit).</li>
          <li>↕️ <b>Kedalaman (z)</b> besar = lapisan lebih dekat ke kamera & bergeser lebih jauh saat digerakkan.</li>
          <li>🖥️ Lapisan bertanda <b>layar lebar</b> hanya tampil di tablet/desktop — pindah pratinjau ke <b>Desktop</b> untuk melihatnya.</li>
        </ul>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className={`${C.btn} ${C.outline}`} onClick={() => onSelect(null)} disabled={!selected}>Batal pilih</button>
          <button type="button" className={`${C.btn} ${C.outline}`} onClick={resetAll} disabled={edited === 0}>Reset semua{edited ? ` (${edited})` : ""}</button>
        </div>
      </Card>

      <Card title="Lapisan" desc="Urut dari paling depan ke paling belakang.">
        <ul className="divide-y divide-stone-100">
          {ordered.map((l) => {
            const on = l.id === selected;
            return (
              <li key={l.id} className={`flex items-center gap-3 py-2 ${on ? "bg-terra/5" : ""}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={sceneSrc(l.key, cfg)} alt="" className={`h-11 w-11 flex-none rounded-lg border border-stone-200 bg-[repeating-conic-gradient(#eee_0_25%,#fff_0_50%)] bg-[length:12px_12px] object-contain ${l.hidden ? "opacity-30" : ""}`} />
                <button type="button" onClick={() => onSelect(on ? null : l.id)} className="min-w-0 flex-1 text-left">
                  <p className={`truncate text-sm font-semibold ${on ? "text-terra" : "text-stone-800"} ${l.hidden ? "line-through opacity-50" : ""}`}>{nameOf(l)}</p>
                  <p className="text-[11px] text-stone-400">
                    z {Math.round(l.z)} · ukuran {l.w.toFixed(2)}{l.wide ? " · layar lebar" : ""}{fx.sceneLayers?.[l.id] ? " · diubah" : ""}
                  </p>
                </button>
                <Toggle on={!l.hidden} onChange={(v) => patch(l.id, { hidden: !v })} label={l.hidden ? "Tampilkan" : "Sembunyikan"} />
              </li>
            );
          })}
        </ul>
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-stone-100 pt-4">
          <span className="text-xs font-semibold text-stone-600">Tambah lapisan:</span>
          <div className="min-w-40 flex-1">
            <SelectF<SceneKey> value={newKey} options={SCENE_KEYS.filter((k) => k !== "leaves").map((k) => ({ id: k, label: SCENE_FILES[k].label }))} onChange={setNewKey} />
          </div>
          <button type="button" className={`${C.btn} ${C.primary}`} onClick={add}>＋ Tambah</button>
        </div>
      </Card>

      {cur ? (
        <Card title={`Atur: ${nameOf(cur)}`} desc={cur.extra ? "Lapisan tambahan buatanmu." : "Lapisan bawaan — perubahan bisa di-reset kapan saja."}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Slider label="Geser kiri ↔ kanan" value={cur.x} min={-1.8} max={1.8} step={0.005} digits={3} onChange={(v) => patch(cur.id, { x: v })} />
            <Slider label="Geser bawah ↕ atas" value={cur.y} min={-0.3} max={1} step={0.005} digits={3} onChange={(v) => patch(cur.id, { y: v })} />
            <Slider label="Ukuran" value={cur.w} min={0.1} max={2.4} step={0.01} digits={2} unit="×" onChange={(v) => patch(cur.id, { w: v })} />
            <Slider label="Kedalaman (z)" value={cur.z} min={-500} max={400} step={5} unit=" px" onChange={(v) => patch(cur.id, { z: v })} />
            <Slider label="Kekuatan parallax" value={cur.par} min={0} max={3} step={0.05} digits={2} unit="×" onChange={(v) => patch(cur.id, { par: v })} />
            <Slider label="Putar" value={cur.rot ?? 0} min={-45} max={45} step={1} unit="°" onChange={(v) => patch(cur.id, { rot: v })} />
            <Slider label="Blur (efek fokus)" value={cur.blur ?? 0} min={0} max={8} step={0.2} digits={1} unit=" px" onChange={(v) => patch(cur.id, { blur: v })} />
            <Slider label="Transparansi" value={cur.alpha ?? 1} min={0.1} max={1} step={0.05} digits={2} onChange={(v) => patch(cur.id, { alpha: v })} />
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
            <label className="flex items-center gap-2 text-sm text-stone-700"><Toggle on={!!cur.flip} onChange={(v) => patch(cur.id, { flip: v })} /> Balik horizontal</label>
            <label className="flex items-center gap-2 text-sm text-stone-700"><Toggle on={!!cur.wide} onChange={(v) => patch(cur.id, { wide: v })} /> Hanya di layar lebar</label>
          </div>
          <div className="mt-4 flex flex-wrap gap-2 border-t border-stone-100 pt-4">
            <button type="button" className={`${C.btn} ${C.outline}`} onClick={() => duplicate(cur)}>⧉ Gandakan</button>
            {!cur.extra && <button type="button" className={`${C.btn} ${C.outline}`} onClick={() => resetLayer(cur)} disabled={!fx.sceneLayers?.[cur.id]}>↺ Reset lapisan ini</button>}
            {cur.extra && <button type="button" className={`${C.btn} ${C.outline} !text-red-600`} onClick={() => remove(cur)}>🗑 Hapus</button>}
          </div>
          <div className="mt-5 border-t border-stone-100 pt-4">
            <ImageSlot
              label={`Gambar: ${SCENE_FILES[cur.key].label}`}
              hint="Mengganti gambar ini juga mengganti semua lapisan lain yang memakai gambar yang sama."
              slot={`scene-${cur.key}`}
              checker
              thumb="h-24 w-24"
              value={cfg.assets[`scene:${cur.key}`] ?? ""}
              fallback={SCENE_FILES[cur.key].path}
              onChange={(v) => setAsset(cur.key, v)}
            />
          </div>
          <p className="mt-3 text-[11px] text-stone-400">ID lapisan: {baseLabel(cur.id)}</p>
        </Card>
      ) : (
        <Card title="Atur lapisan">
          <p className="text-sm text-stone-500">Pilih lapisan dari daftar di atas, atau klik langsung gambar di pratinjau.</p>
        </Card>
      )}
    </>
  );
}
