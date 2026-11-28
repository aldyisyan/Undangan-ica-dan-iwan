import { getDbStatus } from "@/lib/cloud";
import { ensureAppTables } from "@/lib/bootstrap";

export const dynamic = "force-dynamic";

export async function GET() {
  const status = await getDbStatus();
  if (status.ok) {
    try {
      await ensureAppTables();
    } catch {
      // abaikan — health cukup melaporkan DB bisa dihubungi
    }
  }
  return Response.json({
    ok: status.ok,
    database: status.ok ? "ready" : "unavailable",
    hint: status.hint ?? null,
  });
}
