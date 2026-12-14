import { NextResponse } from "next/server";
import { guard } from "@/server/auth";
import { directUploadInfo, putMedia } from "@/server/storage";

export const dynamic = "force-dynamic";

/** Gambar & audio yang boleh diunggah admin (musik latar & voice note). */
const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "audio/mpeg": "mp3",
  "audio/mp3": "mp3",
  "audio/mp4": "m4a",
  "audio/x-m4a": "m4a",
  "audio/aac": "aac",
  "audio/ogg": "ogg",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
  "audio/webm": "webm",
};

/** Batas body fungsi serverless Vercel ≈ 4,5 MB. File lebih besar diunggah langsung ke Supabase oleh browser. */
const MAX_BYTES = 4 * 1024 * 1024;

function sanitizeBucket(raw: string | null) {
  const bucket = (raw ?? "").trim();
  if (!bucket) return undefined;
  return /^[a-z0-9][a-z0-9-_]{1,62}$/i.test(bucket) ? bucket : undefined;
}

function sanitizeFolder(raw: string | null) {
  const folder = (raw ?? "").trim().replace(/^\/+|\/+$/g, "");
  if (!folder) return undefined;
  return /^[a-z0-9/_-]{1,80}$/i.test(folder) ? folder : undefined;
}

/** Info upload langsung (khusus admin) — dipakai untuk file audio > 4 MB. */
export async function GET(req: Request) {
  const denied = await guard(req);
  if (denied) return denied;
  const params = new URL(req.url).searchParams;
  const bucket = sanitizeBucket(params.get("bucket"));
  return NextResponse.json({ direct: directUploadInfo(bucket) });
}

export async function POST(req: Request) {
  const denied = await guard(req);
  if (denied) return denied;

  const url = new URL(req.url);
  const slotRaw = url.searchParams.get("slot") ?? "misc";
  const bucket = sanitizeBucket(url.searchParams.get("bucket"));
  const folder = sanitizeFolder(url.searchParams.get("folder"));
  const slot = slotRaw.replace(/[^a-z0-9_-]/gi, "").slice(0, 40) || "misc";
  // content-type bisa berisi parameter (mis. "audio/webm;codecs=opus")
  const contentType = (req.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  const ext = ALLOWED_TYPES[contentType];

  if (!ext) {
    return NextResponse.json({ error: "Format tidak didukung. Gambar: JPG/PNG/WEBP. Audio: MP3/M4A/WAV/OGG/AAC." }, { status: 400 });
  }

  try {
    const data = await req.arrayBuffer();
    if (data.byteLength > MAX_BYTES) {
      return NextResponse.json({ error: "Ukuran file maksimal 4 MB lewat server. Kompres terlebih dahulu." }, { status: 413 });
    }
    const name = `${slot}-${Date.now()}.${ext}`;
    const result = await putMedia(name, data, contentType, {
      bucket,
      pathPrefix: folder || "media",
    });
    if (!result.ok || !result.ref) {
      return NextResponse.json({ error: result.error ?? "Upload gagal." }, { status: 500 });
    }
    return NextResponse.json({ url: result.ref });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Upload gagal." }, { status: 500 });
  }
}
