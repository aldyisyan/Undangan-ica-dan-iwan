import { NextResponse } from "next/server";
import { mergeSettings, publicSettings, type Settings } from "@/lib/settings";
import { guard, setPin } from "@/server/auth";
import { PATHS, readJson, writeJson } from "@/server/storage";

export const dynamic = "force-dynamic";

/** No-cache headers agar CDN Vercel tidak menyimpan response. */
const NO_CACHE = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
  "Surrogate-Control": "no-store",
  "CDN-Cache-Control": "no-store",
};

export async function GET() {
  const data = await readJson<Partial<Settings>>(PATHS.settings);
  return NextResponse.json({ settings: publicSettings(mergeSettings(data)) }, { headers: NO_CACHE });
}

export async function PUT(req: Request) {
  const denied = await guard(req);
  if (denied) return denied;

  let body: Partial<Settings>;
  try {
    body = (await req.json()) as Partial<Settings>;
  } catch {
    return NextResponse.json({ error: "Data tidak valid." }, { status: 400, headers: NO_CACHE });
  }

  // PIN baru (opsional) — disimpan sebagai hash, tidak ikut masuk settings.json
  const newPin = String(body.adminPin ?? "").trim();
  if (newPin) {
    if (newPin.length < 4 || newPin.length > 32) {
      return NextResponse.json({ error: "PIN baru minimal 4 karakter." }, { status: 400, headers: NO_CACHE });
    }
    try {
      await setPin(newPin);
    } catch (e) {
      return NextResponse.json({ error: e instanceof Error ? e.message : "Gagal menyimpan PIN." }, { status: 500, headers: NO_CACHE });
    }
  }

  // Selalu timpa penuh agar nilai yang dikosongkan admin (mis. hapus foto) benar-benar hilang
  const merged = publicSettings(mergeSettings({ ...body, updatedAt: Date.now() }));
  const result = await writeJson(PATHS.settings, merged);
  if (!result.ok) {
    return NextResponse.json({ error: result.error ?? "Gagal menyimpan." }, { status: 500, headers: NO_CACHE });
  }
  return NextResponse.json({ settings: merged }, { headers: NO_CACHE });
}
