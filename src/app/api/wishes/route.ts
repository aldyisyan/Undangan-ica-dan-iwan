import { desc } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { wishes } from "@/db/schema";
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
  const guestsRaw = Number(body.guests ?? 1);
  const guests = Number.isFinite(guestsRaw) ? Math.min(10, Math.max(1, Math.round(guestsRaw))) : 1;

  if (!name) return NextResponse.json({ error: "Nama wajib diisi." }, { status: 400 });
  if (!ATTENDANCE.includes(attendance)) {
    return NextResponse.json({ error: "Pilihan kehadiran tidak valid." }, { status: 400 });
  }

  try {
    const [row] = await db
      .insert(wishes)
      .values({ name, attendance, guests: attendance === "tidak" ? 0 : guests, message })
      .returning();
    return NextResponse.json({ wish: toDTO(row) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Gagal menyimpan, coba lagi." }, { status: 500 });
  }
}
