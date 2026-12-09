import { NextResponse } from "next/server";
import { guard } from "@/server/auth";

export const dynamic = "force-dynamic";

/** Cek PIN admin (header x-admin-pin). 200 = benar. */
export async function POST(req: Request) {
  const denied = await guard(req);
  if (denied) return denied;
  return NextResponse.json({ ok: true });
}
