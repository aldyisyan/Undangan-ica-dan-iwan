import { NextResponse } from "next/server";
import { storageUpload } from "@/lib/supabase";

export const dynamic = "force-dynamic";

const PIN = process.env.ADMIN_PIN || "140626";

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

export async function POST(req: Request) {
  if (req.headers.get("x-admin-pin") !== PIN) {
    return NextResponse.json({ error: "PIN salah." }, { status: 401 });
  }

  const slot = new URL(req.url).searchParams.get("slot") ?? "misc";
  const contentType = req.headers.get("content-type") ?? "image/jpeg";
  const ext = ALLOWED_TYPES[contentType] ?? "jpg";

  if (!ALLOWED_TYPES[contentType]) {
    return NextResponse.json({ error: "Format gambar tidak didukung. Gunakan JPG, PNG, atau WEBP." }, { status: 400 });
  }

  try {
    const blob = await req.blob();
    if (blob.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: "Ukuran gambar maksimal 5 MB." }, { status: 413 });
    }

    const filename = `media/${slot}-${Date.now()}.${ext}`;
    const result = await storageUpload(filename, blob, contentType);

    if (!result.ok) {
      return NextResponse.json({ error: result.error ?? "Upload gagal." }, { status: 500 });
    }

    return NextResponse.json({ url: result.url, path: filename });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Upload gagal." }, { status: 500 });
  }
}
