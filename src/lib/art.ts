"use client";

import { useSyncExternalStore } from "react";
import { getSettings, useSettings } from "./store";
import { placeholderArt } from "./placeholders";
import { localMediaUrl } from "./local-media";

/** Slot ilustrasi bawaan — bisa diganti dari Admin → Gambar */
export const ART_KEYS = ["hero", "bride", "groom", "meet", "trip", "proposal", "picnic", "bicycle", "rings", "closing"] as const;
export type ArtKey = (typeof ART_KEYS)[number];

export const ART_META: Record<ArtKey, { label: string; path: string }> = {
  hero: { label: "Sampul & hero", path: "/images/art/hero-couple.jpg" },
  bride: { label: "Mempelai wanita", path: "/images/art/bride.jpg" },
  groom: { label: "Mempelai pria", path: "/images/art/groom.jpg" },
  meet: { label: "Cerita: kampus & payung", path: "/images/art/meet-rain.jpg" },
  trip: { label: "Cerita: liburan pertama", path: "/images/art/road-trip.jpg" },
  proposal: { label: "Cerita: lamaran", path: "/images/art/proposal.jpg" },
  picnic: { label: "Cerita & galeri: piknik", path: "/images/art/picnic.jpg" },
  bicycle: { label: "Galeri: sepeda & balon", path: "/images/art/bicycle.jpg" },
  rings: { label: "Galeri: cincin", path: "/images/art/rings.jpg" },
  closing: { label: "Penutup", path: "/images/art/closing-walk.jpg" },
};

/** Dekorasi bertransparan (WebP/PNG) */
export const DECOR_KEYS = ["flora", "vine", "garland", "birds"] as const;
export type DecorKey = (typeof DECOR_KEYS)[number];

/** 4 sudut karangan bunga — masing-masing bisa diganti sendiri dari Admin → Gambar */
export const FLORA_CORNER_KEYS = ["floraTL", "floraTR", "floraBL", "floraBR"] as const;
export type FloraCornerKey = (typeof FLORA_CORNER_KEYS)[number];
export const FLORA_CORNER_META: Record<FloraCornerKey, { label: string; pos: "tl" | "tr" | "bl" | "br" }> = {
  floraTL: { label: "Karangan bunga — kiri atas", pos: "tl" },
  floraTR: { label: "Karangan bunga — kanan atas", pos: "tr" },
  floraBL: { label: "Karangan bunga — kiri bawah", pos: "bl" },
  floraBR: { label: "Karangan bunga — kanan bawah", pos: "br" },
};

export const DECOR_META: Record<DecorKey, { label: string; hint: string; path: string }> = {
  flora: { label: "Karangan bunga sudut (bawaan semua sudut)", hint: "Dipakai di semua sudut yang belum diisi sendiri", path: "/images/decor/flora-corner.webp" },
  vine: { label: "Sulur samping", hint: "Menjuntai di tepi layar & section", path: "/images/decor/vine-vertical.webp" },
  garland: { label: "Pembatas karangan", hint: "Garis pemisah antar section (dapat diulang horizontal)", path: "/images/decor/garland.webp" },
  birds: { label: "Burung cinta", hint: "Ilustrasi di salam pembuka & penutup", path: "/images/decor/birds-hearts.webp" },
};

/* ───────── state reactif ───────── */
const avail: Partial<Record<ArtKey, boolean>> = {};
const decorDefaults: Record<DecorKey, string> = {
  flora: DECOR_META.flora.path,
  vine: DECOR_META.vine.path,
  garland: DECOR_META.garland.path,
  birds: DECOR_META.birds.path,
};
let ver = 0;
const subs = new Set<() => void>();
let probed = false;

function bump() {
  ver += 1;
  subs.forEach((f) => f());
}

export function probeArt() {
  if (probed || typeof window === "undefined") return;
  probed = true;
  ART_KEYS.forEach((k) => {
    const im = new Image();
    im.onload = () => { avail[k] = true; bump(); };
    im.onerror = () => { avail[k] = false; bump(); };
    im.src = ART_META[k].path;
  });
}
probeArt();

/** Versi build SPA mendaftarkan dekorasi yang di-inline agar HTML tunggal tetap lengkap. */
export function registerDecorDefaults(m: Partial<Record<DecorKey, string>>) {
  Object.assign(decorDefaults, m);
  bump();
}

export function useArtVersion(): number {
  return useSyncExternalStore(
    (cb) => { subs.add(cb); return () => subs.delete(cb); },
    () => ver,
    () => 0,
  );
}

/* ───────── resolusi URL ───────── */

function resolveRaw(v?: string): string {
  const s = (v ?? "").trim();
  if (!s) return "";
  if (s.startsWith("idb:")) return localMediaUrl(s.slice(4));
  return s;
}

export function artFor(key: ArtKey): string {
  const o = resolveRaw(getSettings().assets?.[key]);
  if (o) return o;
  return avail[key] ? ART_META[key].path : placeholderArt(key);
}

export function decorFor(key: DecorKey): string {
  return resolveRaw(getSettings().assets?.[key]) || decorDefaults[key];
}

/** Ambil URL karangan bunga untuk posisi sudut tertentu.
 *  Prioritas: asset override per-sudut > asset "flora" global > default bawaan. */
export function floraCornerFor(pos: "tl" | "tr" | "bl" | "br"): string {
  const keyMap: Record<string, FloraCornerKey> = { tl: "floraTL", tr: "floraTR", bl: "floraBL", br: "floraBR" };
  const key = keyMap[pos];
  const assets = getSettings().assets ?? {};
  const perCorner = resolveRaw(assets[key]);
  if (perCorner) return perCorner;
  return resolveRaw(assets["flora"]) || decorDefaults.flora;
}

/* ───────── hooks ───────── */

export function useArt(): Record<ArtKey, string> {
  useArtVersion();
  useSettings();
  return Object.fromEntries(ART_KEYS.map((k) => [k, artFor(k)])) as Record<ArtKey, string>;
}

export function useDecor(): Record<DecorKey, string> {
  useArtVersion();
  useSettings();
  return Object.fromEntries(DECOR_KEYS.map((k) => [k, decorFor(k)])) as Record<DecorKey, string>;
}

export function useFloraCorners(): Record<"tl" | "tr" | "bl" | "br", string> {
  useArtVersion();
  useSettings();
  const positions = ["tl", "tr", "bl", "br"] as const;
  return Object.fromEntries(positions.map((p) => [p, floraCornerFor(p)])) as Record<"tl" | "tr" | "bl" | "br", string>;
}
