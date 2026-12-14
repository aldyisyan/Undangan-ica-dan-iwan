export type Attendance = "hadir" | "tidak" | "ragu";

export type WishDTO = {
  id: number;
  name: string;
  attendance: Attendance;
  guests: number;
  message: string;
  createdAt: string;
};

export const ATTENDANCE_LABEL: Record<Attendance, string> = {
  hadir: "Hadir",
  tidak: "Tidak Hadir",
  ragu: "Masih Ragu",
};

/** Jumlah tamu maksimal per undangan (1 undangan = maks. 2 orang). */
export const MAX_GUESTS = 2;
