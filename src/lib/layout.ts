/**
 * Edit langsung teks & posisi elemen (halaman + sampul).
 * Setiap elemen diberi kunci stabil `ruang:jenis:urutan` (mis. `cover:t:0`, `acara:d:2`).
 *  - t = teks · i = gambar · d = dekorasi (komponen bertanda data-ed)
 * Posisi/ukuran/putar disimpan terpisah untuk layar HP (`m`) dan layar lebar (`d`, ≥768px).
 */
export interface Xf {
  /** geser horizontal (px) */
  x?: number;
  /** geser vertikal (px) */
  y?: number;
  /** skala (1 = normal) */
  s?: number;
  /** putar (derajat) */
  r?: number;
}
export interface ElemEdit {
  /** teks pengganti */
  t?: string;
  /** disembunyikan */
  h?: boolean;
  /** cuplikan isi aslinya — edit diabaikan bila isi elemen berubah (mencegah salah sasaran) */
  o?: string;
  m?: Xf;
  d?: Xf;
}
export type LayoutMap = Record<string, ElemEdit>;
export type Bucket = "m" | "d";

export const bucketNow = (): Bucket => (typeof window !== "undefined" && window.matchMedia("(min-width: 768px)").matches ? "d" : "m");

export const hasXf = (x?: Xf) => !!x && ((x.x ?? 0) !== 0 || (x.y ?? 0) !== 0 || (x.s ?? 1) !== 1 || (x.r ?? 0) !== 0);
export const isEmptyEdit = (e: ElemEdit) => e.t == null && !e.h && !hasXf(e.m) && !hasXf(e.d);

const num = (v: unknown, a: number, b: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : undefined);
function cleanXf(x?: Xf): Xf | undefined {
  if (!x) return undefined;
  const o: Xf = { x: num(x.x, -2000, 2000), y: num(x.y, -2000, 2000), s: num(x.s, 0.1, 6), r: num(x.r, -360, 360) };
  return hasXf(o) ? o : undefined;
}

/** Terapkan perubahan pada satu elemen; entri kosong dihapus otomatis. */
export function patchEdit(map: LayoutMap, key: string, p: { t?: string | null; h?: boolean; o?: string; bucket?: Bucket; xf?: Xf; reset?: boolean }): LayoutMap {
  const next = { ...map };
  if (p.reset) {
    delete next[key];
    return next;
  }
  const cur: ElemEdit = { ...(next[key] ?? {}) };
  if (p.o != null && cur.o == null) cur.o = p.o;
  if (p.t !== undefined) {
    if (p.t === null) delete cur.t;
    else cur.t = p.t.slice(0, 600);
  }
  if (p.h !== undefined) {
    if (p.h) cur.h = true;
    else delete cur.h;
  }
  if (p.bucket && p.xf) {
    const merged = cleanXf({ ...(cur[p.bucket] ?? {}), ...p.xf });
    if (merged) cur[p.bucket] = merged;
    else delete cur[p.bucket];
  }
  if (isEmptyEdit(cur)) delete next[key];
  else next[key] = cur;
  return next;
}

/** Bersihkan peta layout dari server/admin: kunci valid saja, jumlah dibatasi. */
export function sanitizeLayout(raw: unknown): LayoutMap {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: LayoutMap = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>).slice(0, 600)) {
    if (!/^[\w-]{1,40}:[tid]:\d{1,4}$/.test(k) || !v || typeof v !== "object") continue;
    const e = v as ElemEdit;
    const c: ElemEdit = {};
    if (typeof e.t === "string") c.t = e.t.slice(0, 600);
    if (e.h === true) c.h = true;
    if (typeof e.o === "string") c.o = e.o.slice(0, 60);
    const m = cleanXf(e.m);
    const d = cleanXf(e.d);
    if (m) c.m = m;
    if (d) c.d = d;
    if (!isEmptyEdit(c)) out[k] = c;
  }
  return out;
}
