/** Utilitas tanggal — selalu dihitung di zona waktu WIB agar sama di semua perangkat. */
const TZ = "Asia/Jakarta";

export function dateParts(iso: string) {
  const parsed = new Date(iso);
  const dt = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("id-ID", { timeZone: TZ, ...o }).format(dt);
  return {
    day: Number(f({ day: "numeric" })),
    month: Number(f({ month: "numeric" })),
    year: Number(f({ year: "numeric" })),
    monthLong: f({ month: "long" }),
    monthShort: f({ month: "short" }).replace(".", ""),
    weekday: f({ weekday: "long" }),
    dd: f({ day: "2-digit" }),
    mm: f({ month: "2-digit" }),
  };
}

/** Grid kalender bulan dari tanggal acara. */
export function monthGrid(iso: string) {
  const p = dateParts(iso);
  const first = new Date(Date.UTC(p.year, p.month - 1, 1)).getUTCDay();
  const total = new Date(Date.UTC(p.year, p.month, 0)).getUTCDate();
  const cells: (number | null)[] = [...Array<null>(first).fill(null), ...Array.from({ length: total }, (_, i) => i + 1)];
  return { title: `${p.monthLong.charAt(0).toUpperCase()}${p.monthLong.slice(1)} ${p.year}`, cells, day: p.day };
}

export function icsUtc(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`;
}
