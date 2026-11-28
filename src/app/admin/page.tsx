"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ATTENDANCE_LABEL, type Attendance } from "@/lib/types";

type Row = {
  id: number;
  name: string;
  attendance: Attendance;
  guests: number;
  message: string;
  createdAt: string;
};

const KEY = "ica-iwan-admin-pin";

export default function AdminPage() {
  const [pin, setPin] = useState("");
  const [authed, setAuthed] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const load = useCallback(async (p: string) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/wishes", { headers: { "x-admin-pin": p }, cache: "no-store" });
      const data = (await res.json()) as { wishes?: Row[]; error?: string };
      if (!res.ok || !data.wishes) throw new Error(data.error || "Gagal memuat.");
      setRows(data.wishes);
      setAuthed(true);
      sessionStorage.setItem(KEY, p);
    } catch (e) {
      setAuthed(false);
      sessionStorage.removeItem(KEY);
      setError(e instanceof Error ? e.message : "Gagal memuat.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const saved = sessionStorage.getItem(KEY);
    if (saved) {
      setPin(saved);
      void load(saved);
    }
  }, [load]);

  async function remove(id: number) {
    if (!confirm("Hapus ucapan ini?")) return;
    await fetch(`/api/admin/wishes?id=${id}`, { method: "DELETE", headers: { "x-admin-pin": pin } });
    setRows((r) => r.filter((x) => x.id !== id));
  }

  function exportCsv() {
    const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
    const lines = [
      "id,nama,kehadiran,jumlah_tamu,ucapan,waktu",
      ...rows.map((r) => [r.id, esc(r.name), ATTENDANCE_LABEL[r.attendance], r.guests, esc(r.message), r.createdAt].join(",")),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "rsvp-ica-iwan.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const hadir = rows.filter((r) => r.attendance === "hadir").reduce((n, r) => n + r.guests, 0);

  if (!authed) {
    return (
      <main className="grid min-h-screen place-items-center bg-paper px-6">
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            void load(pin);
          }}
          className="w-full max-w-sm border border-ink/15 bg-[#fffdf8] p-8 text-center shadow-lg"
        >
          <p className="font-note text-xs uppercase tracking-[0.3em] text-navy/70">Admin Panel</p>
          <h1 className="mt-1 font-hand text-4xl">Undangan Ica & Iwan</h1>
          <label htmlFor="pin" className="mt-6 block text-left text-sm text-ink/70">Masukkan PIN Admin</label>
          <input id="pin" type="password" inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value)} className="input mt-1 text-center tracking-[0.4em]" autoFocus />
          {error && <p className="mt-3 text-sm text-terra">{error}</p>}
          <button className="btn btn-solid mt-5 w-full" disabled={loading}>{loading ? "Memeriksa…" : "Masuk"}</button>
          <a href="/" className="mt-4 inline-block text-xs uppercase tracking-widest text-ink/45 hover:text-terra">← Lihat Undangan</a>
        </form>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-paper px-6 py-10">
      <div className="mx-auto max-w-4xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-note text-xs uppercase tracking-[0.3em] text-navy/70">Admin Panel</p>
            <h1 className="font-hand text-5xl">RSVP & Ucapan</h1>
          </div>
          <div className="flex gap-2">
            <button className="btn !px-4 !py-2" onClick={() => load(pin)}>Muat Ulang</button>
            <button className="btn !px-4 !py-2" onClick={exportCsv}>Export CSV</button>
            <a href="/" className="btn !px-4 !py-2">Lihat Undangan →</a>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { l: "Total respons", n: rows.length },
            { l: "Tamu hadir", n: hadir },
            { l: "Masih ragu", n: rows.filter((r) => r.attendance === "ragu").length },
            { l: "Berhalangan", n: rows.filter((r) => r.attendance === "tidak").length },
          ].map((s) => (
            <div key={s.l} className="border border-ink/15 bg-[#fffdf8] p-4 text-center">
              <p className="font-hand text-4xl text-terra">{s.n}</p>
              <p className="font-note text-[11px] uppercase tracking-widest text-ink/55">{s.l}</p>
            </div>
          ))}
        </div>

        <div className="mt-6 space-y-3">
          {rows.length === 0 && <p className="border border-dashed border-ink/25 p-10 text-center text-ink/55">Belum ada ucapan masuk.</p>}
          {rows.map((r) => (
            <article key={r.id} className="flex items-start gap-4 border border-ink/15 bg-[#fffdf8] p-4">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">
                  {r.name} <span className="ml-2 border border-ink/25 px-2 py-0.5 text-[10px] uppercase tracking-wider text-ink/60">{ATTENDANCE_LABEL[r.attendance]} · {r.guests} tamu</span>
                </p>
                <p className="text-xs text-ink/45">{new Date(r.createdAt).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })}</p>
                {r.message && <p className="mt-2 whitespace-pre-line break-words text-sm text-ink/80">{r.message}</p>}
              </div>
              <button onClick={() => remove(r.id)} className="text-xs uppercase tracking-widest text-terra hover:underline">Hapus</button>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
