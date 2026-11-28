"use client";

import { useCallback, useEffect, useState } from "react";
import { initSettings, useSettings, saveSettings } from "@/lib/store";
import type { WishDTO } from "@/lib/types";
import type { Settings } from "@/lib/settings";
import { ATTENDANCE_LABEL } from "@/lib/types";

export default function AdminPage() {
  const [pin, setPin] = useState("");
  const [authed, setAuthed] = useState(false);
  const [tab, setTab] = useState<"stats" | "wishes" | "settings">("stats");
  const [wishes, setWishes] = useState<WishDTO[]>([]);
  const cfg = useSettings();

  const loadWishes = useCallback(async () => {
    try {
      const res = await fetch("/api/wishes", { cache: "no-store" });
      const data = (await res.json()) as { wishes?: WishDTO[] };
      if (data.wishes) setWishes(data.wishes);
    } catch { /* ignore */ }
  }, []);

  const loadSettings = useCallback(async () => {
    try {
      const res = await fetch("/api/settings", { cache: "no-store" });
      const data = (await res.json()) as { settings?: Settings };
      if (data.settings) initSettings(data.settings);
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    if (!authed) return;
    void loadWishes();
    void loadSettings();
  }, [authed, loadWishes, loadSettings]);

  // Login simpel — cek PIN dari config
  const doLogin = async () => {
    try {
      const res = await fetch("/api/settings");
      const data = (await res.json()) as { settings?: Settings };
      const expected = data.settings?.adminPin || "140626";
      if (pin === expected) {
        setAuthed(true);
        if (data.settings) initSettings(data.settings);
      } else {
        alert("PIN salah.");
      }
    } catch {
      // Jika Supabase belum siap, terima PIN default
      if (pin === "140626") setAuthed(true);
      else alert("Gagal cek PIN. Coba lagi.");
    }
  };

  if (!authed) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#fdfbf7] px-6">
        <div className="w-full max-w-sm border border-[#1e1b18]/15 bg-white p-8 text-center shadow-lg">
          <h1 className="text-3xl font-bold">Admin Panel</h1>
          <input
            type="password"
            inputMode="numeric"
            placeholder="PIN"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && doLogin()}
            className="mt-6 w-full border p-3 text-center text-2xl tracking-[0.4em]"
            autoFocus
          />
          <button onClick={doLogin} className="mt-4 w-full border border-[#b5533c] bg-[#b5533c] p-3 font-bold text-white">
            Masuk
          </button>
          <a href="/" className="mt-4 inline-block text-sm text-gray-500">← Lihat Undangan</a>
        </div>
      </main>
    );
  }

  const hadir = wishes.filter((w) => w.attendance === "hadir").reduce((n, w) => n + w.guests, 0);

  return (
    <main className="min-h-screen bg-[#fdfbf7] p-6">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center justify-between gap-4 border-b pb-4">
          <h1 className="text-2xl font-bold">Admin — {cfg.brideNick} & {cfg.groomNick}</h1>
          <a href="/" className="border px-4 py-2 text-sm font-bold">Lihat Undangan →</a>
        </div>

        {/* Tab buttons */}
        <div className="mt-4 flex gap-2">
          {(["stats", "wishes", "settings"] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)}
              className={`border px-4 py-2 text-sm font-bold uppercase ${tab === t ? "border-[#b5533c] bg-[#b5533c] text-white" : "border-gray-300"}`}>
              {t === "stats" ? "Statistik" : t === "wishes" ? "Ucapan" : "Status Koneksi"}
            </button>
          ))}
        </div>

        {/* Stats */}
        {tab === "stats" && (
          <div className="mt-6 grid grid-cols-3 gap-4">
            <div className="border p-4 text-center">
              <p className="text-4xl font-bold text-[#b5533c]">{wishes.length}</p>
              <p className="mt-1 text-sm text-gray-600">Respons</p>
            </div>
            <div className="border p-4 text-center">
              <p className="text-4xl font-bold text-[#7d8471]">{hadir}</p>
              <p className="mt-1 text-sm text-gray-600">Tamu Hadir</p>
            </div>
            <div className="border p-4 text-center">
              <p className="text-4xl font-bold text-[#2c3e63]">{wishes.filter((w) => w.attendance === "ragu").length}</p>
              <p className="mt-1 text-sm text-gray-600">Masih Ragu</p>
            </div>
          </div>
        )}

        {/* Wishes */}
        {tab === "wishes" && (
          <div className="mt-6 space-y-3">
            <div className="flex justify-between">
              <h2 className="text-xl font-bold">Ucapan ({wishes.length})</h2>
              <button onClick={loadWishes} className="border px-3 py-1 text-sm">Muat Ulang</button>
            </div>
            {wishes.length === 0 && <p className="border border-dashed p-8 text-center text-gray-500">Belum ada ucapan.</p>}
            {wishes.map((w) => (
              <div key={w.id} className="border bg-white p-4">
                <p className="font-bold">{w.name} <span className="ml-2 text-xs text-gray-500">{ATTENDANCE_LABEL[w.attendance]} · {w.guests} tamu</span></p>
                <p className="text-xs text-gray-400">{new Date(w.createdAt).toLocaleString("id-ID")}</p>
                {w.message && <p className="mt-2 text-sm text-gray-700">{w.message}</p>}
              </div>
            ))}
          </div>
        )}

        {/* Connection Status */}
        {tab === "settings" && <ConnectionStatus />}
      </div>
    </main>
  );
}

function ConnectionStatus() {
  const [status, setStatus] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch("/api/health", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setStatus(d as Record<string, unknown>))
      .catch(() => setStatus({ ok: false, hint: "Gagal terhubung ke server." }))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mt-6 space-y-4">
      <h2 className="text-xl font-bold">Status Koneksi Supabase</h2>

      {loading ? (
        <p className="text-gray-500">Memeriksa koneksi...</p>
      ) : (
        <div className={`border p-6 ${status?.ok ? "border-green-300 bg-green-50" : "border-red-300 bg-red-50"}`}>
          <p className="text-lg font-bold">{status?.ok ? "✅ Terhubung" : "❌ Belum Terhubung"}</p>
          <p className="mt-2 text-sm">{String(status?.hint ?? "")}</p>
        </div>
      )}

      <div className="border bg-white p-5">
        <h3 className="font-bold">Cara Setup (3 langkah saja)</h3>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm">
          <li>
            Buka Vercel → <b>Settings → Environment Variables</b>, tambahkan:
            <div className="mt-1 rounded bg-gray-100 p-3 font-mono text-xs">
              NEXT_PUBLIC_SUPABASE_URL = https://xxxx.supabase.co<br />
              NEXT_PUBLIC_SUPABASE_ANON_KEY = eyJhbGciOi...
            </div>
          </li>
          <li>Di Supabase: buat bucket <b>invite</b> (Public), jalankan 4 SQL policy RLS.</li>
          <li>Vercel → <b>Deployments → Redeploy</b> (tanpa cache).</li>
        </ol>
      </div>

      <button onClick={() => window.location.reload()} className="border border-[#b5533c] bg-[#b5533c] px-6 py-3 font-bold text-white">
        Cek Ulang Koneksi
      </button>
    </div>
  );
}
