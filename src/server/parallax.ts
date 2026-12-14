import {
  DEFAULT_PARALLAX_ASSETS,
  ensureParallaxSectionCoverage,
  type ParallaxAsset,
  type ParallaxAssetInput,
  normalizeParallaxAsset,
  sortParallaxAssets,
} from "@/lib/parallax";
import { PATHS, readJson, writeJson } from "./storage";

function withDefaultAssets(assets: ParallaxAsset[]): ParallaxAsset[] {
  return ensureParallaxSectionCoverage(assets.length ? assets : DEFAULT_PARALLAX_ASSETS);
}

export async function listParallaxAssets(): Promise<ParallaxAsset[]> {
  try {
    const stored = (await readJson<ParallaxAsset[]>(PATHS.parallax)) ?? [];
    return withDefaultAssets(stored.map((asset) => normalizeParallaxAsset(asset)));
  } catch {
    return withDefaultAssets([]);
  }
}

export async function saveParallaxAssets(input: ParallaxAssetInput[]): Promise<ParallaxAsset[]> {
  const cleaned = sortParallaxAssets(input.map((asset) => normalizeParallaxAsset(asset)).filter((asset) => asset.imageUrl.trim()));
  const result = await writeJson(PATHS.parallax, cleaned);
  if (!result.ok) {
    throw new Error(result.error ?? "Gagal menyimpan layout parallax.");
  }
  return withDefaultAssets(cleaned);
}
