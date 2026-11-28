"use client";

import { useEffect, useState } from "react";
import { saveSettings, useSettings } from "@/lib/store";
import { art } from "@/lib/config";
import type { Settings } from "@/lib/settings";
import { Btn, EmptyState, Field, Panel, Pill, TabHeading, TextArea, TextInput, Toggle, ToggleRow } from "./ui";

function useToast() {
  const [msg, setMsg] = useState<{ text: string; tone: "ok" | "err" | "info" } | null>(null);
  const show = (text: string, tone: "ok" | "err" | "info" = "ok") => {
    setMsg({ text, tone });
    window.setTimeout(() => setMsg(null), 3500);
  };
  return { msg, show };
}

async function patch(p: Partial<Settings>): Promise<boolean> {
  return saveSettings(p);
}

/* ═══════════ STATISTIK ═══════════ */

type Stats = {
  totalWishes: number;
  responded: number;
  guestsHadir: number;
  ragu: number;
  tidak: number;
  totalGuests: number;
  sent: number;
  avgGuests: number;
};

type StatsResp = {
  stats?: Stats;
  cloudReady?: boolean;
  error?: string;
  dbAvailable?: boolean;
  dbHint?: string | null;
};

export function TabStats({ onNavigate }: { onNavigate: (t: string) => void }) {
  const cfg = useSettings();
  const [stats, setStats] = useState<Stats | null>(null);
  const [cloudReady, setCloudReady] = useState(false);
  const [dbAvailable, setDbAvailable] = useState(true);
  const [dbHint, setDbHint] = useState<string | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    const pin = sessionStorage.getItem("ica-iwan-admin-pin") || "";
    fetch("/api/admin/stats", { headers: { "x-admin-pin": pin } })
      .then((r) => r.json())
      .then((d: StatsResp) => {
        if (d.stats) setStats(d.stats);
        else setErr(d.error || "Gagal memuat statistik.");
        setCloudReady(!!d.cloudReady);
        setDbAvailable(d.dbAvailable !== false);
        setDbHint(d.dbHint ?? null);
      })
      .catch(() => setErr("Gagal terhubung ke server."));
  }, []);

  const cards = [
    { l: "Respons masuk", n: stats?.totalWishes ?? "–", tone: "text-terra" },
    { l: "Tamu hadir", n: stats?.guestsHadir ?? "–", tone: "text-sage" },
    { l: "Masih ragu", n: stats?.ragu ?? "–", tone: "text-navy" },
    { l: "Daftar tamu", n: stats?.totalGuests ?? "–", tone: "text-ink" },
  ];

  return (
    <div className="space-y-8">
      <TabHeading title="Statistik" sub="Ringkasan respons RSVP, ucapan, dan kesiapan undangan." />
      {err && <EmptyState>{err}</EmptyState>}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {cards.map((c) => (
          <div key={c.l} className="border border-ink/15 bg-[#fffdf8] p-4 text-center">
            <p className={`font-hand text-5xl leading-none ${c.tone}`}>{c.n}</p>
            <p className="mt-1 font-note text-[11px] uppercase tracking-widest text-ink/55">{c.l}</p>
          </div>
        ))}
      </div>

      {!dbAvailable && <EmptyState>{dbHint || "DATABASE_URL belum di-set di Vercel atau database tidak bisa dihubungi."}</EmptyState>}

      <Panel>
        <h3 className="font-hand text-3xl">Kesiapan</h3>
        <ul className="mt-3 space-y-2 text-sm">
          <li className="flex items-center justify-between gap-3 border-b border-dashed border-ink/15 pb-2">
            Database Vercel <Pill tone={dbAvailable ? "ok" : "warn"}>{dbAvailable ? "Aktif" : "Belum siap"}</Pill>
          </li>
          <li className="flex items-center justify-between gap-3 border-b border-dashed border-ink/15 pb-2">
            Supabase Cloud Sync <Pill tone={cloudReady ? "ok" : "warn"}>{cloudReady ? "Terhubung" : "Belum diatur"}</Pill>
          </li>
          <li className="flex items-center justify-between gap-3 border-b border-dashed border-ink/15 pb-2">
            Terakhir sinkron <span className="text-ink/60">{cfg.lastSync ? new Date(cfg.lastSync).toLocaleString("id-ID") : "belum pernah"}</span>
          </li>
          <li className="flex items-center justify-between gap-3">
            Ucapan terakhir <span className="text-ink/60">{cfg.updatedAt ? new Date(cfg.updatedAt).toLocaleString("id-ID") : "—"}</span>
          </li>
        </ul>
        <div className="mt-5 flex flex-wrap gap-2">
          <Btn onClick={() => onNavigate("guests")}>Kelola Tamu</Btn>
          <Btn onClick={() => onNavigate("wishes")}>Lihat Ucapan</Btn>
          <Btn onClick={() => onNavigate("cloud")} tone="solid">Cloud Sync →</Btn>
        </div>
      </Panel>

      <Panel>
        <h3 className="font-hand text-3xl">Pintasan</h3>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <Btn onClick={() => onNavigate("settings")}>Edit Data Pasangan</Btn>
          <Btn onClick={() => onNavigate("sections")}>Toggle Section</Btn>
          <Btn onClick={() => onNavigate("dress")}>Ubah Dress Code</Btn>
        </div>
      </Panel>
    </div>
  );
}

/* ═══════════ PENGATURAN ACARA ═══════════ */

export function TabSettings() {
  const cfg = useSettings();
  const { msg, show } = useToast();
  const [f, setF] = useState<Settings>(cfg);
  const [busy, setBusy] = useState(false);

  useEffect(() => setF(cfg), [cfg]);
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setF((p) => ({ ...p, [k]: v }));

  async function save() {
    setBusy(true);
    const ok = await patch({ ...f, updatedAt: Date.now() });
    setBusy(false);
    show(ok ? "Tersimpan." : "Gagal menyimpan.", ok ? "ok" : "err");
  }

  return (
    <div className="space-y-8">
      <TabHeading
        title="Pengaturan Acara"
        sub="Data pasangan, jadwal, lokasi, dan media. Tersimpan di database lalu disinkronkan ke Supabase bila terhubung."
        action={<Btn tone="solid" onClick={save} disabled={busy}>{busy ? "Menyimpan…" : "Simpan"}</Btn>}
      />

      <Panel>
        <h3 className="mb-4 font-hand text-3xl">Mempelai</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nama mempelai wanita"><TextInput value={f.brideName} onChange={(v) => set("brideName", v)} /></Field>
          <Field label="Nama panggilan"><TextInput value={f.brideNick} onChange={(v) => set("brideNick", v)} /></Field>
          <Field label="Orang tua (wanita)"><TextInput value={f.brideParents} onChange={(v) => set("brideParents", v)} /></Field>
          <Field label="Foto mempelai (URL)" hint="Kosongkan untuk pakai ilustrasi bawaan."><TextInput value={f.bridePhoto} onChange={(v) => set("bridePhoto", v)} placeholder="https://…" /></Field>
          <Field label="Nama mempelai pria"><TextInput value={f.groomName} onChange={(v) => set("groomName", v)} /></Field>
          <Field label="Nama panggilan"><TextInput value={f.groomNick} onChange={(v) => set("groomNick", v)} /></Field>
          <Field label="Orang tua (pria)"><TextInput value={f.groomParents} onChange={(v) => set("groomParents", v)} /></Field>
          <Field label="Foto mempelai (URL)"><TextInput value={f.groomPhoto} onChange={(v) => set("groomPhoto", v)} placeholder="https://…" /></Field>
        </div>
      </Panel>

      <Panel>
        <h3 className="mb-4 font-hand text-3xl">Tanggal & Waktu</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Tanggal nikah (ISO)"><TextInput value={f.weddingDate} onChange={(v) => set("weddingDate", v)} placeholder="2026-11-21T09:00:00+07:00" /></Field>
          <Field label="Label tanggal"><TextInput value={f.weddingDateLabel} onChange={(v) => set("weddingDateLabel", v)} /></Field>
          <Field label="Jam akad"><TextInput value={f.akadTime} onChange={(v) => set("akadTime", v)} /></Field>
          <Field label="Tempat akad"><TextInput value={f.akadPlace} onChange={(v) => set("akadPlace", v)} /></Field>
          <Field label="Jam resepsi"><TextInput value={f.resepsiTime} onChange={(v) => set("resepsiTime", v)} /></Field>
          <Field label="Tempat resepsi"><TextInput value={f.resepsiPlace} onChange={(v) => set("resepsiPlace", v)} /></Field>
          <Field label="Catatan resepsi" ><TextInput value={f.resepsiNote} onChange={(v) => set("resepsiNote", v)} /></Field>
          <Field label="PIN Admin" hint="Untuk masuk panel ini."><TextInput value={f.adminPin} onChange={(v) => set("adminPin", v)} /></Field>
        </div>
      </Panel>

      <Panel>
        <h3 className="mb-4 font-hand text-3xl">Lokasi</h3>
        <div className="grid gap-4">
          <Field label="Nama venue"><TextInput value={f.venue} onChange={(v) => set("venue", v)} /></Field>
          <Field label="Alamat"><TextArea value={f.address} onChange={(v) => set("address", v)} rows={2} /></Field>
          <Field label="URL Google Maps"><TextInput value={f.mapsUrl} onChange={(v) => set("mapsUrl", v)} /></Field>
          <Field label="Embed Maps (iframe src)" hint="Dipakai bila toggle Peta Embed aktif."><TextInput value={f.mapsEmbed} onChange={(v) => set("mapsEmbed", v)} placeholder="https://www.google.com/maps/embed?…" /></Field>
        </div>
        <div className="mt-5 flex items-center justify-between gap-4 border-t border-dashed border-ink/15 pt-4">
          <div>
            <p className="font-semibold">Tampilkan peta embed</p>
            <p className="text-[13px] text-ink/60">Ganti tombol maps dengan iframe Google Maps.</p>
          </div>
          <Toggle on={f.showMapsEmbed} onChange={(v) => set("showMapsEmbed", v)} label="Peta embed" />
        </div>
      </Panel>

      <Panel>
        <h3 className="mb-4 font-hand text-3xl">Media & Musik</h3>
        <div className="grid gap-4">
          <Field label="Foto cover / hero (URL)"><TextInput value={f.heroCoverPhoto} onChange={(v) => set("heroCoverPhoto", v)} placeholder={art.hero} /></Field>
          <Field label="Foto penutup (URL)"><TextInput value={f.closingPhoto} onChange={(v) => set("closingPhoto", v)} placeholder={art.closing} /></Field>
          <Field label="Foto kalender (opsional)" hint="Kosongkan untuk memakai grid kalender bawaan."><TextInput value={f.calendarPhoto} onChange={(v) => set("calendarPhoto", v)} /></Field>
          <Field label="Musik latar (URL mp3)" hint="Kosongkan untuk memakai musik bawaan dari browser."><TextInput value={f.musicSrc} onChange={(v) => set("musicSrc", v)} placeholder="https://…/music.mp3" /></Field>
          <Field label="Foto galeri — pisahkan dengan koma" hint="Menggantikan galeri bawaan bila diisi.">
            <TextArea value={f.galleryPhotos.join(", ")} onChange={(v) => set("galleryPhotos", v.split(",").map((x) => x.trim()).filter(Boolean))} rows={2} />
          </Field>
          <Field label="Foto love story — pisahkan dengan koma" hint="5 foto, sesuai urutan cerita.">
            <TextArea value={(f.storyPhotos ?? []).join(", ")} onChange={(v) => set("storyPhotos", v.split(",").map((x) => x.trim()).filter(Boolean))} rows={2} />
          </Field>
        </div>
        <div className="mt-5 space-y-3 border-t border-dashed border-ink/15 pt-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="font-semibold">Voice note (pesan suara)</p>
              <p className="text-[13px] text-ink/60">Tampilkan pemutar audio pesan dari pasangan.</p>
            </div>
            <Toggle on={f.showVoiceNote && f.voiceNoteEnabled} onChange={(v) => setF((p) => ({ ...p, showVoiceNote: v, voiceNoteEnabled: v }))} label="Voice note" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Judul voice note"><TextInput value={f.voiceNoteTitle} onChange={(v) => set("voiceNoteTitle", v)} /></Field>
            <Field label="Voice note (URL mp3)"><TextInput value={f.voiceNoteSrc} onChange={(v) => set("voiceNoteSrc", v)} /></Field>
          </div>
        </div>
      </Panel>

      <Panel>
        <h3 className="mb-4 font-hand text-3xl">Template WhatsApp</h3>
        <TextArea value={f.waTemplate} onChange={(v) => set("waTemplate", v)} rows={10} />
        <p className="mt-2 text-xs text-ink/50">Placeholder: {"{nama}"} {"{mempelai}"} {"{tanggal}"} {"{lokasi}"} {"{link}"}</p>
      </Panel>

      {msg && <div className="fixed bottom-6 left-1/2 z-[120] -translate-x-1/2 border border-ink/20 bg-[#fffdf8] px-5 py-3 text-sm font-semibold shadow-lg">{msg.text}</div>}
    </div>
  );
}

/* ═══════════ TAMPILAN SECTION ═══════════ */

const SECTIONS: { key: keyof Settings; label: string; desc: string }[] = [
  { key: "showRsvp", label: "RSVP & Ucapan", desc: "Form konfirmasi kehadiran dan kolom ucapan tamu." },
  { key: "showGifts", label: "Amplop Digital / Kirim Hadiah", desc: "Nomor rekening & e-wallet untuk tamu." },
  { key: "showStory", label: "Perjalanan Cinta (Love Story)", desc: "Timeline perjalanan pasangan dengan foto." },
  { key: "showDressCode", label: "Dress Code", desc: "Panduan warna & busana untuk tamu." },
  { key: "showGallery", label: "Galeri Foto", desc: "Grid galeri dengan lightbox." },
  { key: "showSaveCalendar", label: "Simpan ke Kalender", desc: "Tombol Google Calendar / iCal." },
  { key: "showMapsEmbed", label: "Peta Lokasi (Embed)", desc: "Google Maps tersemat (perlu isi iframe src)." },
  { key: "showVoiceNote", label: "Pesan Suara (Voice Note)", desc: "Player audio pesan suara dari pasangan." },
];

export function TabSections() {
  const cfg = useSettings();
  const { msg, show } = useToast();
  const [local, setLocal] = useState(cfg);
  useEffect(() => setLocal(cfg), [cfg]);

  async function toggle(key: keyof Settings) {
    const val = !(local[key] as boolean);
    setLocal((p) => ({ ...p, [key]: val }));
    const ok = await patch({ [key]: val } as Partial<Settings>);
    show(ok ? "Tersimpan & disinkronkan." : "Gagal menyimpan.", ok ? "ok" : "err");
  }

  return (
    <div className="space-y-8">
      <TabHeading title="Tampilkan / Sembunyikan Section" sub="Aktifkan atau nonaktifkan bagian undangan. Perubahan langsung tersimpan ke database dan cloud." />
      <Panel className="divide-y divide-ink/15">
        {SECTIONS.map(({ key, label, desc }) => (
          <ToggleRow key={key as string} label={label} desc={desc} on={!!local[key]} onChange={() => void toggle(key)} />
        ))}
      </Panel>
      <Panel className="bg-navy/5">
        <p className="font-semibold text-navy">Catatan</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink/70">
          <li>Toggle langsung tersimpan ke PostgreSQL dan disinkronkan ke Supabase bila terhubung.</li>
          <li>Tamu melihat perubahan setelah memuat ulang / polling.</li>
          <li>Section yang dimatikan tidak menghapus data — bisa dinyalakan kembali kapan saja.</li>
        </ul>
      </Panel>
      {msg && <div className="fixed bottom-6 left-1/2 z-[120] -translate-x-1/2 border border-ink/20 bg-[#fffdf8] px-5 py-3 text-sm font-semibold shadow-lg">{msg.text}</div>}
    </div>
  );
}

/* ═══════════ DRESS CODE ═══════════ */

export function TabDress() {
  const cfg = useSettings();
  const { msg, show } = useToast();
  const [f, setF] = useState<Settings>(cfg);
  const [busy, setBusy] = useState(false);
  useEffect(() => setF(cfg), [cfg]);
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setF((p) => ({ ...p, [k]: v }));

  const listToText = (a: string[]) => a.join("\n");
  const textToList = (t: string) => t.split("\n").map((x) => x.trim()).filter(Boolean);

  async function save() {
    setBusy(true);
    const ok = await patch({ ...f, updatedAt: Date.now() });
    setBusy(false);
    show(ok ? "Tersimpan." : "Gagal menyimpan.", ok ? "ok" : "err");
  }

  return (
    <div className="space-y-8">
      <TabHeading title="Dress Code" sub="Seluruh isi section “Palet Tamu” di halaman undangan." action={<Btn tone="solid" onClick={save} disabled={busy}>{busy ? "Menyimpan…" : "Simpan"}</Btn>} />
      <Panel>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Kicker"><TextInput value={f.dressKicker} onChange={(v) => set("dressKicker", v)} /></Field>
          <Field label="Judul"><TextInput value={f.dressTitle} onChange={(v) => set("dressTitle", v)} /></Field>
          <Field label="Aside"><TextInput value={f.dressAside} onChange={(v) => set("dressAside", v)} /></Field>
          <Field label="Catatan"><TextInput value={f.dressNote} onChange={(v) => set("dressNote", v)} /></Field>
        </div>
      </Panel>

      <Panel>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-hand text-3xl">Palet Warna</h3>
          <Btn onClick={() => set("dressSwatches", [...f.dressSwatches, { name: "Warna Baru", hex: "#7D8471" }])}>+ Tambah Warna</Btn>
        </div>
        <div className="space-y-3">
          {f.dressSwatches.map((sw, i) => (
            <div key={i} className="flex flex-wrap items-center gap-3 border border-dashed border-ink/20 p-3">
              <input type="color" value={sw.hex} onChange={(e) => set("dressSwatches", f.dressSwatches.map((x, j) => (j === i ? { ...x, hex: e.target.value } : x)))} className="h-10 w-14 cursor-pointer border border-ink/20 bg-transparent" aria-label="Warna" />
              <div className="min-w-[10rem] flex-1">
                <TextInput value={sw.name} onChange={(v) => set("dressSwatches", f.dressSwatches.map((x, j) => (j === i ? { ...x, name: v } : x)))} />
              </div>
              <span className="text-xs tabular text-ink/50">{sw.hex}</span>
              <Btn tone="danger" onClick={() => set("dressSwatches", f.dressSwatches.filter((_, j) => j !== i))}>Hapus</Btn>
            </div>
          ))}
        </div>
      </Panel>

      <div className="grid gap-6 md:grid-cols-2">
        <Panel>
          <h3 className="mb-3 font-hand text-3xl">Untuk Pria</h3>
          <Field label="Saran (satu baris per poin)">
            <TextArea value={listToText(f.dressMaleDos)} onChange={(v) => set("dressMaleDos", textToList(v))} rows={5} />
          </Field>
          <div className="mt-4">
            <Field label="Hindari"><TextInput value={f.dressMaleDont} onChange={(v) => set("dressMaleDont", v)} /></Field>
          </div>
        </Panel>
        <Panel>
          <h3 className="mb-3 font-hand text-3xl">Untuk Wanita</h3>
          <Field label="Saran (satu baris per poin)">
            <TextArea value={listToText(f.dressFemaleDos)} onChange={(v) => set("dressFemaleDos", textToList(v))} rows={5} />
          </Field>
          <div className="mt-4">
            <Field label="Hindari"><TextInput value={f.dressFemaleDont} onChange={(v) => set("dressFemaleDont", v)} /></Field>
          </div>
        </Panel>
      </div>
      {msg && <div className="fixed bottom-6 left-1/2 z-[120] -translate-x-1/2 border border-ink/20 bg-[#fffdf8] px-5 py-3 text-sm font-semibold shadow-lg">{msg.text}</div>}
    </div>
  );
}

/* ═══════════ AMPOLOP DIGITAL ═══════════ */

export function TabGifts() {
  const cfg = useSettings();
  const { msg, show } = useToast();
  const [f, setF] = useState<Settings>(cfg);
  const [busy, setBusy] = useState(false);
  useEffect(() => setF(cfg), [cfg]);
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setF((p) => ({ ...p, [k]: v }));

  async function save() {
    setBusy(true);
    const ok = await patch({ ...f, updatedAt: Date.now() });
    setBusy(false);
    show(ok ? "Tersimpan." : "Gagal menyimpan.", ok ? "ok" : "err");
  }

  return (
    <div className="space-y-8">
      <TabHeading
        title="Amplop Digital"
        sub="Kelola nomor rekening & e-wallet yang tampil di undangan."
        action={<Btn tone="solid" onClick={save} disabled={busy}>{busy ? "Menyimpan…" : "Simpan"}</Btn>}
      />
      <Panel>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-hand text-3xl">Rekening</h3>
          <Btn onClick={() => set("gifts", [...f.gifts, { bank: "Bank Baru", number: "", holder: "", kind: "Rekening Tabungan" }])}>+ Tambah</Btn>
        </div>
        <div className="space-y-4">
          {f.gifts.map((g, i) => (
            <div key={i} className="border border-dashed border-ink/20 p-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Bank / Platform"><TextInput value={g.bank} onChange={(v) => set("gifts", f.gifts.map((x, j) => (j === i ? { ...x, bank: v } : x)))} /></Field>
                <Field label="Jenis"><TextInput value={g.kind} onChange={(v) => set("gifts", f.gifts.map((x, j) => (j === i ? { ...x, kind: v } : x)))} /></Field>
                <Field label="Nomor"><TextInput value={g.number} onChange={(v) => set("gifts", f.gifts.map((x, j) => (j === i ? { ...x, number: v } : x)))} /></Field>
                <Field label="Atas Nama"><TextInput value={g.holder} onChange={(v) => set("gifts", f.gifts.map((x, j) => (j === i ? { ...x, holder: v } : x)))} /></Field>
              </div>
              <div className="mt-3 text-right">
                <Btn tone="danger" onClick={() => set("gifts", f.gifts.filter((_, j) => j !== i))}>Hapus</Btn>
              </div>
            </div>
          ))}
          {f.gifts.length === 0 && <EmptyState>Belum ada rekening.</EmptyState>}
        </div>
      </Panel>
      <Panel>
        <Field label="Alamat kirim kado">
          <TextArea value={f.kadoAddress} onChange={(v) => set("kadoAddress", v)} rows={2} />
        </Field>
      </Panel>
      {msg && <div className="fixed bottom-6 left-1/2 z-[120] -translate-x-1/2 border border-ink/20 bg-[#fffdf8] px-5 py-3 text-sm font-semibold shadow-lg">{msg.text}</div>}
    </div>
  );
}
