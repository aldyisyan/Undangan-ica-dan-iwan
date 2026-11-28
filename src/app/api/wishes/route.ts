import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { wishes } from "@/db/schema";
import { pushToCloud } from "@/lib/cloud";
import type { Attendance, WishDTO } from "@/lib/types";

export const dynamic = "force-dynamic";

const ATTENDANCE: Attendance[] = ["hadir", "tidak", "ragu"];

function toDTO(row: typeof wishes.$inferSelect): WishDTO {
  return {
    id: row.id,
    name: row.name,
    attendance: (ATTENDANCE.includes(row.attendance as Attendance) ? row.attendance : "hadir") as Attendance,
    guests: row.guests,
    message: row.message,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function GET() {
  try {
    const rows = await db.select().from(wishes).orderBy(desc(wishes.createdAt)).limit(200);
    return NextResponse.json({ wishes: rows.map(toDTO) });
  } catch {
    return NextResponse.json({ wishes: [] as WishDTO[] });
  }
}

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Data tidak valid." }, { status: 400 });
  }

  const name = String(body.name ?? "").trim().slice(0, 80);
  const attendance = String(body.attendance ?? "hadir") as Attendance;
  const message = String(body.message ?? "").trim().slice(0, 500);
  const clientRef = String(body.clientRef ?? "").trim().slice(0, 64) || null;
  const guestsRaw = Number(body.guests ?? 1);
  const guests = Number.isFinite(guestsRaw) ? Math.min(10, Math.max(1, Math.round(guestsRaw))) : 1;

  if (!name) return NextResponse.json({ error: "Nama wajib diisi." }, { status: 400 });
  if (!ATTENDANCE.includes(attendance)) {
    return NextResponse.json({ error: "Pilihan kehadiran tidak valid." }, { status: 400 });
  }

  try {
    // idempoten: kalau clientRef sudah ada (retry / sync cloud), jangan dobel
    if (clientRef) {
      const existing = await db.select().from(wishes).where(eq(wishes.clientRef, clientRef)).limit(1);
      if (existing[0]) return NextResponse.json({ wish: toDTO(existing[0]) }, { status: 200 });
    }

    const [row] = await db
      .insert(wishes)
      .values({
        clientRef,
        name,
        attendance,
        guests: attendance === "tidak" ? 0 : guests,
        message,
      })
      .returning();

    // mirror ke Supabase (fire-and-forget, tidak menghalangi respons)
    void pushToCloud().catch(() => {});

    return NextResponse.json({ wish: toDTO(row) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Gagal menyimpan, coba lagi." }, { status: 500 });
  }
}
