/**
 * Supabase Storage — satu-satunya tempat penyimpanan data.
 * Tidak ada PostgreSQL, tidak ada Drizzle, tidak ada DATABASE_URL.
 *
 * Cara kerja:
 *  - Semua data (ucapan, tamu, settings) disimpan sebagai file JSON di Supabase Storage.
 *  - Bucket: `invite` (harus Public).
 *  - Env: NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_ANON_KEY
 */

export function getSupabase() {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim().replace(/\/$/, "");
  const key = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "").trim();
  const bucket = (process.env.NEXT_PUBLIC_SUPABASE_BUCKET ?? "invite").trim() || "invite";
  const ok = !!url && !!key && url.includes("supabase.co");
  return { url, key, bucket, ok };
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
