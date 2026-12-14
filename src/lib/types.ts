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

/** Jumlah tamu maksimal per undangan (1 undangan = maks. 2 orang). */
export const MAX_GUESTS = 2;
