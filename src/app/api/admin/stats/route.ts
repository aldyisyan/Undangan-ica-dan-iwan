import { desc, eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { guests, settings, wishes } from "@/db/schema";
import { mergeSettings, type Settings } from "@/lib/settings";
import { buildSnapshot, getDbStatus } from "@/lib/cloud";

export const dynamic = "force-dynamic";

function authorized(req: Request) {
  return req.headers.get("x-admin-pin") === (process.env.ADMIN_PIN || "140626");
}

/** Ringkasan statistik admin. */
export async function GET(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: "PIN salah." }, { status: 401 });
  try {
    const dbs = await getDbStatus();
    if (!dbs.ok) {
      return NextResponse.json({
        stats: {
          totalWishes: 0,
          responded: 0,
          guestsHadir: 0,
          ragu: 0,
          tidak: 0,
          totalGuests: 0,
          sent: 0,
          avgGuests: 0,
        },
        settings: mergeSettings(null),
        cloudReady: false,
        dbAvailable: false,
        dbHint: dbs.hint ?? null,
      });
    }
    const [wRows, gRows, sRow, cfg] = await Promise.all([
      db.select().from(wishes),
      db.select().from(guests),
      db.select().from(settings).where(eq(settings.id, 1)).limit(1),
      buildSnapshot().catch(() => null),
    ]);
    const hadir = wRows.filter((w) => w.attendance === "hadir");
    const ragu = wRows.filter((w) => w.attendance === "ragu");
    const tidak = wRows.filter((w) => w.attendance === "tidak");
    const responded = wRows.length;
    return NextResponse.json({
      stats: {
        totalWishes: wRows.length,
        responded,
        guestsHadir: hadir.reduce((n, w) => n + w.guests, 0),
        ragu: ragu.length,
        tidak: tidak.length,
        totalGuests: gRows.length,
        sent: gRows.filter((g) => g.sentAt).length,
        avgGuests: hadir.length ? Math.round((hadir.reduce((n, w) => n + w.guests, 0) / hadir.length) * 10) / 10 : 0,
      },
      settings: mergeSettings((sRow[0]?.data ?? null) as Partial<Settings> | null),
      cloudReady: !!cfg,
      dbAvailable: true,
      dbHint: null,
    });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Gagal." }, { status: 500 });
  }
}

/** Zona berbahaya: hapus semua ucapan / tamu. */
export async function DELETE(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: "PIN salah." }, { status: 401 });
  const target = new URL(req.url).searchParams.get("target");
  try {
    if (target === "wishes") {
      await db.delete(wishes);
      return NextResponse.json({ ok: true, cleared: "wishes" });
    }
    if (target === "guests") {
      await db.delete(guests);
      return NextResponse.json({ ok: true, cleared: "guests" });
    }
    if (target === "settings") {
      const { DEFAULT_SETTINGS } = await import("@/lib/settings");
      await db
        .insert(settings)
        .values({ id: 1, data: { ...DEFAULT_SETTINGS, updatedAt: Date.now() } as unknown as Settings, updatedAt: new Date() })
        .onConflictDoUpdate({
          target: settings.id,
          set: { data: { ...DEFAULT_SETTINGS, updatedAt: Date.now() } as unknown as Settings, updatedAt: new Date() },
        });
      return NextResponse.json({ ok: true, cleared: "settings" });
    }
    return NextResponse.json({ error: "Target tidak dikenal." }, { status: 400 });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Gagal." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: "PIN salah." }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { action?: string };
  if (body.action === "seed") {
    const seed = await db
      .insert(wishes)
      .values([
        { name: "Rani & Dimas", attendance: "hadir", guests: 2, message: "Selamat menempuh hidup baru! Semoga rumah tangganya selalu hangat dan penuh tawa." },
        { name: "Pak Hendra (Kantor)", attendance: "hadir", guests: 1, message: "Barakallahu lakuma wa baraka 'alaikuma wa jama'a bainakuma fi khair." },
        { name: "Sinta Maharani", attendance: "ragu", guests: 1, message: "Selamat ya Ica & Iwan! Aku usahakan hadir, doakan ya." },
      ])
      .returning();
    return NextResponse.json({ ok: true, count: seed.length });
  }
  return NextResponse.json({ error: "Aksi tidak dikenal." }, { status: 400 });
}

/* dipakai untuk validasi kecil — mencegah unused import */
void sql;
