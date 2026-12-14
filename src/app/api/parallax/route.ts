import { NextResponse } from "next/server";
import type { ParallaxAsset } from "@/lib/parallax";
import { normalizeParallaxAsset, sortParallaxAssets } from "@/lib/parallax";
import { guard } from "@/server/auth";
import { listParallaxAssets, saveParallaxAssets } from "@/server/parallax";

export const dynamic = "force-dynamic";

const NO_CACHE = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
  "Surrogate-Control": "no-store",
  "CDN-Cache-Control": "no-store",
};

export async function GET() {
  const assets = await listParallaxAssets();
  return NextResponse.json({ assets }, { headers: NO_CACHE });
}

export async function PUT(req: Request) {
  const denied = await guard(req);
  if (denied) return denied;

  let body: { assets?: ParallaxAsset[] };
  try {
    body = (await req.json()) as { assets?: ParallaxAsset[] };
  } catch {
    return NextResponse.json({ error: "Data layout parallax tidak valid." }, { status: 400, headers: NO_CACHE });
  }

  try {
    const assets = sortParallaxAssets((body.assets ?? []).map((asset) => normalizeParallaxAsset(asset)));
    const saved = await saveParallaxAssets(assets);
    return NextResponse.json({ assets: saved }, { headers: NO_CACHE });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Gagal menyimpan layout parallax." },
      { status: 500, headers: NO_CACHE },
    );
  }
}
