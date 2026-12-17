"use client";

import { useCallback, useEffect, useState } from "react";
import type { Health } from "@/lib/api";
import { useArt } from "@/lib/art";
import { mergeSettings, resolveOrder, SECTION_LABEL, type GiftAccount, type SectionId, type Settings } from "@/lib/settings";
import { ATTENDANCE_LABEL, hasUcapan, isRsvp, type WishDTO } from "@/lib/types";
import { SortList } from "./sortable";
import { AreaF, Card, C, ColorF, Field, ImageSlot, Pill, TextF, ToggleRow, useAdmin, type TabProps } from "./ui";

/* ═════════════ RINGKASAN ═════════════ */

export function RingkasanTab({ cfg, wishes, goto }: TabProps & { wishes: WishDTO[]; goto: (t: string) => void }) {
  const { api, toast } = useAdmin();
  const [health, setHealth] = useState<Health | null>(null);
  useEffect(() => {
    api.health().then(setHealth).catch(() => setHealth({ ok: false, driver: "none", hint: "Gagal memeriksa koneksi." }));
  }, [api]);

  // RSVP dan ucapan dipisah: hanya entri RSVP yang dihitung sebagai kehadiran
  const rsvps = wishes.filter(isRsvp);
  const hadir = rsvps.filter((w) => w.attendance === "hadir").reduce((n, w) => n + w.guests, 0);
  const ragu = rsvps.filter((w) => w.attendance === "ragu").length;
  const tidak = rsvps.filter((w) => w.attendance === "tidak").length;
  const link = typeof window !== "undefined" ? `${window.location.origin}/` : ""; // selalu halaman undangan, bukan /admin

  const todo: { ok: boolean; label: string; tab: string }[] = [
    { ok: !!cfg.heroCoverPhoto, label: "Foto sampul pasangan", tab: "gambar" },
    { ok: !!cfg.bridePhoto && !!cfg.groomPhoto, label: "Foto kedua mempelai", tab: "gambar" },
    { ok: !!cfg.mapsPhoto, label: "Gambar peta lokasi (sekarang ilustrasi bawaan)", tab: "gambar" },
    { ok: !!cfg.musicSrc, label: "File musik latar (sekarang memakai musik bawaan)", tab: "musik" },
    { ok: !!cfg.voiceNoteSrc && cfg.showVoiceNote, label: "Voice note untuk tamu", tab: "musik" },
    { ok: !!health?.ok, label: "Terhubung ke Supabase (agar tamu lain bisa melihat undangan)", tab: "koneksi" },
  ];

  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { n: rsvps.length, l: "Total RSVP", c: "text-terra" },
          { n: hadir, l: "Tamu hadir", c: "text-emerald-600" },
          { n: ragu, l: "Masih ragu", c: "text-sky-600" },
          { n: tidak, l: "Berhalangan", c: "text-stone-500" },
        ].map((s) => (
          <div key={s.l} className={`${C.card} text-center`}>
            <p className={`text-4xl font-bold tabular-nums ${s.c}`}>{s.n}</p>
            <p className="mt-1 text-xs text-stone-500">{s.l}</p>
          </div>
        ))}
      </div>

      <Card title="Link undangan umum" desc="Untuk link yang dipersonalisasi per tamu (Akad+Resepsi / Resepsi saja), buka tab Tamu & Kirim.">
        <div className="flex gap-2">
          <input readOnly value={link} className={`${C.input} font-mono text-xs`} onFocus={(e) => e.currentTarget.select()} />
          <button
            type="button"
            className={`${C.btn} ${C.primary} flex-none`}
            onClick={() => {
              void navigator.clipboard?.writeText(link);
              toast("Link disalin.");
            }}
          >
            Salin
          </button>
        </div>
      </Card>

      <Card title="Yang perlu dilengkapi" desc="Klik item untuk langsung menuju pengaturannya.">
        <ul className="divide-y divide-stone-100">
          {todo.map((t) => (
            <li key={t.label}>
              <button type="button" onClick={() => goto(t.tab)} className="flex w-full items-center gap-3 py-2.5 text-left text-sm hover:text-terra">
                <span className={`grid h-5 w-5 flex-none place-items-center rounded-full text-[11px] font-bold ${t.ok ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>{t.ok ? "✓" : "!"}</span>
                <span className={t.ok ? "text-stone-400 line-through" : "font-semibold text-stone-700"}>{t.label}</span>
              </button>
            </li>
          ))}
        </ul>
      </Card>

      <Card title="Ucapan terbaru">
        {wishes.filter(hasUcapan).slice(0, 5).map((w) => (
          <div key={w.id} className="border-b border-stone-100 py-2 last:border-0">
            <p className="text-sm font-semibold">
              {w.name} <span className="font-normal text-stone-400">— {w.kind === "ucapan" ? "Ucapan" : ATTENDANCE_LABEL[w.attendance]}</span>
            </p>
            {w.message && <p className="mt-0.5 line-clamp-2 text-xs text-stone-500">{w.message}</p>}
          </div>
        ))}
        {!wishes.some(hasUcapan) && <p className="text-sm text-stone-400">Belum ada ucapan masuk.</p>}
      </Card>
    </>
  );
}

/* ═════════════ PASANGAN & ACARA ═════════════ */

const parseIso = (iso: string) => {
  const m = iso.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/);
  return { date: m?.[1] ?? "", time: m?.[2] ?? "09:00" };
};
const toIso = (date: string, time: string) => `${date}T${time}:00+07:00`;
const dateLabel = (iso: string) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" }).format(d);
};

export function AcaraTab({ cfg, set }: TabProps) {
  const A = useArt();
  const a = parseIso(cfg.weddingDate);
  const r = parseIso(cfg.resepsiDate || cfg.weddingDate);

  const setDate = (d: string) => {
    if (!d) return;
    set({ weddingDate: toIso(d, a.time), resepsiDate: toIso(d, r.time), weddingDateLabel: dateLabel(toIso(d, a.time)) });
  };

  return (
    <>
      <Card title="Mempelai Wanita" focusId="mempelai">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nama lengkap">
            <TextF value={cfg.brideName} onChange={(v) => set({ brideName: v })} />
          </Field>
          <Field label="Nama panggilan">
            <TextF value={cfg.brideNick} onChange={(v) => set({ brideNick: v })} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Orang tua">
              <TextF value={cfg.brideParents} onChange={(v) => set({ brideParents: v })} />
            </Field>
          </div>
          <div className="grid gap-4 sm:col-span-2 sm:grid-cols-2">
            <ImageSlot label="Foto" slot="bride" aspect={1} value={cfg.bridePhoto} onChange={(v) => set({ bridePhoto: v })} fallback={A.bride} hint="Rasio kotak (1:1) — tampil di dalam lingkaran." />
            <ImageSlot label="Foto asli (saat ditahan)" slot="bride-real" aspect={1} value={cfg.bridePhotoReal} onChange={(v) => set({ bridePhotoReal: v })} hint="Tampil selama foto ditekan/ditahan tamu, kembali ke foto awal saat dilepas. Kosongkan untuk menonaktifkan." resetLabel="Hapus foto asli" />
          </div>
        </div>
      </Card>

      <Card title="Mempelai Pria" focusId="mempelai">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nama lengkap">
            <TextF value={cfg.groomName} onChange={(v) => set({ groomName: v })} />
          </Field>
          <Field label="Nama panggilan">
            <TextF value={cfg.groomNick} onChange={(v) => set({ groomNick: v })} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Orang tua">
              <TextF value={cfg.groomParents} onChange={(v) => set({ groomParents: v })} />
            </Field>
          </div>
          <div className="grid gap-4 sm:col-span-2 sm:grid-cols-2">
            <ImageSlot label="Foto" slot="groom" aspect={1} value={cfg.groomPhoto} onChange={(v) => set({ groomPhoto: v })} fallback={A.groom} hint="Rasio kotak (1:1) — tampil di dalam lingkaran." />
            <ImageSlot label="Foto asli (saat ditahan)" slot="groom-real" aspect={1} value={cfg.groomPhotoReal} onChange={(v) => set({ groomPhotoReal: v })} hint="Tampil selama foto ditekan/ditahan tamu, kembali ke foto awal saat dilepas. Kosongkan untuk menonaktifkan." resetLabel="Hapus foto asli" />
          </div>
        </div>
      </Card>

      <Card title="Tanggal & Waktu" desc="Mengubah tanggal otomatis memperbarui hitung mundur, kalender, dan label tanggal di seluruh undangan." focusId="tanggal">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Tanggal acara">
            <TextF type="date" value={a.date} onChange={setDate} />
          </Field>
          <Field label="Jam mulai akad (WIB)">
            <TextF type="time" value={a.time} onChange={(t) => set({ weddingDate: toIso(a.date, t) })} />
          </Field>
          <Field label="Jam mulai resepsi (WIB)" hint="Dipakai tamu “Resepsi saja”">
            <TextF type="time" value={r.time} onChange={(t) => set({ resepsiDate: toIso(a.date, t) })} />
          </Field>
          <div className="sm:col-span-3">
            <Field label="Label tanggal (tampil di undangan)">
              <div className="flex gap-2">
                <TextF value={cfg.weddingDateLabel} onChange={(v) => set({ weddingDateLabel: v })} />
                <button type="button" className={`${C.btn} ${C.outline} flex-none`} onClick={() => set({ weddingDateLabel: dateLabel(cfg.weddingDate) })}>
                  Isi otomatis
                </button>
              </div>
            </Field>
          </div>
        </div>
      </Card>

      <Card title="🕌 Akad Nikah & 🥂 Resepsi" focusId="acara">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Akad — jam">
            <TextF value={cfg.akadTime} onChange={(v) => set({ akadTime: v })} />
          </Field>
          <Field label="Akad — tempat">
            <TextF value={cfg.akadPlace} onChange={(v) => set({ akadPlace: v })} />
          </Field>
          <Field label="Resepsi — jam">
            <TextF value={cfg.resepsiTime} onChange={(v) => set({ resepsiTime: v })} />
          </Field>
          <Field label="Resepsi — tempat">
            <TextF value={cfg.resepsiPlace} onChange={(v) => set({ resepsiPlace: v })} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Catatan resepsi (mis. dress code)">
              <TextF value={cfg.resepsiNote} onChange={(v) => set({ resepsiNote: v })} />
            </Field>
          </div>
        </div>
      </Card>

      <Card title="📍 Lokasi & Peta" focusId="acara">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nama venue">
            <TextF value={cfg.venue} onChange={(v) => set({ venue: v })} />
          </Field>
          <Field label="Link Google Maps">
            <TextF value={cfg.mapsUrl} onChange={(v) => set({ mapsUrl: v })} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Alamat lengkap">
              <TextF value={cfg.address} onChange={(v) => set({ address: v })} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <ImageSlot
              label="Gambar peta lokasi"
              slot="maps"
              thumb="h-28 w-40"
              value={cfg.mapsPhoto}
              onChange={(v) => set({ mapsPhoto: v })}
              resetLabel="Hapus gambar peta"
              hint="Unggah screenshot peta / denah lokasi (rasio bebas). Tampil di kartu Lokasi Acara; bila diketuk tamu, Google Maps terbuka."
            />
          </div>
          <div className="sm:col-span-2">
            <Field label="Iframe Google Maps (opsional)" hint="Tempel link embed (https://www.google.com/maps/embed?...) lalu aktifkan di bawah.">
              <AreaF value={cfg.mapsEmbed} onChange={(v) => set({ mapsEmbed: v })} rows={2} />
            </Field>
            <ToggleRow label="Tampilkan peta interaktif (embed)" on={cfg.showMapsEmbed} onChange={(v) => set({ showMapsEmbed: v })} />
          </div>
        </div>
      </Card>

      <Card title="🔒 Keamanan">
        <Field label="Ganti PIN admin" hint="Kosongkan bila tidak ingin mengganti. PIN baru (min. 4 karakter) berlaku setelah Simpan & Terbitkan. PIN disimpan sebagai hash dan tidak pernah ditampilkan ulang.">
          <TextF type="password" value={cfg.adminPin} onChange={(v) => set({ adminPin: v })} placeholder="PIN baru" />
        </Field>
      </Card>
    </>
  );
}

/* ═════════════ TEKS & SECTION ═════════════ */

const SECTIONS: { key: keyof Settings; label: string; desc: string }[] = [
  { key: "showStory", label: "Love Story", desc: "Linimasa perjalanan cinta dengan foto." },
  { key: "showGallery", label: "Galeri foto", desc: "Foto berbingkai dengan lightbox." },
  { key: "showDressCode", label: "Dress code", desc: "Panduan warna & busana tamu." },
  { key: "showRsvp", label: "RSVP", desc: "Formulir konfirmasi kehadiran (hadir / tidak / ragu + jumlah tamu)." },
  { key: "showUcapan", label: "Ucapan & doa", desc: "Formulir ucapan terpisah + dinding doa dari tamu." },
  { key: "showGifts", label: "Amplop digital", desc: "Nomor rekening & e-wallet." },
  { key: "showSaveCalendar", label: "Tombol simpan ke kalender", desc: "Google Calendar / iCal." },
  { key: "showAdminLink", label: "Tautan “Admin Panel” di footer", desc: "Matikan agar tamu tidak melihat tautan admin." },
];

const TEXT_FIELDS: { key: keyof Settings["texts"]; label: string; rows?: number }[] = [
  { key: "salam", label: "Salam pembuka" },
  { key: "intro", label: "Paragraf pembuka", rows: 4 },
  { key: "quote", label: "Kutipan / ayat", rows: 3 },
  { key: "quoteSource", label: "Sumber kutipan" },
  { key: "closingKicker", label: "Penutup — kalimat kecil" },
  { key: "closingTitle", label: "Penutup — judul" },
  { key: "closingText", label: "Penutup — paragraf", rows: 3 },
  { key: "rsvpDeadline", label: "Batas konfirmasi RSVP" },
  { key: "hashtag", label: "Hashtag" },
  { key: "coverNote", label: "Catatan di sampul" },
  { key: "footerNote", label: "Tulisan kecil paling bawah", rows: 2 },
];

/** Apakah section sedang tampil di undangan (untuk penanda di daftar urutan). */
function sectionOn(cfg: Settings, id: SectionId): boolean {
  switch (id) {
    case "cerita": return cfg.showStory;
    case "galeri": return cfg.showGallery;
    case "dresscode": return cfg.showDressCode;
    case "voice": return cfg.showVoiceNote && cfg.voiceNoteEnabled && !!cfg.voiceNoteSrc;
    case "rsvp": return cfg.showRsvp;
    case "stay": return cfg.showStay && cfg.stayItems.length > 0;
    case "ucapan": return cfg.showUcapan;
    case "hadiah": return cfg.showGifts;
    default: return true;
  }
}

export function KontenTab({ cfg, set }: TabProps) {
  const A = useArt();
  const setGift = (i: number, p: Partial<GiftAccount>) => set({ gifts: cfg.gifts.map((g, j) => (j === i ? { ...g, ...p } : g)) });
  const dress = (k: "dressMaleDos" | "dressFemaleDos", v: string) => set({ [k]: v.split("\n") } as Partial<Settings>);

  return (
    <>
      <Card title="Urutan section" desc="Seret gagang ⠿ (atau pakai ▲ ▼) untuk memindahkan section. Sampul & hero selalu di atas, penutup selalu di bawah." focusId="salam">
        <SortList
          items={resolveOrder(cfg.sectionOrder).map((id) => ({ id }))}
          onChange={(next) => set({ sectionOrder: next.map((x) => x.id) })}
          render={(it) => {
            const id = it.id as SectionId;
            return (
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-sm font-semibold text-stone-800">{SECTION_LABEL[id]}</span>
                {!sectionOn(cfg, id) && <Pill>tersembunyi</Pill>}
              </div>
            );
          }}
        />
        <button type="button" className={`${C.btn} ${C.outline} mt-3`} onClick={() => set({ sectionOrder: resolveOrder([]) })}>
          Kembalikan urutan bawaan
        </button>
      </Card>

      <Card title="Pop-up “Maaf ya gabisa hadir”" desc="Muncul setelah tamu memilih Tidak Hadir, mengonfirmasi dua kali, lalu menekan “Maaf ya gabisa hadir”." focusId="rsvp">
        <div className="grid gap-4">
          <Field label="Judul pop-up">
            <TextF value={cfg.declineTitle} onChange={(v) => set({ declineTitle: v })} />
          </Field>
          <Field label="Isi pesan">
            <AreaF rows={4} value={cfg.declineText} onChange={(v) => set({ declineText: v })} />
          </Field>
          <ImageSlot label="Gambar pop-up (opsional)" slot="decline" checker thumb="h-32 w-28" value={cfg.declineImage} onChange={(v) => set({ declineImage: v })} hint="Kotak gambar mengikuti rasio asli gambar yang diunggah." resetLabel="Hapus gambar" />
        </div>
      </Card>

      <Card title="Tampilkan / sembunyikan section" desc="Section yang dimatikan tidak dihapus — bisa dinyalakan kapan saja.">
        <div className="divide-y divide-stone-100">
          {SECTIONS.map((s) => (
            <ToggleRow key={s.key} label={s.label} desc={s.desc} on={!!cfg[s.key]} onChange={(v) => set({ [s.key]: v } as Partial<Settings>)} />
          ))}
        </div>
      </Card>

      <Card title="Teks undangan" desc="Salam, kutipan, dan penutup. Kosongkan sebuah teks bila tidak diperlukan." focusId="salam">
        <div className="grid gap-4">
          {TEXT_FIELDS.map((f) => (
            <Field key={f.key} label={f.label}>
              {f.rows ? (
                <AreaF rows={f.rows} value={cfg.texts[f.key]} onChange={(v) => set({ texts: { ...cfg.texts, [f.key]: v } })} />
              ) : (
                <TextF value={cfg.texts[f.key]} onChange={(v) => set({ texts: { ...cfg.texts, [f.key]: v } })} />
              )}
            </Field>
          ))}
        </div>
      </Card>

      <Card title="Dress code" focusId="dresscode">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Label kecil">
            <TextF value={cfg.dressKicker} onChange={(v) => set({ dressKicker: v })} />
          </Field>
          <Field label="Judul">
            <TextF value={cfg.dressTitle} onChange={(v) => set({ dressTitle: v })} />
          </Field>
          <Field label="Keterangan">
            <TextF value={cfg.dressAside} onChange={(v) => set({ dressAside: v })} />
          </Field>
          <Field label="Catatan palet">
            <TextF value={cfg.dressNote} onChange={(v) => set({ dressNote: v })} />
          </Field>
        </div>
        <p className={`${C.label} mt-5`}>Palet warna</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {cfg.dressSwatches.map((sw, i) => (
            <div key={i} className="flex items-center gap-2">
              <div className="min-w-0 flex-1">
                <ColorF label={sw.name || "Warna"} value={sw.hex} onChange={(v) => set({ dressSwatches: cfg.dressSwatches.map((x, j) => (j === i ? { ...x, hex: v.toUpperCase() } : x)) })} />
              </div>
              <input
                aria-label="Nama warna"
                className={`${C.input} !w-28 flex-none`}
                value={sw.name}
                onChange={(e) => set({ dressSwatches: cfg.dressSwatches.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) })}
              />
              <button type="button" aria-label="Hapus warna" className={`${C.btn} ${C.danger} !px-2.5`} onClick={() => set({ dressSwatches: cfg.dressSwatches.filter((_, j) => j !== i) })}>
                ✕
              </button>
            </div>
          ))}
        </div>
        <button type="button" className={`${C.btn} ${C.outline} mt-3`} onClick={() => set({ dressSwatches: [...cfg.dressSwatches, { name: "Warna baru", hex: "#C9A45A" }] })}>
          + Tambah warna
        </button>
        <div className="mt-5 rounded-xl border border-dashed border-terra/40 bg-terra/5 p-3">
          <p className="mb-1 text-xs font-bold text-stone-700">🖼️ Gambar panduan pakaian</p>
          <p className="mb-3 text-[11px] leading-4 text-stone-500">Gambar tampil di bagian atas card masing-masing, <b>satu card dengan keterangan teks</b> Pria/Wanita di bawahnya (wanita di atas, pria di bawah). Rasio kotak mengikuti gambar.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <ImageSlot label="Wanita (tampil di atas)" slot="dress-woman" checker thumb="h-32 w-28" value={cfg.dressWomanPhoto} onChange={(v) => set({ dressWomanPhoto: v })} />
            <ImageSlot label="Pria (tampil di bawah)" slot="dress-man" checker thumb="h-32 w-28" value={cfg.dressManPhoto} onChange={(v) => set({ dressManPhoto: v })} />
          </div>
        </div>
        <p className={`${C.label} mt-5`}>Keterangan teks (tampil di card, dengan atau tanpa gambar)</p>
        <div className="mt-2 grid gap-4 sm:grid-cols-2">
          <Field label="Pria — anjuran (satu baris satu poin)">
            <AreaF rows={5} value={cfg.dressMaleDos.join("\n")} onChange={(v) => dress("dressMaleDos", v)} />
          </Field>
          <Field label="Wanita — anjuran (satu baris satu poin)">
            <AreaF rows={5} value={cfg.dressFemaleDos.join("\n")} onChange={(v) => dress("dressFemaleDos", v)} />
          </Field>
          <Field label="Pria — hindari">
            <AreaF rows={2} value={cfg.dressMaleDont} onChange={(v) => set({ dressMaleDont: v })} />
          </Field>
          <Field label="Wanita — hindari">
            <AreaF rows={2} value={cfg.dressFemaleDont} onChange={(v) => set({ dressFemaleDont: v })} />
          </Field>
        </div>
      </Card>

      <Card title="Amplop digital" focusId="hadiah">
        <div className="space-y-3">
          {cfg.gifts.map((g, i) => (
            <div key={i} className="rounded-xl border border-stone-200 p-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Bank / platform">
                  <TextF value={g.bank} onChange={(v) => setGift(i, { bank: v })} />
                </Field>
                <Field label="Nomor rekening">
                  <TextF value={g.number} onChange={(v) => setGift(i, { number: v })} />
                </Field>
                <Field label="Atas nama">
                  <TextF value={g.holder} onChange={(v) => setGift(i, { holder: v })} />
                </Field>
                <Field label="Jenis">
                  <TextF value={g.kind} onChange={(v) => setGift(i, { kind: v })} />
                </Field>
              </div>
              <button type="button" className={`${C.btn} ${C.danger} mt-3`} onClick={() => set({ gifts: cfg.gifts.filter((_, j) => j !== i) })}>
                Hapus rekening
              </button>
            </div>
          ))}
        </div>
        <button type="button" className={`${C.btn} ${C.outline} mt-3`} onClick={() => set({ gifts: [...cfg.gifts, { bank: "", number: "", holder: "", kind: "Rekening Tabungan" }] })}>
          + Tambah rekening
        </button>
        <div className="mt-4">
          <Field label="Alamat kirim kado">
            <AreaF rows={2} value={cfg.kadoAddress} onChange={(v) => set({ kadoAddress: v })} />
          </Field>
        </div>
      </Card>

      <Card title="Pratinjau link (WhatsApp & media sosial)" desc="Gambar dan teks yang muncul saat link undangan dibagikan. Kosongkan untuk memakai sampul & teks otomatis.">
        <div className="grid gap-4">
          <ImageSlot label="Gambar pratinjau" slot="og" aspect={1200 / 630} thumb="h-20 w-36" value={cfg.ogImage} onChange={(v) => set({ ogImage: v })} fallback={A.hero} hint="Disarankan 1200×630 (rasio 1,9:1)." resetLabel="Pakai sampul" />
          <Field label="Judul pratinjau">
            <TextF value={cfg.ogTitle} onChange={(v) => set({ ogTitle: v })} placeholder={`Undangan Pernikahan ${cfg.brideNick} & ${cfg.groomNick}`} />
          </Field>
          <Field label="Deskripsi pratinjau">
            <AreaF rows={2} value={cfg.ogDescription} onChange={(v) => set({ ogDescription: v })} placeholder="Tanggal, tempat, dan kalimat ajakan singkat" />
          </Field>
        </div>
      </Card>
    </>
  );
}

/* ═════════════ UCAPAN ═════════════ */

export function UcapanTab({ wishes, reload }: { wishes: WishDTO[]; reload: () => void }) {
  const { api, pin, toast } = useAdmin();
  const [filter, setFilter] = useState<"all" | "hadir" | "ragu" | "tidak" | "ucapan">("all");
  const rows = filter === "all" ? wishes : filter === "ucapan" ? wishes.filter(hasUcapan) : wishes.filter((w) => isRsvp(w) && w.attendance === filter);
  const nRsvp = wishes.filter(isRsvp).length;
  const nUcapan = wishes.filter(hasUcapan).length;

  const remove = async (id: number) => {
    if (!confirm("Hapus ucapan ini?")) return;
    try {
      await api.deleteWish(id, pin);
      toast("Ucapan dihapus.");
      reload();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal menghapus.", "err");
    }
  };

  const exportCsv = () => {
    const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
    const lines = ["id,jenis,nama,kehadiran,jumlah,ucapan,waktu", ...wishes.map((w) => [w.id, w.kind === "ucapan" ? "ucapan" : w.kind === "rsvp" ? "rsvp" : "rsvp+ucapan", esc(w.name), w.kind === "ucapan" ? "" : ATTENDANCE_LABEL[w.attendance], w.kind === "ucapan" ? "" : w.guests, esc(w.message), w.createdAt].join(","))];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" }));
    a.download = "rsvp.csv";
    a.click();
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {(["all", "hadir", "ragu", "tidak", "ucapan"] as const).map((k) => (
          <button key={k} type="button" onClick={() => setFilter(k)} className={`${C.btn} ${filter === k ? C.primary : C.outline}`}>
            {k === "all" ? `Semua (${wishes.length})` : k === "ucapan" ? `Ucapan (${nUcapan})` : `${ATTENDANCE_LABEL[k]}`}
          </button>
        ))}
        <button type="button" onClick={reload} className={`${C.btn} ${C.outline} ml-auto`}>
          ↻ Muat ulang
        </button>
        <button type="button" onClick={exportCsv} className={`${C.btn} ${C.outline}`}>
          ⬇ CSV
        </button>
      </div>
      {rows.length === 0 && <div className="rounded-2xl border-2 border-dashed border-stone-200 py-12 text-center text-sm text-stone-400">Belum ada data.</div>}
      {rows.map((w) => (
        <div key={w.id} className={`${C.card} flex gap-4`}>
          <div className="min-w-0 flex-1">
            <p className="font-semibold">
              {w.name}{" "}
              {w.kind === "ucapan" ? (
                <Pill tone="terra">Ucapan</Pill>
              ) : (
                <Pill tone={w.attendance === "hadir" ? "green" : w.attendance === "ragu" ? "blue" : "gray"}>
                  RSVP · {ATTENDANCE_LABEL[w.attendance]} · {w.guests} tamu
                </Pill>
              )}
            </p>
            <p className="text-xs text-stone-400">{new Date(w.createdAt).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })}</p>
            {w.message && <p className="mt-2 whitespace-pre-wrap break-words text-sm text-stone-700">{w.message}</p>}
          </div>
          <button type="button" onClick={() => remove(w.id)} aria-label="Hapus ucapan" className="flex-none self-start text-xl leading-none text-red-300 hover:text-red-600">
            ×
          </button>
        </div>
      ))}
    </>
  );
}

/* ═════════════ KONEKSI & CADANGAN ═════════════ */

const DRIVER_LABEL: Record<Health["driver"], string> = {
  supabase: "☁️ Supabase Storage",
  postgres: "🐘 PostgreSQL",
  none: "⚠️ Belum ada penyimpanan",
};

export function KoneksiTab({ cfg, set }: TabProps) {
  const { api, toast } = useAdmin();
  const [health, setHealth] = useState<Health | null>(null);
  const [loading, setLoading] = useState(true);

  const check = useCallback(async () => {
    setLoading(true);
    try {
      setHealth(await api.health());
    } catch (e) {
      setHealth({ ok: false, driver: "none", hint: e instanceof Error ? e.message : "Gagal memeriksa koneksi." });
    } finally {
      setLoading(false);
    }
  }, [api]);
  useEffect(() => {
    void check();
  }, [check]);

  const backup = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ ...cfg, adminPin: "" }, null, 2)], { type: "application/json" }));
    a.download = `pengaturan-undangan-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  };
  const restore = async (f?: File | null) => {
    if (!f) return;
    try {
      set({ ...mergeSettings(JSON.parse(await f.text()) as Partial<Settings>), adminPin: "" });
      toast("Pengaturan dimuat ke editor — klik Simpan & Terbitkan untuk memakainya.", "info");
    } catch {
      toast("File JSON tidak valid.", "err");
    }
  };

  return (
    <>
      <Card title="Status penyimpanan" right={<button type="button" className={`${C.btn} ${C.outline}`} onClick={check}>↻ Cek ulang</button>}>
        {loading ? (
          <p className="text-sm text-stone-500">Memeriksa…</p>
        ) : (
          <div className={`rounded-xl border p-4 ${health?.ok ? "border-emerald-200 bg-emerald-50" : "border-amber-200 bg-amber-50"}`}>
            <p className="font-bold">
              {health?.ok ? "✅ Terhubung & siap" : "⚠️ Belum terhubung"} · {DRIVER_LABEL[health?.driver ?? "none"]}
            </p>
            <p className="mt-1 text-sm text-stone-700">{health?.hint}</p>
          </div>
        )}
      </Card>

      <Card title="Cara setup Supabase (3 langkah)">
        <ol className="list-decimal space-y-3 pl-5 text-sm text-stone-700">
          <li>
            Supabase → <b>Storage → New bucket</b>, nama <code className="rounded bg-stone-100 px-1">invite</code>, aktifkan <b>Public bucket</b>.
          </li>
          <li>
            Supabase → <b>SQL Editor</b>, jalankan:
            <pre className="mt-2 overflow-x-auto rounded-lg bg-stone-900 p-3 text-[11px] leading-5 text-emerald-300">{`CREATE POLICY "allow_read" ON storage.objects FOR SELECT TO anon USING (bucket_id = 'invite');
CREATE POLICY "allow_insert" ON storage.objects FOR INSERT TO anon WITH CHECK (bucket_id = 'invite');
CREATE POLICY "allow_update" ON storage.objects FOR UPDATE TO anon USING (bucket_id = 'invite');
CREATE POLICY "allow_delete" ON storage.objects FOR DELETE TO anon USING (bucket_id = 'invite');`}</pre>
          </li>
          <li>
            Deploy Next.js/Vercel: isi env <code className="rounded bg-stone-100 px-1">NEXT_PUBLIC_SUPABASE_URL</code> & <code className="rounded bg-stone-100 px-1">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, lalu redeploy.
          </li>
        </ol>
      </Card>

      <Card title="Cadangan pengaturan" desc="Unduh seluruh pengaturan (teks, gambar, animasi, tema, musik) sebagai file JSON, atau muat kembali dari cadangan.">
        <div className="flex flex-wrap gap-2">
          <button type="button" className={`${C.btn} ${C.outline}`} onClick={backup}>
            ⬇ Unduh cadangan
          </button>
          <label className={`${C.btn} ${C.outline} cursor-pointer`}>
            ⬆ Muat dari file
            <input
              type="file"
              accept="application/json,.json"
              hidden
              onChange={(e) => {
                void restore(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>
        </div>
      </Card>
    </>
  );
}
