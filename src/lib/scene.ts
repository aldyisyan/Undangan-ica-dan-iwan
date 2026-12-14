/**
 * Adegan sampul parallax 3D — definisi lapisan gambar.
 * Tiap lapisan bisa diganti dari Admin → Gambar (disimpan di `settings.assets["scene:<key>"]`).
 *
 * Satuan:
 *  - u  = lebar kolom adegan (≈ lebar layar ponsel; di desktop dibatasi tinggi layar)
 *  - x  = geser horizontal dari tengah, dalam u
 *  - y  = jarak dari dasar adegan, dalam pecahan tinggi layar
 *  - w  = lebar lapisan, dalam u
 *  - z  = kedalaman (px, negatif = jauh dari kamera)
 *  - par = kekuatan geser parallax (besar = dekat kamera)
 */
import { mediaSrc } from "./media";
import type { FxSettings, SceneLayerEdit, Settings } from "./settings";

export const SCENE_KEYS = ["gazebo", "tree", "arch", "stairs", "couple", "bushRound", "bushLeafy", "bushSpiky", "flower", "leaves"] as const;
export type SceneKey = (typeof SCENE_KEYS)[number];

export const SCENE_FILES: Record<SceneKey, { label: string; hint: string; path: string }> = {
  gazebo: { label: "Gazebo & pepohonan", hint: "Latar paling belakang", path: "/images/scene/gazebo.webp" },
  tree: { label: "Pohon", hint: "Dipakai kiri & kanan", path: "/images/scene/tree.webp" },
  arch: { label: "Gapura bunga", hint: "Bingkai tengah", path: "/images/scene/arch.webp" },
  stairs: { label: "Tangga", hint: "Alas pelaminan", path: "/images/scene/stairs.webp" },
  couple: { label: "Pengantin", hint: "Ilustrasi mempelai (PNG/WebP transparan)", path: "/images/scene/couple.webp" },
  bushRound: { label: "Semak bulat", hint: "Depan kiri", path: "/images/scene/bush-round.webp" },
  bushLeafy: { label: "Semak berdaun", hint: "Depan kanan", path: "/images/scene/bush-leafy.webp" },
  bushSpiky: { label: "Rumpun runcing", hint: "Tepi layar lebar", path: "/images/scene/bush-spiky.webp" },
  flower: { label: "Bunga gerbera", hint: "Lapisan terdekat (agak buram)", path: "/images/scene/flower.webp" },
  leaves: { label: "Daun berjatuhan", hint: "Lembar daun yang melayang", path: "/images/scene/leaves.webp" },
};

export interface SceneLayer {
  id: string;
  key: SceneKey;
  /** rasio lebar / tinggi gambar asli */
  ratio: number;
  x: number;
  y: number;
  w: number;
  z: number;
  par: number;
  flip?: boolean;
  rot?: number;
  blur?: number;
  alpha?: number;
  /** hanya tampil di layar lebar (desktop / landscape) */
  wide?: boolean;
  /** gerak napas halus pada lapisan */
  breathe?: "sway" | "bob" | "none";
  delay?: number;
}

/** urut dari belakang ke depan */
export const SCENE_LAYERS: SceneLayer[] = [
  { id: "gazebo", key: "gazebo", ratio: 1.554, x: 0, y: 0.315, w: 1.42, z: -260, par: 0.2, breathe: "none" },
  { id: "tree-l-far", key: "tree", ratio: 0.754, x: -1.15, y: 0.3, w: 0.62, z: -240, par: 0.28, wide: true, alpha: 0.9, breathe: "sway", delay: 1 },
  { id: "tree-r-far", key: "tree", ratio: 0.754, x: 1.2, y: 0.28, w: 0.6, z: -230, par: 0.3, flip: true, wide: true, alpha: 0.9, breathe: "sway", delay: 2 },
  { id: "tree-l", key: "tree", ratio: 0.754, x: -0.6, y: 0.26, w: 0.54, z: -120, par: 0.5, breathe: "sway", delay: 0.4 },
  { id: "tree-r", key: "tree", ratio: 0.754, x: 0.62, y: 0.285, w: 0.5, z: -140, par: 0.46, flip: true, breathe: "sway", delay: 1.6 },
  { id: "arch", key: "arch", ratio: 0.794, x: 0, y: 0.215, w: 0.82, z: -20, par: 0.7, breathe: "none" },
  { id: "stairs", key: "stairs", ratio: 2.243, x: 0, y: 0.1, w: 1.14, z: 20, par: 0.85, breathe: "none" },
  { id: "couple", key: "couple", ratio: 0.979, x: 0, y: 0.22, w: 0.62, z: 70, par: 1.05, breathe: "bob" },
  { id: "bush-spiky-l", key: "bushSpiky", ratio: 1.45, x: -1.1, y: 0.06, w: 0.62, z: 60, par: 1.0, wide: true, breathe: "sway", delay: 0.8 },
  { id: "bush-leafy-r", key: "bushLeafy", ratio: 1.309, x: 1.08, y: 0.05, w: 0.62, z: 70, par: 1.05, wide: true, flip: true, breathe: "sway", delay: 1.4 },
  { id: "bush-round-l", key: "bushRound", ratio: 1.427, x: -0.5, y: 0.125, w: 0.56, z: 110, par: 1.3, breathe: "sway", delay: 0.2 },
  { id: "bush-leafy-r2", key: "bushLeafy", ratio: 1.309, x: 0.5, y: 0.115, w: 0.52, z: 130, par: 1.4, breathe: "sway", delay: 1.1 },
  { id: "flower-l", key: "flower", ratio: 0.823, x: -0.6, y: 0.05, w: 0.46, z: 200, par: 1.9, rot: -8, blur: 1.4, breathe: "sway", delay: 0.6 },
  { id: "flower-r", key: "flower", ratio: 0.823, x: 0.62, y: 0.66, w: 0.36, z: 230, par: 2.2, rot: 24, flip: true, blur: 2.6, alpha: 0.95, breathe: "sway", delay: 1.8 },
];

/** Sumber gambar sebuah lapisan: override admin → file bawaan */
export function sceneSrc(key: SceneKey, s?: Pick<Settings, "assets"> | null): string {
  const o = mediaSrc(s?.assets?.[`scene:${key}`]);
  return o || SCENE_FILES[key].path;
}

/** Rasio lebar/tinggi tiap gambar bawaan (dipakai lapisan tambahan). */
export const SCENE_RATIO: Record<SceneKey, number> = {
  gazebo: 1.554, tree: 0.754, arch: 0.794, stairs: 2.243, couple: 0.979,
  bushRound: 1.427, bushLeafy: 1.309, bushSpiky: 1.45, flower: 0.823, leaves: 0.691,
};

const num = (v: unknown, d: number, a: number, b: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d);

/** Gabungkan lapisan bawaan + perubahan admin + lapisan tambahan. Lapisan tersembunyi tetap ikut (agar bisa dinyalakan lagi). */
export interface ResolvedLayer extends SceneLayer {
  hidden: boolean;
  extra: boolean;
}
export function resolveLayers(fx: Pick<FxSettings, "sceneLayers" | "sceneExtra">): ResolvedLayer[] {
  const edits = fx.sceneLayers ?? {};
  const apply = (l: SceneLayer, e: SceneLayerEdit | undefined, extra: boolean): ResolvedLayer => ({
    ...l,
    x: num(e?.x, l.x, -3, 3),
    y: num(e?.y, l.y, -1, 1.5),
    w: num(e?.w, l.w, 0.05, 4),
    z: num(e?.z, l.z, -800, 600),
    par: num(e?.par, l.par, 0, 4),
    rot: num(e?.rot, l.rot ?? 0, -90, 90),
    blur: num(e?.blur, l.blur ?? 0, 0, 12),
    alpha: num(e?.alpha, l.alpha ?? 1, 0.05, 1),
    flip: typeof e?.flip === "boolean" ? e.flip : l.flip,
    wide: typeof e?.wide === "boolean" ? e.wide : l.wide,
    hidden: !!e?.hidden,
    extra,
  });
  const base = SCENE_LAYERS.map((l) => apply(l, edits[l.id], false));
  const extras = (fx.sceneExtra ?? [])
    .filter((e) => e && typeof e.id === "string" && (SCENE_KEYS as readonly string[]).includes(e.key))
    .map((e) => apply({ id: e.id, key: e.key as SceneKey, ratio: SCENE_RATIO[e.key as SceneKey], x: 0, y: 0.3, w: 0.5, z: 0, par: 1, breathe: "sway" }, e, true));
  return [...base, ...extras];
}

/** Ubah satu lapisan (bawaan → `sceneLayers`, tambahan → `sceneExtra`). */
export function patchLayer(fx: FxSettings, id: string, patch: SceneLayerEdit): FxSettings {
  if ((fx.sceneExtra ?? []).some((e) => e.id === id)) return { ...fx, sceneExtra: fx.sceneExtra.map((e) => (e.id === id ? { ...e, ...patch } : e)) };
  return { ...fx, sceneLayers: { ...(fx.sceneLayers ?? {}), [id]: { ...(fx.sceneLayers?.[id] ?? {}), ...patch } } };
}

/** Nama layak-baca tiap lapisan bawaan (untuk editor Admin). */
export const LAYER_NAMES: Record<string, string> = {
  gazebo: "Gazebo & pepohonan",
  "tree-l-far": "Pohon kiri (jauh)",
  "tree-r-far": "Pohon kanan (jauh)",
  "tree-l": "Pohon kiri",
  "tree-r": "Pohon kanan",
  arch: "Gapura bunga",
  stairs: "Tangga",
  couple: "Pengantin",
  "bush-spiky-l": "Rumpun runcing kiri",
  "bush-leafy-r": "Semak berdaun kanan (jauh)",
  "bush-round-l": "Semak bulat kiri",
  "bush-leafy-r2": "Semak berdaun kanan",
  "flower-l": "Bunga kiri depan",
  "flower-r": "Bunga kanan atas (buram)",
};
