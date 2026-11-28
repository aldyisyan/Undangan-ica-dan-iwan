import { headers } from "next/headers";
import App from "@/components/App";
import { storageRead } from "@/lib/supabase";
import { mergeSettings, type Settings } from "@/lib/settings";
import type { WishDTO } from "@/lib/types";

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

export default async function HomePage({ searchParams }: { searchParams: SearchParams }) {
  // Baca request headers agar Next.js tidak static-optimize halaman ini
  await headers();

  const sp = await searchParams;
  const gid = pick(sp, "gid");
  const guestName = pick(sp, "to", "kepada", "guest");

  let cfg: Settings = mergeSettings(null);
  let initial: WishDTO[] = [];

  try {
    const [sCfg, sWishes] = await Promise.all([
      storageRead<Partial<Settings>>("site/settings.json"),
      storageRead<WishDTO[]>("site/wishes.json"),
    ]);
    cfg = mergeSettings(sCfg);
    initial = sWishes ?? [];
  } catch {
    /* pakai default */
  }

  return <App settings={cfg} gid={gid} guestName={guestName} initialWishes={initial} />;
}
