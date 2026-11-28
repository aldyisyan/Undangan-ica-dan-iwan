import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { ensureAppTables } from "@/lib/bootstrap";
import { getCloudConfig, getDbStatus, isCloudConfigured, pullFromCloud, pushToCloud, testCloud, type CloudInput } from "@/lib/cloud";

export const dynamic = "force-dynamic";

function authorized(req: Request) {
  return req.headers.get("x-admin-pin") === (process.env.ADMIN_PIN || "140626");
}

async function parseBody(req: Request): Promise<CloudInput | null> {
  try {
    const body = (await req.json()) as Partial<CloudInput>;
    return {
      url: typeof body.url === "string" ? body.url : undefined,
      bucket: typeof body.bucket === "string" ? body.bucket : undefined,
      anonKey: typeof body.anonKey === "string" ? body.anonKey : undefined,
    };
  } catch {
    return null;
  }
}

export async function GET() {
  const cfg = await getCloudConfig();
  const configured = isCloudConfigured(cfg);
  const dbs = await getDbStatus();
  let lastSync: string | null = null;
  let lastPull: string | null = null;
  let fromEnv = false;
  try {
    if (dbs.ok) {
      await ensureAppTables();
      const row = await db.select().from(settings).where(eq(settings.id, 1)).limit(1);
      const data = (row[0]?.data ?? {}) as Record<string, unknown>;
      lastSync = (data.lastSync as string) ?? null;
      lastPull = (data.lastPull as string) ?? null;
      fromEnv = !((data.supabaseUrl as string) || "") && !((data.supabaseAnonKey as string) || "");
    }
  } catch {
    /* ignore */
  }
  return NextResponse.json({
    configured,
    url: cfg?.url ?? "",
    bucket: cfg?.bucket ?? "invite",
    fromEnv: fromEnv && configured,
    lastSync,
    lastPull,
    dbAvailable: dbs.ok,
    dbHint: dbs.hint ?? null,
  });
}

async function handle(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: "PIN salah." }, { status: 401 });
  const action = new URL(req.url).searchParams.get("action");
  const override = await parseBody(req);

  if (action === "test") {
    return NextResponse.json(await testCloud(override));
  }

  const dbs = await getDbStatus();
  if (dbs.ok) {
    await ensureAppTables();
  }

  if (action === "push") return NextResponse.json(await pushToCloud(override));
  if (action === "pull") return NextResponse.json(await pullFromCloud(override));
  return NextResponse.json({ error: "Action tidak dikenal." }, { status: 400 });
}

export async function POST(req: Request) {
  try {
    return await handle(req);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Gagal." }, { status: 500 });
  }
}
