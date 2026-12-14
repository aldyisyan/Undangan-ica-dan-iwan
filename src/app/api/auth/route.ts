import { NextResponse } from "next/server";
import { guard } from "@/server/auth";

export const dynamic = "force-dynamic";

/** Cek PIN admin (header x-admin-pin). 200 = benar. */
export async function POST(req: Request) {
  const denied = await guard(req);
  if (denied) return denied;
  // beri tahu admin bila masih memakai PIN bawaan dari README (publik)
  const defaultPin = (req.headers.get("x-admin-pin") ?? "").trim() === "140626";
  return NextResponse.json({ ok: true, defaultPin });
}
