/**
 * Lapisan data.
 *  - nextApi    : mode Next.js/Vercel → memanggil /api/* (server membaca env Supabase).
 *  - browserApi : mode Vite/statis    → langsung ke Supabase dari browser, atau
 *                                       localStorage + IndexedDB bila Supabase belum diisi.
 * Komponen hanya memakai getApi(), sehingga kode yang sama jalan di dua mode.
 */
import { mergeSettings, type Settings } from "./settings";
import { normalizeWaPhone, type Guest } from "./guest";
import type { Attendance, WishDTO } from "./types";
import { getSupabase, setSupabaseOverride, storageRead, storageUpload, storageWrite, storageWriteText } from "./supabase";
import { getRuntimeSupabase } from "./runtime";
import { preloadLocalMedia, putLocalMedia } from "./local-media";

export const DEFAULT_PIN = "140626";

export interface WishInput {
  name: string;
  attendance: Attendance;
  guests: number;
  message: string;
}
export interface Health {
  ok: boolean;
  hint: string;
  mode: "supabase" | "lokal";
}
export interface NewGuest {
  name: string;
  phone: string;
  showAkad: boolean;
  showResepsi: boolean;
}

export interface Api {
  mode: "next" | "browser";
  limits: { image: number; audio: number };
  getSettings(): Promise<Settings | null>;
  putSettings(s: Settings, pin: string): Promise<Settings>;
  getWishes(): Promise<WishDTO[]>;
  postWish(w: WishInput): Promise<WishDTO>;
  deleteWish(id: number, pin: string): Promise<void>;
  getGuests(pin: string): Promise<Guest[]>;
  addGuest(pin: string, g: NewGuest): Promise<Guest>;
  patchGuest(pin: string, id: string, patch: Partial<Guest>): Promise<void>;
  deleteGuest(pin: string, id: string): Promise<void>;
  upload(pin: string, blob: Blob, slot: string): Promise<string>;
  health(): Promise<Health>;
}

const EXT: Record<string, string> = {
  "image/jpeg": "jpg", "image/jpg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif",
  "audio/mpeg": "mp3", "audio/mp3": "mp3", "audio/mp4": "m4a", "audio/x-m4a": "m4a", "audio/aac": "aac",
  "audio/ogg": "ogg", "audio/wav": "wav", "audio/x-wav": "wav", "audio/webm": "webm",
};
export const extFor = (type: string) => EXT[type.split(";")[0].trim().toLowerCase()] ?? "bin";
export const baseType = (type: string) => type.split(";")[0].trim().toLowerCase();

/* ───────────────────────── Next.js (/api) ───────────────────────── */

async function parse<T>(res: Response): Promise<T> {
  const d = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(d.error || `Permintaan gagal (${res.status}).`);
  return d;
}
const hdr = (pin: string) => ({ "content-type": "application/json", "x-admin-pin": pin });

export const nextApi: Api = {
  mode: "next",
  limits: { image: 4 * 1024 * 1024, audio: 4 * 1024 * 1024 },
  async getSettings() {
    const d = await parse<{ settings?: Settings }>(await fetch("/api/settings", { cache: "no-store" }));
    return d.settings ?? null;
  },
  async putSettings(s, pin) {
    const d = await parse<{ settings: Settings }>(
      await fetch("/api/settings", { method: "PUT", headers: hdr(pin), body: JSON.stringify(s) }),
    );
    return d.settings;
  },
  async getWishes() {
    const d = await parse<{ wishes?: WishDTO[] }>(await fetch("/api/wishes", { cache: "no-store" }));
    return d.wishes ?? [];
  },
  async postWish(w) {
    const d = await parse<{ wish: WishDTO }>(
      await fetch("/api/wishes", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(w) }),
    );
    return d.wish;
  },
  async deleteWish(id, pin) {
    await parse(await fetch(`/api/wishes?id=${id}`, { method: "DELETE", headers: hdr(pin) }));
  },
  async getGuests(pin) {
    const d = await parse<{ guests?: Guest[] }>(await fetch("/api/guests", { headers: hdr(pin), cache: "no-store" }));
    return d.guests ?? [];
  },
  async addGuest(pin, g) {
    const d = await parse<{ guest: Guest }>(await fetch("/api/guests", { method: "POST", headers: hdr(pin), body: JSON.stringify(g) }));
    return d.guest;
  },
  async patchGuest(pin, id, patch) {
    await parse(await fetch("/api/guests", { method: "PATCH", headers: hdr(pin), body: JSON.stringify({ id, ...patch }) }));
  },
  async deleteGuest(pin, id) {
    await parse(await fetch(`/api/guests?id=${encodeURIComponent(id)}`, { method: "DELETE", headers: hdr(pin) }));
  },
  async upload(pin, blob, slot) {
    const type = baseType(blob.type || "application/octet-stream");
    const d = await parse<{ url?: string }>(
      await fetch(`/api/upload?slot=${encodeURIComponent(slot)}`, { method: "POST", headers: { "content-type": type, "x-admin-pin": pin }, body: blob }),
    );
    if (!d.url) throw new Error("Upload gagal.");
    return d.url;
  },
  async health() {
    const d = await parse<{ ok: boolean; hint: string }>(await fetch("/api/health", { cache: "no-store" }));
    return { ok: d.ok, hint: d.hint, mode: "supabase" };
  },
};

/* ───────────────────── Mode browser (Supabase langsung / lokal) ───────────────────── */

const LS = { settings: "ii:settings", wishes: "ii:wishes", guests: "ii:guests" };
const P = { settings: "site/settings.json", wishes: "site/wishes.json", guests: "site/guests.json" };

function lsGet<T>(k: string): T | null {
  try {
    const raw = localStorage.getItem(k);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}
function lsSet(k: string, v: unknown) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    throw new Error("Penyimpanan lokal tidak tersedia atau penuh — hubungkan Supabase di tab Koneksi.");
  }
}
function remote() {
  setSupabaseOverride(getRuntimeSupabase());
  const sb = getSupabase();
  return sb.ok ? sb : null;
}
const uid = () => {
  try {
    return crypto.randomUUID();
  } catch {
    return `g-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  }
};

async function readList<T>(path: string, lsKey: string): Promise<T[]> {
  if (remote()) {
    const d = await storageRead<T[]>(path);
    if (d) return d;
  }
  return lsGet<T[]>(lsKey) ?? [];
}
async function writeList<T>(path: string, lsKey: string, list: T[]) {
  if (remote()) {
    const r = await storageWrite(path, list);
    if (!r.ok) throw new Error(r.error || "Gagal menyimpan ke Supabase.");
    return;
  }
  lsSet(lsKey, list);
}

export const browserApi: Api = {
  mode: "browser",
  limits: { image: 8 * 1024 * 1024, audio: 15 * 1024 * 1024 },
  async getSettings() {
    await preloadLocalMedia();
    if (remote()) {
      const d = await storageRead<Partial<Settings>>(P.settings);
      if (d) return mergeSettings(d);
    }
    const local = lsGet<Partial<Settings>>(LS.settings);
    return local ? mergeSettings(local) : null;
  },
  async putSettings(s) {
    const merged = mergeSettings({ ...s, updatedAt: Date.now() });
    if (remote()) {
      const r = await storageWrite(P.settings, merged);
      if (!r.ok) throw new Error(r.error || "Gagal menyimpan ke Supabase.");
    }
    lsSet(LS.settings, merged);
    return merged;
  },
  getWishes: () => readList<WishDTO>(P.wishes, LS.wishes),
  async postWish(w) {
    const name = w.name.trim().slice(0, 80);
    if (!name) throw new Error("Nama wajib diisi.");
    const wish: WishDTO = {
      id: Date.now(),
      name,
      attendance: w.attendance,
      guests: w.attendance === "tidak" ? 0 : Math.min(10, Math.max(1, Math.round(w.guests || 1))),
      message: w.message.trim().slice(0, 500),
      createdAt: new Date().toISOString(),
    };
    const list = await readList<WishDTO>(P.wishes, LS.wishes);
    await writeList(P.wishes, LS.wishes, [wish, ...list]);
    return wish;
  },
  async deleteWish(id) {
    const list = await readList<WishDTO>(P.wishes, LS.wishes);
    await writeList(P.wishes, LS.wishes, list.filter((w) => w.id !== id));
  },
  getGuests: () => readList<Guest>(P.guests, LS.guests),
  async addGuest(_pin, g) {
    const name = g.name.trim().slice(0, 120);
    if (!name) throw new Error("Nama wajib diisi.");
    const phone = normalizeWaPhone(g.phone);
    const list = await readList<Guest>(P.guests, LS.guests);
    const dup = list.find((x) => x.name.toLowerCase() === name.toLowerCase());
    if (dup) {
      const next = { ...dup, phone: phone || dup.phone, showAkad: g.showAkad, showResepsi: g.showResepsi };
      await writeList(P.guests, LS.guests, list.map((x) => (x.id === dup.id ? next : x)));
      return next;
    }
    const guest: Guest = { id: uid(), name, phone, showAkad: g.showAkad, showResepsi: g.showResepsi, createdAt: new Date().toISOString() };
    await writeList(P.guests, LS.guests, [guest, ...list]);
    return guest;
  },
  async patchGuest(_pin, id, patch) {
    const list = await readList<Guest>(P.guests, LS.guests);
    const clean: Partial<Guest> = { ...patch };
    if (clean.phone !== undefined) clean.phone = normalizeWaPhone(clean.phone);
    await writeList(P.guests, LS.guests, list.map((x) => (x.id === id ? { ...x, ...clean } : x)));
  },
  async deleteGuest(_pin, id) {
    const list = await readList<Guest>(P.guests, LS.guests);
    await writeList(P.guests, LS.guests, list.filter((x) => x.id !== id));
  },
  async upload(_pin, blob, slot) {
    const type = baseType(blob.type || "application/octet-stream");
    const name = `${slot}-${Date.now()}`;
    if (remote()) {
      const r = await storageUpload(`media/${name}.${extFor(type)}`, blob, type);
      if (!r.ok || !r.url) throw new Error(r.error || "Upload ke Supabase gagal.");
      return r.url;
    }
    await putLocalMedia(name, blob);
    return `idb:${name}`;
  },
  async health() {
    const sb = remote();
    if (!sb) {
      return {
        ok: false,
        mode: "lokal",
        hint: "Mode lokal: data & file tersimpan di browser ini saja. Isi kredensial Supabase agar tamu di perangkat lain bisa melihat undangan.",
      };
    }
    const w = await storageWriteText("site/ping.txt", "ok");
    if (!w.ok) {
      return { ok: false, mode: "supabase", hint: `Gagal menulis ke bucket '${sb.bucket}' (${w.status ?? "?"}). Pastikan bucket Public dan 4 policy RLS sudah dibuat.` };
    }
    return { ok: true, mode: "supabase", hint: `Supabase terhubung — bucket '${sb.bucket}' siap dipakai.` };
  },
};

/* ───────────────────────── registry ───────────────────────── */

let current: Api = nextApi;
export function registerApi(a: Api) {
  current = a;
}
export function getApi(): Api {
  return current;
}

/** Link internal — hash router di mode browser, path biasa di Next.js. */
export const adminHref = () => (current.mode === "browser" ? "#/admin" : "/admin");
export const homeHref = () => (current.mode === "browser" ? "#/" : "/");
