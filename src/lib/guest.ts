export interface Guest {
  id: string;
  name: string;
  phone: string;
  showAkad: boolean;
  showResepsi: boolean;
  /** true bila admin meng-override acara untuk tamu ini (bukan ikut global) */
  overridden?: boolean;
  sentAt?: string | null;
  createdAt?: string;
}

/** Pesan WA bawaan — sama dengan repo GitHub. */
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

export function renderWaMessage(
  template: string,
  vars: { nama: string; link: string; mempelai: string; tanggal: string; lokasi: string },
): string {
  return template
    .replace(/\{nama\}/g, vars.nama)
    .replace(/\{mempelai\}/g, vars.mempelai)
    .replace(/\{tanggal\}/g, vars.tanggal)
    .replace(/\{lokasi\}/g, vars.lokasi)
    .replace(/\{link\}/g, vars.link);
}

/** Link tamu: ?gid=<id>&to=<nama>&ea=1&er=1 */
export function buildInviteLink(guest: Guest): string {
  const base = typeof window !== "undefined" ? `${window.location.origin}${window.location.pathname}` : "";
  const params = new URLSearchParams();
  if (guest.id) params.set("gid", guest.id);
  if (guest.name.trim()) params.set("to", guest.name.trim());
  params.set("ea", guest.showAkad ? "1" : "0");
  params.set("er", guest.showResepsi ? "1" : "0");
  const q = params.toString();
  return q ? `${base}?${q}` : base;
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

export function hasResponded(guestName: string, wishes: { name: string }[]): boolean {
  const g = normalizeName(guestName);
  if (!g) return false;
  const gt = nameTokens(guestName);
  return wishes.some((w) => {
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
