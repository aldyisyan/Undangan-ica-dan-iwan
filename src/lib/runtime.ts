/**
 * Konfigurasi Supabase untuk MODE BROWSER (versi Vite / hosting statis).
 * Pada deploy Next.js/Vercel, kredensial dibaca server dari env — file ini tidak dipakai.
 *
 * Agar tamu di perangkat lain bisa membaca data, isi tiga nilai di bawah lalu build ulang,
 * atau buat env VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY / VITE_SUPABASE_BUCKET.
 * (Admin juga dapat mengisinya dari tab Koneksi — tersimpan di perangkat admin saja.)
 */
export const RUNTIME_SUPABASE = {
  url: "",
  anonKey: "",
  bucket: "invite",
};

export interface SbConfig {
  url: string;
  key: string;
  bucket: string;
}

const LS_KEY = "ii:sb";

function viteEnv(name: string): string {
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  return (env?.[name] ?? "").trim();
}

export function getRuntimeSupabase(): SbConfig | null {
  let url = RUNTIME_SUPABASE.url.trim() || viteEnv("VITE_SUPABASE_URL");
  let key = RUNTIME_SUPABASE.anonKey.trim() || viteEnv("VITE_SUPABASE_ANON_KEY");
  let bucket = RUNTIME_SUPABASE.bucket.trim() || viteEnv("VITE_SUPABASE_BUCKET") || "invite";
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem(LS_KEY) : null;
    if (raw) {
      const o = JSON.parse(raw) as Partial<SbConfig>;
      if (o.url && o.key) {
        url = o.url;
        key = o.key;
        bucket = o.bucket || bucket;
      }
    }
  } catch {
    /* abaikan */
  }
  url = url.replace(/\/$/, "");
  return url && key ? { url, key, bucket } : null;
}

export function saveRuntimeSupabase(c: SbConfig | null) {
  try {
    if (!c) localStorage.removeItem(LS_KEY);
    else localStorage.setItem(LS_KEY, JSON.stringify(c));
  } catch {
    /* abaikan */
  }
}
