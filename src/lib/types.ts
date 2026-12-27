export type Attendance = "hadir" | "tidak" | "ragu";

export type WishDTO = {
  id: number;
  name: string;
  attendance: Attendance;
  guests: number;
  message: string;
  createdAt: string;
  /** rsvp = konfirmasi kehadiran · ucapan = doa/ucapan saja · kosong = data lama (gabungan keduanya) */
  kind?: WishKind;
};

export type WishKind = "rsvp" | "ucapan";

/** Entri yang dihitung sebagai konfirmasi kehadiran (RSVP). */
export const isRsvp = (w: { kind?: WishKind }) => w.kind !== "ucapan";
/** Entri yang punya doa/ucapan untuk ditampilkan. */
export const hasUcapan = (w: { message: string }) => !!w.message.trim();

export const ATTENDANCE_LABEL: Record<Attendance, string> = {
  hadir: "Hadir",
  tidak: "Tidak Hadir",
  ragu: "Masih Ragu",
};

/** Jumlah tamu maksimal per undangan perorangan/pasangan (1 undangan = maks. 2 orang). */
export const MAX_GUESTS = 2;
/** Undangan grup: batas kapasitas yang boleh ditentukan pengantin, dan nilai awalnya. */
export const GROUP_MAX_CAP = 200;
export const DEFAULT_GROUP_SIZE = 5;

/** Rapikan angka kapasitas grup (bulat, 2…GROUP_MAX_CAP). */
export function clampGroupSize(n: unknown): number {
  const v = Math.round(Number(n));
  if (!Number.isFinite(v)) return DEFAULT_GROUP_SIZE;
  return Math.min(GROUP_MAX_CAP, Math.max(2, v));
}
