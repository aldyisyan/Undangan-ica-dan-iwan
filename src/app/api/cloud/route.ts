import { NextResponse } from "next/server";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { getCloudConfig, isCloudConfigured, pullFromCloud, pushToCloud, testCloud } from "@/lib/cloud";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

function authorized(req: Request) {
  return req.headers.get("x-admin-pin") === (process.env.ADMIN_PIN || "140626");
}

/** Status koneksi cloud + metadata sync terakhir. */
export async function GET() {
  const cfg = await getCloudConfig();
  const configured = isCloudConfigured(cfg);
  let lastSync: string | null = null;
  let lastPull: string | null = null;
  let fromEnv = false;
  try {
    const row = await db.select().from(settings).where(eq(settings.id, 1)).limit(1);
    const data = (row[0]?.data ?? {}) as Record<string, unknown>;
    lastSync = (data.lastSync as string) ?? null;
    lastPull = (data.lastPull as string) ?? null;
    fromEnv = !((data.supabaseUrl as string) || "") && !((data.supabaseAnonKey as string) || "");
  } catch {
    /* abaikan */
  }
  return NextResponse.json({
    configured,
    url: cfg?.url ?? "",
    bucket: cfg?.bucket ?? "invite",
    fromEnv: fromEnv && configured,
    lastSync,
    lastPull,
  });
}

async function handle(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: "PIN salah." }, { status: 401 });
  const action = new URL(req.url).searchParams.get("action");
  if (action === "push") return NextResponse.json(await pushToCloud());
  if (action === "pull") return NextResponse.json(await pullFromCloud());
  if (action === "test") return NextResponse.json(await testCloud());
  return NextResponse.json({ error: "Action tidak dikenal." }, { status: 400 });
}

export async function POST(req: Request) {
  try {
    return await handle(req);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Gagal." }, { status: 500 });
  }
}
