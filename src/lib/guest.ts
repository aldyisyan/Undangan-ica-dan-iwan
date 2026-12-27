import { MAX_GUESTS, clampGroupSize } from "./types";

export interface Guest {
  id: string;
  /** kode pendek untuk link undangan (?g=xxxx) — dihasilkan server */
  code?: string | null;
  name: string;
  phone: string;
  showAkad: boolean;
  showResepsi: boolean;
  /** waktu tamu mengirim RSVP lewat link undangan */
  respondedAt?: string | null;
  /** true bila admin meng-override acara untuk tamu ini (bukan ikut global) */
  overridden?: boolean;
  /** undangan grup: jumlah orang yang boleh hadir ditentukan pengantin (maxGuests). Bukan grup = maks. 2 orang. */
  group?: boolean;
  maxGuests?: number;
  sentAt?: string | null;
  createdAt?: string;
}

/** Kapasitas satu undangan: grup → angka dari pengantin, selain itu → MAX_GUESTS (2). */
export function guestCapacity(g?: Pick<Guest, "group" | "maxGuests"> | null): number {
  return g?.group ? clampGroupSize(g.maxGuests) : MAX_GUESTS;
}

/* ───────── mode undangan: Akad + Resepsi  /  Resepsi saja ───────── */

export type InviteMode = "both" | "resepsi" | "akad";

export const MODE_LABEL: Record<InviteMode, string> = {
  both: "Akad + Resepsi",
  resepsi: "Resepsi saja",
  akad: "Akad saja",
};

export const MODE_TITLE: Record<InviteMode, string> = {
  both: "Akad Nikah & Resepsi",
  resepsi: "Resepsi",
  akad: "Akad Nikah",
};

export function guestMode(g: Pick<Guest, "showAkad" | "showResepsi">): InviteMode {
  if (g.showAkad && g.showResepsi) return "both";
  if (g.showResepsi) return "resepsi";
  if (g.showAkad) return "akad";
  return "both";
}

export function modeFlags(m: InviteMode): { showAkad: boolean; showResepsi: boolean } {
  return { showAkad: m !== "resepsi", showResepsi: m !== "akad" };
}

export interface ScheduleSource {
  akadTime: string;
  akadPlace: string;
  resepsiTime: string;
  resepsiPlace: string;
}

/** Baris jadwal untuk pesan WhatsApp sesuai mode undangan. */
export function buildSchedule(s: ScheduleSource, mode: InviteMode): string {
  const rows: string[] = [];
  if (mode !== "resepsi") rows.push(`Akad Nikah: ${s.akadTime}`);
  if (mode !== "akad") rows.push(`Resepsi: ${s.resepsiTime}`);
  return rows.join("\n");
}

/* ───────── pesan WhatsApp ───────── */

export const DEFAULT_WA_TEMPLATE = `Kepada Yth. {nama}
di tempat

Assalamu'alaikum Warahmatullahi Wabarakatuh

Tanpa mengurangi rasa hormat, kami mengundang Bapak/Ibu/Saudara/i untuk hadir dan memberikan doa restu pada acara pernikahan kami:

{mempelai}
{tanggal}
{jadwal}
{lokasi}

Undangan digital khusus untuk Anda dapat dibuka melalui tautan berikut:
{link}

Merupakan kehormatan bagi kami apabila Anda berkenan hadir.

Wassalamu'alaikum Warahmatullahi Wabarakatuh`;

export function normalizeWaPhone(raw: string): string {
  let digits = raw.replace(/[^\d]/g, "");
  if (digits.startsWith("620")) digits = "62" + digits.slice(3);
  else if (digits.startsWith("0")) digits = "62" + digits.slice(1);
  else if (digits.startsWith("8")) digits = "62" + digits;
  return digits;
}

export function buildWaUrl(phone: string, message: string): string {
  const p = normalizeWaPhone(phone);
  const text = encodeURIComponent(message);
  return p ? `https://wa.me/${p}?text=${text}` : `https://wa.me/?text=${text}`;
}

const fill = (t: string, key: string, v: string) => t.split(key).join(v);

export function renderWaMessage(
  template: string,
  vars: { nama: string; link: string; mempelai: string; tanggal: string; lokasi: string; acara?: string; jadwal?: string; kapasitas?: string },
): string {
  let t = template;
  // undangan grup: kalimat kapasitas otomatis ikut bila template belum memuat {kapasitas}
  if (vars.kapasitas && !t.includes("{kapasitas}")) t = fill(t, "{lokasi}", "{lokasi}\n\n{kapasitas}");
  // template lama (tanpa {jadwal}/{acara}) tetap ikut mode undangan
  if (!/\{(jadwal|acara)\}/.test(t)) t = fill(t, "{tanggal}", "{tanggal}\n{jadwal}");
  t = fill(t, "{nama}", vars.nama);
  t = fill(t, "{mempelai}", vars.mempelai);
  t = fill(t, "{tanggal}", vars.tanggal);
  t = fill(t, "{acara}", vars.acara ?? "");
  t = fill(t, "{jadwal}", vars.jadwal ?? "");
  t = fill(t, "{lokasi}", vars.lokasi);
  t = fill(t, "{kapasitas}", vars.kapasitas ?? "");
  t = fill(t, "{link}", vars.link);
  return t.replace(/\n{3,}/g, "\n\n");
}

/**
 * Query link undangan tamu.
 *  - Pendek : ?g=<kode>  (nama, jenis acara, dan RSVP ditarik server dari database)
 *  - Lama   : ?gid=<id>&to=<nama>&ea=1&er=1 (ea = akad, er = resepsi) — tetap didukung
 */
export function inviteQuery(guest: Pick<Guest, "id" | "code" | "name" | "showAkad" | "showResepsi">): string {
  if (guest.code) return `?g=${guest.code}`;
  const params = new URLSearchParams();
  if (guest.id) params.set("gid", guest.id);
  if (guest.name.trim()) params.set("to", guest.name.trim());
  params.set("ea", guest.showAkad ? "1" : "0");
  params.set("er", guest.showResepsi ? "1" : "0");
  return `?${params.toString()}`;
}

/** Link lengkap — selalu menunjuk ke halaman undangan (bukan /admin walau tombol diklik dari admin). */
export function buildInviteLink(guest: Pick<Guest, "id" | "code" | "name" | "showAkad" | "showResepsi">): string {
  const base = typeof window !== "undefined" ? window.location.origin : "";
  return `${base}/${inviteQuery(guest)}`;
}

/** Link umum per jenis undangan (tanpa nama tamu) — dipakai untuk barcode tiap jenis. */
export function buildModeLink(mode: InviteMode, origin?: string): string {
  const base = origin ?? (typeof window !== "undefined" ? window.location.origin : "");
  const f = modeFlags(mode);
  return `${base}/?ea=${f.showAkad ? 1 : 0}&er=${f.showResepsi ? 1 : 0}`;
}

/** Pencocokan nama longgar — supaya "Bapak Hendra (Kantor)" dianggap sudah respons bila "Hendra" mengirim. */
const HONORIFIC = new Set([
  "bpk", "bapak", "ibu", "pak", "bu", "dr", "drs", "prof", "sh", "sm", "mh",
  "saudara", "saudari", "mr", "mrs", "ms", "miss", "and", "dan", "the", "an",
]);

function normalizeName(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function nameTokens(s: string): string[] {
  return normalizeName(s).split(" ").filter((t) => t.length > 1 && !HONORIFIC.has(t));
}

export function hasResponded(guestName: string, wishes: { name: string; kind?: string }[]): boolean {
  const g = normalizeName(guestName);
  if (!g) return false;
  const gt = nameTokens(guestName);
  return wishes.some((w) => {
    if (w.kind === "ucapan") return false; // ucapan saja bukan konfirmasi kehadiran
    const wn = normalizeName(w.name);
    if (!wn) return false;
    if (wn === g) return true;
    if (wn.includes(g) || g.includes(wn)) return true;
    if (gt.length && gt.every((t) => wn.includes(t))) return true;
    const wt = nameTokens(w.name);
    if (wt.length && wt.every((t) => g.includes(t))) return true;
    return false;
  });
}
