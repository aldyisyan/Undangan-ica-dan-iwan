/**
 * Skema konfigurasi admin.
 * Kompatibel dengan `AdminConfig` repo GitHub aldyisyan/Undangan-ica-dan-iwan —
 * semua field lama dipertahankan; field baru memakai nilai bawaan bila tidak ada di data lama.
 */
import { DEFAULT_STORIES } from "./config";
import { DEFAULT_WA_TEMPLATE } from "./guest";

export { DEFAULT_WA_TEMPLATE };
export const WA_PLACEHOLDERS = ["{nama}", "{mempelai}", "{tanggal}", "{acara}", "{jadwal}", "{lokasi}", "{kapasitas}", "{link}"];

export interface GiftAccount {
  bank: string;
  number: string;
  holder: string;
  kind: string;
}

export interface Swatch {
  name: string;
  hex: string;
}

export type FrameKind = "polaroid" | "taped" | "mount" | "ink" | "clip" | "corners";
export const FRAME_KINDS: { id: FrameKind; label: string }[] = [
  { id: "polaroid", label: "Polaroid" },
  { id: "taped", label: "Selotip" },
  { id: "mount", label: "Passepartout" },
  { id: "ink", label: "Garis tinta" },
  { id: "clip", label: "Klip kertas" },
  { id: "corners", label: "Sudut foto" },
];

export interface StoryItem {
  date: string;
  title: string;
  text: string;
  caption: string;
  /** "" / "art:meet" = ilustrasi bawaan, URL = foto upload */
  img: string;
}

export interface GalleryItem {
  src: string;
  caption: string;
  kind: FrameKind;
  tilt: number;
}

/* ───────── animasi ───────── */
export type RevealStyle = "original" | "slide" | "fade" | "zoom" | "none";
export type PetalKind = "petal" | "leaf" | "heart";

/** Perubahan per lapisan adegan 3D yang dibuat lewat editor langsung di Admin. */
import { sanitizeLayout, type LayoutMap } from "./layout";

/** Satu gambar di section "Where to Stay" (rasio mengikuti gambar asli). */
export interface StayItem {
  id: string;
  image: string;
  /** keterangan singkat di bawah gambar (opsional) */
  caption: string;
  /** tautan saat gambar diketuk, mis. Google Maps / Traveloka (opsional) */
  link: string;
}

export interface SceneLayerEdit {
  x?: number;
  y?: number;
  w?: number;
  z?: number;
  par?: number;
  rot?: number;
  blur?: number;
  alpha?: number;
  flip?: boolean;
  wide?: boolean;
  hidden?: boolean;
}
/** Lapisan tambahan buatan admin (gambar dipilih dari daftar gambar adegan). */
export interface SceneExtra extends SceneLayerEdit {
  id: string;
  key: string;
}

export interface FxSettings {
  master: boolean;
  speed: number;
  intensity: number;
  reveal: RevealStyle;
  revealDuration: number;
  revealDistance: number;
  parallax: boolean;
  parallaxStrength: number;
  /** adegan sampul parallax 3D berlapis */
  scene3d: boolean;
  sceneStrength: number;
  sceneTilt: boolean;
  sceneLeaves: boolean;
  /** perubahan lapisan bawaan, kunci = id lapisan */
  sceneLayers: Record<string, SceneLayerEdit>;
  /** lapisan tambahan buatan admin */
  sceneExtra: SceneExtra[];
  petals: boolean;
  petalCount: number;
  petalSpeed: number;
  petalSize: number;
  petalKinds: PetalKind[];
  edgeVines: boolean;
  flora: boolean;
  floraScale: number;
  vines: boolean;
  garland: boolean;
  sprigs: boolean;
  stickers: boolean;
  twinkles: boolean;
  heartsRise: boolean;
  scrollBar: boolean;
  tapBurst: boolean;
  tapBurstCount: number;
  paperGrain: boolean;
  grainOpacity: number;
  sway: boolean;
  float: boolean;
  beat: boolean;
  ripple: boolean;
  spin: boolean;
  shine: boolean;
  ken: boolean;
}

export const DEFAULT_FX: FxSettings = {
  master: true,
  speed: 1.05,
  intensity: 1.1,
  reveal: "original",
  revealDuration: 850,
  revealDistance: 1.1,
  parallax: true,
  parallaxStrength: 1.25,
  scene3d: true,
  sceneStrength: 1,
  sceneTilt: true,
  sceneLeaves: true,
  sceneLayers: {},
  sceneExtra: [],
  petals: true,
  petalCount: 22,
  petalSpeed: 1.05,
  petalSize: 1.05,
  petalKinds: ["petal", "leaf", "heart"],
  edgeVines: true,
  flora: true,
  floraScale: 1.05,
  vines: true,
  garland: true,
  sprigs: true,
  stickers: true,
  twinkles: true,
  heartsRise: true,
  scrollBar: true,
  tapBurst: true,
  tapBurstCount: 9,
  paperGrain: true,
  grainOpacity: 0.4,
  sway: true,
  float: true,
  beat: true,
  ripple: true,
  spin: true,
  shine: true,
  ken: true,
};

export const FX_PRESETS: { id: string; label: string; desc: string; fx: FxSettings }[] = [
  { id: "adegan", label: "Adegan Hidup", desc: "Adegan ilustratif — elemen seolah hidup (bawaan baru)", fx: DEFAULT_FX },
  { id: "standar", label: "Standar", desc: "Tampilan asli undangan", fx: { ...DEFAULT_FX, speed: 1, intensity: 1, revealDuration: 900, revealDistance: 1, parallaxStrength: 1, petalCount: 16, petalSpeed: 1, petalSize: 1, tapBurstCount: 7, grainOpacity: 0.45, floraScale: 1 } },
  {
    id: "halus",
    label: "Halus",
    desc: "Gerak lembut, tidak ramai",
    fx: { ...DEFAULT_FX, speed: 0.75, intensity: 0.85, petalCount: 8, petalSpeed: 0.8, tapBurstCount: 5, grainOpacity: 0.3, parallaxStrength: 0.6, revealDistance: 0.6, revealDuration: 1100 },
  },
  {
    id: "meriah",
    label: "Meriah",
    desc: "Kelopak banyak & gerak cepat",
    fx: { ...DEFAULT_FX, speed: 1.3, intensity: 1.15, petalCount: 30, petalSpeed: 1.2, petalSize: 1.15, tapBurstCount: 12, parallaxStrength: 1.4, revealDistance: 1.3 },
  },
  {
    id: "minimal",
    label: "Minimal",
    desc: "Hemat baterai, fokus konten",
    fx: { ...DEFAULT_FX, petals: false, edgeVines: false, sprigs: false, twinkles: false, heartsRise: false, tapBurst: false, paperGrain: false, parallax: false, floraScale: 0.8, float: false, spin: false, ripple: false, reveal: "fade", revealDistance: 0.5 },
  },
  { id: "statis", label: "Statis", desc: "Semua animasi dimatikan", fx: { ...DEFAULT_FX, master: false } },
];

/* ───────── tema ───────── */
export interface ThemeSettings {
  terra: string;
  navy: string;
  sage: string;
  ink: string;
  paper: string;
  paper2: string;
  nude: string;
}

export const DEFAULT_THEME: ThemeSettings = {
  terra: "#c2513c",
  navy: "#2e3a63",
  sage: "#7d9b72",
  ink: "#241e2e",
  paper: "#fbf4e7",
  paper2: "#f2e7d2",
  nude: "#ebd5ae",
};

export interface FontSettings {
  hand: string;
  note: string;
  serif: string;
  sans: string;
}

export const DEFAULT_FONTS: FontSettings = {
  hand: "Dancing Script",
  note: "Patrick Hand",
  serif: "Cormorant Garamond",
  sans: "DM Sans",
};

/* ───────── teks yang bisa diedit ───────── */
export interface Texts {
  salam: string;
  intro: string;
  quote: string;
  quoteSource: string;
  closingKicker: string;
  closingTitle: string;
  closingText: string;
  rsvpDeadline: string;
  hashtag: string;
  coverNote: string;
  /** tulisan kecil paling bawah undangan */
  footerNote: string;
}

export const DEFAULT_TEXTS: Texts = {
  salam: "Assalamu’alaikum Warahmatullahi Wabarakatuh",
  intro:
    "Dengan penuh rasa syukur ke hadirat Tuhan Yang Maha Esa, kami bermaksud menyelenggarakan pernikahan putra-putri kami. Merupakan suatu kebahagiaan apabila Bapak, Ibu, Saudara, dan Saudari berkenan hadir untuk memberikan doa restu pada hari bahagia kami.",
  quote:
    "Dan di antara tanda-tanda kekuasaan-Nya diciptakan-Nya untukmu pasangan hidup dari jenismu sendiri, supaya kamu mendapat ketenangan hati dan dijadikan-Nya kasih sayang di antara kamu.",
  quoteSource: "QS. Ar-Rum · Ayat 21",
  closingKicker: "Wassalamu’alaikum Wr. Wb.",
  closingTitle: "Terima Kasih",
  closingText:
    "Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak, Ibu, Saudara, dan Saudari berkenan hadir untuk memberikan doa restu.",
  rsvpDeadline: "14 November 2026",
  hashtag: "#IwanIcaForever",
  coverNote: "Mohon maaf apabila ada kesalahan penulisan nama atau gelar.",
  footerNote: "dibuat dengan paksaan cpw ke de aldy yang nyogoknya teu tanggung tanggung jeung menta revisina teu eleum eleum, #savealdyfromcpw",
};

/** gambar benang bawaan untuk animasi tarik-menarik di kalender */
export const DEFAULT_CALENDAR_THREAD = "/images/decor/thread-tug.webp";
/** ilustrasi kalender bawaan (tanggal 16 dilingkari) — dipakai bila foto kalender kosong */
export const DEFAULT_CALENDAR_PHOTO = "/images/decor/calendar-16.webp";
/** pusat lingkaran merah pada ilustrasi kalender bawaan (% lebar, % tinggi) + lebar benang agar lingkarannya melingkupi angka 16 */
export const CALENDAR_PHOTO_CIRCLE = { x: "50.9%", y: "59.7%", w: "122%" } as const;

/* ───────── urutan section ───────── */
export const SECTION_IDS = ["salam", "mempelai", "acara", "cerita", "galeri", "dresscode", "voice", "rsvp", "stay", "ucapan", "hadiah"] as const;
export type SectionId = (typeof SECTION_IDS)[number];

export const SECTION_LABEL: Record<SectionId, string> = {
  salam: "Salam pembuka",
  mempelai: "Mempelai",
  acara: "Tanggal & acara",
  cerita: "Love Story",
  galeri: "Galeri foto",
  dresscode: "Dress code",
  voice: "Voice note",
  rsvp: "RSVP",
  stay: "Where to Stay",
  ucapan: "Ucapan & doa",
  hadiah: "Amplop digital",
};

/** Rapikan urutan dari data: id valid & unik dipertahankan, id yang hilang ditambahkan di akhir sesuai urutan bawaan. */
export function resolveOrder(raw: unknown): SectionId[] {
  const valid = new Set<string>(SECTION_IDS);
  const seen = new Set<string>();
  const out: SectionId[] = [];
  if (Array.isArray(raw)) {
    for (const v of raw) {
      if (typeof v === "string" && valid.has(v) && !seen.has(v)) {
        seen.add(v);
        out.push(v as SectionId);
      }
    }
  }
  for (const id of SECTION_IDS) if (!seen.has(id)) out.push(id);
  return out;
}

export interface Settings {
  /* toggle section */
  showGifts: boolean;
  showDressCode: boolean;
  showStory: boolean;
  showGallery: boolean;
  showRsvp: boolean;
  /** bagian "Ucapan & Doa" (terpisah dari RSVP) */
  showUcapan: boolean;
  /** section "Where to Stay" (setelah RSVP, sebelum Ucapan) */
  showStay: boolean;
  stayKicker: string;
  stayTitle: string;
  stayNote: string;
  stayItems: StayItem[];
  /** urutan section di halaman undangan (hero di atas & penutup di bawah selalu tetap) */
  sectionOrder: string[];
  /** pop-up saat tamu memilih "Maaf ya gabisa hadir" */
  declineTitle: string;
  declineText: string;
  /** gambar opsional pop-up (rasio mengikuti gambar) */
  declineImage: string;
  /** hasil edit langsung: teks & posisi elemen (lihat lib/layout.ts) */
  layout: LayoutMap;
  showVoiceNote: boolean;
  showSaveCalendar: boolean;
  showMapsEmbed: boolean;
  showAdminLink: boolean;

  /* visibilitas acara global (default semua tamu) */
  globalShowAkad: boolean;
  globalShowResepsi: boolean;

  /* amplop digital */
  gifts: GiftAccount[];
  kadoAddress: string;

  /** PIN baru (hanya dipakai saat mengganti PIN; server tidak pernah mengirim PIN ke browser) */
  adminPin: string;

  /* pratinjau link saat dibagikan (WhatsApp, Instagram, dll.) */
  ogImage: string;
  ogTitle: string;
  ogDescription: string;

  /* data pasangan */
  groomName: string;
  groomNick: string;
  groomParents: string;
  groomPhoto: string;
  /** foto asli yang tampil sementara saat foto mempelai ditekan/ditahan */
  groomPhotoReal: string;
  brideName: string;
  brideNick: string;
  brideParents: string;
  bridePhoto: string;
  bridePhotoReal: string;
  weddingDate: string;
  weddingDateLabel: string;
  /** waktu mulai resepsi — dipakai hitung mundur & kalender untuk tamu "Resepsi saja" */
  resepsiDate: string;
  venue: string;
  address: string;
  mapsUrl: string;
  mapsEmbed: string;
  akadTime: string;
  akadPlace: string;
  resepsiTime: string;
  resepsiPlace: string;
  resepsiNote: string;

  /* musik & voice note */
  musicEnabled: boolean;
  musicSrc: string;
  musicTitle: string;
  musicVolume: number;
  musicLoop: boolean;
  musicAutoplay: boolean;
  voiceNoteEnabled: boolean;
  voiceNoteSrc: string;
  voiceNoteTitle: string;
  voiceNoteHint: string;

  /* visual */
  heroCoverPhoto: string;
  galleryPhotos: string[];
  storyPhotos: string[];
  closingPhoto: string;
  calendarPhoto: string;
  /** animasi tarik-menarik benang di atas kalender */
  showCalendarThread: boolean;
  /** gambar benang (PNG/WebP bertransparan); kosong = bawaan */
  calendarThread: string;
  /** gambar peta lokasi (upload) */
  mapsPhoto: string;
  stories: StoryItem[];
  gallery: GalleryItem[];
  /** override gambar bawaan: meet, trip, proposal, picnic, bicycle, rings, flora, vine, garland, birds, birdsWishes, birdsClosing */
  assets: Record<string, string>;
  fx: FxSettings;
  theme: ThemeSettings;
  fonts: FontSettings;
  texts: Texts;

  /* dress code */
  dressKicker: string;
  dressTitle: string;
  dressAside: string;
  dressNote: string;
  /** gambar dress code; bila diisi menggantikan keterangan teks pria/wanita (wanita di atas, pria di bawah) */
  dressWomanPhoto: string;
  dressManPhoto: string;
  dressSwatches: Swatch[];
  dressMaleDos: string[];
  dressMaleDont: string;
  dressFemaleDos: string[];
  dressFemaleDont: string;

  /* template WhatsApp */
  waTemplate: string;

  /* versi konfigurasi (epoch ms) + metadata sync */
  updatedAt: number;
  lastSync?: string | null;
  lastPull?: string | null;
}

export const DEFAULT_GALLERY_ITEMS: GalleryItem[] = [
  { src: "art:picnic", caption: "Piknik sore di taman", kind: "polaroid", tilt: -2 },
  { src: "art:bicycle", caption: "Sepeda tua & balon", kind: "taped", tilt: 1.6 },
  { src: "art:rings", caption: "Cincin yang menunggu", kind: "mount", tilt: -1.2 },
  { src: "art:meet", caption: "Hujan & satu payung", kind: "ink", tilt: 2 },
  { src: "art:trip", caption: "Peta, termos & jalan panjang", kind: "clip", tilt: -1.8 },
  { src: "art:proposal", caption: "Malam di rooftop", kind: "corners", tilt: 1.2 },
];

const STORY_ART = ["meet", "picnic", "trip", "proposal", "closing"];
export const DEFAULT_STORY_ITEMS: StoryItem[] = DEFAULT_STORIES.map((s, i) => ({
  date: s.date,
  title: s.title,
  text: s.text,
  caption: s.caption,
  img: `art:${STORY_ART[i] ?? "meet"}`,
}));

export const DEFAULT_SETTINGS: Settings = {
  showGifts: true,
  showDressCode: true,
  showStory: true,
  showGallery: true,
  showRsvp: true,
  showUcapan: true,
  showStay: true,
  stayKicker: "Where to Stay",
  stayTitle: "Penginapan Terdekat",
  stayNote: "Rekomendasi tempat menginap untuk Anda yang datang dari luar kota.",
  stayItems: [],
  sectionOrder: [...SECTION_IDS],
  declineTitle: "Yah, sayang banget…",
  declineText: "Terima kasih sudah mengabari. Semoga lain waktu kita bisa bertemu ♥",
  declineImage: "",
  layout: {},
  showVoiceNote: false,
  showSaveCalendar: true,
  showMapsEmbed: false,
  showAdminLink: true,
  globalShowAkad: true,
  globalShowResepsi: true,

  gifts: [
    { bank: "BCA", number: "1234567890", holder: "Ica Lestari", kind: "Rekening Tabungan" },
    { bank: "Bank Mandiri", number: "1370009988776", holder: "Iwan Pratama", kind: "Rekening Tabungan" },
    { bank: "GoPay", number: "0812 3456 7890", holder: "Iwan Pratama", kind: "Dompet Digital" },
  ],
  kadoAddress: "Jl. Kenanga Raya No. 12, Kebayoran Baru, Jakarta Selatan",

  adminPin: "",
  ogImage: "",
  ogTitle: "",
  ogDescription: "",

  groomName: "Iwan Pratama S.Kom.",
  groomNick: "Iwan",
  groomParents: "Putra pertama dari Bapak H. Suryadi Wijaya & Ibu Hj. Marlina Sari",
  groomPhoto: "",
  groomPhotoReal: "",
  brideName: "Ica Lestari S.Pd.",
  brideNick: "Ica",
  brideParents: "Putri kedua dari Bapak H. Bambang Prasetyo & Ibu Hj. Ratna Kusuma",
  bridePhoto: "",
  bridePhotoReal: "",
  weddingDate: "2026-11-21T09:00:00+07:00",
  weddingDateLabel: "Sabtu, 21 November 2026",
  resepsiDate: "2026-11-21T11:00:00+07:00",
  venue: "The Tribrata Darmawangsa",
  address: "Jl. Darmawangsa III No. 2, Kebayoran Baru, Jakarta Selatan 12160",
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=The%20Tribrata%20Darmawangsa%20Jakarta",
  mapsEmbed: "",
  akadTime: "09.00 – 10.00 WIB",
  akadPlace: "Masjid Al-Ikhlas, Lantai 1",
  resepsiTime: "11.00 – 14.00 WIB",
  resepsiPlace: "Grand Ballroom, Lantai 3",
  resepsiNote: "Dress code: palet sage, nude & terakota.",

  musicEnabled: true,
  musicSrc: "",
  musicTitle: "Musik latar",
  musicVolume: 0.6,
  musicLoop: true,
  musicAutoplay: true,
  voiceNoteEnabled: false,
  voiceNoteSrc: "",
  voiceNoteTitle: "Pesan Suara untuk Anda",
  voiceNoteHint: "Salam hangat dari kami berdua",

  heroCoverPhoto: "",
  galleryPhotos: [],
  storyPhotos: [],
  closingPhoto: "",
  calendarPhoto: "",
  showCalendarThread: true,
  calendarThread: "",
  mapsPhoto: "",
  stories: DEFAULT_STORY_ITEMS,
  gallery: DEFAULT_GALLERY_ITEMS,
  assets: {},
  fx: DEFAULT_FX,
  theme: DEFAULT_THEME,
  fonts: DEFAULT_FONTS,
  texts: DEFAULT_TEXTS,

  dressKicker: "Dress Code Suggestions",
  dressTitle: "Palet Tamu",
  dressAside: "hangat, netral, senada",
  dressNote: "Kenakan salah satu warna di atas — atau campuran harmonis di antaranya.",
  dressWomanPhoto: "",
  dressManPhoto: "",
  dressSwatches: [
    { name: "Plum Pekat", hex: "#241E2E" },
    { name: "Daun Sage", hex: "#7D9B72" },
    { name: "Emas Hangat", hex: "#EBD5AE" },
    { name: "Terakota", hex: "#C2513C" },
  ],
  dressMaleDos: [
    "Jas atau blazer navy/boneka dengan kemeja nude atau sage",
    "Smart casual: kemeja lengan panjang tanpa dasi, celana bahan",
    "Sepatu kulit cokelat atau hitam, jam tangan sederhana",
    "Bisa ditambahkan sapu tangan terakota di saku jas",
  ],
  dressMaleDont: "Hindari kaos berlogo besar, sandal, dan celana jeans robek.",
  dressFemaleDos: [
    "Dress midi atau maxi bernuansa sage, nude, atau terakota",
    "Kebaya modern & kain senada sangat kami tunggu kehadirannya",
    "Kerudung atau selendang dengan warna turunan palet di atas",
    "Flat shoes atau heels rendah — acara berlangsung duduk",
  ],
  dressFemaleDont: "Mohon tidak mengenakan pakaian serba putih, karena mempelai wanita mengenakan putih.",

  waTemplate: DEFAULT_WA_TEMPLATE,
  updatedAt: 0,
  lastSync: null,
  lastPull: null,
};

/** Gabungkan data parsial dengan default (aman terhadap field hilang & data versi lama). */
export function mergeSettings(partial?: Partial<Settings> | null): Settings {
  const b = (partial ?? {}) as Partial<Settings>;
  const merged: Settings = {
    ...DEFAULT_SETTINGS,
    ...b,
    fx: { ...DEFAULT_FX, ...(b.fx ?? {}) },
    theme: { ...DEFAULT_THEME, ...(b.theme ?? {}) },
    fonts: { ...DEFAULT_FONTS, ...(b.fonts ?? {}) },
    texts: { ...DEFAULT_TEXTS, ...(b.texts ?? {}) },
    assets: { ...(b.assets ?? {}) },
  };
  // buang kunci lama yang tidak boleh ada di data publik
  const legacy = merged as unknown as Record<string, unknown>;
  delete legacy.supabaseUrl;
  delete legacy.supabaseBucket;
  delete legacy.supabaseAnonKey;
  if (!Array.isArray(merged.fx.petalKinds) || merged.fx.petalKinds.length === 0) merged.fx.petalKinds = DEFAULT_FX.petalKinds;
  if (!merged.fx.sceneLayers || typeof merged.fx.sceneLayers !== "object" || Array.isArray(merged.fx.sceneLayers)) merged.fx.sceneLayers = {};
  if (!Array.isArray(merged.fx.sceneExtra)) merged.fx.sceneExtra = [];
  merged.fx.sceneExtra = merged.fx.sceneExtra.slice(0, 40);
  merged.layout = sanitizeLayout(merged.layout);
  merged.sectionOrder = resolveOrder(merged.sectionOrder);
  merged.stayItems = Array.isArray(merged.stayItems) ? merged.stayItems.filter((i) => i && typeof i.image === "string").slice(0, 24) : [];

  // data versi lama: storyPhotos[] → stories[].img
  if (!Array.isArray(b.stories)) {
    merged.stories = DEFAULT_STORY_ITEMS.map((s, i) => ({ ...s, img: b.storyPhotos?.[i] || s.img }));
  }
  // data versi lama: galleryPhotos[] → gallery[]
  if (!Array.isArray(b.gallery)) {
    const legacy = (b.galleryPhotos ?? []).filter(Boolean);
    merged.gallery = legacy.length
      ? legacy.map((src, i) => ({ ...DEFAULT_GALLERY_ITEMS[i % DEFAULT_GALLERY_ITEMS.length], src }))
      : DEFAULT_GALLERY_ITEMS;
  }
  return merged;
}

/** Versi aman untuk dikirim ke browser / disimpan di bucket publik: tanpa PIN. */
export function publicSettings(s: Settings): Settings {
  return { ...s, adminPin: "" };
}
