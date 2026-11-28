import { sql } from "drizzle-orm";
import { db } from "@/db";
import { getDbStatus } from "@/lib/cloud";

export const dynamic = "force-dynamic";

export async function GET() {
  const status = await getDbStatus();

  // Auto-create tables kalau DB ada tapi tabel belum
  if (status.ok) {
    try {
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS settings (
          id SERIAL PRIMARY KEY,
          data JSONB NOT NULL DEFAULT '{}'::jsonb,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `);
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS wishes (
          id SERIAL PRIMARY KEY,
          client_ref TEXT,
          name TEXT NOT NULL,
          attendance TEXT NOT NULL DEFAULT 'hadir',
          guests INTEGER NOT NULL DEFAULT 1,
          message TEXT NOT NULL DEFAULT '',
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `);
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS guests (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          phone TEXT NOT NULL DEFAULT '',
          show_akad INTEGER NOT NULL DEFAULT 1,
          show_resepsi INTEGER NOT NULL DEFAULT 1,
          sent_at TIMESTAMPTZ,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `);
    } catch {
      // abaikan — tabel mungkin sudah ada
    }
  }

  return Response.json({
    ok: status.ok,
    database: status.ok ? "ready" : "unavailable",
    hint: status.hint ?? null,
  });
}
