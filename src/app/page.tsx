import { desc } from "drizzle-orm";
import { db } from "@/db";
import { wishes } from "@/db/schema";
import Invitation from "@/components/invitation";
import type { Attendance, WishDTO } from "@/lib/types";

export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function HomePage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const raw = sp.to ?? sp.kepada ?? sp.guest;
  const guest = ((Array.isArray(raw) ? raw[0] : raw) ?? "").trim().slice(0, 60);

  let initial: WishDTO[] = [];
  try {
    const rows = await db.select().from(wishes).orderBy(desc(wishes.createdAt)).limit(200);
    initial = rows.map((r) => ({
      id: r.id,
      name: r.name,
      attendance: (["hadir", "tidak", "ragu"].includes(r.attendance) ? r.attendance : "hadir") as Attendance,
      guests: r.guests,
      message: r.message,
      createdAt: r.createdAt.toISOString(),
    }));
  } catch {
    initial = [];
  }

  return <Invitation guest={guest} initialWishes={initial} />;
}
