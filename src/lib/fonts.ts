/**
 * Katalog font (Google Fonts) yang cocok dengan tema scrapbook / kertas hangat.
 * Dimuat on-demand saat dipilih di Admin → Tema & Font.
 */
import type { FontSettings } from "./settings";

export type FontRole = keyof FontSettings;

interface FontDef {
  /** spesifikasi sumbu Google Fonts, "" = font tanpa varian */
  spec: string;
  fallback: string;
  kind: "hand" | "script" | "serif" | "sans";
}

export const FONT_CATALOG: Record<string, FontDef> = {
  Caveat: { spec: "wght@400..700", fallback: "'Segoe Script', cursive", kind: "hand" },
  "Gochi Hand": { spec: "", fallback: "'Comic Sans MS', cursive", kind: "hand" },
  Kalam: { spec: "wght@300;400;700", fallback: "cursive", kind: "hand" },
  "Patrick Hand": { spec: "", fallback: "cursive", kind: "hand" },
  "Shadows Into Light": { spec: "", fallback: "cursive", kind: "hand" },
  "Indie Flower": { spec: "", fallback: "cursive", kind: "hand" },
  "Dancing Script": { spec: "wght@400..700", fallback: "cursive", kind: "script" },
  "Great Vibes": { spec: "", fallback: "cursive", kind: "script" },
  "Pinyon Script": { spec: "", fallback: "cursive", kind: "script" },
  Sacramento: { spec: "", fallback: "cursive", kind: "script" },
  Satisfy: { spec: "", fallback: "cursive", kind: "script" },
  Fraunces: { spec: "ital,wght@0,400..700;1,400..700", fallback: "Georgia, serif", kind: "serif" },
  "Playfair Display": { spec: "ital,wght@0,400..700;1,400..700", fallback: "Georgia, serif", kind: "serif" },
  "Cormorant Garamond": { spec: "ital,wght@0,400;0,500;0,600;0,700;1,400;1,500", fallback: "Georgia, serif", kind: "serif" },
  Lora: { spec: "ital,wght@0,400..700;1,400..700", fallback: "Georgia, serif", kind: "serif" },
  "Libre Baskerville": { spec: "ital,wght@0,400;0,700;1,400", fallback: "Georgia, serif", kind: "serif" },
  Karla: { spec: "ital,wght@0,300..700;1,300..700", fallback: "ui-sans-serif, system-ui, sans-serif", kind: "sans" },
  Jost: { spec: "wght@300..700", fallback: "ui-sans-serif, system-ui, sans-serif", kind: "sans" },
  "DM Sans": { spec: "ital,wght@0,300..700;1,300..700", fallback: "ui-sans-serif, system-ui, sans-serif", kind: "sans" },
  "Nunito Sans": { spec: "ital,wght@0,300..800;1,300..800", fallback: "ui-sans-serif, system-ui, sans-serif", kind: "sans" },
  Quicksand: { spec: "wght@300..700", fallback: "ui-sans-serif, system-ui, sans-serif", kind: "sans" },
  Montserrat: { spec: "wght@300..700", fallback: "ui-sans-serif, system-ui, sans-serif", kind: "sans" },
};

export const FONT_OPTIONS: Record<FontRole, string[]> = {
  hand: ["Caveat", "Dancing Script", "Great Vibes", "Pinyon Script", "Sacramento", "Satisfy", "Kalam", "Shadows Into Light", "Playfair Display", "Fraunces", "Cormorant Garamond"],
  note: ["Gochi Hand", "Caveat", "Patrick Hand", "Kalam", "Indie Flower", "Cormorant Garamond", "Lora", "DM Sans", "Karla"],
  serif: ["Fraunces", "Playfair Display", "Cormorant Garamond", "Lora", "Libre Baskerville"],
  sans: ["Karla", "Jost", "DM Sans", "Nunito Sans", "Quicksand", "Montserrat"],
};

export const FONT_ROLE_INFO: Record<FontRole, { label: string; desc: string; sample: string }> = {
  hand: { label: "Judul & nama", desc: "Nama mempelai, judul section, angka hitung mundur", sample: "Ica & Iwan" },
  note: { label: "Catatan & keterangan", desc: "Keterangan foto, stempel, catatan kecil", sample: "piknik sore di taman" },
  serif: { label: "Kutipan & ayat", desc: "Ayat/kutipan panjang agar nyaman dibaca", sample: "Ketenangan hati dan kasih sayang" },
  sans: { label: "Teks isi", desc: "Paragraf, tombol, label, formulir", sample: "Sabtu, 21 November 2026" },
};

export const FONT_PRESETS: { id: string; label: string; desc: string; fonts: FontSettings }[] = [
  { id: "adegan", label: "Cerita Bergambar", desc: "Bawaan baru — skrip mengalir, aksen tulis tangan", fonts: { hand: "Dancing Script", note: "Patrick Hand", serif: "Cormorant Garamond", sans: "DM Sans" } },
  { id: "scrapbook", label: "Scrapbook Hangat", desc: "Tulisan tangan + serif lembut", fonts: { hand: "Caveat", note: "Gochi Hand", serif: "Fraunces", sans: "Karla" } },
  { id: "klasik", label: "Klasik Romantis", desc: "Kaligrafi anggun, bernuansa surat undangan", fonts: { hand: "Great Vibes", note: "Cormorant Garamond", serif: "Cormorant Garamond", sans: "Jost" } },
  { id: "pena", label: "Pena Mewah", desc: "Script ornamen dengan serif editorial", fonts: { hand: "Pinyon Script", note: "Lora", serif: "Lora", sans: "Nunito Sans" } },
  { id: "rustic", label: "Rustic Santai", desc: "Goresan spidol, ramah & hangat", fonts: { hand: "Kalam", note: "Patrick Hand", serif: "Fraunces", sans: "DM Sans" } },
  { id: "editorial", label: "Editorial Modern", desc: "Serif tegas, bersih & minimalis", fonts: { hand: "Playfair Display", note: "DM Sans", serif: "Playfair Display", sans: "DM Sans" } },
];

/** font bawaan sudah dimuat oleh index.html / layout.tsx */
const loaded = new Set<string>(["Caveat", "Gochi Hand", "Fraunces", "Karla", "Dancing Script", "Patrick Hand", "Cormorant Garamond", "DM Sans"]);

export function fontHref(names: string[]): string {
  const fam = names
    .filter((n) => FONT_CATALOG[n])
    .map((n) => {
      const spec = FONT_CATALOG[n].spec;
      return `family=${n.replace(/ /g, "+")}${spec ? `:${spec}` : ""}`;
    });
  return `https://fonts.googleapis.com/css2?${fam.join("&")}&display=swap`;
}

export function loadFonts(names: string[]) {
  if (typeof document === "undefined") return;
  const need = [...new Set(names)].filter((n) => FONT_CATALOG[n] && !loaded.has(n));
  if (!need.length) return;
  need.forEach((n) => loaded.add(n));
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = fontHref(need);
  document.head.appendChild(link);
}

export function fontStack(name: string, role: FontRole): string {
  const f = FONT_CATALOG[name];
  const fb = f?.fallback ?? (role === "sans" ? "ui-sans-serif, system-ui, sans-serif" : role === "serif" ? "Georgia, serif" : "cursive");
  return `"${name}", ${fb}`;
}
