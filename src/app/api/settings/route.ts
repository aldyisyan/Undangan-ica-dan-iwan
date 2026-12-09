import { NextResponse } from "next/server";
import { storageRead, storageWrite } from "@/lib/supabase";
import { mergeSettings, type Settings } from "@/lib/settings";
import { getLatestPIN } from "@/lib/auth";

export const dynamic = "force-dynamic";

const PATH = "site/settings.json";

/** No-cache headers agar Vercel CDN tidak menyimpan response. */
const NO_CACHE = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
  "Surrogate-Control": "no-store",
  "CDN-Cache-Control": "no-store",
};

export async function GET() {
  const data = await storageRead<Partial<Settings>>(PATH);
  return NextResponse.json({ settings: mergeSettings(data) }, { headers: NO_CACHE });
}

export async function PUT(req: Request) {
  // Hanya admin (PIN benar) yang boleh menerbitkan perubahan
  const pin = await getLatestPIN();
  if (req.headers.get("x-admin-pin") !== pin) {
    return NextResponse.json({ error: "PIN salah." }, { status: 401, headers: NO_CACHE });
  }

  let body: Partial<Settings>;
  try {
    body = (await req.json()) as Partial<Settings>;
  } catch {
    return NextResponse.json({ error: "Data tidak valid." }, { status: 400, headers: NO_CACHE });
  }

  // Selalu timpa penuh (bukan merge dengan yang ada di server)
  // agar nilai yang dikosongkan admin (mis. hapus foto) benar-benar hilang
  const merged = mergeSettings({ ...body, updatedAt: Date.now() });
  const result = await storageWrite(PATH, merged);

  if (!result.ok) {
    return NextResponse.json({ error: result.error ?? "Gagal menyimpan." }, { status: 500, headers: NO_CACHE });
  }

  return NextResponse.json({ settings: merged }, { headers: NO_CACHE });
}
