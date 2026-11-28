"use client";

import { useCallback, useEffect, useState } from "react";
import { initSettings, useSettings } from "@/lib/store";
import { buildInviteLink, buildWaUrl, DEFAULT_WA_TEMPLATE, normalizeWaPhone, renderWaMessage, type Guest } from "@/lib/guest";
import type { Settings } from "@/lib/settings";
import type { WishDTO } from "@/lib/types";
import { ATTENDANCE_LABEL } from "@/lib/types";
import { useAdminHeaders } from "./AdminShell";
import { Btn, EmptyState, Field, Panel, Pill, TabHeading, TextArea, TextInput } from "./ui";

function toastNode(msg: { text: string; tone: string } | null) {
  if (!msg) return null;
  const tones: Record<string, string> = { ok: "border-sage/60 text-sage", err: "border-terra/60 text-terra", info: "border-navy/50 text-navy" };
  return <div className={`fixed bottom-24 left-1/2 z-[120] -translate-x-1/2 border bg-[#fffdf8] px-5 py-3 text-sm font-semibold shadow-lg ${tones[msg.tone] ?? tones.info}`}>{msg.text}</div>;
}

/* ═══════════ DAFTAR TAMU ═══════════ */

export function TabGuests({ wishes }: { wishes: WishDTO[] }) {
  const cfg = useSettings();
  const { headers } = useAdminHeaders();
  const [list, setList] = useState<Guest[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [tpl, setTpl] = useState(DEFAULT_WA_TEMPLATE);
  const [msg, setMsg] = useState<{ text: string; tone: string } | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  const show = (text: string, tone = "ok") => {
    setMsg({ text, tone });
    window.setTimeout(() => setMsg(null), 3200);
  };

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/guests", { headers: headers() });
      const data = (await res.json()) as { guests?: Guest[] };
      if (data.guests) setList(data.guests);
    } catch {
      show("Gagal memuat tamu.", "err");
    }
  }, [headers]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (cfg.waTemplate) setTpl(cfg.waTemplate);
  }, [cfg.waTemplate]);

  const respondName = (n: string) => {
    const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
    const g = norm(n);
    return wishes.some((w) => {
      const wn = norm(w.name);
      return wn === g || wn.includes(g) || g.includes(wn);
    });
  };

  async function add() {
    if (!name.trim()) return show("Nama wajib diisi.", "err");
    const res = await fetch("/api/guests", { method: "POST", headers: headers(), body: JSON.stringify({ name, phone }) });
    const data = (await res.json()) as { guest?: Guest; error?: string };
    if (!res.ok || !data.guest) return show(data.error || "Gagal menambah tamu.", "err");
    setName("");
    setPhone("");
    show("Tamu ditambahkan.");
    void load();
  }

  async function remove(id: string) {
    if (!confirm("Hapus tamu ini?")) return;
    await fetch(`/api/guests?id=${id}`, { method: "DELETE", headers: headers() });
    void load();
  }

  async function markSent(id: string) {
    await fetch("/api/guests", { method: "PATCH", headers: headers(), body: JSON.stringify({ id, sent: true }) });
    void load();
  }

  async function toggleEvent(g: Guest, key: "showAkad" | "showResepsi", value: boolean) {
    await fetch("/api/guests", { method: "PATCH", headers: headers(), body: JSON.stringify({ id: g.id, [key]: value }) });
    void load();
  }

  async function saveTemplate() {
    const ok = await fetch("/api/settings", { method: "PUT", headers: headers(), body: JSON.stringify({ waTemplate: tpl }) }).then((r) => r.ok);
    show(ok ? "Template tersimpan." : "Gagal menyimpan.", ok ? "ok" : "err");
  }

  function copy(text: string) {
    navigator.clipboard?.writeText(text);
    show("Link tersalin.");
  }

  function sendWa(g: Guest) {
    const link = buildInviteLink(g);
    const msgText = renderWaMessage(tpl, {
      nama: g.name,
      link,
      mempelai: `${cfg.brideName} & ${cfg.groomName}`,
      tanggal: cfg.weddingDateLabel,
      lokasi: `${cfg.venue}, ${cfg.address}`,
    });
    window.open(buildWaUrl(g.phone, msgText), "_blank", "noopener");
    void markSent(g.id);
  }

  return (
    <div className="space-y-8">
      <TabHeading title="Daftar Tamu" sub="Kelola tamu, kirim undangan WhatsApp, dan atur visibilitas akad/resepsi per tamu." action={<Pill tone="info">{list.length} tamu</Pill>} />

      <Panel>
        <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <Field label="Nama tamu"><TextInput value={name} onChange={setName} placeholder="Bapak Budi Santoso" /></Field>
          <Field label="No. WhatsApp" hint="Format 08xx / 62xx"><TextInput value={phone} onChange={setPhone} placeholder="0812 3456 7890" /></Field>
          <Btn tone="solid" onClick={add} className="h-[46px]">+ Tambah</Btn>
        </div>
      </Panel>

      <div className="space-y-3">
        {list.length === 0 && <EmptyState>Belum ada tamu. Tambahkan di atas.</EmptyState>}
        {list.map((g) => {
          const responded = respondName(g.name);
          return (
            <div key={g.id} className="border border-dashed border-ink/20 bg-[#fffdf8]">
              <div className="flex flex-wrap items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold">{g.name}</p>
                    <span className={`rounded-full px-2 py-0.5 text-[8px] font-bold uppercase tracking-[0.1em] ${g.showAkad ? "bg-navy/15 text-navy" : "bg-ink/5 text-ink/35 line-through"}`}>Akad</span>
                    <span className={`rounded-full px-2 py-0.5 text-[8px] font-bold uppercase tracking-[0.1em] ${g.showResepsi ? "bg-terra/15 text-terra" : "bg-ink/5 text-ink/35 line-through"}`}>Resepsi</span>
                    {g.showAkad !== cfg.globalShowAkad || g.showResepsi !== cfg.globalShowResepsi ? <Pill tone="info">Override</Pill> : null}
                  </div>
                  <p className="mt-0.5 truncate font-mono text-[10px] text-ink/40">{buildInviteLink(g)}</p>
                  {g.phone && <p className="text-[10px] text-ink/40">WA: {normalizeWaPhone(g.phone)}</p>}
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {responded ? <Pill tone="ok">✓ Sudah respons</Pill> : <Pill tone="warn">Belum respons</Pill>}
                  {g.sentAt && <span className="text-[9px] font-bold uppercase tracking-[0.14em] text-ink/70">✓ Terkirim</span>}
                  <button type="button" onClick={() => setExpanded(expanded === g.id ? null : g.id)} className="text-[10px] font-bold uppercase tracking-[0.14em] text-navy/60 hover:text-terra">
                    {expanded === g.id ? "▲ Tutup" : "⚙ Acara"}
                  </button>
                  <Btn className="!px-3 !py-1.5" onClick={() => copy(buildInviteLink(g))}>Salin</Btn>
                  <Btn tone="solid" className="!px-3 !py-1.5" onClick={() => sendWa(g)}>Kirim WA</Btn>
                  <Btn tone="danger" className="!px-3 !py-1.5" onClick={() => remove(g.id)}>Hapus</Btn>
                </div>
              </div>

              {expanded === g.id && (
                <div className="border-t border-dashed border-ink/20 bg-paper/60 px-4 py-4">
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-navy/70">Visibilitas acara tamu ini</p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => toggleEvent(g, "showAkad", !g.showAkad)}
                      className={`rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] transition ${g.showAkad ? "border-terra bg-terra text-paper" : "border-ink/20 bg-ink/5 text-ink/50 line-through"}`}
                    >
                      Akad
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleEvent(g, "showResepsi", !g.showResepsi)}
                      className={`rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] transition ${g.showResepsi ? "border-terra bg-terra text-paper" : "border-ink/20 bg-ink/5 text-ink/50 line-through"}`}
                    >
                      Resepsi
                    </button>
                    <Btn
                      className="!px-3 !py-1"
                      onClick={async () => {
                        await fetch("/api/guests", { method: "PATCH", headers: headers(), body: JSON.stringify({ id: g.id, showAkad: cfg.globalShowAkad, showResepsi: cfg.globalShowResepsi }) });
                        void load();
                        show("Direset ke setting global.");
                      }}
                    >
                      ↺ Reset ke Global
                    </Btn>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <Panel>
        <h3 className="mb-3 font-hand text-3xl">Template Pesan WhatsApp</h3>
        <TextArea value={tpl} onChange={setTpl} rows={11} />
        <div className="mt-3 flex gap-2">
          <Btn tone="solid" onClick={saveTemplate}>Simpan Template</Btn>
          <Btn onClick={() => setTpl(DEFAULT_WA_TEMPLATE)}>Reset</Btn>
        </div>
        <p className="mt-3 text-xs text-ink/50">Placeholder: {"{nama}"} {"{mempelai}"} {"{tanggal}"} {"{lokasi}"} {"{link}"}</p>
      </Panel>

      {toastNode(msg)}
    </div>
  );
}

/* ═══════════ UCAPAN & RSVP ═══════════ */

export function TabWishes({ wishes, onChanged }: { wishes: WishDTO[]; onChanged: () => void }) {
  const { headers } = useAdminHeaders();
  const [filter, setFilter] = useState<"all" | "hadir" | "ragu" | "tidak">("all");
  const [msg, setMsg] = useState<{ text: string; tone: string } | null>(null);

  const show = (text: string, tone = "ok") => {
    setMsg({ text, tone });
    window.setTimeout(() => setMsg(null), 3200);
  };

  const rows = filter === "all" ? wishes : wishes.filter((w) => w.attendance === filter);

  async function remove(id: number) {
    if (!confirm("Hapus ucapan ini?")) return;
    await fetch(`/api/admin/wishes?id=${id}`, { method: "DELETE", headers: headers() });
    onChanged();
    show("Dihapus.");
  }

  function exportCsv() {
    const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
    const lines = ["id,nama,kehadiran,jumlah_tamu,ucapan,waktu", ...rows.map((r) => [r.id, esc(r.name), ATTENDANCE_LABEL[r.attendance], r.guests, esc(r.message), r.createdAt].join(","))];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "rsvp-undangan.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <div className="space-y-6">
      <TabHeading
        title="Ucapan & RSVP"
        sub="Semua ucapan yang masuk dari halaman undangan."
        action={
          <div className="flex flex-wrap gap-2">
            <Btn onClick={() => onChanged()}>Muat Ulang</Btn>
            <Btn onClick={exportCsv}>Export CSV</Btn>
          </div>
        }
      />

      <div className="flex flex-wrap gap-2">
        {(["all", "hadir", "ragu", "tidak"] as const).map((k) => (
          <button key={k} type="button" onClick={() => setFilter(k)} className={`border px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider transition ${filter === k ? "border-terra bg-terra text-paper" : "border-ink/25 text-ink/60 hover:border-terra"}`}>
            {k === "all" ? "Semua" : ATTENDANCE_LABEL[k]}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {rows.length === 0 && <EmptyState>Belum ada ucapan.</EmptyState>}
        {rows.map((w) => (
          <article key={w.id} className="flex items-start gap-4 border border-ink/15 bg-[#fffdf8] p-4">
            <div className="min-w-0 flex-1">
              <p className="font-semibold">
                {w.name} <span className="ml-2 border border-ink/25 px-2 py-0.5 text-[10px] uppercase tracking-wider text-ink/60">{ATTENDANCE_LABEL[w.attendance]} · {w.guests} tamu</span>
              </p>
              <p className="text-xs text-ink/45">{new Date(w.createdAt).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })}</p>
              {w.message && <p className="mt-2 whitespace-pre-line break-words text-sm text-ink/80">{w.message}</p>}
            </div>
            <Btn tone="danger" className="!px-3 !py-1.5" onClick={() => remove(w.id)}>Hapus</Btn>
          </article>
        ))}
      </div>
      {toastNode(msg)}
    </div>
  );
}

/* ═══════════ CLOUD SYNC ═══════════ */

type CloudStatus = {
  configured: boolean;
  url: string;
  bucket: string;
  fromEnv: boolean;
  lastSync: string | null;
  lastPull: string | null;
  dbAvailable: boolean;
  dbHint: string | null;
};

const CLOUD_LS = "ica-iwan-cloud-config-v1";

export function TabCloud({ onChanged }: { onChanged: () => void }) {
  const cfg = useSettings();
  const { headers } = useAdminHeaders();
  const [st, setSt] = useState<CloudStatus | null>(null);
  const [url, setUrl] = useState("");
  const [bucket, setBucket] = useState("invite");
  const [key, setKey] = useState("");
  const [msg, setMsg] = useState<{ text: string; tone: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const show = (text: string, tone = "ok") => {
    setMsg({ text, tone });
    window.setTimeout(() => setMsg(null), 5000);
  };

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/cloud", { headers: headers() });
      const data = (await res.json()) as CloudStatus;
      setSt(data);
      // urutan sumber: localStorage browser → DB/env server → default
      const raw = typeof window !== "undefined" ? localStorage.getItem(CLOUD_LS) : null;
      const ls = raw ? (JSON.parse(raw) as { url?: string; bucket?: string; anonKey?: string }) : null;
      setUrl(ls?.url || data.url || cfg.supabaseUrl || "");
      setBucket(ls?.bucket || data.bucket || cfg.supabaseBucket || "invite");
      setKey(ls?.anonKey || cfg.supabaseAnonKey || "");
    } catch {
      /* ignore */
    }
  }, [headers, cfg.supabaseAnonKey, cfg.supabaseBucket, cfg.supabaseUrl]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function action(a: "test" | "push" | "pull") {
    setBusy(true);
    show(a === "push" ? "Mengunggah ke Supabase…" : a === "pull" ? "Menarik data dari cloud…" : "Menguji koneksi…", "info");
    try {
      const res = await fetch(`/api/cloud?action=${a}`, {
        method: "POST",
        headers: headers(),
        body: JSON.stringify({ url: url.trim(), bucket: bucket.trim() || "invite", anonKey: key.trim() }),
      });
      const data = (await res.json()) as { ok?: boolean; hint?: string; via?: string; imported?: number; error?: string };
      if (data.ok) {
        const extra = a === "pull" ? ` (${data.imported} data)` : data.via === "postgres" ? " (via Postgres)" : "";
        show(a === "push" ? `✓ Berhasil diunggah${extra}` : a === "pull" ? `✓ Berhasil ditarik${extra}` : `✓ ${data.hint || "Koneksi berhasil"}`);
        onChanged();
        void refresh();
      } else {
        show(data.hint || data.error || "Gagal.", "err");
      }
    } catch {
      show("Gagal terhubung ke server.", "err");
    } finally {
      setBusy(false);
    }
  }

  async function saveCfg() {
    // selalu simpan lokal di browser admin ini (supaya test/push/pull tidak bergantung DB)
    try {
      localStorage.setItem(CLOUD_LS, JSON.stringify({ url: url.trim(), bucket: bucket.trim() || "invite", anonKey: key.trim() }));
    } catch {
      /* ignore */
    }

    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: headers(),
        body: JSON.stringify({ supabaseUrl: url.trim(), supabaseBucket: bucket.trim() || "invite", supabaseAnonKey: key.trim() }),
      });
      const data = (await res.json()) as { settings?: Settings; _meta?: { dbAvailable?: boolean; saved?: boolean; dbHint?: string; error?: string } };
      if (data.settings) {
        initSettings(data.settings);
      }
      if (data._meta?.saved === false && !data._meta?.dbAvailable) {
        show("Config disimpan di browser ini. Tambahkan DATABASE_URL di Vercel agar tersimpan permanen ke server.", "info");
      } else if (data._meta?.saved === false) {
        show(data._meta?.error || "Config disimpan di browser ini, tapi gagal tulis ke DB.", "info");
      } else {
        show("Konfigurasi cloud disimpan.", "ok");
      }
      onChanged();
      void refresh();
    } catch {
      show("Config disimpan di browser ini, tetapi server tidak bisa dihubungi.", "info");
    }
  }

  async function disconnect() {
    setUrl("");
    setKey("");
    setBucket("invite");
    try {
      localStorage.removeItem(CLOUD_LS);
    } catch {
      /* ignore */
    }
    await fetch("/api/settings", { method: "PUT", headers: headers(), body: JSON.stringify({ supabaseUrl: "", supabaseBucket: "invite", supabaseAnonKey: "" }) }).catch(() => {});
    show("Konfigurasi cloud dihapus.", "info");
    onChanged();
    void refresh();
  }

  return (
    <div className="space-y-8">
      <TabHeading
        title="Supabase Cloud Sync"
        sub="Sinkronkan settings, tamu, dan ucapan ke Supabase Storage (atau Postgres) agar data Vercel dan Supabase selalu sama."
        action={<Pill tone={st?.configured ? "ok" : "warn"}>{st?.configured ? "Terhubung" : "Belum diatur"}</Pill>}
      />

      <Panel>
        <div className="mb-4 grid gap-3 sm:grid-cols-3">
          <div className="border border-ink/15 p-3 text-center">
            <p className="font-note text-[10px] uppercase tracking-widest text-ink/50">Terakhir push</p>
            <p className="mt-1 text-sm font-semibold">{st?.lastSync ? new Date(st.lastSync).toLocaleString("id-ID") : "—"}</p>
          </div>
          <div className="border border-ink/15 p-3 text-center">
            <p className="font-note text-[10px] uppercase tracking-widest text-ink/50">Terakhir pull</p>
            <p className="mt-1 text-sm font-semibold">{st?.lastPull ? new Date(st.lastPull).toLocaleString("id-ID") : "—"}</p>
          </div>
          <div className="border border-ink/15 p-3 text-center">
            <p className="font-note text-[10px] uppercase tracking-widest text-ink/50">Sumber kredensial</p>
            <p className="mt-1 text-sm font-semibold">{st?.fromEnv ? "Environment variable" : st?.configured ? "Settings admin" : "—"}</p>
          </div>
        </div>

        <div className="grid gap-4">
          <Field label="Project URL" hint="https://xxxxxxxxxxx.supabase.co">
            <TextInput value={url} onChange={setUrl} placeholder="https://abcdefgh.supabase.co" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Bucket Name" hint="Harus Public."><TextInput value={bucket} onChange={setBucket} /></Field>
            <Field label="Anon Public Key" hint="Diawali eyJ… atau sb_publishable…">
              <TextInput value={key} onChange={setKey} placeholder="eyJhbGciOi…" />
            </Field>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          <Btn tone="solid" onClick={saveCfg}>Simpan Config</Btn>
          <Btn onClick={() => action("test")} disabled={busy}>Uji Koneksi</Btn>
          <Btn onClick={() => action("push")} disabled={busy}>⬆ Push ke Cloud</Btn>
          <Btn onClick={() => action("pull")} disabled={busy}>⬇ Pull dari Cloud</Btn>
          <Btn tone="danger" onClick={disconnect}>Putuskan</Btn>
        </div>
      </Panel>

      <Panel className="bg-navy/5">
        <p className="font-semibold text-navy">Cara kerja sinkronisasi</p>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-ink/70">
          <li>Setiap simpan di admin → PostgreSQL (sumber kebenaran) → otomatis di-push ke Supabase.</li>
          <li>RSVP tamu tersimpan di PostgreSQL lalu di-mirror ke Supabase (idempoten via clientRef).</li>
          <li>“Pull” menarik <code>site/snapshot.json</code> dari bucket dan mengimpor ke PostgreSQL; config lama tidak menimpa yang lebih baru.</li>
          <li>Bila storage ditolak (403), sistem otomatis fallback ke PostgREST.</li>
        </ol>
        <p className="mt-3 text-xs text-ink/55">Butuh 4 policy RLS + bucket Public — lihat file DEPLOY-GUIDE.md.</p>
      </Panel>

      {toastNode(msg)}
    </div>
  );
}

/* ═══════════ ZONA BERAHAYA ═══════════ */

export function TabDanger({ onChanged }: { onChanged: () => void }) {
  const { headers } = useAdminHeaders();
  const [confirmText, setConfirmText] = useState("");
  const [msg, setMsg] = useState<{ text: string; tone: string } | null>(null);

  const show = (text: string, tone = "ok") => {
    setMsg({ text, tone });
    window.setTimeout(() => setMsg(null), 4000);
  };

  async function wipe(target: "wishes" | "guests" | "settings") {
    if (!confirm(`Yakin menghapus ${target === "wishes" ? "semua ucapan" : target === "guests" ? "semua tamu" : "semua pengaturan"}? Tindakan ini tidak bisa dibatalkan.`)) return;
    const res = await fetch(`/api/admin/stats?target=${target}`, { method: "DELETE", headers: headers() });
    if (res.ok) {
      show("Selesai dihapus.");
      onChanged();
    } else show("Gagal.", "err");
  }

  return (
    <div className="space-y-8">
      <TabHeading title="Zona Berbahaya" sub="Tindakan di sini tidak bisa dibatalkan. Lanjutkan dengan hati-hati." />
      <div className="border border-terra/50 bg-terra/5 p-5">
        <div className="grid gap-3 sm:grid-cols-3">
          <Btn tone="danger" onClick={() => wipe("wishes")}>Hapus Semua Ucapan</Btn>
          <Btn tone="danger" onClick={() => wipe("guests")}>Hapus Daftar Tamu</Btn>
          <Btn tone="danger" onClick={() => wipe("settings")}>Reset Pengaturan</Btn>
        </div>
        <p className="mt-3 text-xs text-ink/60">Ucapan & tamu juga bisa dipulihkan lewat tombol “Pull dari Cloud” bila pernah di-push.</p>
      </div>

      <Panel>
        <Field label='Ketik RESET untuk konfirmasi reset total'>
          <TextInput value={confirmText} onChange={setConfirmText} placeholder="RESET" />
        </Field>
        <div className="mt-4">
          <Btn tone="danger" disabled={confirmText !== "RESET"} onClick={() => void wipe("settings")}>
            Reset Total Perangkat Ini
          </Btn>
        </div>
      </Panel>
      {toastNode(msg)}
    </div>
  );
}
