import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { wishes } from "@/db/schema";

export const dynamic = "force-dynamic";

function authorized(req: Request) {
  const pin = process.env.ADMIN_PIN || "140626";
  return req.headers.get("x-admin-pin") === pin;
}

export async function GET(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: "PIN salah." }, { status: 401 });
  const rows = await db.select().from(wishes).orderBy(desc(wishes.createdAt));
  return NextResponse.json({
    wishes: rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })),
  });
}

export async function DELETE(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: "PIN salah." }, { status: 401 });
  const id = Number(new URL(req.url).searchParams.get("id"));
  if (!Number.isInteger(id)) return NextResponse.json({ error: "ID tidak valid." }, { status: 400 });
  await db.delete(wishes).where(eq(wishes.id, id));
  return NextResponse.json({ ok: true });
}
