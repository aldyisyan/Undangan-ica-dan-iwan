import { NextResponse } from "next/server";
import { storageRead, storageWrite } from "@/lib/supabase";
import type { Attendance, WishDTO } from "@/lib/types";

export const dynamic = "force-dynamic";

import { getLatestPIN } from "@/lib/auth";

const PATH = "site/wishes.json";
const ATTENDANCE: Attendance[] = ["hadir", "tidak", "ragu"];

export async function GET() {
  const wishes = (await storageRead<WishDTO[]>(PATH)) ?? [];
  return NextResponse.json({ wishes });
}

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try { body = (await req.json()) as Record<string, unknown>; }
  catch { return NextResponse.json({ error: "Data tidak valid." }, { status: 400 }); }

  const name = String(body.name ?? "").trim().slice(0, 80);
  const attendance = String(body.attendance ?? "hadir") as Attendance;
  const message = String(body.message ?? "").trim().slice(0, 500);
  const guestsRaw = Number(body.guests ?? 1);
  const guests = Number.isFinite(guestsRaw) ? Math.min(10, Math.max(1, Math.round(guestsRaw))) : 1;

  if (!name) return NextResponse.json({ error: "Nama wajib diisi." }, { status: 400 });
  if (!ATTENDANCE.includes(attendance)) {
    return NextResponse.json({ error: "Pilihan kehadiran tidak valid." }, { status: 400 });
  }

  const wish: WishDTO = {
    id: Date.now(),
    name,
    attendance,
    guests: attendance === "tidak" ? 0 : guests,
    message,
    createdAt: new Date().toISOString(),
  };

  const existing = (await storageRead<WishDTO[]>(PATH)) ?? [];
  const updated = [wish, ...existing];
  const result = await storageWrite(PATH, updated);

  if (!result.ok) {
    return NextResponse.json({ error: result.error ?? "Gagal menyimpan ke Supabase." }, { status: 500 });
  }

  return NextResponse.json({ wish }, { status: 201 });
}

export async function DELETE(req: Request) {
  const pin = await getLatestPIN();
  if (req.headers.get("x-admin-pin") !== pin) {
    return NextResponse.json({ error: "PIN salah." }, { status: 401 });
  }
  const id = Number(new URL(req.url).searchParams.get("id"));
  const existing = (await storageRead<WishDTO[]>(PATH)) ?? [];
  await storageWrite(PATH, existing.filter((w) => w.id !== id));
  return NextResponse.json({ ok: true });
}
