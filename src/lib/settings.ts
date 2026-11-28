/**
 * Skema konfigurasi admin.
 * Disalin dari `AdminConfig` di repo GitHub: aldyisyan/Undangan-ica-dan-iwan
 * supaya field-nya bisa dipertukarkan langsung dengan settings.json milik repo itu.
 */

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

export interface Settings {
  /* toggle section */
  showGifts: boolean;
  showDressCode: boolean;
  showStory: boolean;
  showGallery: boolean;
  showRsvp: boolean;
  showVoiceNote: boolean;
  showSaveCalendar: boolean;
  showMapsEmbed: boolean;

  /* visibilitas acara global (default semua tamu) */
  globalShowAkad: boolean;
  globalShowResepsi: boolean;

  /* amplop digital */
  gifts: GiftAccount[];
  kadoAddress: string;

  /* kredensial Supabase (bisa juga dari env SUPABASE_URL / SUPABASE_ANON_KEY / SUPABASE_BUCKET) */
  supabaseUrl: string;
  supabaseBucket: string;
  supabaseAnonKey: string;

  /* admin PIN */
  adminPin: string;

  /* data pasangan */
  groomName: string;
  groomNick: string;
  groomParents: string;
  groomPhoto: string;
  brideName: string;
  brideNick: string;
  brideParents: string;
  bridePhoto: string;
  weddingDate: string;
  weddingDateLabel: string;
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
  musicSrc: string;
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
  mapsPhoto: string;

  /* dress code */
  dressKicker: string;
  dressTitle: string;
  dressAside: string;
  dressNote: string;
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

export const DEFAULT_WA_TEMPLATE = `Kepada Yth. {nama}
di tempat

Assalamu'alaikum Warahmatullahi Wabarakatuh

Tanpa mengurangi rasa hormat, kami mengundang Bapak/Ibu/Saudara/i untuk hadir dan memberikan doa restu pada acara pernikahan kami:

{mempelai}
{tanggal}
{lokasi}

Undangan digital khusus untuk Anda dapat dibuka melalui tautan berikut:
{link}

Merupakan kehormatan bagi kami apabila Anda berkenan hadir.

Wassalamu'alaikum Warahmatullahi Wabarakatuh`;

export const WA_PLACEHOLDERS = ["{nama}", "{mempelai}", "{tanggal}", "{lokasi}", "{link}"];

export const DEFAULT_SETTINGS: Settings = {
  showGifts: true,
  showDressCode: true,
  showStory: true,
  showGallery: true,
  showRsvp: true,
  showVoiceNote: false,
  showSaveCalendar: true,
  showMapsEmbed: false,
  globalShowAkad: true,
  globalShowResepsi: true,

  gifts: [
    { bank: "BCA", number: "1234567890", holder: "Ica Lestari", kind: "Rekening Tabungan" },
    { bank: "Bank Mandiri", number: "1370009988776", holder: "Iwan Pratama", kind: "Rekening Tabungan" },
    { bank: "GoPay", number: "0812 3456 7890", holder: "Iwan Pratama", kind: "Dompet Digital" },
  ],
  kadoAddress: "Jl. Kenanga Raya No. 12, Kebayoran Baru, Jakarta Selatan",

  supabaseUrl: "",
  supabaseBucket: "invite",
  supabaseAnonKey: "",
  adminPin: "140626",

  groomName: "Iwan Pratama S.Kom.",
  groomNick: "Iwan",
  groomParents: "Putra pertama dari Bapak H. Suryadi Wijaya & Ibu Hj. Marlina Sari",
  groomPhoto: "",
  brideName: "Ica Lestari S.Pd.",
  brideNick: "Ica",
  brideParents: "Putri kedua dari Bapak H. Bambang Prasetyo & Ibu Hj. Ratna Kusuma",
  bridePhoto: "",
  weddingDate: "2026-11-21T09:00:00+07:00",
  weddingDateLabel: "Sabtu, 21 November 2026",
  venue: "The Tribrata Darmawangsa",
  address: "Jl. Darmawangsa III No. 2, Kebayoran Baru, Jakarta Selatan 12160",
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=The%20Tribrata%20Darmawangsa%20Jakarta",
  mapsEmbed: "",
  akadTime: "09.00 – 10.00 WIB",
  akadPlace: "Masjid Al-Ikhlas, Lantai 1",
  resepsiTime: "11.00 – 14.00 WIB",
  resepsiPlace: "Grand Ballroom, Lantai 3",
  resepsiNote: "Dress code: palet sage, nude & terakota.",

  musicSrc: "",
  voiceNoteEnabled: false,
  voiceNoteSrc: "",
  voiceNoteTitle: "Pesan Suara untuk Anda",
  voiceNoteHint: "Salam hangat dari kami berdua",

  heroCoverPhoto: "",
  galleryPhotos: [],
  storyPhotos: [],
  closingPhoto: "",
  calendarPhoto: "",
  mapsPhoto: "",

  dressKicker: "Dress Code Suggestions",
  dressTitle: "Palet Tamu",
  dressAside: "hangat, netral, senada",
  dressNote: "Kenakan salah satu warna di atas — atau campuran harmonis di antaranya.",
  dressSwatches: [
    { name: "Hitam Pekat", hex: "#1E1B18" },
    { name: "Sage Olive", hex: "#7D8471" },
    { name: "Nude Beige", hex: "#E7D3BE" },
    { name: "Terakota", hex: "#B5533C" },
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
  dressFemaleDont:
    "Mohon tidak mengenakan pakaian serba putih, karena mempelai wanita mengenakan putih.",

  waTemplate: DEFAULT_WA_TEMPLATE,
  updatedAt: 0,
  lastSync: null,
  lastPull: null,
};

/** Gabungkan data parsial dengan default (aman terhadap field hilang). */
export function mergeSettings(partial?: Partial<Settings> | null): Settings {
  return { ...DEFAULT_SETTINGS, ...(partial ?? {}) };
}
