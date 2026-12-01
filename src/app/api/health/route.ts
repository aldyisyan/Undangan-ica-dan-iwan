import { storageStatus } from "@/server/storage";

export const dynamic = "force-dynamic";

/** Diagnostik penyimpanan. Selalu HTTP 200 — lihat field `ok` & `hint` untuk detailnya. */
export async function GET() {
  const s = await storageStatus();
  return Response.json(s, { headers: { "Cache-Control": "no-store" } });
}
