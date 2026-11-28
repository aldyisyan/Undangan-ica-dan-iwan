import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { settings, wishes } from "@/db/schema";
import App from "@/components/App";
import { mergeSettings, type Settings } from "@/lib/settings";
import type { Attendance, WishDTO } from "@/lib/types";

export const dynamic = "force-dynamic";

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
  const sp = await searchParams;
  const gid = pick(sp, "gid");
  const guestName = pick(sp, "to", "kepada", "guest");

  let cfg: Settings = mergeSettings(null);
  let initial: WishDTO[] = [];
  try {
    const [sRow, wRows] = await Promise.all([
      db.select().from(settings).where(eq(settings.id, 1)).limit(1),
      db.select().from(wishes).orderBy(desc(wishes.createdAt)).limit(200),
    ]);
    cfg = mergeSettings((sRow[0]?.data ?? null) as Partial<Settings> | null);
    initial = wRows.map((r) => ({
      id: r.id,
      name: r.name,
      attendance: (["hadir", "tidak", "ragu"].includes(r.attendance) ? r.attendance : "hadir") as Attendance,
      guests: r.guests,
      message: r.message,
      createdAt: r.createdAt.toISOString(),
    }));
  } catch {
    /* DB belum siap → pakai default */
  }

  return <App settings={cfg} gid={gid} guestName={guestName} initialWishes={initial} />;
}
