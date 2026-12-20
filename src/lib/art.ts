"use client";

import { useEffect, useSyncExternalStore } from "react";
import { getSettings, useSettings } from "./store";
import { placeholderArt } from "./placeholders";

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
export const DECOR_KEYS = ["flora", "vine", "garland", "birds", "birdsWishes", "birdsClosing"] as const;
export type DecorKey = (typeof DECOR_KEYS)[number];

export const DECOR_META: Record<DecorKey, { label: string; hint: string; path: string }> = {
  flora: { label: "Karangan bunga sudut", hint: "Mekar di pojok tiap section", path: "/images/decor/flora-corner.webp" },
  vine: { label: "Sulur samping", hint: "Menjuntai di tepi layar & section", path: "/images/decor/vine-vertical.webp" },
  garland: { label: "Pembatas karangan", hint: "Garis pemisah antar section (dapat diulang horizontal)", path: "/images/decor/garland.webp" },
  birds: { label: "Burung cinta 1 · Salam pembuka", hint: "Di bagian salam, setelah hero", path: "/images/decor/birds-hearts.webp" },
  birdsWishes: { label: "Burung cinta 2 · Ucapan kosong", hint: "Di kotak “Jadilah yang pertama…”. Kosong = sama dengan Burung cinta 1", path: "/images/decor/birds-hearts.webp" },
  birdsClosing: { label: "Burung cinta 3 · Penutup", hint: "Menempel di atas foto penutup. Kosong = sama dengan Burung cinta 1", path: "/images/decor/birds-hearts.webp" },
};

/** slot burung cinta */
export type BirdsKey = "birds" | "birdsWishes" | "birdsClosing";

/* ───────── ketersediaan file ilustrasi ─────────
 * Optimistis: file di public/images/art dianggap ada (tidak ada kilasan placeholder saat SSR).
 * Bila ternyata tidak termuat, ilustrasi SVG bawaan dipakai sebagai cadangan. */
const avail: Partial<Record<ArtKey, boolean>> = {};
const decorDefaults: Record<DecorKey, string> = {
  flora: DECOR_META.flora.path,
  vine: DECOR_META.vine.path,
  garland: DECOR_META.garland.path,
  birds: DECOR_META.birds.path,
  birdsWishes: DECOR_META.birdsWishes.path,
  birdsClosing: DECOR_META.birdsClosing.path,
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
    im.onerror = () => {
      avail[k] = false;
      bump();
    };
    im.src = ART_META[k].path;
  });
}
export function useArtVersion(): number {
  // probe hanya setelah hidrasi → HTML server & klien identik (tanpa hydration mismatch)
  useEffect(() => {
    probeArt();
  }, []);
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
  if (s.startsWith("media:")) return `/api/media?key=${encodeURIComponent(s.slice(6))}`;
  return s;
}

export function artFor(key: ArtKey): string {
  const o = resolveRaw(getSettings().assets?.[key]);
  if (o) return o;
  return avail[key] === false ? placeholderArt(key) : ART_META[key].path;
}

export function decorFor(key: DecorKey): string {
  const a = getSettings().assets;
  // burung cinta 2 & 3 yang belum diisi mengikuti burung cinta 1 (agar tampilan lama tidak berubah)
  const own = resolveRaw(a?.[key]) || (key === "birdsWishes" || key === "birdsClosing" ? resolveRaw(a?.birds) : "");
  return own || decorDefaults[key];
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
