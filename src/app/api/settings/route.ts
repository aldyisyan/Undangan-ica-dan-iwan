import { NextResponse } from "next/server";
import { storageRead, storageWrite } from "@/lib/supabase";
import { mergeSettings, type Settings } from "@/lib/settings";

export const dynamic = "force-dynamic";

const PATH = "site/settings.json";

export async function GET() {
  const data = await storageRead<Partial<Settings>>(PATH);
  return NextResponse.json({ settings: mergeSettings(data) });
}

export async function PUT(req: Request) {
  let body: Partial<Settings>;
  try {
    body = (await req.json()) as Partial<Settings>;
  } catch {
    return NextResponse.json({ error: "Data tidak valid." }, { status: 400 });
  }

  const current = (await storageRead<Partial<Settings>>(PATH)) ?? {};
  const next = mergeSettings({ ...current, ...body, updatedAt: Date.now() });
  const result = await storageWrite(PATH, next);

  if (!result.ok) {
    return NextResponse.json({ error: result.error ?? "Gagal menyimpan." }, { status: 500 });
  }

  return NextResponse.json({ settings: next });
}
