/**
 * Supabase Storage — satu-satunya tempat penyimpanan data.
 * Tidak ada PostgreSQL, tidak ada Drizzle, tidak ada DATABASE_URL.
 *
 * Data disimpan sebagai file JSON & gambar di bucket Supabase:
 *   site/settings.json  → konfigurasi admin
 *   site/wishes.json    → ucapan & RSVP
 *   site/guests.json    → daftar tamu
 *   media/<nama>        → gambar upload admin
 *   site/ping.txt       → tes koneksi
 *
 * Env: NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_ANON_KEY
 */

/** Mode browser (Vite/statis): kredensial disuntik dari runtime.ts, bukan dari env server. */
let override: { url: string; key: string; bucket: string } | null = null;
export function setSupabaseOverride(o: { url: string; key: string; bucket: string } | null) {
  override = o;
}

export function getSupabase() {
  const env: Record<string, string | undefined> = typeof process !== "undefined" && process.env ? process.env : {};
  const url = (override?.url ?? env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim().replace(/\/$/, "");
  const key = (override?.key ?? env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "").trim();
  const bucket = (override?.bucket ?? env.NEXT_PUBLIC_SUPABASE_BUCKET ?? "invite").trim() || "invite";
  const ok = !!url && !!key && url.includes("supabase.co");
  return { url, key, bucket, ok };
}

/** URL publik untuk membaca file (tanpa auth). */
export function publicUrl(path: string): string {
  const { url, bucket } = getSupabase();
  return `${url}/storage/v1/object/public/${bucket}/${path}`;
}

/** Baca file JSON dari bucket (publik, tanpa auth). */
export async function storageRead<T>(path: string): Promise<T | null> {
  const { url, bucket, ok } = getSupabase();
  if (!ok) return null;
  try {
    const res = await fetch(
      `${url}/storage/v1/object/public/${bucket}/${path}?t=${Date.now()}`,
      { cache: "no-store" },
    );
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

/** Tulis file JSON ke bucket (butuh anon key). */
export async function storageWrite(path: string, data: unknown): Promise<{ ok: boolean; status?: number; error?: string }> {
  const { url, key, bucket, ok } = getSupabase();
  if (!ok) return { ok: false, error: "Supabase belum dikonfigurasi." };
  try {
    const res = await fetch(`${url}/storage/v1/object/${bucket}/${path}`, {
      method: "POST",
      headers: {
        apikey: key,
        authorization: `Bearer ${key}`,
        "content-type": "application/json; charset=utf-8",
        "x-upsert": "true",
        "cache-control": "public, max-age=0, must-revalidate",
      },
      body: JSON.stringify(data),
      cache: "no-store",
    });
    if (res.ok) return { ok: true };
    const txt = await res.text().catch(() => "");
    return { ok: false, status: res.status, error: txt.slice(0, 200) };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Koneksi gagal." };
  }
}

/** Tulis teks ke bucket. */
export async function storageWriteText(path: string, text: string): Promise<{ ok: boolean; status?: number; error?: string }> {
  const { url, key, bucket, ok } = getSupabase();
  if (!ok) return { ok: false, error: "Supabase belum dikonfigurasi." };
  try {
    const res = await fetch(`${url}/storage/v1/object/${bucket}/${path}`, {
      method: "POST",
      headers: {
        apikey: key,
        authorization: `Bearer ${key}`,
        "content-type": "text/plain",
        "x-upsert": "true",
      },
      body: text,
      cache: "no-store",
    });
    return { ok: res.ok, status: res.status };
  } catch {
    return { ok: false };
  }
}

/** Upload file/gambar ke bucket dari Blob. Kembalikan URL publik. */
export async function storageUpload(
  path: string,
  blob: Blob,
  contentType: string,
): Promise<{ ok: boolean; url?: string; error?: string }> {
  const { url, key, bucket, ok } = getSupabase();
  if (!ok) return { ok: false, error: "Supabase belum dikonfigurasi." };
  try {
    const res = await fetch(`${url}/storage/v1/object/${bucket}/${path}`, {
      method: "POST",
      headers: {
        apikey: key,
        authorization: `Bearer ${key}`,
        "content-type": contentType,
        "x-upsert": "true",
        "cache-control": "public, max-age=86400",
      },
      body: blob,
      cache: "no-store",
    });
    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      return { ok: false, error: txt.slice(0, 200) };
    }
    return { ok: true, url: `${url}/storage/v1/object/public/${bucket}/${path}` };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Upload gagal." };
  }
}

/** Hapus file dari bucket. */
export async function storageDelete(path: string): Promise<{ ok: boolean }> {
  const { url, key, bucket, ok } = getSupabase();
  if (!ok) return { ok: false };
  try {
    const res = await fetch(`${url}/storage/v1/object/${bucket}/${path}`, {
      method: "DELETE",
      headers: { apikey: key, authorization: `Bearer ${key}` },
      cache: "no-store",
    });
    return { ok: res.ok };
  } catch {
    return { ok: false };
  }
}
