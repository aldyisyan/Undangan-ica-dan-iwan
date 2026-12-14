import type { Metadata } from "next";
import { headers } from "next/headers";
import App from "@/components/App";
import { DEFAULT_PARALLAX_ASSETS, sortParallaxAssets, type ParallaxAsset } from "@/lib/parallax";
import { mergeSettings, publicSettings, type Settings } from "@/lib/settings";
import type { WishDTO } from "@/lib/types";
import { findGuestByRef } from "@/server/guests";
import { listParallaxAssets } from "@/server/parallax";
import { PATHS, readJson } from "@/server/storage";
import type { Guest } from "@/lib/guest";

export const dynamic = "force-dynamic";
// Pastikan Vercel tidak meng-cache halaman ini di CDN
export const fetchCache = "force-no-store";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function pick(sp: Record<string, string | string[] | undefined>, ...keys: string[]): string {
  for (const k of keys) {
    const v = sp[k];
    const s = Array.isArray(v) ? v[0] : v;
    if (typeof s === "string" && s.trim()) return s.trim().slice(0, 80);
  }
  return "";
}

/** Referensi gambar di settings → URL yang bisa dibaca crawler (tanpa "art:"/"media:"). */
function ogPath(ref: string): string {
  const v = ref.trim();
  if (!v) return "/images/art/hero-couple.jpg";
  if (v.startsWith("art:")) return `/images/art/${{ hero: "hero-couple", closing: "closing-walk", meet: "meet-rain", trip: "road-trip" }[v.slice(4)] ?? v.slice(4)}.jpg`;
  if (v.startsWith("media:")) return `/api/media?key=${encodeURIComponent(v.slice(6))}`;
  return v;
}

async function loadSettings(): Promise<Settings> {
  try {
    return publicSettings(mergeSettings(await readJson<Partial<Settings>>(PATHS.settings)));
  } catch {
    return publicSettings(mergeSettings(null));
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const s = await loadSettings();
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  const base = process.env.NEXT_PUBLIC_SITE_URL?.trim() || (host ? `${proto}://${host}` : undefined);

  const title = s.ogTitle.trim() || `Undangan Pernikahan ${s.brideNick} & ${s.groomNick} — ${s.weddingDateLabel}`;
  const description =
    s.ogDescription.trim() ||
    `Dengan penuh syukur kami mengundang Anda ke pernikahan ${s.brideNick} & ${s.groomNick}. ${s.weddingDateLabel} · ${s.venue}.`;
  const image = ogPath(s.ogImage || s.heroCoverPhoto);

  return {
    ...(base ? { metadataBase: new URL(base) } : {}),
    title,
    description,
    openGraph: { type: "website", locale: "id_ID", title, description, images: [{ url: image }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
    robots: { index: false, follow: false },
  };
}

export default async function HomePage({ searchParams }: { searchParams: SearchParams }) {
  // Baca request headers agar Next.js tidak static-optimize halaman ini
  await headers();

  const sp = await searchParams;
  const ref = pick(sp, "g", "gid"); // g = kode pendek, gid = id lama
  const guestName = pick(sp, "to", "kepada", "guest");

  // data tamu ditarik dari database pada tiap kunjungan → link selalu memakai jenis undangan terbaru
  const [cfg, wishes, guest, parallaxAssets] = await Promise.all([
    loadSettings(),
    readJson<WishDTO[]>(PATHS.wishes).catch(() => null),
    ref ? findGuestByRef(ref).catch(() => null) : Promise.resolve(null as Guest | null),
    listParallaxAssets().catch(() => [] as ParallaxAsset[]),
  ]);

  return (
    <App
      settings={cfg}
      guest={guest}
      guestName={guest?.name || guestName}
      initialWishes={wishes ?? []}
      initialParallaxAssets={sortParallaxAssets(parallaxAssets.length ? parallaxAssets : DEFAULT_PARALLAX_ASSETS)}
    />
  );
}
