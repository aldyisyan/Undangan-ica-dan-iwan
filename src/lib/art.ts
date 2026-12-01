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

export const DECOR_META: Record<DecorKey, { label: string; hint: string; path: string }> = {
  flora: { label: "Karangan bunga sudut", hint: "Mekar di pojok tiap section", path: "/images/decor/flora-corner.webp" },
  vine: { label: "Sulur samping", hint: "Menjuntai di tepi layar & section", path: "/images/decor/vine-vertical.webp" },
  garland: { label: "Pembatas karangan", hint: "Garis pemisah antar section (dapat diulang horizontal)", path: "/images/decor/garland.webp" },
  birds: { label: "Burung cinta", hint: "Ilustrasi di salam pembuka & penutup", path: "/images/decor/birds-hearts.webp" },
};

/* ───────── ketersediaan file ilustrasi (probe sekali) ───────── */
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
    im.onload = () => {
      avail[k] = true;
      bump();
    };
    im.onerror = () => {
      avail[k] = false;
      bump();
    };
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
    (cb) => {
      subs.add(cb);
      return () => subs.delete(cb);
    },
    () => ver,
    () => 0,
  );
}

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
