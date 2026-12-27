import { NextResponse } from "next/server";
import { guestCapacity } from "@/lib/guest";
import { MAX_GUESTS, type Attendance, type WishDTO, type WishKind } from "@/lib/types";
import { guard } from "@/server/auth";
import { PATHS, readJson, writeJson } from "@/server/storage";
import { findGuestByRef } from "@/server/guests";
import { allow, clientIp } from "@/server/ratelimit";

export const dynamic = "force-dynamic";

const ATTENDANCE: Attendance[] = ["hadir", "tidak", "ragu"];

export async function GET() {
  const wishes = (await readJson<WishDTO[]>(PATHS.wishes)) ?? [];
  return NextResponse.json({ wishes }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  // redam spam: maks. 6 kiriman / 10 menit per alamat IP
  if (!allow(`wish:${clientIp(req)}`, 6, 10 * 60 * 1000)) {
    return NextResponse.json({ error: "Terlalu banyak kiriman. Coba lagi beberapa menit lagi." }, { status: 429 });
  }
  if (Number(req.headers.get("content-length") ?? 0) > 16 * 1024) {
    return NextResponse.json({ error: "Data terlalu besar." }, { status: 413 });
  }
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Data tidak valid." }, { status: 400 });
  }

  // kolom jebakan (honeypot): manusia tidak mengisinya — pura-pura berhasil agar bot tidak mencoba lagi
  if (String(body.website ?? "").trim()) return NextResponse.json({ ok: true }, { status: 201 });

  const kind: WishKind = body.kind === "ucapan" ? "ucapan" : "rsvp";
  const name = String(body.name ?? "").trim().slice(0, 80);
  // RSVP = hanya kehadiran; ucapan = hanya doa/ucapan (tidak ikut dihitung sebagai kehadiran)
  const attendance = (kind === "ucapan" ? "hadir" : String(body.attendance ?? "hadir")) as Attendance;
  const message = kind === "rsvp" ? "" : String(body.message ?? "").trim().slice(0, 500);
  // kapasitas mengikuti undangan tamu (grup = angka dari pengantin); tanpa undangan bernama = MAX_GUESTS
  const ref = kind === "rsvp" ? String(body.gid ?? body.g ?? "").slice(0, 80) : "";
  const invited = ref ? await findGuestByRef(ref).catch(() => null) : null;
  const cap = invited ? guestCapacity(invited) : MAX_GUESTS;
  const guestsRaw = Number(body.guests ?? 1);
  const guests = Number.isFinite(guestsRaw) ? Math.min(cap, Math.max(1, Math.round(guestsRaw))) : 1;

  if (!name) return NextResponse.json({ error: "Nama wajib diisi." }, { status: 400 });
  if (kind === "ucapan" && !message) return NextResponse.json({ error: "Tuliskan ucapan atau doa Anda terlebih dahulu." }, { status: 400 });
  if (!ATTENDANCE.includes(attendance)) {
    return NextResponse.json({ error: "Pilihan kehadiran tidak valid." }, { status: 400 });
  }

  const wish: WishDTO = {
    // unik walau dua tamu mengirim pada milidetik yang sama
    id: Date.now() * 1000 + Math.floor(Math.random() * 1000),
    name,
    attendance,
    guests: kind === "ucapan" || attendance === "tidak" ? 0 : guests,
    message,
    kind,
    createdAt: new Date().toISOString(),
  };

  const existing = (await readJson<WishDTO[]>(PATHS.wishes)) ?? [];
  // tolak kiriman ganda (klik dua kali / kirim ulang) dalam 2 menit
  const dup = existing.find((w) => w.name === wish.name && w.message === wish.message && w.attendance === wish.attendance && w.kind === wish.kind && Date.now() - Date.parse(w.createdAt) < 120_000);
  if (dup) return NextResponse.json({ wish: dup }, { status: 200 });
  const result = await writeJson(PATHS.wishes, [wish, ...existing].slice(0, 2000));
  if (!result.ok) {
    return NextResponse.json({ error: result.error ?? "Gagal menyimpan ucapan." }, { status: 500 });
  }

  // tandai tamu sudah merespons (push dari link undangan ke database)
  if (ref) {
    try {
      const guest = invited;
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
