/**
 * Resolusi field media.
 * Mendukung:
 *  - ""            → "" (konsumen memakai ilustrasi default)
 *  - URL biasa     → dipakai apa adanya
 *  - "media:<key>" → diarahkan ke endpoint media bila ada (kompatibel dgn repo)
 */
export function mediaSrc(value?: string | null): string {
  const v = (value ?? "").trim();
  if (!v) return "";
  if (v.startsWith("media:")) return `/api/media?key=${encodeURIComponent(v.slice(6))}`;
  return v;
}
