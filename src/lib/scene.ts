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
import type { Settings } from "./settings";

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
