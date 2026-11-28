import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { getDbStatus } from "@/lib/cloud";
import { ensureAppTables } from "@/lib/bootstrap";
import { mergeSettings, type Settings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export async function GET() {
  const dbs = await getDbStatus();
  try {
    if (!dbs.ok) {
      return NextResponse.json({ settings: mergeSettings(null), _meta: { dbAvailable: false, dbHint: dbs.hint ?? null } });
    }
    await ensureAppTables();
    const row = await db.select().from(settings).where(eq(settings.id, 1)).limit(1);
    return NextResponse.json({
      settings: mergeSettings((row[0]?.data ?? null) as Partial<Settings> | null),
      _meta: { dbAvailable: true, dbHint: null },
    });
  } catch {
    return NextResponse.json({ settings: mergeSettings(null), _meta: { dbAvailable: false, dbHint: dbs.hint ?? "Gagal membaca database." } });
  }
}

export async function PUT(req: Request) {
  let body: Partial<Settings>;
  try {
    body = (await req.json()) as Partial<Settings>;
  } catch {
    return NextResponse.json({ error: "Data tidak valid." }, { status: 400 });
  }
  delete body.updatedAt;
  delete body.lastSync;
  delete body.lastPull;

  const dbs = await getDbStatus();
  if (!dbs.ok) {
    const merged = mergeSettings(body);
    return NextResponse.json({
      settings: merged,
      _meta: { dbAvailable: false, dbHint: dbs.hint, saved: false },
    });
  }

  try {
    await ensureAppTables();
    const row = await db.select().from(settings).where(eq(settings.id, 1)).limit(1);
    const current = mergeSettings((row[0]?.data ?? null) as Partial<Settings> | null);
    const next: Settings = { ...current, ...body, updatedAt: Date.now() };
    await db
      .insert(settings)
      .values({ id: 1, data: next as unknown as Settings, updatedAt: new Date() })
      .onConflictDoUpdate({ target: settings.id, set: { data: next as unknown as Settings, updatedAt: new Date() } });
    return NextResponse.json({ settings: next, _meta: { dbAvailable: true, saved: true } });
  } catch (e) {
    const merged = mergeSettings(body);
    return NextResponse.json({
      settings: merged,
      _meta: { dbAvailable: true, saved: false, error: e instanceof Error ? e.message : "Gagal menyimpan." },
    });
  }
}
