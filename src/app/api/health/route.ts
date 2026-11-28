import { getSupabase, storageWriteText, storageRead } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET() {
  const sb = getSupabase();

  if (!sb.ok) {
    return Response.json({
      ok: false,
      hint: "Supabase belum dikonfigurasi. Set NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY di Vercel.",
      env: {
        url: sb.url ? "ada" : "kosong",
        key: sb.key ? "ada" : "kosong",
      },
    });
  }

  // test tulis
  const write = await storageWriteText("site/ping.txt", "ok");
  if (!write.ok) {
    return Response.json({
      ok: false,
      hint: `Gagal menulis ke bucket (${write.status ?? "?"}). Pastikan bucket '${sb.bucket}' sudah Public dan 4 policy RLS sudah dibuat.`,
    });
  }

  // test baca
  const read = await storageRead<string>("site/ping.txt");

  return Response.json({
    ok: true,
    hint: "Supabase terhubung dan siap dipakai.",
    bucket: sb.bucket,
    baca: read !== null ? "ok" : "gagal",
  });
}
