import { NextResponse } from "next/server";
import { normalizeWaPhone, type Guest } from "@/lib/guest";
import { clampGroupSize } from "@/lib/types";
import { guard } from "@/server/auth";
import { PATHS, readJson, writeJson } from "@/server/storage";
import { ensureCodes, newCode } from "@/server/guests";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

const newId = () => {
  try {
    return crypto.randomUUID();
  } catch {
    return `g-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  }
};

/** group/maxGuests dari body → field tersanitasi (hanya bila dikirim; bukan grup = hapus kapasitas). */
function groupFields(body: { group?: unknown; maxGuests?: unknown }, cur: Guest | null): Pick<Guest, "group" | "maxGuests"> {
  const group = typeof body.group === "boolean" ? body.group : !!cur?.group;
  if (!group) return { group: false, maxGuests: undefined };
  return { group: true, maxGuests: clampGroupSize(body.maxGuests ?? cur?.maxGuests) };
}

const load = async () => (await readJson<Guest[]>(PATHS.guests)) ?? [];

export async function GET(req: Request) {
  const denied = await guard(req);
  if (denied) return denied;
  const raw = await load();
  // backfill kode link pendek untuk tamu lama
  const { list, changed } = await ensureCodes(raw);
  if (changed) await writeJson(PATHS.guests, list);
  return NextResponse.json({ guests: list }, { headers: NO_STORE });
}

export async function POST(req: Request) {
  const denied = await guard(req);
  if (denied) return denied;

  let body: { name?: string; phone?: string; showAkad?: boolean; showResepsi?: boolean; group?: boolean; maxGuests?: number };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Data tidak valid." }, { status: 400 });
  }

  const name = String(body.name ?? "").trim().slice(0, 120);
  const phone = normalizeWaPhone(String(body.phone ?? ""));
  if (!name) return NextResponse.json({ error: "Nama wajib diisi." }, { status: 400 });

  // minimal satu acara harus dipilih
  let showAkad = body.showAkad !== false;
  const showResepsi = body.showResepsi !== false;
  if (!showAkad && !showResepsi) showAkad = true;

  const existing = await load();
  const dup = existing.find((g) => g.name.toLowerCase() === name.toLowerCase());
  if (dup) {
    const guest: Guest = {
      ...dup,
      phone: phone || dup.phone,
      showAkad: typeof body.showAkad === "boolean" ? showAkad : dup.showAkad,
      showResepsi: typeof body.showResepsi === "boolean" ? showResepsi : dup.showResepsi,
      ...groupFields(body, dup),
    };
    const r = await writeJson(PATHS.guests, existing.map((g) => (g.id === dup.id ? guest : g)));
    if (!r.ok) return NextResponse.json({ error: r.error }, { status: 500 });
    return NextResponse.json({ guest });
  }

  const taken = new Set(existing.map((g) => g.code).filter(Boolean) as string[]);
  const guest: Guest = { id: newId(), code: newCode(taken), name, phone, showAkad, showResepsi, ...groupFields(body, null), createdAt: new Date().toISOString() };
  const result = await writeJson(PATHS.guests, [guest, ...existing]);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 500 });
  return NextResponse.json({ guest }, { status: 201 });
}

export async function PATCH(req: Request) {
  const denied = await guard(req);
  if (denied) return denied;

  let body: Partial<Guest> & { id: string };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Data tidak valid." }, { status: 400 });
  }

  const existing = await load();
  const updated = existing.map((g) => {
    if (g.id !== body.id) return g;
    const next: Guest = {
      ...g,
      ...(body.name !== undefined ? { name: String(body.name).trim().slice(0, 120) || g.name } : {}),
      ...(body.phone !== undefined ? { phone: normalizeWaPhone(body.phone) } : {}),
      ...(body.showAkad !== undefined ? { showAkad: !!body.showAkad } : {}),
      ...(body.showResepsi !== undefined ? { showResepsi: !!body.showResepsi } : {}),
      ...(body.sentAt !== undefined ? { sentAt: body.sentAt } : {}),
      ...groupFields(body, g),
    };
    if (!next.showAkad && !next.showResepsi) next.showResepsi = true;
    return next;
  });
  const result = await writeJson(PATHS.guests, updated);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 500 });
  return NextResponse.json({ guest: updated.find((g) => g.id === body.id) ?? null });
}

export async function DELETE(req: Request) {
  const denied = await guard(req);
  if (denied) return denied;
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID wajib." }, { status: 400 });
  const result = await writeJson(PATHS.guests, (await load()).filter((g) => g.id !== id));
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 500 });
  return NextResponse.json({ ok: true });
}
