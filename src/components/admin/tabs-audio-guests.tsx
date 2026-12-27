"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { getBus, useBgm } from "@/lib/audio";
import {
  buildInviteLink,
  buildModeLink,
  buildSchedule,
  buildWaUrl,
  DEFAULT_WA_TEMPLATE,
  guestCapacity,
  guestMode,
  hasResponded,
  MODE_LABEL,
  MODE_TITLE,
  modeFlags,
  normalizeWaPhone,
  renderWaMessage,
  type Guest,
  type InviteMode,
} from "@/lib/guest";
import { mediaSrc } from "@/lib/media";
import { WA_PLACEHOLDERS, type Settings } from "@/lib/settings";
import { DEFAULT_GROUP_SIZE, GROUP_MAX_CAP, MAX_GUESTS, clampGroupSize, type WishDTO } from "@/lib/types";
import { QrDialog, QrTile } from "./qr";
import { VoicePlayer } from "../voice";
import { AreaF, AudioSlot, Card, C, Field, Pill, Seg, Slider, TextF, ToggleRow, useAdmin, type TabProps } from "./ui";

/* ═════════════ MUSIK & VOICE NOTE ═════════════ */

export function MusikTab({ cfg, set }: TabProps) {
  const bgm = useBgm();
  const voiceUrl = mediaSrc(cfg.voiceNoteSrc);
  const voiceOn = cfg.showVoiceNote && cfg.voiceNoteEnabled;

  // mesin audio memakai pengaturan yang sedang diedit, sehingga bisa diuji sebelum disimpan
  useEffect(() => {
    getBus().configure({ src: cfg.musicEnabled ? mediaSrc(cfg.musicSrc) : "", volume: cfg.musicVolume, loop: cfg.musicLoop });
  }, [cfg.musicSrc, cfg.musicEnabled, cfg.musicVolume, cfg.musicLoop]);
  useEffect(() => () => getBus().shutdown(), []);

  return (
    <>
      <Card title="Musik latar" desc="Mengalun setelah tamu menekan “Buka Undangan”. Tanpa file, undangan memakai alunan piano bawaan.">
        <div className="divide-y divide-stone-100">
          <ToggleRow label="Aktifkan musik latar" desc="Mematikan juga menyembunyikan tombol musik di undangan." on={cfg.musicEnabled} onChange={(v) => set({ musicEnabled: v })} />
          <ToggleRow label="Putar otomatis saat undangan dibuka" desc="Tamu tetap bisa mematikannya lewat tombol musik." on={cfg.musicAutoplay} onChange={(v) => set({ musicAutoplay: v })} />
          <ToggleRow label="Ulangi terus (loop)" on={cfg.musicLoop} onChange={(v) => set({ musicLoop: v })} />
        </div>
        <div className="mt-4 space-y-4">
          <AudioSlot label="File musik" slot="music" value={cfg.musicSrc} onChange={(v) => set({ musicSrc: v })} hint="MP3 / M4A / WAV / OGG. Disarankan 2–4 menit, ≤ 4 MB agar cepat dimuat di HP tamu." emptyNote="Belum ada file — memakai musik piano bawaan." />
          <Field label="Judul (tampil sebagai keterangan tombol musik)">
            <TextF value={cfg.musicTitle} onChange={(v) => set({ musicTitle: v })} />
          </Field>
          <Slider label="Volume" value={Math.round(cfg.musicVolume * 100)} min={5} max={100} unit="%" onChange={(v) => set({ musicVolume: v / 100 })} />
        </div>
      </Card>

      <Card title="Voice note untuk tamu" desc="Pesan suara dari mempelai. Saat diputar, musik latar otomatis berhenti — dan menyala lagi begitu voice note selesai atau dijeda." focusId="voice">
        <ToggleRow
          label="Tampilkan section Voice Note"
          on={voiceOn}
          onChange={(v) => set({ showVoiceNote: v, voiceNoteEnabled: v })}
        />
        <div className="mt-4 space-y-4">
          <AudioSlot
            label="File voice note"
            slot="voice"
            recordable
            value={cfg.voiceNoteSrc}
            onChange={(v) => set({ voiceNoteSrc: v })}
            hint="Unggah rekaman atau rekam langsung dari mikrofon di sini."
            emptyNote="Belum ada voice note."
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Judul">
              <TextF value={cfg.voiceNoteTitle} onChange={(v) => set({ voiceNoteTitle: v })} />
            </Field>
            <Field label="Kalimat pengantar">
              <TextF value={cfg.voiceNoteHint} onChange={(v) => set({ voiceNoteHint: v })} />
            </Field>
          </div>
        </div>
      </Card>

      <Card title="Uji koordinasi musik ↔ voice note" desc="Putar musik latar, lalu putar voice note: musik harus berhenti otomatis dan lanjut sendiri saat voice note selesai.">
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={bgm.toggle} className={`${C.btn} ${bgm.wanted ? C.outline : C.primary}`}>
            {bgm.wanted ? "■ Hentikan musik latar" : "▶ Putar musik latar"}
          </button>
          <Pill tone={bgm.playing ? "green" : "gray"}>Musik: {bgm.playing ? "menyala" : bgm.wanted && bgm.voice ? "dijeda otomatis" : "mati"}</Pill>
          <Pill tone={bgm.voice ? "terra" : "gray"}>Voice note: {bgm.voice ? "sedang diputar" : "diam"}</Pill>
        </div>
        <div className="mt-5">
          {voiceUrl ? <VoicePlayer src={voiceUrl} /> : <p className="rounded-lg bg-stone-50 px-3 py-3 text-sm text-stone-500">Unggah atau rekam voice note terlebih dahulu untuk menguji.</p>}
        </div>
      </Card>
    </>
  );
}

/* ═════════════ TAMU & KIRIM ═════════════ */

const MODE_OPTIONS: { id: InviteMode; label: string }[] = [
  { id: "akad", label: "Akad saja" },
  { id: "both", label: "Akad + Resepsi" },
  { id: "resepsi", label: "Resepsi saja" },
];

/** Tiga jenis undangan: Akad · Akad + Resepsi · Resepsi */
function modeSeg(g: Pick<Guest, "showAkad" | "showResepsi">): InviteMode {
  return guestMode(g);
}

/** Kolom angka kapasitas grup — nilai disimpan saat selesai mengetik (blur / Enter). */
function CapField({ value, onCommit, label }: { value: number; onCommit: (n: number) => void; label: string }) {
  const [v, setV] = useState(String(value));
  useEffect(() => setV(String(value)), [value]);
  const commit = () => {
    const n = clampGroupSize(v);
    setV(String(n));
    if (n !== value) onCommit(n);
  };
  return (
    <input
      type="number"
      inputMode="numeric"
      min={2}
      max={GROUP_MAX_CAP}
      aria-label={label}
      value={v}
      onChange={(e) => setV(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
      className={`${C.input} !w-16 !px-2 !py-1 text-center font-bold`}
    />
  );
}

/** Pilih tipe undangan: perorangan/pasangan (maks. 2) atau grup (maks. ditentukan sendiri). */
function CapacityPick({ group, size, onGroup, onSize, small }: { group: boolean; size: number; onGroup: (g: boolean) => void; onSize: (n: number) => void; small?: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Seg<"one" | "group"> small={small} value={group ? "group" : "one"} onChange={(v) => onGroup(v === "group")} options={[{ id: "one", label: `Perorangan (maks. ${MAX_GUESTS})` }, { id: "group", label: "Grup" }]} />
      {group && (
        <label className="flex items-center gap-1.5 text-xs text-stone-500">
          maks.
          <CapField value={size} onCommit={onSize} label="Maksimal orang dalam grup" />
          orang
        </label>
      )}
    </div>
  );
}

const capacityLine = (g: Pick<Guest, "group" | "maxGuests">) => `Undangan ini berlaku untuk maksimal ${guestCapacity(g)} orang.`;

function messageFor(cfg: Settings, g: Guest, mode: InviteMode, template?: string) {
  const guest = { ...g, ...modeFlags(mode) };
  const tpl = template ?? (cfg.waTemplate || DEFAULT_WA_TEMPLATE);
  return renderWaMessage(tpl, {
    kapasitas: g.group || tpl.includes("{kapasitas}") ? capacityLine(g) : "",
    nama: g.name,
    link: buildInviteLink(guest),
    mempelai: `${cfg.brideName} & ${cfg.groomName}`,
    tanggal: cfg.weddingDateLabel,
    lokasi: `${cfg.venue}, ${cfg.address}`,
    acara: MODE_TITLE[mode],
    jadwal: buildSchedule(cfg, mode),
  });
}

/** Dialog kirim: pilih jenis undangan → pratinjau pesan → buka WhatsApp */
function SendDialog({ guest, cfg, onClose, onSent }: { guest: Guest; cfg: Settings; onClose: () => void; onSent: (mode: InviteMode) => Promise<void> }) {
  const { toast } = useAdmin();
  const [mode, setMode] = useState<InviteMode>(modeSeg(guest));
  const [text, setText] = useState("");
  const [edited, setEdited] = useState(false);
  const auto = useMemo(() => messageFor(cfg, guest, mode), [cfg, guest, mode]);
  useEffect(() => {
    if (!edited) setText(auto);
  }, [auto, edited]);

  const link = buildInviteLink({ ...guest, ...modeFlags(mode) });
  const send = async () => {
    window.open(buildWaUrl(guest.phone, text), "_blank", "noopener");
    await onSent(mode);
    onClose();
  };

  const OPTIONS: { id: InviteMode; title: string; desc: string }[] = [
    { id: "akad", title: "Akad saja", desc: "Hanya kartu Akad Nikah. Hitung mundur & kalender menuju jam akad." },
    { id: "both", title: "Akad + Resepsi", desc: "Tamu melihat kartu Akad Nikah & Resepsi. Hitung mundur menuju jam akad." },
    { id: "resepsi", title: "Resepsi saja", desc: "Hanya kartu Resepsi. Hitung mundur & kalender menuju jam resepsi." },
  ];

  return (
    <div className="fixed inset-0 z-[320] grid place-items-center overflow-y-auto bg-black/60 p-4" role="dialog" aria-modal="true" aria-label={`Kirim undangan ke ${guest.name}`}>
      <div className="my-auto w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400">Kirim undangan ke</p>
            <h3 className="truncate text-xl font-bold">{guest.name}</h3>
            <p className="text-xs text-stone-500">{guest.phone ? `+${normalizeWaPhone(guest.phone)}` : "Nomor WhatsApp belum diisi — pilih kontak saat WhatsApp terbuka."}</p>
            <p className="mt-0.5 text-xs font-semibold text-terra">{guest.group ? `Undangan grup · maksimal ${guestCapacity(guest)} orang` : `Perorangan · maksimal ${MAX_GUESTS} orang`}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Tutup" className="text-2xl leading-none text-stone-400 hover:text-stone-800">
            ×
          </button>
        </div>

        <p className={`${C.label} mt-5`}>Tamu ini diundang ke…</p>
        <div className="grid gap-2 sm:grid-cols-3" role="radiogroup">
          {OPTIONS.map((o) => (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={mode === o.id}
              onClick={() => {
                setMode(o.id);
                setEdited(false);
              }}
              className={`rounded-xl border p-3 text-left transition ${mode === o.id ? "border-terra bg-terra/5 ring-2 ring-terra/25" : "border-stone-200 hover:border-terra"}`}
            >
              <p className="flex items-center gap-2 text-sm font-bold">
                <span className={`grid h-4 w-4 place-items-center rounded-full border-2 ${mode === o.id ? "border-terra" : "border-stone-300"}`}>{mode === o.id && <span className="h-2 w-2 rounded-full bg-terra" />}</span>
                {o.title}
              </p>
              <p className="mt-1 text-[11px] leading-4 text-stone-500">{o.desc}</p>
            </button>
          ))}
        </div>

        <div className="mt-4 flex items-center justify-between">
          <p className={C.label}>Pesan WhatsApp</p>
          {edited && (
            <button type="button" className="text-[11px] font-bold text-terra" onClick={() => setEdited(false)}>
              ↺ Kembalikan otomatis
            </button>
          )}
        </div>
        <textarea
          value={text}
          rows={9}
          onChange={(e) => {
            setText(e.target.value);
            setEdited(true);
          }}
          className={`${C.input} font-mono text-xs leading-5`}
        />

        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            className={`${C.btn} ${C.outline}`}
            onClick={() => {
              void navigator.clipboard?.writeText(link);
              toast("Link tamu disalin.");
            }}
          >
            Salin link
          </button>
          <button
            type="button"
            className={`${C.btn} ${C.outline}`}
            onClick={() => {
              void navigator.clipboard?.writeText(text);
              toast("Pesan disalin.");
            }}
          >
            Salin pesan
          </button>
          <button type="button" className={`${C.btn} bg-[#25d366] text-white hover:brightness-95`} onClick={send}>
            Buka WhatsApp & tandai terkirim
          </button>
        </div>
      </div>
    </div>
  );
}

export function TamuTab({ cfg, set, wishes }: TabProps & { wishes: WishDTO[] }) {
  const { api, pin, toast } = useAdmin();
  const [guests, setGuests] = useState<Guest[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "unsent" | "sent" | "akad" | "both" | "resepsi" | "grup">("all");
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [dlg, setDlg] = useState<Guest | null>(null);
  const [qrGuest, setQrGuest] = useState<Guest | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [mode, setMode] = useState<InviteMode>(modeSeg({ showAkad: cfg.globalShowAkad, showResepsi: cfg.globalShowResepsi }));
  const [bulk, setBulk] = useState("");
  const [group, setGroup] = useState(false);
  const [groupSize, setGroupSize] = useState(DEFAULT_GROUP_SIZE);
  const [bulkSize, setBulkSize] = useState(DEFAULT_GROUP_SIZE);
  const capFields = () => (group ? { group: true, maxGuests: groupSize } : {});
  const [previewMode, setPreviewMode] = useState<InviteMode>("both");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setGuests(await api.getGuests(pin));
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal memuat tamu.", "err");
    } finally {
      setLoading(false);
    }
  }, [api, pin, toast]);
  useEffect(() => {
    void load();
  }, [load]);

  const patch = async (id: string, p: Partial<Guest>) => {
    setGuests((l) => l.map((g) => (g.id === id ? { ...g, ...p } : g)));
    try {
      await api.patchGuest(pin, id, p);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal menyimpan perubahan.", "err");
      void load();
    }
  };

  const add = async () => {
    if (!name.trim()) return toast("Nama wajib diisi.", "err");
    try {
      await api.addGuest(pin, { name, phone, ...modeFlags(mode), ...capFields() });
      setName("");
      setPhone("");
      toast("Tamu ditambahkan.");
      void load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal menambah tamu.", "err");
    }
  };

  const addBulk = async () => {
    const rows = bulk
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    let ok = 0;
    for (const row of rows) {
      const parts = row.split(/[,;\t]/).map((p) => p.trim());
      const last = parts.length > 1 ? parts[parts.length - 1] : "";
      const hasPhone = /^[+\d][\d\s-]{6,}$/.test(last);
      try {
        await api.addGuest(pin, { name: hasPhone ? parts.slice(0, -1).join(", ") : row, phone: hasPhone ? last : "", ...modeFlags(mode), ...capFields() });
        ok++;
      } catch {
        /* lanjut */
      }
    }
    setBulk("");
    toast(`${ok} dari ${rows.length} tamu ditambahkan.`, ok ? "ok" : "err");
    void load();
  };

  const remove = async (g: Guest) => {
    if (!confirm(`Hapus ${g.name}?`)) return;
    try {
      await api.deleteGuest(pin, g.id);
      setSel((s) => {
        const n = new Set(s);
        n.delete(g.id);
        return n;
      });
      void load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal menghapus.", "err");
    }
  };

  const setBulkMode = async (m: InviteMode) => {
    const ids = [...sel];
    setGuests((l) => l.map((g) => (sel.has(g.id) ? { ...g, ...modeFlags(m) } : g)));
    await Promise.all(ids.map((id) => api.patchGuest(pin, id, modeFlags(m)).catch(() => undefined)));
    toast(`${ids.length} tamu diubah ke “${MODE_LABEL[m]}”.`);
  };

  const setBulkCap = async (p: { group: boolean; maxGuests?: number }) => {
    const ids = [...sel];
    setGuests((l) => l.map((g) => (sel.has(g.id) ? { ...g, ...p } : g)));
    await Promise.all(ids.map((id) => api.patchGuest(pin, id, p).catch(() => undefined)));
    toast(p.group ? `${ids.length} tamu dijadikan undangan grup (maks. ${p.maxGuests} orang).` : `${ids.length} tamu diubah ke perorangan (maks. ${MAX_GUESTS} orang).`);
  };

  const rows = guests.filter((g) => {
    if (q && !g.name.toLowerCase().includes(q.toLowerCase()) && !g.phone.includes(q.replace(/\D/g, "") || "§")) return false;
    if (filter === "unsent") return !g.sentAt;
    if (filter === "sent") return !!g.sentAt;
    if (filter === "akad") return modeSeg(g) === "akad";
    if (filter === "both") return modeSeg(g) === "both";
    if (filter === "resepsi") return modeSeg(g) === "resepsi";
    if (filter === "grup") return !!g.group;
    return true;
  });
  const allSelected = rows.length > 0 && rows.every((g) => sel.has(g.id));
  const sample: Guest = { id: "contoh", name: "Bapak Budi Santoso", phone: "", showAkad: true, showResepsi: true };

  return (
    <>
      {qrGuest && (
        <QrDialog
          title={qrGuest.name}
          sub={`${MODE_LABEL[guestMode(qrGuest)]} · ${cfg.brideNick} & ${cfg.groomNick}`}
          url={buildInviteLink(qrGuest)}
          filename={`barcode-${qrGuest.name}.png`}
          onClose={() => setQrGuest(null)}
          onCopied={toast}
        />
      )}
      {dlg && (
        <SendDialog
          guest={dlg}
          cfg={cfg}
          onClose={() => setDlg(null)}
          onSent={async (m) => {
            await patch(dlg.id, { ...modeFlags(m), sentAt: new Date().toISOString() });
          }}
        />
      )}

      <Card title="Jenis undangan bawaan" desc="Dipakai untuk link umum (tanpa nama tamu) dan sebagai pilihan awal tamu baru.">
        <Seg<InviteMode>
          value={modeSeg({ showAkad: cfg.globalShowAkad, showResepsi: cfg.globalShowResepsi })}
          options={MODE_OPTIONS}
          onChange={(m) => {
            set({ globalShowAkad: modeFlags(m).showAkad, globalShowResepsi: modeFlags(m).showResepsi });
            setMode(m);
          }}
        />
      </Card>

      <Card title="Barcode & link tiap jenis undangan" desc="Setiap jenis undangan punya link dan barcode sendiri — cetak atau bagikan ke tamu yang sesuai. Link ini umum (tanpa nama tamu); untuk link bernama, pakai tombol QR di daftar tamu di bawah.">
        <div className="grid gap-3 sm:grid-cols-3">
          {(
            [
              { m: "akad", desc: "Tamu hanya melihat kartu Akad Nikah." },
              { m: "both", desc: "Tamu melihat Akad Nikah & Resepsi." },
              { m: "resepsi", desc: "Tamu hanya melihat kartu Resepsi." },
            ] as { m: InviteMode; desc: string }[]
          ).map(({ m, desc }) => (
            <QrTile
              key={m}
              title={MODE_LABEL[m]}
              desc={desc}
              url={buildModeLink(m)}
              sub={`Undangan ${cfg.brideNick} & ${cfg.groomNick}`}
              filename={`barcode-undangan-${m}.png`}
              onCopied={toast}
            />
          ))}
        </div>
      </Card>

      <Card title="Tambah tamu" focusId="acara">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Nama tamu">
            <TextF value={name} onChange={setName} placeholder="Bapak Budi Santoso" />
          </Field>
          <Field label="No. WhatsApp" hint="Format 08xx atau 62xx">
            <TextF value={phone} onChange={setPhone} placeholder="0812 3456 7890" />
          </Field>
        </div>
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <div>
            <p className={C.label}>Diundang ke</p>
            <Seg<InviteMode> value={mode} options={MODE_OPTIONS} onChange={setMode} />
          </div>
          <div>
            <p className={C.label}>Jumlah orang per undangan</p>
            <CapacityPick group={group} size={groupSize} onGroup={setGroup} onSize={setGroupSize} />
          </div>
          <button type="button" className={`${C.btn} ${C.primary} ml-auto`} onClick={add}>
            + Tambah tamu
          </button>
        </div>
        <details className="mt-4 rounded-xl bg-stone-50 p-3">
          <summary className="cursor-pointer text-xs font-bold text-stone-600">Tambah banyak sekaligus (tempel daftar)</summary>
          <p className="mt-2 text-xs text-stone-500">Satu tamu per baris: “Nama, nomor”. Nomor boleh dikosongkan. Memakai pilihan “Diundang ke” dan “Jumlah orang per undangan” di atas.</p>
          <textarea className={`${C.input} mt-2 font-mono text-xs`} rows={5} value={bulk} onChange={(e) => setBulk(e.target.value)} placeholder={"Bapak Hendra, 081234567890\nIbu Sari, 0856xxxxxxx"} />
          <button type="button" className={`${C.btn} ${C.outline} mt-2`} onClick={addBulk} disabled={!bulk.trim()}>
            Tambahkan semua
          </button>
        </details>
      </Card>

      <Card
        title={`Daftar tamu (${guests.length})`}
        right={
          <button type="button" className={`${C.btn} ${C.outline}`} onClick={load}>
            ↻ Muat ulang
          </button>
        }
      >
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <input className={`${C.input} !w-52`} placeholder="Cari nama / nomor…" value={q} onChange={(e) => setQ(e.target.value)} />
          <Seg
            small
            value={filter}
            onChange={setFilter}
            options={[
              { id: "all", label: "Semua" },
              { id: "unsent", label: "Belum dikirim" },
              { id: "sent", label: "Terkirim" },
              { id: "akad", label: "Akad" },
              { id: "both", label: "Akad+Resepsi" },
              { id: "resepsi", label: "Resepsi" },
              { id: "grup", label: "Grup" },
            ]}
          />
        </div>

        {sel.size > 0 && (
          <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl bg-terra/10 p-3">
            <p className="text-xs font-bold text-terra">{sel.size} dipilih</p>
            <span className="text-xs text-stone-500">Ubah jenis undangan:</span>
            <button type="button" className={`${C.btn} ${C.outline} !py-1`} onClick={() => setBulkMode("akad")}>
              Akad saja
            </button>
            <button type="button" className={`${C.btn} ${C.outline} !py-1`} onClick={() => setBulkMode("both")}>
              Akad + Resepsi
            </button>
            <button type="button" className={`${C.btn} ${C.outline} !py-1`} onClick={() => setBulkMode("resepsi")}>
              Resepsi saja
            </button>
            <span className="ml-2 text-xs text-stone-500">Kapasitas:</span>
            <button type="button" className={`${C.btn} ${C.outline} !py-1`} onClick={() => setBulkCap({ group: false })}>
              Perorangan (maks. {MAX_GUESTS})
            </button>
            <CapField value={bulkSize} onCommit={setBulkSize} label="Maksimal orang untuk grup terpilih" />
            <button type="button" className={`${C.btn} ${C.outline} !py-1`} onClick={() => setBulkCap({ group: true, maxGuests: bulkSize })}>
              Jadikan grup
            </button>
            <button type="button" className={`${C.btn} ${C.ghost} ml-auto !py-1`} onClick={() => setSel(new Set())}>
              Batal pilih
            </button>
          </div>
        )}

        {loading && <p className="py-6 text-center text-sm text-stone-400">Memuat…</p>}
        {!loading && rows.length === 0 && <p className="py-8 text-center text-sm text-stone-400">{guests.length ? "Tidak ada tamu yang cocok." : "Belum ada tamu. Tambahkan di atas."}</p>}

        {rows.length > 0 && (
          <label className="mb-1 flex cursor-pointer items-center gap-2 px-1 text-xs text-stone-500">
            <input type="checkbox" className="accent-terra" checked={allSelected} onChange={() => setSel(allSelected ? new Set() : new Set(rows.map((g) => g.id)))} />
            Pilih semua yang tampil
          </label>
        )}
        <ul className="space-y-2">
          {rows.map((g) => {
            const responded = hasResponded(g.name, wishes);
            return (
              <li key={g.id} className="rounded-xl border border-stone-200 bg-stone-50/60 p-3">
                <div className="flex flex-wrap items-center gap-3">
                  <input type="checkbox" aria-label={`Pilih ${g.name}`} className="accent-terra" checked={sel.has(g.id)} onChange={() => setSel((s) => { const n = new Set(s); if (n.has(g.id)) n.delete(g.id); else n.add(g.id); return n; })} />
                  <div className="min-w-0 flex-1 basis-40">
                    <p className="truncate text-sm font-bold">{g.name}</p>
                    <p className="flex flex-wrap items-center gap-1.5 text-[11px] text-stone-500">
                      {g.phone ? `+${normalizeWaPhone(g.phone)}` : "tanpa nomor"}
                      {g.sentAt && <Pill tone="blue">Terkirim</Pill>}
                      {responded && <Pill tone="green">Sudah RSVP</Pill>}
                      {g.group && <Pill tone="terra">Grup · maks. {guestCapacity(g)}</Pill>}
                    </p>
                  </div>
                  <Seg<InviteMode> small value={modeSeg(g)} options={MODE_OPTIONS} onChange={(m) => patch(g.id, modeFlags(m))} />
                  <CapacityPick
                    small
                    group={!!g.group}
                    size={guestCapacity(g)}
                    onGroup={(on) => patch(g.id, on ? { group: true, maxGuests: g.maxGuests ?? DEFAULT_GROUP_SIZE } : { group: false, maxGuests: undefined })}
                    onSize={(n) => patch(g.id, { group: true, maxGuests: n })}
                  />
                  <div className="flex gap-1.5">
                    <button type="button" className={`${C.btn} bg-[#25d366] text-white hover:brightness-95`} onClick={() => setDlg(g)}>
                      Kirim WA
                    </button>
                    <button
                      type="button"
                      className={`${C.btn} ${C.outline}`}
                      onClick={() => {
                        void navigator.clipboard?.writeText(buildInviteLink(g));
                        toast("Link tamu disalin.");
                      }}
                    >
                      Link
                    </button>
                    <button type="button" aria-label={`Barcode ${g.name}`} className={`${C.btn} ${C.outline}`} onClick={() => setQrGuest(g)}>
                      QR
                    </button>
                    <button type="button" aria-label={`Hapus ${g.name}`} className={`${C.btn} ${C.danger}`} onClick={() => remove(g)}>
                      ✕
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </Card>

      <Card title="Template pesan WhatsApp" desc="Klik placeholder untuk menyisipkan. {jadwal} otomatis berisi Akad+Resepsi atau Resepsi saja sesuai tamu.">
        <AreaF rows={11} value={cfg.waTemplate} onChange={(v) => set({ waTemplate: v })} />
        <div className="mt-2 flex flex-wrap gap-1.5">
          {WA_PLACEHOLDERS.map((p) => (
            <button key={p} type="button" className={`${C.btn} ${C.outline} !px-2 !py-1 font-mono`} onClick={() => set({ waTemplate: `${cfg.waTemplate}${cfg.waTemplate.endsWith("\n") ? "" : " "}${p}` })}>
              {p}
            </button>
          ))}
          <button type="button" className={`${C.btn} ${C.ghost} ml-auto`} onClick={() => set({ waTemplate: DEFAULT_WA_TEMPLATE })}>
            ↺ Template bawaan
          </button>
        </div>
        <div className="mt-4 flex items-center justify-between">
          <p className={C.label}>Pratinjau</p>
          <Seg<InviteMode> small value={previewMode} options={MODE_OPTIONS} onChange={setPreviewMode} />
        </div>
        <pre className="max-h-72 overflow-auto whitespace-pre-wrap rounded-xl bg-[#e7f5dc] p-4 font-sans text-[13px] leading-5 text-stone-800">{messageFor(cfg, sample, previewMode)}</pre>
      </Card>
    </>
  );
}
