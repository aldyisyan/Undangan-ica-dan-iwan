export const PARALLAX_SECTIONS = ["hero", "couple", "event", "gallery", "footer"] as const;
export type ParallaxSectionKey = (typeof PARALLAX_SECTIONS)[number];

export const PARALLAX_VIEWPORTS = ["mobile", "desktop"] as const;
export type ParallaxViewportKey = (typeof PARALLAX_VIEWPORTS)[number];

export const PARALLAX_SECTION_LABEL: Record<ParallaxSectionKey, string> = {
  hero: "Hero",
  couple: "Mempelai",
  event: "Acara",
  gallery: "Galeri",
  footer: "Penutup",
};

export const PARALLAX_VIEWPORT_LABEL: Record<ParallaxViewportKey, string> = {
  mobile: "Mobile · iPhone 17",
  desktop: "Desktop",
};

export interface ParallaxAsset {
  id: string;
  viewport: ParallaxViewportKey;
  sectionKey: ParallaxSectionKey;
  assetName: string;
  imageUrl: string;
  posX: number;
  posY: number;
  scale: number;
  rotate: number;
  zIndex: number;
  parallaxSpeed: number;
  ambientFloat: boolean;
  isVisible: boolean;
}

export interface ParallaxLibraryItem {
  id: string;
  name: string;
  imageUrl: string;
  suggestedSection: ParallaxSectionKey;
  suggestedScale: number;
}

export type ParallaxAssetInput = Partial<ParallaxAsset> & {
  sectionKey: ParallaxSectionKey;
  imageUrl: string;
};

export const PARALLAX_UPLOAD_BUCKET = "invite";
export const PARALLAX_UPLOAD_FOLDER = "layers";
export const PARALLAX_MOBILE_VIEWPORT = { width: 402, height: 874 };
export const PARALLAX_DESKTOP_VIEWPORT = { width: 1440, height: 960 };

const SECTION_ORDER: Record<ParallaxSectionKey, number> = {
  hero: 0,
  couple: 1,
  event: 2,
  gallery: 3,
  footer: 4,
};

const VIEWPORT_ORDER: Record<ParallaxViewportKey, number> = {
  mobile: 0,
  desktop: 1,
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function createParallaxId(prefix = "parallax") {
  const api = globalThis.crypto as Crypto | undefined;
  if (api?.randomUUID) return api.randomUUID();
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`;
}

function asNumber(value: unknown, fallback: number) {
  const next = typeof value === "number" ? value : typeof value === "string" ? Number(value) : Number.NaN;
  return Number.isFinite(next) ? next : fallback;
}

export function normalizeParallaxAsset(input: ParallaxAssetInput): ParallaxAsset {
  const sectionKey = PARALLAX_SECTIONS.includes(input.sectionKey) ? input.sectionKey : "hero";
  const viewport = PARALLAX_VIEWPORTS.includes(input.viewport as ParallaxViewportKey) ? (input.viewport as ParallaxViewportKey) : "desktop";
  return {
    id: typeof input.id === "string" && input.id.trim() ? input.id : createParallaxId(),
    viewport,
    sectionKey,
    assetName: String(input.assetName ?? "Layer baru").trim() || "Layer baru",
    imageUrl: String(input.imageUrl ?? "").trim(),
    posX: clamp(asNumber(input.posX, 50), -20, 120),
    posY: clamp(asNumber(input.posY, 50), -20, 120),
    scale: clamp(asNumber(input.scale, 1), 0.1, 3),
    rotate: clamp(asNumber(input.rotate, 0), -180, 180),
    zIndex: Math.round(clamp(asNumber(input.zIndex, 10), -50, 200)),
    parallaxSpeed: clamp(asNumber(input.parallaxSpeed, 0.2), -1, 1),
    ambientFloat: input.ambientFloat ?? true,
    isVisible: input.isVisible ?? true,
  };
}

export function sortParallaxAssets<T extends Pick<ParallaxAsset, "viewport" | "sectionKey" | "zIndex" | "assetName" | "id">>(assets: T[]): T[] {
  return [...assets].sort((a, b) => {
    const viewport = VIEWPORT_ORDER[a.viewport] - VIEWPORT_ORDER[b.viewport];
    if (viewport) return viewport;
    const section = SECTION_ORDER[a.sectionKey] - SECTION_ORDER[b.sectionKey];
    if (section) return section;
    if (a.zIndex !== b.zIndex) return a.zIndex - b.zIndex;
    const name = a.assetName.localeCompare(b.assetName, "id");
    return name || a.id.localeCompare(b.id, "id");
  });
}

export function assetsForSection(assets: ParallaxAsset[], sectionKey: ParallaxSectionKey, viewport: ParallaxViewportKey) {
  return sortParallaxAssets(assets.filter((asset) => asset.viewport === viewport && asset.sectionKey === sectionKey && asset.imageUrl.trim()));
}

export function duplicateParallaxAsset(asset: ParallaxAsset): ParallaxAsset {
  return normalizeParallaxAsset({
    ...asset,
    id: createParallaxId(),
    assetName: `${asset.assetName} Copy`,
    posX: clamp(asset.posX + 4, -20, 120),
    posY: clamp(asset.posY + 4, -20, 120),
    zIndex: asset.zIndex + 1,
  });
}

export const BUILTIN_PARALLAX_LIBRARY: ParallaxLibraryItem[] = [
  { id: "stairs", name: "Panggung tangga", imageUrl: "/assets/parallax/ed579f04-80ab-4c0c-8938-bfb8d574907a.svg", suggestedSection: "hero", suggestedScale: 1.08 },
  { id: "arch", name: "Gerbang bunga", imageUrl: "/assets/parallax/arch-bloom.svg", suggestedSection: "hero", suggestedScale: 0.86 },
  { id: "couple", name: "Ilustrasi mempelai", imageUrl: "/assets/parallax/couple-portrait.svg", suggestedSection: "couple", suggestedScale: 0.56 },
  { id: "leaves", name: "Lembaran daun", imageUrl: "/assets/parallax/leaf-burst.svg", suggestedSection: "gallery", suggestedScale: 0.78 },
  { id: "shrub-left", name: "Semak kiri", imageUrl: "/assets/parallax/shrub-left.svg", suggestedSection: "hero", suggestedScale: 0.78 },
  { id: "shrub-right", name: "Semak kanan", imageUrl: "/assets/parallax/shrub-right.svg", suggestedSection: "hero", suggestedScale: 0.78 },
  { id: "tree", name: "Pohon akvarel", imageUrl: "/assets/parallax/tree-watercolor.svg", suggestedSection: "footer", suggestedScale: 0.82 },
  { id: "flower", name: "Bunga editorial", imageUrl: "/assets/parallax/flower-hero.svg", suggestedSection: "gallery", suggestedScale: 0.55 },
  { id: "venue", name: "Paviliun taman", imageUrl: "/assets/parallax/venue-garden.svg", suggestedSection: "event", suggestedScale: 0.94 },
];

function libraryAsset(
  viewport: ParallaxViewportKey,
  id: string,
  sectionKey: ParallaxSectionKey,
  assetName: string,
  imageUrl: string,
  posX: number,
  posY: number,
  scale: number,
  rotate: number,
  zIndex: number,
  parallaxSpeed: number,
  ambientFloat = true,
): ParallaxAsset {
  return normalizeParallaxAsset({
    id,
    viewport,
    sectionKey,
    assetName,
    imageUrl,
    posX,
    posY,
    scale,
    rotate,
    zIndex,
    parallaxSpeed,
    ambientFloat,
    isVisible: true,
  });
}

const DESKTOP_PARALLAX_ASSETS: ParallaxAsset[] = [
  libraryAsset("desktop", "hero-stage-desktop", "hero", "Panggung tangga", "/assets/parallax/ed579f04-80ab-4c0c-8938-bfb8d574907a.svg", 50, 77, 1.12, 0, 2, 0.04, false),
  libraryAsset("desktop", "hero-arch-desktop", "hero", "Gerbang bunga", "/assets/parallax/arch-bloom.svg", 50, 44, 0.92, 0, 18, 0.18),
  libraryAsset("desktop", "hero-tree-desktop", "hero", "Pohon latar", "/assets/parallax/tree-watercolor.svg", 86, 54, 0.72, 0, 6, 0.12),
  libraryAsset("desktop", "hero-gate-left-desktop", "hero", "gate-left shrub", "/assets/parallax/shrub-left.svg", 12, 79, 0.9, -2, 36, 0.34),
  libraryAsset("desktop", "hero-gate-right-desktop", "hero", "gate-right shrub", "/assets/parallax/shrub-right.svg", 88, 78, 0.92, 3, 37, 0.34),
  libraryAsset("desktop", "hero-couple-desktop", "hero", "Ilustrasi mempelai", "/assets/parallax/couple-portrait.svg", 50, 66, 0.56, 0, 32, 0.26),
  libraryAsset("desktop", "hero-leaves-desktop", "hero", "Daun melayang", "/assets/parallax/leaf-burst.svg", 52, 14, 0.84, 0, 24, 0.52),

  libraryAsset("desktop", "couple-arch-desktop", "couple", "Gerbang mempelai", "/assets/parallax/arch-bloom.svg", 50, 34, 0.68, 0, 8, 0.18),
  libraryAsset("desktop", "couple-left-flower-desktop", "couple", "Bunga kiri", "/assets/parallax/flower-hero.svg", 18, 22, 0.42, -8, 18, 0.38),
  libraryAsset("desktop", "couple-right-flower-desktop", "couple", "Bunga kanan", "/assets/parallax/flower-hero.svg", 82, 26, 0.48, 12, 18, 0.36),
  libraryAsset("desktop", "couple-center-desktop", "couple", "Mempelai sentral", "/assets/parallax/couple-portrait.svg", 50, 63, 0.5, 0, 24, 0.22),

  libraryAsset("desktop", "event-venue-desktop", "event", "Paviliun taman", "/assets/parallax/venue-garden.svg", 50, 56, 0.98, 0, 10, 0.14, false),
  libraryAsset("desktop", "event-shrub-left-desktop", "event", "Semak depan kiri", "/assets/parallax/shrub-left.svg", 18, 82, 0.68, -1, 18, 0.3),
  libraryAsset("desktop", "event-shrub-right-desktop", "event", "Semak depan kanan", "/assets/parallax/shrub-right.svg", 84, 82, 0.72, 2, 18, 0.3),
  libraryAsset("desktop", "event-leaves-desktop", "event", "Daun atas", "/assets/parallax/leaf-burst.svg", 50, 12, 0.7, 0, 20, 0.48),

  libraryAsset("desktop", "gallery-flower-left-desktop", "gallery", "Bunga editorial kiri", "/assets/parallax/flower-hero.svg", 16, 26, 0.55, -10, 14, 0.35),
  libraryAsset("desktop", "gallery-flower-right-desktop", "gallery", "Bunga editorial kanan", "/assets/parallax/flower-hero.svg", 84, 66, 0.48, 12, 14, 0.35),
  libraryAsset("desktop", "gallery-leaves-desktop", "gallery", "Hujan daun", "/assets/parallax/leaf-burst.svg", 52, 14, 0.86, 0, 18, 0.58),

  libraryAsset("desktop", "footer-tree-desktop", "footer", "Pohon penutup", "/assets/parallax/tree-watercolor.svg", 18, 58, 0.8, -1, 8, 0.14),
  libraryAsset("desktop", "footer-arch-desktop", "footer", "Gerbang mini", "/assets/parallax/arch-bloom.svg", 78, 58, 0.42, 0, 10, 0.18),
  libraryAsset("desktop", "footer-flower-desktop", "footer", "Bunga penutup", "/assets/parallax/flower-hero.svg", 72, 18, 0.44, 10, 18, 0.42),
];

function mobileVariant(asset: ParallaxAsset): ParallaxAsset {
  const towardCenter = 50 + (asset.posX - 50) * 0.64;
  const posY = asset.sectionKey === "hero" ? asset.posY + 2 : asset.sectionKey === "event" ? asset.posY + 1.5 : asset.posY;
  const scaleBoost =
    asset.assetName.toLowerCase().includes("panggung") ? 1.18 :
    asset.assetName.toLowerCase().includes("gerbang") ? 1.14 :
    asset.assetName.toLowerCase().includes("mempelai") || asset.assetName.toLowerCase().includes("couple") ? 1.2 :
    asset.assetName.toLowerCase().includes("daun") ? 1.08 :
    1.1;

  return normalizeParallaxAsset({
    ...asset,
    id: asset.id.replace("-desktop", "-mobile"),
    viewport: "mobile",
    posX: clamp(towardCenter, 4, 96),
    posY: clamp(posY, -20, 120),
    scale: clamp(asset.scale * scaleBoost, 0.1, 3),
    parallaxSpeed: clamp(asset.parallaxSpeed * 0.92, -1, 1),
  });
}

const MOBILE_PARALLAX_ASSETS = DESKTOP_PARALLAX_ASSETS.map(mobileVariant);

export const DEFAULT_PARALLAX_ASSETS: ParallaxAsset[] = sortParallaxAssets([
  ...MOBILE_PARALLAX_ASSETS,
  ...DESKTOP_PARALLAX_ASSETS,
]);

export function createParallaxFromLibrary(
  item: ParallaxLibraryItem,
  sectionKey = item.suggestedSection,
  viewport: ParallaxViewportKey = "desktop",
): ParallaxAsset {
  return normalizeParallaxAsset({
    viewport,
    sectionKey,
    imageUrl: item.imageUrl,
    assetName: item.name,
    scale: viewport === "mobile" ? clamp(item.suggestedScale * 1.1, 0.1, 3) : item.suggestedScale,
    posX: 50,
    posY: 50,
    zIndex: 10,
    rotate: 0,
    parallaxSpeed: 0.2,
    ambientFloat: true,
    isVisible: true,
  });
}

export function ensureParallaxSectionCoverage(assets: ParallaxAsset[]): ParallaxAsset[] {
  const normalized = sortParallaxAssets(assets);
  const covered = new Set(normalized.map((asset) => `${asset.viewport}:${asset.sectionKey}`));
  const defaults = DEFAULT_PARALLAX_ASSETS.filter((asset) => !covered.has(`${asset.viewport}:${asset.sectionKey}`));
  return sortParallaxAssets([...normalized, ...defaults]);
}

export function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}
