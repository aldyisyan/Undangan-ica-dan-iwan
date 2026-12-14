/**
 * Lapisan data sisi klien — memanggil route handler /api/*.
 * Kredensial penyimpanan (Supabase / Postgres) hanya dibaca server; browser tidak pernah melihatnya.
 */
import type { Settings } from "./settings";
import type { Guest } from "./guest";
import type { ParallaxAsset } from "./parallax";
import type { Attendance, WishDTO } from "./types";

export interface WishInput {
  name: string;
  attendance: Attendance;
  guests: number;
  message: string;
  /** id/kode tamu dari link undangan — menandai "sudah RSVP" di database */
  gid?: string;
}
export interface Health {
  ok: boolean;
  hint: string;
  driver: "supabase" | "postgres" | "none";
}
export interface NewGuest {
  name: string;
  phone: string;
  showAkad: boolean;
  showResepsi: boolean;
}

export interface Api {
  limits: { image: number; audio: number };
  login(pin: string): Promise<void>;
  getSettings(): Promise<Settings | null>;
  putSettings(s: Settings, pin: string): Promise<Settings>;
  getWishes(): Promise<WishDTO[]>;
  postWish(w: WishInput): Promise<WishDTO>;
  deleteWish(id: number, pin: string): Promise<void>;
  getGuests(pin: string): Promise<Guest[]>;
  addGuest(pin: string, g: NewGuest): Promise<Guest>;
  patchGuest(pin: string, id: string, patch: Partial<Guest>): Promise<void>;
  deleteGuest(pin: string, id: string): Promise<void>;
  getParallaxAssets(): Promise<ParallaxAsset[]>;
  putParallaxAssets(pin: string, assets: ParallaxAsset[]): Promise<ParallaxAsset[]>;
  upload(pin: string, blob: Blob, slot: string, opts?: { bucket?: string; folder?: string }): Promise<string>;
  health(): Promise<Health>;
}

const EXT: Record<string, string> = {
  "image/jpeg": "jpg", "image/jpg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif",
  "audio/mpeg": "mp3", "audio/mp3": "mp3", "audio/mp4": "m4a", "audio/x-m4a": "m4a", "audio/aac": "aac",
  "audio/ogg": "ogg", "audio/wav": "wav", "audio/x-wav": "wav", "audio/webm": "webm",
};
export const baseType = (type: string) => type.split(";")[0].trim().toLowerCase();
export const extFor = (type: string) => EXT[baseType(type)] ?? "bin";

/** Batas body fungsi serverless Vercel ≈ 4,5 MB. */
const SERVER_LIMIT = 4 * 1024 * 1024;
/** File audio lebih besar dikirim langsung ke Supabase dari browser. */
const AUDIO_LIMIT = 20 * 1024 * 1024;

async function parse<T>(res: Response): Promise<T> {
  const d = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(d.error || `Permintaan gagal (${res.status}).`);
  return d;
}
const hdr = (pin: string) => ({ "content-type": "application/json", "x-admin-pin": pin });

export const nextApi: Api = {
  limits: { image: SERVER_LIMIT, audio: AUDIO_LIMIT },
  async login(pin) {
    await parse(await fetch("/api/auth", { method: "POST", headers: hdr(pin) }));
  },
  async getSettings() {
    const d = await parse<{ settings?: Settings }>(await fetch("/api/settings", { cache: "no-store" }));
    return d.settings ?? null;
  },
  async putSettings(s, pin) {
    const d = await parse<{ settings: Settings }>(await fetch("/api/settings", { method: "PUT", headers: hdr(pin), body: JSON.stringify(s) }));
    return d.settings;
  },
  async getWishes() {
    const d = await parse<{ wishes?: WishDTO[] }>(await fetch("/api/wishes", { cache: "no-store" }));
    return d.wishes ?? [];
  },
  async postWish(w) {
    const d = await parse<{ wish: WishDTO }>(await fetch("/api/wishes", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(w) }));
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
  async getParallaxAssets() {
    const d = await parse<{ assets?: ParallaxAsset[] }>(await fetch("/api/parallax", { cache: "no-store" }));
    return d.assets ?? [];
  },
  async putParallaxAssets(pin, assets) {
    const d = await parse<{ assets: ParallaxAsset[] }>(
      await fetch("/api/parallax", {
        method: "PUT",
        headers: hdr(pin),
        body: JSON.stringify({ assets }),
      }),
    );
    return d.assets;
  },
  async upload(pin, blob, slot, opts) {
    const type = baseType(blob.type || "application/octet-stream");
    const folder = opts?.folder?.trim() || "";
    const bucketQuery = opts?.bucket ? `&bucket=${encodeURIComponent(opts.bucket)}` : "";
    const folderQuery = folder ? `&folder=${encodeURIComponent(folder)}` : "";

    if (blob.size > SERVER_LIMIT) {
      // terlalu besar untuk fungsi serverless → langsung ke Supabase Storage
      const info = await parse<{ direct: { url: string; key: string; bucket: string } | null }>(
        await fetch(`/api/upload?bucket=${encodeURIComponent(opts?.bucket ?? "")}${folderQuery}`, { headers: hdr(pin), cache: "no-store" }),
      );
      const d = info.direct;
      if (!d) throw new Error("Ukuran file maksimal 4 MB pada penyimpanan ini. Kompres file lalu coba lagi.");
      const safe = slot.replace(/[^a-z0-9_-]/gi, "").slice(0, 40) || "misc";
      const prefix = folder || "media";
      const path = `${prefix}/${safe}-${Date.now()}.${extFor(type)}`;
      const res = await fetch(`${d.url}/storage/v1/object/${d.bucket}/${path}`, {
        method: "POST",
        headers: {
          apikey: d.key,
          authorization: `Bearer ${d.key}`,
          "content-type": type,
          "x-upsert": "true",
          "cache-control": "public, max-age=31536000, immutable",
        },
        body: blob,
      });
      if (!res.ok) throw new Error(`Upload ke Supabase gagal (${res.status}). Pastikan policy INSERT untuk anon sudah dibuat.`);
      return `${d.url}/storage/v1/object/public/${d.bucket}/${path}`;
    }

    const d = await parse<{ url?: string }>(
      await fetch(`/api/upload?slot=${encodeURIComponent(slot)}${bucketQuery}${folderQuery}`, {
        method: "POST",
        headers: { "content-type": type, "x-admin-pin": pin },
        body: blob,
      }),
    );
    if (!d.url) throw new Error("Upload gagal.");
    return d.url;
  },
  async health() {
    const d = await parse<Health>(await fetch("/api/health", { cache: "no-store" }));
    return d;
  },
};

export function getApi(): Api {
  return nextApi;
}

export const adminHref = () => "/admin";
export const homeHref = () => "/";
