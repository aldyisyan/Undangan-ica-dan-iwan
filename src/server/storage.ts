/**
 * Lapisan penyimpanan SERVER (jangan di-import dari komponen klien).
 *
 * Driver dipilih otomatis:
 *   1. Supabase Storage — bila NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_ANON_KEY terisi
 *      (rekomendasi untuk Vercel: tidak butuh database).
 *   2. PostgreSQL       — bila DATABASE_URL terisi (tabel dibuat otomatis).
 *   3. none             — tidak ada penyimpanan: undangan tetap tampil memakai data bawaan.
 *
 * Semua data JSON memakai path logis yang sama di kedua driver (mis. "site/settings.json").
 */

export type Driver = "supabase" | "postgres" | "none";

export const PATHS = {
  settings: "site/settings.json",
  wishes: "site/wishes.json",
  guests: "site/guests.json",
  auth: "site/auth.json",
  parallax: "site/parallax.json",
  ping: "site/ping.txt",
} as const;

/* ───────────────────────── Supabase ───────────────────────── */

export function supabaseConfig() {
  const env = process.env;
  const url = (env.NEXT_PUBLIC_SUPABASE_URL ?? env.SUPABASE_URL ?? "").trim().replace(/\/$/, "");
  const key = (env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? env.SUPABASE_ANON_KEY ?? "").trim();
  // service role (opsional) hanya dipakai server untuk menulis — tidak pernah dikirim ke browser
  const serviceKey = (env.SUPABASE_SERVICE_ROLE_KEY ?? "").trim();
  const bucket = (env.NEXT_PUBLIC_SUPABASE_BUCKET ?? env.SUPABASE_BUCKET ?? "invite").trim() || "invite";
  return { url, key, serviceKey, bucket, ok: /^https?:\/\//.test(url) && !!key };
}

function bucketName(override?: string) {
  return (override ?? supabaseConfig().bucket).trim() || supabaseConfig().bucket;
}

function sbPublicUrl(path: string, overrideBucket?: string): string {
  const { url } = supabaseConfig();
  return `${url}/storage/v1/object/public/${bucketName(overrideBucket)}/${path}`;
}

async function sbRead<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${sbPublicUrl(path)}?t=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

type WriteResult = { ok: boolean; error?: string };

async function sbPut(path: string, body: BodyInit, contentType: string, cacheControl: string, overrideBucket?: string): Promise<WriteResult> {
  const { url, key, serviceKey } = supabaseConfig();
  const bucket = bucketName(overrideBucket);
  const bearer = serviceKey || key;
  try {
    const res = await fetch(`${url}/storage/v1/object/${bucket}/${path}`, {
      method: "POST",
      headers: {
        apikey: bearer,
        authorization: `Bearer ${bearer}`,
        "content-type": contentType,
        "x-upsert": "true",
        "cache-control": cacheControl,
      },
      body,
      cache: "no-store",
    });
    if (res.ok) return { ok: true };
    const txt = await res.text().catch(() => "");
    return { ok: false, error: `Supabase ${res.status}: ${txt.slice(0, 160)}` };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Koneksi ke Supabase gagal." };
  }
}

/* ───────────────────────── PostgreSQL ───────────────────────── */

let pgReady: Promise<void> | null = null;

async function pg() {
  const [{ db }, schema, orm] = await Promise.all([import("@/db"), import("@/db/schema"), import("drizzle-orm")]);
  if (!pgReady) {
    pgReady = (async () => {
      await db.execute(orm.sql`CREATE TABLE IF NOT EXISTS kv_store (
        key text PRIMARY KEY,
        value jsonb NOT NULL,
        updated_at timestamptz NOT NULL DEFAULT now()
      )`);
      await db.execute(orm.sql`CREATE TABLE IF NOT EXISTS media_files (
        key text PRIMARY KEY,
        content_type text NOT NULL,
        size integer NOT NULL,
        data bytea NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      )`);
    })().catch((e) => {
      pgReady = null;
      throw e;
    });
  }
  await pgReady;
  return { db, ...schema, ...orm };
}

/* ───────────────────────── API publik ───────────────────────── */

export function getDriver(): Driver {
  if (supabaseConfig().ok) return "supabase";
  if (process.env.DATABASE_URL) return "postgres";
  return "none";
}

export async function readJson<T>(path: string): Promise<T | null> {
  const driver = getDriver();
  try {
    if (driver === "supabase") return await sbRead<T>(path);
    if (driver === "postgres") {
      const { db, kvStore, eq } = await pg();
      const rows = await db.select().from(kvStore).where(eq(kvStore.key, path)).limit(1);
      return rows.length ? (rows[0].value as T) : null;
    }
  } catch {
    return null;
  }
  return null;
}

export async function writeJson(path: string, data: unknown): Promise<WriteResult> {
  const driver = getDriver();
  try {
    if (driver === "supabase") {
      return await sbPut(path, JSON.stringify(data), "application/json; charset=utf-8", "public, max-age=0, must-revalidate");
    }
    if (driver === "postgres") {
      const { db, kvStore } = await pg();
      await db
        .insert(kvStore)
        .values({ key: path, value: data })
        .onConflictDoUpdate({ target: kvStore.key, set: { value: data, updatedAt: new Date() } });
      return { ok: true };
    }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Gagal menyimpan." };
  }
  return { ok: false, error: "Penyimpanan belum dikonfigurasi (isi env Supabase atau DATABASE_URL)." };
}

/**
 * Simpan file unggahan. Mengembalikan referensi yang disimpan di settings:
 *  - Supabase → URL publik penuh
 *  - Postgres → "media:<nama>" (disajikan oleh /api/media)
 */
export async function putMedia(
  name: string,
  data: ArrayBuffer,
  contentType: string,
  opts?: { bucket?: string; pathPrefix?: string },
): Promise<{ ok: boolean; ref?: string; error?: string }> {
  const driver = getDriver();
  const path = `${opts?.pathPrefix ?? "media"}/${name}`;
  try {
    if (driver === "supabase") {
      const r = await sbPut(path, data, contentType, "public, max-age=31536000, immutable", opts?.bucket);
      return r.ok ? { ok: true, ref: sbPublicUrl(path, opts?.bucket) } : r;
    }
    if (driver === "postgres") {
      const { db, mediaFiles } = await pg();
      const buf = Buffer.from(data);
      await db
        .insert(mediaFiles)
        .values({ key: name, contentType, size: buf.length, data: buf })
        .onConflictDoUpdate({ target: mediaFiles.key, set: { contentType, size: buf.length, data: buf } });
      return { ok: true, ref: `media:${name}` };
    }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Upload gagal." };
  }
  return { ok: false, error: "Penyimpanan belum dikonfigurasi (isi env Supabase atau DATABASE_URL)." };
}

/** Baca file unggahan (driver Postgres saja; Supabase disajikan langsung lewat URL publik). */
export async function getMedia(name: string): Promise<{ data: Buffer; contentType: string } | null> {
  if (getDriver() !== "postgres") return null;
  try {
    const { db, mediaFiles, eq } = await pg();
    const rows = await db.select().from(mediaFiles).where(eq(mediaFiles.key, name)).limit(1);
    return rows.length ? { data: rows[0].data, contentType: rows[0].contentType } : null;
  } catch {
    return null;
  }
}

/** Info upload langsung dari browser ke Supabase (melewati batas 4,5 MB fungsi Vercel). */
export function directUploadInfo(overrideBucket?: string): { url: string; key: string; bucket: string } | null {
  const sb = supabaseConfig();
  return sb.ok ? { url: sb.url, key: sb.key, bucket: bucketName(overrideBucket) } : null;
}

export async function storageStatus(): Promise<{ ok: boolean; driver: Driver; hint: string }> {
  const driver = getDriver();
  if (driver === "supabase") {
    const sb = supabaseConfig();
    const w = await sbPut(PATHS.ping, "ok", "text/plain", "no-store");
    if (!w.ok) {
      return {
        ok: false,
        driver,
        hint: `Gagal menulis ke bucket '${sb.bucket}'. Pastikan bucket Public dan 4 policy RLS sudah dibuat. (${w.error ?? "?"})`,
      };
    }
    return { ok: true, driver, hint: `Supabase terhubung — bucket '${sb.bucket}' siap dipakai.` };
  }
  if (driver === "postgres") {
    try {
      await pg();
      return { ok: true, driver, hint: "PostgreSQL terhubung — data & file tersimpan di database." };
    } catch (e) {
      return { ok: false, driver, hint: `Koneksi PostgreSQL gagal: ${e instanceof Error ? e.message : "tidak diketahui"}` };
    }
  }
  return {
    ok: false,
    driver,
    hint: "Penyimpanan belum dikonfigurasi. Di Vercel isi NEXT_PUBLIC_SUPABASE_URL & NEXT_PUBLIC_SUPABASE_ANON_KEY (atau DATABASE_URL), lalu redeploy.",
  };
}
