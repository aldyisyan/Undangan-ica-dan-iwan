import { eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { guests, wishes } from "@/db/schema";
import { ensureAppTables } from "@/lib/bootstrap";
import { normalizeWaPhone, type Guest } from "@/lib/guest";

export const dynamic = "force-dynamic";

function toGuest(row: typeof guests.$inferSelect): Guest {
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

function authorized(req: Request) {
  return req.headers.get("x-admin-pin") === (process.env.ADMIN_PIN || "140626");
}

export async function GET(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: "PIN salah." }, { status: 401 });
  try {
    await ensureAppTables();
    const rows = await db.select().from(guests).orderBy(guests.createdAt);
    const wRows = await db.select({ name: wishes.name }).from(wishes);
    return NextResponse.json({ guests: rows.map(toGuest), wishNames: wRows.map((w) => w.name) });
  } catch {
    return NextResponse.json({ guests: [] as Guest[], wishNames: [] as string[] });
  }
}

export async function POST(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: "PIN salah." }, { status: 401 });
  let body: { name?: string; phone?: string };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Data tidak valid." }, { status: 400 });
  }
  const name = String(body.name ?? "").trim().slice(0, 120);
  const phone = normalizeWaPhone(String(body.phone ?? ""));
  if (!name) return NextResponse.json({ error: "Nama wajib diisi." }, { status: 400 });

  try {
    await ensureAppTables();
    const existing = await db
      .select()
      .from(guests)
      .where(sql`lower(${guests.name}) = lower(${name})`)
      .limit(1);
    if (existing[0]) {
      if (phone && phone !== existing[0].phone) {
        await db.update(guests).set({ phone }).where(eq(guests.id, existing[0].id));
        return NextResponse.json({ guest: { ...toGuest(existing[0]), phone } });
      }
      return NextResponse.json({ guest: toGuest(existing[0]) });
    }
    const id = crypto.randomUUID();
    const [row] = await db
      .insert(guests)
      .values({ id, name, phone })
      .returning();
    return NextResponse.json({ guest: toGuest(row) }, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Gagal menyimpan." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: "PIN salah." }, { status: 401 });
  let body: { id?: string; name?: string; phone?: string; showAkad?: boolean; showResepsi?: boolean; sent?: boolean };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Data tidak valid." }, { status: 400 });
  }
  if (!body.id) return NextResponse.json({ error: "ID wajib." }, { status: 400 });

  const patch: Partial<typeof guests.$inferInsert> = {};
  if (typeof body.name === "string") patch.name = body.name.trim().slice(0, 120);
  if (typeof body.phone === "string") patch.phone = normalizeWaPhone(body.phone);
  if (typeof body.showAkad === "boolean") patch.showAkad = body.showAkad ? 1 : 0;
  if (typeof body.showResepsi === "boolean") patch.showResepsi = body.showResepsi ? 1 : 0;
  if (body.sent) patch.sentAt = new Date();

  try {
    await ensureAppTables();
    const [row] = await db.update(guests).set(patch).where(eq(guests.id, body.id)).returning();
    if (!row) return NextResponse.json({ error: "Tamu tidak ditemukan." }, { status: 404 });
    return NextResponse.json({ guest: toGuest(row) });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Gagal memperbarui." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: "PIN salah." }, { status: 401 });
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID wajib." }, { status: 400 });
  try {
    await ensureAppTables();
    await db.delete(guests).where(eq(guests.id, id));
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Gagal menghapus." }, { status: 500 });
  }
}

export async function PUT() {
  return NextResponse.json({ error: "Gunakan DELETE ?all=1." }, { status: 400 });
}
