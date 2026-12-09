/**
 * Resolusi field media.
 *  - ""            → "" (konsumen memakai ilustrasi default)
 *  - "art:<key>"   → ilustrasi bawaan (atau override dari Admin → Gambar)
 *  - "idb:<key>"   → media lokal (IndexedDB, saat Supabase belum dipakai)
 *  - "media:<key>" → endpoint media (kompatibel dengan repo lama)
 *  - URL biasa     → dipakai apa adanya
 */
import { artFor, ART_KEYS, type ArtKey } from "./art";
import { localMediaUrl } from "./local-media";

export function mediaSrc(value?: string | null): string {
  const v = (value ?? "").trim();
  if (!v) return "";
  if (v.startsWith("art:")) {
    const k = v.slice(4);
    return (ART_KEYS as readonly string[]).includes(k) ? artFor(k as ArtKey) : "";
  }
  if (v.startsWith("idb:")) return localMediaUrl(v.slice(4));
  if (v.startsWith("media:")) return `/api/media?key=${encodeURIComponent(v.slice(6))}`;
  return v;
}
