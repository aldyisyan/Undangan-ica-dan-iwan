import { getDbStatus } from "@/lib/cloud";

export const dynamic = "force-dynamic";

/**
 * Health report.
 * Selalu 200 agar mudah dibaca oleh admin / observability, tetapi mengembalikan
 * `ok:false` + hint yang jelas bila DATABASE_URL belum di-set atau DB gagal dihubungi.
 */
export async function GET() {
  const db = await getDbStatus();
  return Response.json({ ok: db.ok, database: db.ok ? "ready" : "unavailable", hint: db.hint ?? null });
}
