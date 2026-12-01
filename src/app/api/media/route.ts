import { getMedia } from "@/server/storage";

export const dynamic = "force-dynamic";

/**
 * Menyajikan file unggahan untuk driver PostgreSQL (referensi "media:<nama>").
 * Mendukung HTTP Range — wajib agar audio dapat diputar & di-seek di Safari/iOS.
 */
export async function GET(req: Request) {
  const key = new URL(req.url).searchParams.get("key") ?? "";
  if (!/^[a-z0-9_.-]{1,120}$/i.test(key)) return new Response("Not found", { status: 404 });

  const file = await getMedia(key);
  if (!file) return new Response("Not found", { status: 404 });

  const { data, contentType } = file;
  const total = data.length;
  const base = {
    "Content-Type": contentType,
    "Accept-Ranges": "bytes",
    "Cache-Control": "public, max-age=31536000, immutable",
  };

  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") ?? "");
  if (range && (range[1] || range[2])) {
    let start = range[1] ? parseInt(range[1], 10) : total - parseInt(range[2], 10);
    let end = range[1] && range[2] ? parseInt(range[2], 10) : total - 1;
    start = Math.max(0, start);
    end = Math.min(total - 1, end);
    if (start > end || start >= total) {
      return new Response(null, { status: 416, headers: { ...base, "Content-Range": `bytes */${total}` } });
    }
    const chunk = data.subarray(start, end + 1);
    return new Response(new Uint8Array(chunk), {
      status: 206,
      headers: { ...base, "Content-Range": `bytes ${start}-${end}/${total}`, "Content-Length": String(chunk.length) },
    });
  }

  return new Response(new Uint8Array(data), { headers: { ...base, "Content-Length": String(total) } });
}
