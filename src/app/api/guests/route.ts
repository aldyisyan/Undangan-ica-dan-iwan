import { NextResponse } from "next/server";
import { storageRead, storageWrite } from "@/lib/supabase";
import { normalizeWaPhone, type Guest } from "@/lib/guest";

export const dynamic = "force-dynamic";

import { getLatestPIN } from "@/lib/auth";

const PATH = "site/guests.json";

async function auth(req: Request) {
  const pin = await getLatestPIN();
  return req.headers.get("x-admin-pin") === pin;
}

function cryptoId() {
  try { return crypto.randomUUID(); }
  catch { return `g-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`; }
}

export async function GET(req: Request) {
  if (!(await auth(req))) return NextResponse.json({ error: "PIN salah." }, { status: 401 });
  const guests = (await storageRead<Guest[]>(PATH)) ?? [];
  return NextResponse.json({ guests });
}

export async function POST(req: Request) {
  if (!(await auth(req))) return NextResponse.json({ error: "PIN salah." }, { status: 401 });
  let body: { name?: string; phone?: string; showAkad?: boolean; showResepsi?: boolean };
  try { body = (await req.json()) as typeof body; }
  catch { return NextResponse.json({ error: "Data tidak valid." }, { status: 400 }); }

  const name = String(body.name ?? "").trim().slice(0, 120);
  const phone = normalizeWaPhone(String(body.phone ?? ""));
  if (!name) return NextResponse.json({ error: "Nama wajib diisi." }, { status: 400 });

  const existing = (await storageRead<Guest[]>(PATH)) ?? [];
  const dup = existing.find((g) => g.name.toLowerCase() === name.toLowerCase());
  if (dup) {
    if (phone && phone !== dup.phone) {
      const updated = existing.map((g) => g.id === dup.id ? { ...g, phone, ...(typeof body.showAkad === "boolean" ? { showAkad: body.showAkad } : {}), ...(typeof body.showResepsi === "boolean" ? { showResepsi: body.showResepsi } : {}) } : g);
      await storageWrite(PATH, updated);
      return NextResponse.json({ guest: { ...dup, phone } });
    }
    return NextResponse.json({ guest: dup });
  }

  const guest: Guest = {
    id: cryptoId(),
    name,
    phone,
    showAkad: body.showAkad !== false, showResepsi: body.showResepsi !== false,
    createdAt: new Date().toISOString(),
  };
  const next = [guest, ...existing];
  const result = await storageWrite(PATH, next);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 500 });
  return NextResponse.json({ guest }, { status: 201 });
}

export async function PATCH(req: Request) {
  if (!(await auth(req))) return NextResponse.json({ error: "PIN salah." }, { status: 401 });
  let body: Partial<Guest> & { id: string };
  try { body = (await req.json()) as typeof body; }
  catch { return NextResponse.json({ error: "Data tidak valid." }, { status: 400 }); }

  const existing = (await storageRead<Guest[]>(PATH)) ?? [];
  const updated = existing.map((g) => {
    if (g.id !== body.id) return g;
    return {
      ...g,
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.phone !== undefined ? { phone: normalizeWaPhone(body.phone) } : {}),
      ...(body.showAkad !== undefined ? { showAkad: body.showAkad } : {}),
      ...(body.showResepsi !== undefined ? { showResepsi: body.showResepsi } : {}),
      ...(body.sentAt !== undefined ? { sentAt: body.sentAt } : {}),
    };
  });
  await storageWrite(PATH, updated);
  const guest = updated.find((g) => g.id === body.id) ?? null;
  return NextResponse.json({ guest });
}

export async function DELETE(req: Request) {
  if (!(await auth(req))) return NextResponse.json({ error: "PIN salah." }, { status: 401 });
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID wajib." }, { status: 400 });
  const existing = (await storageRead<Guest[]>(PATH)) ?? [];
  await storageWrite(PATH, existing.filter((g) => g.id !== id));
  return NextResponse.json({ ok: true });
}
