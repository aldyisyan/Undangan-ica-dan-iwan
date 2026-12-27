"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { useArt } from "@/lib/art";
import { getApi } from "@/lib/api";
import { dateParts } from "@/lib/dates";
import type { Settings } from "@/lib/settings";
import { mediaSrc } from "@/lib/media";
import { ATTENDANCE_LABEL, MAX_GUESTS, hasUcapan, type Attendance, type WishDTO } from "@/lib/types";
import { burst } from "./ambient";
import { Daisy, Flora, FloatSprig, Heart, HeartsRise, Lovebirds, Sparkle, Sprig, Sticker, Twinkles, Vine } from "./decor";
import { cv, Reveal, Section } from "./motion";
import { RatioImg } from "./ratio-img";
import { CheckIcon, CopyIcon, MailIcon, SectionTitle, SendIcon } from "./ui";

/** Warna latar badge inisial — mengikuti tema, digelapkan agar teks krem tetap terbaca. */
const AVATAR = [
  "var(--color-terra)",
  "var(--color-navy)",
  "color-mix(in srgb, var(--color-sage) 68%, var(--color-ink))",
  "color-mix(in srgb, var(--color-terra) 78%, var(--color-ink))",
  "color-mix(in srgb, var(--color-navy) 82%, var(--color-sage))",
];

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" });
}


/* ═════════════ RSVP (konfirmasi kehadiran) ═════════════ */

export function Rsvp({ s, guest, guestId, maxGuests = MAX_GUESTS }: { s: Settings; guest: string; guestId: string | null; maxGuests?: number }) {
  const isGroup = maxGuests > MAX_GUESTS;
  const [name, setName] = useState(guest);
  const [attendance, setAttendance] = useState<Attendance>("hadir");
  const [guests, setGuests] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState<{ name: string; attendance: Attendance } | null>(null);
  /** langkah "prank" saat memilih Tidak Hadir: 0 = normal · 1 = ditanya ulang · 2 = pilih Yaudah hadir / Maaf gabisa */
  const [askStep, setAskStep] = useState<0 | 1 | 2>(0);
  /** setelah memilih "Yaudah deh hadir", hanya opsi Hadir yang tersedia */
  const [onlyHadir, setOnlyHadir] = useState(false);
  const [popup, setPopup] = useState(false);
  const A = useArt();

  function pickAttendance(a: Attendance) {
    setAttendance(a);
    setAskStep(0);
  }

  async function send(e?: { currentTarget?: Element | null }) {
    if (busy) return;
    setError("");
    if (!name.trim()) {
      setError("Nama lengkap wajib diisi.");
      setAskStep(0);
      return;
    }
    setBusy(true);
    const rect = (e?.currentTarget as HTMLElement | null | undefined)?.getBoundingClientRect?.();
    try {
      await getApi().postWish({ name: name.trim(), attendance, guests, message: "", kind: "rsvp", gid: guestId ?? undefined });
      setSent({ name: name.trim(), attendance });
      setAskStep(0);
      if (attendance === "tidak") setPopup(true);
      else if (rect) burst(rect.left + rect.width / 2, rect.top + rect.height / 2, 14);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengirim.");
    } finally {
      setBusy(false);
    }
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // Tidak Hadir harus lewat tahap konfirmasi dulu (tombol Enter tidak boleh melewatinya)
    if (attendance === "tidak") {
      if (askStep === 0) askDecline();
      return;
    }
    void send({ currentTarget: e.currentTarget.querySelector("button[type=submit]") });
  }

  function askDecline() {
    setError("");
    if (!name.trim()) {
      setError("Nama lengkap wajib diisi.");
      return;
    }
    setAskStep(1);
  }

  return (
    <Section id="rsvp" soft className="px-6 py-24 sm:py-32">
      <Flora pos="tl" size="clamp(110px, 26vw, 240px)" delay={0.2} opacity={0.95} />
      <Flora pos="br" size="clamp(110px, 26vw, 240px)" delay={0.5} opacity={0.95} />
      <Vine side="right" top={30} width="clamp(50px, 8vw, 100px)" delay={0.4} speed={0.04} className="hidden md:block" />
      <Sticker img={A.picnic} size={100} bs="250%" bp="14% 88%" className="left-[3%] top-[30%] hidden xl:block" delay={0.3} rotate={-8} />
      <Twinkles spots={[[10, 12, 14], [90, 22, 12], [8, 78, 12], [92, 64, 16]]} />

      <div className="relative z-10 mx-auto max-w-xl">
        <SectionTitle kicker="RSVP" title="Apakah Anda akan hadir?" aside={`mohon konfirmasi sebelum ${s.texts.rsvpDeadline}`} />

        <Reveal variant="up">
          <div className="card-paper relative px-6 pb-8 pt-10 sm:px-8">
            <span className="washi -top-3 left-1/2 -ml-10 -rotate-2" style={cv({ "--washi": "color-mix(in srgb, var(--color-terra) 45%, transparent)" })} />
            <MailIcon className="a-float absolute -right-3 -top-5 h-12 w-12 rotate-12 text-terra" />
            {sent ? (
              <div className="py-8 text-center">
                <div className="relative mx-auto grid h-20 w-20 place-items-center rounded-full border-[1.5px] border-dashed border-terra/70 text-terra">
                  <span className="a-ripple absolute inset-0 rounded-full border border-terra/40" />
                  <Heart className="a-beat h-9 w-9" />
                </div>
                <h3 className="mt-5 font-hand text-4xl">Terima kasih, {sent.name}!</h3>
                <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-ink/65">
                  {sent.attendance === "tidak" ? "Jawaban Anda sudah kami terima. Semoga kita bisa bertemu di lain waktu ♥" : "Konfirmasi kehadiran Anda sudah kami terima. Sampai jumpa di hari bahagia kami ♥"}
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  {s.showUcapan && (
                    <a href="#ucapan" className="btn btn-solid">
                      <SendIcon /> Tulis ucapan &amp; doa
                    </a>
                  )}
                  <button type="button" className="btn" onClick={() => { setSent(null); setOnlyHadir(false); setAskStep(0); }}>
                    Ubah jawaban
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-5" noValidate>
                <div>
                  <label htmlFor="rsvp-name" className="mb-1.5 block font-note text-xs uppercase tracking-[0.22em] text-navy/70">Nama Lengkap</label>
                  <input id="rsvp-name" className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="Nama Anda" autoComplete="name" />
                </div>

                <div>
                  <span className="mb-1.5 block font-note text-xs uppercase tracking-[0.22em] text-navy/70">Kehadiran</span>
                  <div className={`grid gap-2 ${onlyHadir ? "grid-cols-1" : "grid-cols-3"}`} role="radiogroup" aria-label="Kehadiran">
                    {(Object.keys(ATTENDANCE_LABEL) as Attendance[]).filter((a) => !onlyHadir || a === "hadir").map((a) => (
                      <button key={a} type="button" role="radio" aria-checked={attendance === a} data-on={attendance === a} className="chip" onClick={() => pickAttendance(a)}>
                        {ATTENDANCE_LABEL[a]}
                      </button>
                    ))}
                  </div>
                </div>

                {attendance !== "tidak" && (
                  <>
                    <div className="flex items-center justify-between gap-4">
                      <span className="font-note text-xs uppercase tracking-[0.22em] text-navy/70">{isGroup ? "Jumlah Orang yang Hadir" : "Jumlah Tamu"}</span>
                      <div className="flex items-center gap-3">
                        <button type="button" aria-label="Kurangi" onClick={() => setGuests((g) => Math.max(1, g - 1))} className="grid h-9 w-9 place-items-center rounded-full border border-ink/25 transition hover:border-terra hover:text-terra">−</button>
                        {isGroup ? (
                          // grup: bisa ketik angka langsung (kapasitas bisa puluhan)
                          <input
                            aria-label="Jumlah orang yang hadir"
                            type="number"
                            inputMode="numeric"
                            min={1}
                            max={maxGuests}
                            value={guests}
                            onChange={(e) => setGuests(Math.min(maxGuests, Math.max(1, Math.round(Number(e.target.value)) || 1)))}
                            className="tick w-14 border-b border-ink/25 bg-transparent text-center text-lg font-bold tabular outline-none focus:border-terra [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                          />
                        ) : (
                          <span key={guests} className="tick w-6 text-center text-lg font-bold tabular">{guests}</span>
                        )}
                        <button type="button" aria-label="Tambah" disabled={guests >= maxGuests} onClick={() => setGuests((g) => Math.min(maxGuests, g + 1))} className="grid h-9 w-9 place-items-center rounded-full border border-ink/25 transition hover:border-terra hover:text-terra disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-ink/25 disabled:hover:text-inherit">+</button>
                      </div>
                    </div>
                    <p className="-mt-2 text-right text-[11px] text-ink/50">{isGroup ? `Undangan grup ini berlaku untuk maksimal ${maxGuests} orang.` : `Satu undangan berlaku maksimal ${maxGuests} orang.`}</p>
                  </>
                )}

                {error && <p role="alert" className="border border-terra/40 bg-terra/10 px-3 py-2 text-sm text-terra">{error}</p>}

                {attendance === "tidak" && askStep === 0 && (
                  <button type="button" className="btn btn-solid w-full" onClick={askDecline}>
                    <SendIcon /> Kirim Konfirmasi
                  </button>
                )}
                {attendance === "tidak" && askStep === 1 && (
                  <button type="button" className="btn btn-solid a-beat w-full" onClick={() => setAskStep(2)}>
                    Beneran nih gak hadir ?
                  </button>
                )}
                {attendance === "tidak" && askStep === 2 && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      className="btn btn-solid w-full"
                      onClick={() => {
                        setOnlyHadir(true);
                        pickAttendance("hadir");
                      }}
                    >
                      Yaudah deh hadir
                    </button>
                    <button type="button" disabled={busy} className="btn w-full" onClick={(e) => void send(e)}>
                      {busy ? "Mengirim…" : "Maaf ya gabisa hadir"}
                    </button>
                  </div>
                )}
                {attendance !== "tidak" && (
                  <button type="submit" disabled={busy} className="btn btn-solid w-full">
                    <SendIcon /> {busy ? "Mengirim…" : "Kirim Konfirmasi"}
                  </button>
                )}
              </form>
            )}
          </div>
        </Reveal>
      </div>
      {popup && <DeclinePopup s={s} onClose={() => setPopup(false)} />}
    </Section>
  );
}

/** Pop-up setelah tamu memastikan tidak hadir. Teks & gambar diatur dari Admin → Teks & Section. */
function DeclinePopup({ s, onClose }: { s: Settings; onClose: () => void }) {
  const img = mediaSrc(s.declineImage);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // dirender di <body> agar tidak terpengaruh transformasi animasi section
  return createPortal(
    <div data-ed-skip className="fixed inset-0 z-[300] grid place-items-center overflow-y-auto bg-ink/55 p-5 backdrop-blur-[2px]" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={s.declineTitle || "Pesan"} className="card-paper relative my-auto w-full max-w-sm p-4 pb-6 text-center" onClick={(e) => e.stopPropagation()}>
        {img && (
          <div className="mb-4 overflow-hidden border border-dashed border-ink/20">
            <RatioImg src={img} alt="" />
          </div>
        )}
        {s.declineTitle && <h3 className="font-hand text-4xl leading-tight">{s.declineTitle}</h3>}
        {s.declineText && <p className="mt-2 whitespace-pre-line px-2 text-sm leading-6 text-ink/70">{s.declineText}</p>}
        <button type="button" autoFocus className="btn btn-solid mt-5" onClick={onClose}>
          Tutup
        </button>
      </div>
    </div>,
    document.body,
  );
}

/* ═════════════ WHERE TO STAY ═════════════ */

export function Stay({ s }: { s: Settings }) {
  const items = s.stayItems.filter((i) => mediaSrc(i.image));
  if (items.length === 0) return null;
  const single = items.length === 1;
  return (
    <Section id="stay" soft className="px-6 py-24 sm:py-32">
      <Flora pos="bl" size="clamp(100px, 24vw, 220px)" delay={0.3} opacity={0.9} />
      <Flora pos="tr" size="clamp(100px, 24vw, 220px)" delay={0.5} opacity={0.9} />
      <Twinkles spots={[[8, 14, 12], [92, 26, 14], [6, 74, 12], [90, 84, 12]]} />

      <div className="relative z-10 mx-auto max-w-5xl">
        {/* rasio tiap kartu mengikuti gambar aslinya; gambar di atas, teks judul di bawahnya */}
        <div className={single ? "mx-auto max-w-xl" : "columns-1 gap-8 sm:columns-2 [&>*]:mb-8"}>
          {items.map((it, i) => {
            const body = (
              <figure className="card-paper hover-lift relative p-3">
                <span className="washi -top-3 left-1/2 -ml-10 rotate-1" style={cv({ "--washi": "color-mix(in srgb, var(--color-sage) 55%, transparent)" })} />
                <RatioImg src={mediaSrc(it.image)} alt={it.caption || `${s.stayTitle} ${i + 1}`} />
                {it.caption && <figcaption className="px-1 pb-1 pt-3 text-center font-note text-base leading-6 text-ink/75">{it.caption}</figcaption>}
              </figure>
            );
            return (
              <Reveal key={it.id} variant={i % 2 === 0 ? "left" : "right"} delay={(i % 2) * 120} className="break-inside-avoid">
                {it.link ? (
                  <a href={it.link} target="_blank" rel="noreferrer noopener" aria-label={it.caption ? `Buka: ${it.caption}` : "Buka tautan penginapan"} className="block">
                    {body}
                  </a>
                ) : (
                  body
                )}
              </Reveal>
            );
          })}
        </div>
        <div className="mt-14 sm:mt-16">
          <SectionTitle kicker={s.stayKicker} title={s.stayTitle} aside={s.stayNote} />
        </div>
      </div>
    </Section>
  );
}

/* ═════════════ UCAPAN & DOA (terpisah dari RSVP) ═════════════ */

export function Ucapan({ guest, initialWishes }: { guest: string; initialWishes: WishDTO[] }) {
  // ucapan baru dari perangkat ini ditampilkan langsung; daftar server (initialWishes) tetap sumber utama
  const [added, setAdded] = useState<WishDTO[]>([]);
  const wishes = useMemo(() => [...added.filter((a) => !initialWishes.some((w) => w.id === a.id)), ...initialWishes], [added, initialWishes]);
  const [name, setName] = useState(guest);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sentName, setSentName] = useState<string | null>(null);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setError("");
    if (!name.trim()) return setError("Nama wajib diisi.");
    if (!message.trim()) return setError("Tuliskan ucapan atau doa Anda terlebih dahulu.");
    setBusy(true);
    const rect = (e.currentTarget.querySelector("button[type=submit]") as HTMLElement | null)?.getBoundingClientRect();
    try {
      const wish = await getApi().postWish({ name: name.trim(), attendance: "hadir", guests: 1, message, kind: "ucapan" });
      setAdded((w) => [wish, ...w]);
      setSentName(name.trim());
      setMessage("");
      if (rect) burst(rect.left + rect.width / 2, rect.top + rect.height / 2, 14);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengirim.");
    } finally {
      setBusy(false);
    }
  }

  const withMsg = wishes.filter(hasUcapan);

  return (
    <Section id="ucapan" className="px-6 py-24 sm:py-32">
      <Flora pos="tr" size="clamp(100px, 24vw, 220px)" delay={0.3} opacity={0.9} />
      <Twinkles spots={[[8, 16, 12], [92, 30, 14], [10, 80, 12], [90, 72, 12]]} />

      <div className="relative z-10 mx-auto max-w-5xl">
        <SectionTitle kicker="Ucapan & Doa" title="WEDDING WISHES" aside="kata-kata hangat Anda sangat berarti" />

        <div className="grid gap-12 lg:grid-cols-[1fr_1fr] lg:gap-14">
          {/* ── form ucapan ── */}
          <Reveal variant="left">
            <div className="card-paper relative px-6 pb-8 pt-10 sm:px-8">
              <span className="washi -top-3 left-1/2 -ml-10 rotate-2" style={cv({ "--washi": "color-mix(in srgb, var(--color-sage) 55%, transparent)" })} />
              {sentName ? (
                <div className="py-8 text-center">
                  <div className="relative mx-auto grid h-20 w-20 place-items-center rounded-full border-[1.5px] border-dashed border-terra/70 text-terra">
                    <span className="a-ripple absolute inset-0 rounded-full border border-terra/40" />
                    <Heart className="a-beat h-9 w-9" />
                  </div>
                  <h3 className="mt-5 font-hand text-4xl">Terima kasih, {sentName}!</h3>
                  <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-ink/65">Doa dan ucapan Anda sudah kami terima dan tampil di dinding doa ♥</p>
                  <button type="button" className="btn mt-6" onClick={() => setSentName(null)}>
                    Tulis ucapan lain
                  </button>
                </div>
              ) : (
                <form onSubmit={submit} className="space-y-5" noValidate>
                  <div>
                    <label htmlFor="ucp-name" className="mb-1.5 block font-note text-xs uppercase tracking-[0.22em] text-navy/70">Nama</label>
                    <input id="ucp-name" className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="Nama Anda" autoComplete="name" />
                  </div>
                  <div>
                    <label htmlFor="ucp-msg" className="mb-1.5 block font-note text-xs uppercase tracking-[0.22em] text-navy/70">Ucapan & Doa</label>
                    <textarea id="ucp-msg" className="input bg-ruled min-h-36 resize-y leading-8" rows={5} maxLength={500} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Send us your love & wishes (no spilling the tea, we still keep your secrets safe...)" />
                    <p className="mt-1 text-right text-[11px] tabular-nums text-ink/45">{message.length}/500</p>
                  </div>
                  {error && <p role="alert" className="border border-terra/40 bg-terra/10 px-3 py-2 text-sm text-terra">{error}</p>}
                  <button type="submit" disabled={busy} className="btn btn-solid w-full">
                    <SendIcon /> {busy ? "Mengirim…" : "Kirim Ucapan"}
                  </button>
                </form>
              )}
            </div>
          </Reveal>

          {/* ── dinding ucapan ── */}
          <Reveal variant="right">
            <div className="relative">
              <p className="font-note text-xs uppercase tracking-[0.3em] text-navy/70">Doa dari Tamu</p>
              <h3 className="mb-4 font-hand text-4xl">Ucapan yang masuk</h3>

              <div className="no-scrollbar max-h-[30rem] space-y-4 overflow-y-auto pb-6 pr-1" style={{ maskImage: "linear-gradient(#000 88%, transparent)" }}>
                {withMsg.length === 0 && (
                  <div className="card-paper px-5 py-10 text-center">
                    <Lovebirds width={130} className="mx-auto" slot="birdsWishes" />
                    <p className="mt-3 font-note text-ink/60">Jadilah yang pertama menuliskan doa dan ucapan ♥</p>
                  </div>
                )}
                {withMsg.map((w, i) => (
                  <article key={w.id} className="card-paper relative px-5 py-4" style={{ animation: `tick .6s cubic-bezier(.22,.7,.2,1) ${Math.min(i, 6) * 60}ms both` }}>
                    <div className="flex items-center gap-3">
                      <span className="grid h-10 w-10 flex-none place-items-center rounded-full font-hand text-2xl text-paper" style={{ background: AVATAR[w.id % AVATAR.length] }}>
                        {w.name.trim().charAt(0).toUpperCase()}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold">{w.name}</p>
                        <p className="text-xs text-ink/50">{fmtDate(w.createdAt)}</p>
                      </div>
                    </div>
                    <p className="mt-3 whitespace-pre-line break-words text-sm leading-6 text-ink/80">{w.message}</p>
                    <Heart className="absolute -right-2 -top-2 h-4 w-4 rotate-12 text-terra/70" />
                  </article>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </Section>
  );
}

/* ═════════════ AMPLOP DIGITAL ═════════════ */

function copyText(text: string) {
  if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text);
  const ta = document.createElement("textarea");
  ta.value = text;
  document.body.appendChild(ta);
  ta.select();
  document.execCommand("copy");
  ta.remove();
  return Promise.resolve();
}

function CopyButton({ text, label = "Salin" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="btn !px-4 !py-2"
      onClick={async (e) => {
        await copyText(text);
        setDone(true);
        const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
        burst(r.left + r.width / 2, r.top + r.height / 2, 6);
        window.setTimeout(() => setDone(false), 1800);
      }}
    >
      {done ? <CheckIcon /> : <CopyIcon />} {done ? "Tersalin" : label}
    </button>
  );
}

export function Gifts({ s }: { s: Settings }) {
  const A = useArt();
  return (
    <Section id="hadiah" className="px-6 py-24 sm:py-32">
      <Flora pos="bl" size="clamp(110px, 26vw, 240px)" delay={0.2} opacity={0.95} />
      <Flora pos="tr" size="clamp(100px, 22vw, 200px)" delay={0.6} opacity={0.9} />
      <FloatSprig className="left-[6%] top-[14%]" size={26} delay={0.3} rotate={-14} />
      <FloatSprig className="right-[7%] bottom-[18%]" size={26} color="text-terra" delay={0.8} rotate={16} speed={0.14} />
      <Sticker img={A.bicycle} size={96} bs="300%" bp="86% 0%" className="right-[4%] top-[44%] hidden lg:block" delay={0.5} rotate={10} />

      <div className="relative z-10 mx-auto max-w-4xl">
        <SectionTitle kicker="Tanda Kasih" title="Amplop Digital" aside="doa restu Anda sudah lebih dari cukup" />
        <Reveal>
          <p className="mx-auto -mt-6 mb-12 max-w-md text-center text-sm leading-6 text-ink/65">Bila berkenan, tanda kasih dapat dikirimkan melalui:</p>
        </Reveal>

        <div className="flex flex-wrap justify-center gap-8"> {s.gifts.map((g, i) => (
            <Reveal key={`${i}-${g.bank}`} variant={i === 0 ? "left" : i === 1 ? "pop" : "right"} delay={i * 120} className="w-full sm:w-[calc(50%-1rem)] lg:w-[calc(33.333%-1.4rem)]">
              <div className="card-paper hover-lift group relative overflow-hidden px-6 pb-6 pt-8">
                <span className="washi -top-3 left-6 -rotate-3" style={cv({ "--washi": i % 2 ? "color-mix(in srgb, var(--color-terra) 45%, transparent)" : "color-mix(in srgb, var(--color-sage) 60%, transparent)" })} />
                <span className="pointer-events-none absolute inset-y-0 w-1/3 -translate-x-[150%] -skew-x-[18deg] bg-gradient-to-r from-transparent via-white/60 to-transparent transition-transform duration-1000 group-hover:translate-x-[420%]" />
                <div className="flex items-center justify-between">
                  <span className="h-7 w-10 rounded-[5px] border border-[#c9a45a]/60 bg-gradient-to-br from-[#e8cf92] to-[#c9a45a]" aria-hidden="true" />
                  <Daisy className="a-spin h-8 w-8 text-sage" />
                </div>
                <p className="mt-5 font-hand text-3xl leading-[1.2]">{g.bank}</p>
                <p className="mt-1.5 font-note text-[11px] uppercase tracking-[0.2em] text-navy/65">{g.kind}</p>
                <p className="mt-4 break-all text-xl font-bold tracking-wider tabular text-terra">{g.number}</p>
                <p className="mt-1 text-sm text-ink/65">a.n. {g.holder}</p>
                <div className="mt-5">
                  <CopyButton text={g.number.replace(/\s/g, "")} />
                </div>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal variant="zoom" className="mt-12">
          <div className="card-paper relative mx-auto max-w-md px-6 pb-7 pt-9 text-center">
            <span className="washi -top-3 left-1/2 -ml-10 rotate-2" />
            <p className="font-note text-[11px] uppercase tracking-[0.3em] text-navy/70">Kirim Kado</p>
            <p className="mt-2 text-sm leading-6 text-ink/75">{s.kadoAddress}</p>
            <div className="mt-4">
              <CopyButton text={s.kadoAddress} label="Salin Alamat" />
            </div>
            <Heart className="a-beat absolute -bottom-3 -right-3 h-8 w-8 text-terra" />
          </div>
        </Reveal>
      </div>
    </Section>
  );
}

/* ═════════════ PENUTUP ═════════════ */

export function Closing({ s, adminHref }: { s: Settings; adminHref: string }) {
  const A = useArt();
  const dp = dateParts(s.weddingDate);
  return (
    <Section id="penutup" soft className="px-6 pb-14 pt-28 sm:pt-36">
      <Flora pos="bl" size="clamp(130px, 32vw, 300px)" delay={0.2} />
      <Flora pos="br" size="clamp(130px, 32vw, 300px)" delay={0.5} />
      <Vine side="left" top={0} delay={0.3} speed={0.03} className="hidden sm:block" />
      <Vine side="right" top={0} delay={0.7} speed={0.03} className="hidden sm:block" />
      <Twinkles spots={[[12, 20, 14], [88, 16, 12], [20, 62, 10], [82, 56, 14], [50, 4, 12]]} />

      <div className="relative z-10 mx-auto max-w-3xl text-center">
        <Reveal variant="zoom">
          <div className="card-paper relative mx-auto p-3 pb-4">
            <span className="washi -top-3 left-6 -rotate-6" style={cv({ "--washi": "color-mix(in srgb, var(--color-terra) 45%, transparent)" })} />
            <span className="washi -right-5 -top-1 rotate-[40deg]" />
            <div className="pointer-events-none absolute -top-[78px] right-8 z-10">
              <Lovebirds width={150} slot="birdsClosing" />
            </div>
            <div className="relative overflow-hidden bg-paper2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={mediaSrc(s.closingPhoto) || A.closing} alt={`${s.brideNick} dan ${s.groomNick} berjalan bergandengan tangan`} loading="lazy" className="a-ken aspect-[3/2] w-full object-cover" />
              <HeartsRise count={9} className="inset-x-[6%] bottom-2 h-full" rise={-220} />
              <span className="postmark !bottom-3 !left-3 !right-auto">
                {dp.dd} · {dp.mm}
                <br />
                {dp.year}
              </span>
            </div>
          </div>
        </Reveal>

        <Reveal className="mt-14" delay={100}>
          <p className="font-note text-[11px] uppercase tracking-[0.32em] text-navy/70">{s.texts.closingKicker}</p>
          <h2 className="mt-2 font-hand text-6xl leading-none sm:text-7xl">{s.texts.closingTitle}</h2>
          <p className="mx-auto mt-5 max-w-lg leading-8 text-ink/75">
            {s.texts.closingText}
          </p>
          <p className="mt-6 font-hand text-5xl text-terra">
            {s.brideNick} <span className="a-beat">&amp;</span> {s.groomNick}
          </p>
        </Reveal>

        <Reveal className="mt-14" delay={150}>
          <a href="#beranda" className="btn">
            <span className="a-bob inline-block">↑</span> Kembali ke atas
          </a>
          <p className="mx-auto mt-8 flex max-w-md items-center justify-center gap-2 font-note text-sm leading-5 text-ink/55">
            {s.texts.footerNote}
            <Sparkle className="a-twinkle h-3 w-3 shrink-0 text-terra" />
          </p>
          {s.showAdminLink && (
            <a href={adminHref} className="mt-2 inline-block text-[11px] uppercase tracking-[0.2em] text-ink/30 transition hover:text-terra">
              Admin Panel
            </a>
          )}
          <Sprig className="a-sway mx-auto mt-4 hidden h-10 w-5 text-sage sm:block" />
        </Reveal>
      </div>
    </Section>
  );
}
