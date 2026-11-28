import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { guests } from "@/db/schema";
import type { Guest } from "@/lib/guest";

export const dynamic = "force-dynamic";

function serialize(row: typeof guests.$inferSelect): Guest {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    showAkad: row.showAkad === 1,
    showResepsi: row.showResepsi === 1,
    sentAt: row.sentAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

/**
 * Lookup satu tamu untuk kartu pembuka & visibilitas acara.
 * Tidak butuh PIN — hanya mengembalikan SATU record yang cocok dengan gid/to.
 */
export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const gid = p.get("gid")?.trim();
  const to = p.get("to")?.trim();

  try {
    if (gid) {
      const [row] = await db.select().from(guests).where(eq(guests.id, gid)).limit(1);
      if (row) return NextResponse.json({ guest: serialize(row) });
    }
    if (to) {
      const rows = await db.select().from(guests);
      const found = rows.find((g) => g.name.trim().toLowerCase() === to.trim().toLowerCase());
      if (found) return NextResponse.json({ guest: serialize(found) });
    }
    return NextResponse.json({ guest: null });
  } catch {
    return NextResponse.json({ guest: null });
  }
}
