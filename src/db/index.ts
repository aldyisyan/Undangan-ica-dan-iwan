import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

/**
 * Koneksi database dibuat LAZY (saat pertama kali dipakai),
 * bukan saat modul dimuat. Ini penting agar `next build` tetap
 * berhasil walaupun DATABASE_URL belum terisi (mis. di Vercel,
 * CI, atau saat menjalankan typegen/build lokal).
 */
const databaseUrl = process.env.DATABASE_URL;

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
};

function getPool(): Pool {
  if (!databaseUrl) {
    throw new Error(
      "DATABASE_URL is required. Setel environment variable DATABASE_URL (PostgreSQL connection string) lalu redeploy.",
    );
  }
  if (!globalForDb.__arenaNextJsPostgresqlPool) {
    globalForDb.__arenaNextJsPostgresqlPool = new Pool({
      connectionString: databaseUrl,
      // jangan tahan koneksi saat tidak dipakai
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 10_000,
    });
  }
  return globalForDb.__arenaNextJsPostgresqlPool;
}

/** Proxy agar `db` bisa diimpor seperti biasa tanpa langsung membuka koneksi. */
export const db = new Proxy({} as ReturnType<typeof drizzle>, {
  get(_target, prop, receiver) {
    const pool = getPool();
    const instance = drizzle(pool);
    const value = Reflect.get(instance as object, prop, receiver ?? instance);
    return typeof value === "function" ? (value as (...a: unknown[]) => unknown).bind(instance) : value;
  },
});

export const pool = new Proxy({} as Pool, {
  get(_target, prop, receiver) {
    const p = getPool();
    const value = Reflect.get(p as object, prop, receiver ?? p);
    return typeof value === "function" ? (value as (...a: unknown[]) => unknown).bind(p) : value;
  },
});
