import { NextResponse } from "next/server";
import { DEFAULT_SETTINGS, mergeSettings, publicSettings, type Settings } from "@/lib/settings";
import { guard, setPin } from "@/server/auth";
import { PATHS, readJson, writeJson } from "@/server/storage";

export const dynamic = "force-dynamic";

/** No-cache headers agar CDN Vercel tidak menyimpan response. */
const NO_CACHE = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
  "Surrogate-Control": "no-store",
  "CDN-Cache-Control": "no-store",
};

/** Hanya kunci yang dikenal skema yang disimpan; daftar dibatasi agar bucket publik tidak membengkak. */
const KNOWN = new Set(Object.keys(DEFAULT_SETTINGS));
const LIST_LIMITS: Partial<Record<keyof Settings, number>> = { gifts: 12, stayItems: 24, stories: 20, gallery: 60, galleryPhotos: 60, storyPhotos: 20, dressSwatches: 12, dressMaleDos: 12, dressFemaleDos: 12 };
function sanitize(raw: Partial<Settings>): Partial<Settings> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("bentuk data salah");
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (!KNOWN.has(k)) continue;
    const lim = LIST_LIMITS[k as keyof Settings];
    out[k] = lim && Array.isArray(v) ? v.slice(0, lim) : v;
  }
  return out as Partial<Settings>;
}

export async function GET() {
  const data = await readJson<Partial<Settings>>(PATHS.settings);
  return NextResponse.json({ settings: publicSettings(mergeSettings(data)) }, { headers: NO_CACHE });
}

export async function PUT(req: Request) {
  const denied = await guard(req);
  if (denied) return denied;

  if (Number(req.headers.get("content-length") ?? 0) > 1024 * 1024) {
    return NextResponse.json({ error: "Pengaturan terlalu besar." }, { status: 413, headers: NO_CACHE });
  }
  let body: Partial<Settings>;
  try {
    body = sanitize((await req.json()) as Partial<Settings>);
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
