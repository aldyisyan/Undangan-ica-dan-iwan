import { NextResponse } from "next/server";
import type { Attendance, WishDTO } from "@/lib/types";
import { guard } from "@/server/auth";
import { PATHS, readJson, writeJson } from "@/server/storage";
import { findGuestByRef } from "@/server/guests";

export const dynamic = "force-dynamic";

const ATTENDANCE: Attendance[] = ["hadir", "tidak", "ragu"];

export async function GET() {
  const wishes = (await readJson<WishDTO[]>(PATHS.wishes)) ?? [];
  return NextResponse.json({ wishes }, { headers: { "Cache-Control": "no-store" } });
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

  const wish: WishDTO = {
    id: Date.now(),
    name,
    attendance,
    guests: attendance === "tidak" ? 0 : guests,
    message,
    createdAt: new Date().toISOString(),
  };

  const existing = (await readJson<WishDTO[]>(PATHS.wishes)) ?? [];
  const result = await writeJson(PATHS.wishes, [wish, ...existing].slice(0, 2000));
  if (!result.ok) {
    return NextResponse.json({ error: result.error ?? "Gagal menyimpan ucapan." }, { status: 500 });
  }

  // tandai tamu sudah merespons (push dari link undangan ke database)
  const ref = String(body.gid ?? body.g ?? "").slice(0, 80);
  if (ref) {
    try {
      const guest = await findGuestByRef(ref);
      if (guest && !guest.respondedAt) {
        const list = await readJson<import("@/lib/guest").Guest[]>(PATHS.guests);
        if (list) {
          await writeJson(PATHS.guests, list.map((g) => (g.id === guest.id ? { ...g, respondedAt: new Date().toISOString() } : g)));
        }
      }
    } catch {
      /* penanda responded bersifat sekunder — jangan gagalkan RSVP */
    }
  }
  return NextResponse.json({ wish }, { status: 201 });
}

export async function DELETE(req: Request) {
  const denied = await guard(req);
  if (denied) return denied;
  const id = Number(new URL(req.url).searchParams.get("id"));
  const existing = (await readJson<WishDTO[]>(PATHS.wishes)) ?? [];
  const result = await writeJson(PATHS.wishes, existing.filter((w) => w.id !== id));
  if (!result.ok) return NextResponse.json({ error: result.error ?? "Gagal menghapus." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
