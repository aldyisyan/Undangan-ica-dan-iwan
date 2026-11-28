import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Endpoint media (kompatibel dengan pola "media:<key>" milik repo GitHub).
 * Bila Supabase terkonfigurasi, arahkan ke object publik di bucket.
 */
export async function GET(req: Request) {
  const key = new URL(req.url).searchParams.get("key")?.trim();
  if (!key || !/^[\w./-]{1,120}$/.test(key)) {
    return NextResponse.json({ error: "Key tidak valid." }, { status: 400 });
  }

  try {
    const { getCloudConfig, isCloudConfigured } = await import("@/lib/cloud");
    const cfg = await getCloudConfig();
    if (isCloudConfigured(cfg)) {
      const url = `${cfg.url}/storage/v1/object/public/${cfg.bucket}/media/${key}`;
      const res = await fetch(url, { cache: "no-store" });
      if (res.ok) {
        const buf = await res.arrayBuffer();
        return new NextResponse(buf, {
          headers: {
            "content-type": res.headers.get("content-type") || "image/jpeg",
            "cache-control": "public, max-age=3600",
          },
        });
      }
    }
  } catch {
    /* jatuh ke 404 */
  }
  return NextResponse.json({ error: "Media tidak ditemukan." }, { status: 404 });
}
