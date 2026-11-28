import { ensureAppTables } from "@/lib/bootstrap";

export const dynamic = "force-dynamic";

/**
 * Health check + diagnostik DATABASE_URL.
 * Tidak pernah mengekspos nilai DATABASE_URL — hanya melaporkan status.
 */
export async function GET() {
  const url = process.env.DATABASE_URL ?? "";

  // --- cek keberadaan ---
  if (!url) {
    return Response.json({
      ok: false,
      database: "unavailable",
      hint: "DATABASE_URL tidak ditemukan. Sudah ditambahkan di Vercel dan sudah redeploy?",
      diagnosa: {
        env_ada: false,
        format_ok: null,
        koneksi_ok: null,
      },
    });
  }

  // --- cek format dasar ---
  const formatOk =
    url.startsWith("postgresql://") || url.startsWith("postgres://");
  if (!formatOk) {
    return Response.json({
      ok: false,
      database: "unavailable",
      hint: `Format DATABASE_URL salah. Harus diawali dengan 'postgresql://' atau 'postgres://'. Yang Anda masukkan diawali: '${url.slice(0, 15)}'`,
      diagnosa: {
        env_ada: true,
        format_ok: false,
        koneksi_ok: null,
        panjang: url.length,
      },
    });
  }

  // --- coba koneksi ---
  try {
    const { db } = await import("@/db");
    const { sql } = await import("drizzle-orm");
    await db.execute(sql`select 1`);
    // auto-create tabel agar tidak perlu drizzle-kit push manual
    await ensureAppTables();
    return Response.json({
      ok: true,
      database: "ready",
      hint: null,
      diagnosa: {
        env_ada: true,
        format_ok: true,
        koneksi_ok: true,
      },
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    // deteksi penyebab umum
    let saran = "Coba cek password, region, atau coba URL dengan port berbeda (5432 vs 6543).";
    if (msg.includes("password")) saran = "Password database salah. Cek kembali password di Supabase Settings → Database.";
    else if (msg.includes("timeout") || msg.includes("ETIMEDOUT")) saran = "Timeout — coba ganti port: 5432 → 6543 atau sebaliknya. Atau aktifkan IPv4 add-on di Supabase.";
    else if (msg.includes("SSL") || msg.includes("ssl")) saran = "Tambahkan ?sslmode=require di akhir DATABASE_URL.";
    else if (msg.includes("does not exist") || msg.includes("ENOTFOUND")) saran = "Host tidak ditemukan. Pastikan Project Ref benar (yupcerxagarihazszdxp).";
    else if (msg.includes("auth") || msg.includes("pg_hba")) saran = "Autentikasi gagal. Cek username dan password.";

    return Response.json({
      ok: false,
      database: "error",
      hint: saran,
      diagnosa: {
        env_ada: true,
        format_ok: true,
        koneksi_ok: false,
        error: msg.slice(0, 200),
      },
    });
  }
}
