"use client";

import { useEffect, useState, type ReactNode } from "react";
import type { Settings } from "@/lib/settings";
import { mediaSrc } from "@/lib/media";
import { useArt } from "@/lib/art";
import { dateParts, icsUtc, monthGrid } from "@/lib/dates";
import { guestMode, MODE_TITLE, type InviteMode } from "@/lib/guest";
import type { Visibility } from "./invitation";
import { Daisy, Flora, FloatSprig, Heart, InkCircle, Lovebirds, Sparkle, Sprig, Sticker, Twinkles, Vine } from "./decor";
import { cv, Reveal, Section, type RevealVariant } from "./motion";
import { CalendarIcon, ClockIcon, CakeIcon, MosqueIcon, PinIcon, SectionTitle } from "./ui";

/* ═════════════ SALAM PEMBUKA ═════════════ */

export function Greeting({ s }: { s: Settings }) {
  const A = useArt();
  return (
    <Section id="salam" className="px-6 py-24 sm:py-32">
      <Flora pos="tl" size="clamp(140px, 34vw, 320px)" delay={0.1} />
      <Flora pos="br" size="clamp(140px, 34vw, 320px)" delay={0.5} />
      <Vine side="right" top={30} delay={0.4} />
      <Sticker img={A.meet} size={112} bs="240%" bp="50% 0%" className="left-[3%] top-[16%] hidden md:block" delay={0.3} rotate={-8} />
      <Sticker img={A.bicycle} size={96} bs="300%" bp="86% 0%" className="right-[4%] bottom-[14%] hidden md:block" delay={0.7} rotate={8} speed={0.12} />
      <FloatSprig className="left-[8%] top-[60%]" size={30} delay={0.5} rotate={-18} />
      <FloatSprig className="right-[10%] top-[24%]" size={26} color="text-terra" delay={0.9} rotate={22} speed={0.16} />

      <div className="relative z-10 mx-auto max-w-2xl text-center">
        <Reveal variant="pop">
          <Lovebirds width={210} className="mx-auto" />
        </Reveal>
        <Reveal delay={120}>
          <p className="mt-8 font-hand text-3xl leading-tight text-terra sm:text-4xl">{s.texts.salam}</p>
        </Reveal>
        <Reveal delay={220}>
          <p className="mt-5 font-note text-lg text-navy">Dear Family and Friends,</p>
          <p className="mx-auto mt-4 max-w-xl leading-8 text-ink/80">{s.texts.intro}</p>
        </Reveal>

        <Reveal variant="zoom" className="mt-14" delay={100}>
          <figure className="quote-card">
            <span className="washi -top-3 left-1/2 -ml-10 -rotate-2" style={cv({ "--washi": "color-mix(in srgb, var(--color-terra) 45%, transparent)" })} />
            <Sprig className="a-sway absolute -left-3 top-3 h-14 w-7 -rotate-12 text-navy" />
            <Sprig className="a-sway absolute -right-3 bottom-3 h-14 w-7 rotate-[160deg] text-navy" style={cv({ "--delay": "-2s" })} />
            <Heart className="a-beat absolute right-5 top-4 h-4 w-4 text-terra" />
            <blockquote className="font-serif text-[1.15rem] italic leading-[1.75] text-ink/90 sm:text-[1.3rem]">“{s.texts.quote}”</blockquote>
            <figcaption className="mt-4 font-note text-xs uppercase tracking-[0.26em] text-navy/70">{s.texts.quoteSource}</figcaption>
          </figure>
        </Reveal>
      </div>
    </Section>
  );
}

/* ═════════════ MEMPELAI ═════════════ */

/**
 * Frame portrait mempelai — proporsi 1080×1501 (aspek ≈ 1:1.39).
 * Frame ornamental SVG bergaya naturalis dengan sudut ukiran, cocok dengan tema kertas hangat.
 */
function PortraitFrame({ photo, nick }: { photo: string; nick: string }) {
  return (
    <div className="relative mx-auto group" style={{ width: "min(72vw, 220px)" }}>
      {/* Aspek 1080:1501 */}
      <div className="relative w-full overflow-visible" style={{ aspectRatio: "1080/1501" }}>
        {/* Bayangan lembut */}
        <div className="absolute inset-0 shadow-[0_28px_44px_-20px_rgba(30,27,24,0.65)] pointer-events-none" />

        {/* Foto */}
        <div className="absolute inset-0 overflow-hidden bg-paper2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photo}
            alt={`Foto ${nick}`}
            loading="lazy"
            className="a-ken h-full w-full object-cover object-top transition duration-700 group-hover:scale-105"
          />
        </div>

        {/* Border dalam putih kertas berlapis dua */}
        <div className="pointer-events-none absolute inset-[5px] border border-[rgba(255,253,248,0.9)]" />
        <div className="pointer-events-none absolute inset-[9px] border border-[rgba(255,253,248,0.5)]" />

        {/* Frame ornamental SVG */}
        <svg
          viewBox="0 0 1080 1501"
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          {/* Bingkai luar ganda */}
          <rect x="16" y="16" width="1048" height="1469" fill="none" stroke="var(--color-terra)" strokeWidth="3" strokeOpacity="0.5" />
          <rect x="28" y="28" width="1024" height="1445" fill="none" stroke="var(--color-terra)" strokeWidth="1" strokeOpacity="0.28" />

          {/* ═══ Sudut TL ═══ */}
          <g stroke="var(--color-terra)" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d="M16 100 Q16 16 100 16" strokeWidth="3.5" strokeOpacity="0.7"/>
            <path d="M16 145 Q16 16 145 16" strokeWidth="1.2" strokeOpacity="0.35"/>
            <line x1="62" y1="16" x2="62" y2="62" strokeWidth="1.5" strokeOpacity="0.5"/>
            <line x1="16" y1="62" x2="62" y2="62" strokeWidth="1.5" strokeOpacity="0.5"/>
            <circle cx="62" cy="62" r="7" fill="var(--color-terra)" fillOpacity="0.6"/>
            <path d="M62 16 Q82 36 100 16" strokeWidth="1.4" strokeOpacity="0.5"/>
            <path d="M16 62 Q36 82 16 100" strokeWidth="1.4" strokeOpacity="0.5"/>
            <circle cx="81" cy="30" r="4" fill="var(--color-terra)" fillOpacity="0.5"/>
            <circle cx="30" cy="81" r="4" fill="var(--color-terra)" fillOpacity="0.5"/>
            <circle cx="62" cy="16" r="2.5" fill="var(--color-terra)" fillOpacity="0.4"/>
            <circle cx="16" cy="62" r="2.5" fill="var(--color-terra)" fillOpacity="0.4"/>
          </g>
          {/* ═══ Sudut TR ═══ */}
          <g stroke="var(--color-terra)" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d="M980 16 Q1064 16 1064 100" strokeWidth="3.5" strokeOpacity="0.7"/>
            <path d="M935 16 Q1064 16 1064 145" strokeWidth="1.2" strokeOpacity="0.35"/>
            <line x1="1018" y1="16" x2="1018" y2="62" strokeWidth="1.5" strokeOpacity="0.5"/>
            <line x1="1018" y1="62" x2="1064" y2="62" strokeWidth="1.5" strokeOpacity="0.5"/>
            <circle cx="1018" cy="62" r="7" fill="var(--color-terra)" fillOpacity="0.6"/>
            <path d="M980 16 Q1000 36 1018 16" strokeWidth="1.4" strokeOpacity="0.5"/>
            <path d="M1064 62 Q1044 82 1064 100" strokeWidth="1.4" strokeOpacity="0.5"/>
            <circle cx="999" cy="30" r="4" fill="var(--color-terra)" fillOpacity="0.5"/>
            <circle cx="1050" cy="81" r="4" fill="var(--color-terra)" fillOpacity="0.5"/>
            <circle cx="1018" cy="16" r="2.5" fill="var(--color-terra)" fillOpacity="0.4"/>
            <circle cx="1064" cy="62" r="2.5" fill="var(--color-terra)" fillOpacity="0.4"/>
          </g>
          {/* ═══ Sudut BL ═══ */}
          <g stroke="var(--color-terra)" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d="M16 1401 Q16 1485 100 1485" strokeWidth="3.5" strokeOpacity="0.7"/>
            <path d="M16 1356 Q16 1485 145 1485" strokeWidth="1.2" strokeOpacity="0.35"/>
            <line x1="62" y1="1485" x2="62" y2="1439" strokeWidth="1.5" strokeOpacity="0.5"/>
            <line x1="16" y1="1439" x2="62" y2="1439" strokeWidth="1.5" strokeOpacity="0.5"/>
            <circle cx="62" cy="1439" r="7" fill="var(--color-terra)" fillOpacity="0.6"/>
            <path d="M62 1485 Q82 1465 100 1485" strokeWidth="1.4" strokeOpacity="0.5"/>
            <path d="M16 1439 Q36 1419 16 1401" strokeWidth="1.4" strokeOpacity="0.5"/>
            <circle cx="81" cy="1471" r="4" fill="var(--color-terra)" fillOpacity="0.5"/>
            <circle cx="30" cy="1420" r="4" fill="var(--color-terra)" fillOpacity="0.5"/>
            <circle cx="62" cy="1485" r="2.5" fill="var(--color-terra)" fillOpacity="0.4"/>
            <circle cx="16" cy="1439" r="2.5" fill="var(--color-terra)" fillOpacity="0.4"/>
          </g>
          {/* ═══ Sudut BR ═══ */}
          <g stroke="var(--color-terra)" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d="M980 1485 Q1064 1485 1064 1401" strokeWidth="3.5" strokeOpacity="0.7"/>
            <path d="M935 1485 Q1064 1485 1064 1356" strokeWidth="1.2" strokeOpacity="0.35"/>
            <line x1="1018" y1="1485" x2="1018" y2="1439" strokeWidth="1.5" strokeOpacity="0.5"/>
            <line x1="1018" y1="1439" x2="1064" y2="1439" strokeWidth="1.5" strokeOpacity="0.5"/>
            <circle cx="1018" cy="1439" r="7" fill="var(--color-terra)" fillOpacity="0.6"/>
            <path d="M980 1485 Q1000 1465 1018 1485" strokeWidth="1.4" strokeOpacity="0.5"/>
            <path d="M1064 1439 Q1044 1419 1064 1401" strokeWidth="1.4" strokeOpacity="0.5"/>
            <circle cx="999" cy="1471" r="4" fill="var(--color-terra)" fillOpacity="0.5"/>
            <circle cx="1050" cy="1420" r="4" fill="var(--color-terra)" fillOpacity="0.5"/>
            <circle cx="1018" cy="1485" r="2.5" fill="var(--color-terra)" fillOpacity="0.4"/>
            <circle cx="1064" cy="1439" r="2.5" fill="var(--color-terra)" fillOpacity="0.4"/>
          </g>

          {/* Garis tengah atas + hati */}
          <line x1="160" y1="16" x2="470" y2="16" strokeWidth="1.2" stroke="var(--color-terra)" strokeOpacity="0.35"/>
          <line x1="610" y1="16" x2="920" y2="16" strokeWidth="1.2" stroke="var(--color-terra)" strokeOpacity="0.35"/>
          <path d="M540 7 C540 1 533 -1 530 5 C527 -1 520 1 520 7 C520 13 540 20 540 20 C540 20 560 13 560 7 C560 1 553 -1 550 5 C547 -1 540 1 540 7Z" fill="var(--color-terra)" fillOpacity="0.55"/>

          {/* Garis tengah bawah + hati */}
          <line x1="160" y1="1485" x2="470" y2="1485" strokeWidth="1.2" stroke="var(--color-terra)" strokeOpacity="0.35"/>
          <line x1="610" y1="1485" x2="920" y2="1485" strokeWidth="1.2" stroke="var(--color-terra)" strokeOpacity="0.35"/>
          <path d="M540 1494 C540 1500 533 1502 530 1496 C527 1502 520 1500 520 1494 C520 1488 540 1481 540 1481 C540 1481 560 1488 560 1494 C560 1500 553 1502 550 1496 C547 1502 540 1500 540 1494Z" fill="var(--color-terra)" fillOpacity="0.55"/>

          {/* Titik hiasan sisi kiri & kanan */}
          <circle cx="16" cy="750" r="4" fill="var(--color-terra)" fillOpacity="0.4"/>
          <circle cx="1064" cy="750" r="4" fill="var(--color-terra)" fillOpacity="0.4"/>
          <line x1="16" y1="200" x2="16" y2="680" strokeWidth="1.1" stroke="var(--color-terra)" strokeOpacity="0.3"/>
          <line x1="16" y1="820" x2="16" y2="1300" strokeWidth="1.1" stroke="var(--color-terra)" strokeOpacity="0.3"/>
          <line x1="1064" y1="200" x2="1064" y2="680" strokeWidth="1.1" stroke="var(--color-terra)" strokeOpacity="0.3"/>
          <line x1="1064" y1="820" x2="1064" y2="1300" strokeWidth="1.1" stroke="var(--color-terra)" strokeOpacity="0.3"/>
        </svg>

        {/* Hati berdenyut & bintang di sudut luar */}
        <Heart className="a-beat absolute -bottom-3 -right-3 h-7 w-7 text-terra drop-shadow z-10" />
        <Sparkle className="a-twinkle absolute -top-2.5 -left-1.5 h-4 w-4 text-terra/70 z-10" />
      </div>
    </div>
  );
}

function Person({
  photo,
  nick,
  full,
  role,
  parents,
  side,
}: {
  photo: string;
  nick: string;
  full: string;
  role: string;
  parents: string;
  side: "left" | "right";
}) {
  return (
    <Reveal variant={side} className="text-center">
      <PortraitFrame photo={photo} nick={nick} />
      <p className="mt-8 font-note text-[11px] uppercase tracking-[0.3em] text-navy/70">{role}</p>
      <h3 className="mt-1 font-hand text-4xl leading-none sm:text-5xl">{full}</h3>
      <p className="mx-auto mt-3 max-w-[18rem] text-sm leading-6 text-ink/65">{parents}</p>
    </Reveal>
  );
}

/**
 * Dekorasi berbasis gambar referensi yang dikirim:
 *  floraTL / floraTR / floraBL / floraBR — gambar karangan bunga 4 sudut (pohon, semak, daun).
 * Admin bisa menggantinya dari Admin → Gambar → "Karangan bunga — 4 sudut".
 * Susunan estetis:
 *   • TL : pohon besar → atas kiri, besar, dominan
 *   • TR : semak bulat → atas kanan, sedang
 *   • BL : semak daun  → bawah kiri, sedang
 *   • BR : daun berserak → bawah kanan, kecil — accent
 */
export function Couple({ s }: { s: Settings }) {
  const A = useArt();
  return (
    <Section id="mempelai" soft className="px-6 py-24 sm:py-32">
      {/* Karangan bunga 4 sudut — tiap sudut dari aset berbeda */}
      <Flora pos="tl" size="clamp(160px, 38vw, 360px)" delay={0.2} opacity={0.95} />
      <Flora pos="tr" size="clamp(100px, 24vw, 220px)" delay={0.5} opacity={0.9} />
      <Flora pos="bl" size="clamp(110px, 26vw, 240px)" delay={0.7} opacity={0.9} />
      <Flora pos="br" size="clamp(80px, 18vw, 170px)" delay={0.9} opacity={0.85} />
      <Twinkles spots={[[12, 18, 14], [86, 30, 12], [70, 78, 16], [20, 70, 10], [50, 6, 12], [35, 95, 10]]} />

      <div className="relative z-10 mx-auto max-w-4xl">
        <SectionTitle kicker="Mempelai" title="Dua Hati, Satu Doa" aside="yang bersahaja namun saling melengkapi" />
        <div className="grid items-start gap-16 md:grid-cols-[1fr_auto_1fr] md:gap-8">
          <Person photo={mediaSrc(s.bridePhoto) || A.bride} nick={s.brideNick} full={s.brideName} role="Mempelai Wanita" parents={s.brideParents} side="left" />
          <Reveal variant="pop" delay={200} className="mx-auto md:mt-28">
            <span className="a-beat font-hand text-7xl text-terra">&amp;</span>
          </Reveal>
          <Person photo={mediaSrc(s.groomPhoto) || A.groom} nick={s.groomNick} full={s.groomName} role="Mempelai Pria" parents={s.groomParents} side="right" />
        </div>
      </div>
    </Section>
  );
}

/* ═════════════ COUNTDOWN & KALENDER ═════════════ */

function useCountdown(dateIso: string) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const target = new Date(dateIso).getTime();
  const diff = now === null || Number.isNaN(target) ? 0 : Math.max(0, target - now);
  const s = Math.floor(diff / 1000);
  return {
    ready: now !== null,
    done: now !== null && diff === 0,
    d: Math.floor(s / 86400),
    h: Math.floor((s % 86400) / 3600),
    m: Math.floor((s % 3600) / 60),
    s: s % 60,
  };
}

function CountBox({ value, label, delay }: { value: number; label: string; delay: number }) {
  return (
    <Reveal variant="pop" delay={delay}>
      <div className="card-paper relative overflow-hidden px-2 pb-4 pt-5 text-center">
        <span className="pcorner pcorner--tl !h-3 !w-3" />
        <span className="pcorner pcorner--br !h-3 !w-3" />
        <div className="h-12 overflow-hidden font-hand text-5xl leading-[3rem] text-terra sm:h-14 sm:text-6xl sm:leading-[3.5rem]">
          <span key={value} className="tick tabular">
            {String(value).padStart(2, "0")}
          </span>
        </div>
        <p className="mt-1 font-note text-[11px] uppercase tracking-[0.24em] text-navy/70">{label}</p>
      </div>
    </Reveal>
  );
}

/** Ringkasan jadwal sesuai jenis undangan tamu. */
function scheduleLine(s: Settings, mode: InviteMode) {
  if (mode === "resepsi") return `Resepsi ${s.resepsiTime}`;
  if (mode === "akad") return `Akad Nikah ${s.akadTime}`;
  return `Akad ${s.akadTime} · Resepsi ${s.resepsiTime}`;
}

const DURATION_H: Record<InviteMode, number> = { both: 6, resepsi: 4, akad: 2 };

function eventInfo(s: Settings, mode: InviteMode) {
  const start = mode === "resepsi" ? s.resepsiDate || s.weddingDate : s.weddingDate;
  const end = new Date(new Date(start).getTime() + DURATION_H[mode] * 3600 * 1000).toISOString();
  return {
    start,
    end,
    title: `Pernikahan ${s.brideNick} & ${s.groomNick}${mode === "resepsi" ? " — Resepsi" : mode === "akad" ? " — Akad Nikah" : ""}`,
    detail: scheduleLine(s, mode),
    place: `${s.venue}, ${s.address}`,
  };
}

function downloadIcs(s: Settings, mode: InviteMode) {
  const e = eventInfo(s, mode);
  const esc = (t: string) => t.replace(/\\/g, "\\\\").replace(/,/g, "\\,").replace(/;/g, "\\;").replace(/\n/g, "\\n");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Undangan Pernikahan//ID",
    "BEGIN:VEVENT",
    `UID:wedding-${icsUtc(e.start)}-${mode}@undangan`,
    `DTSTAMP:${icsUtc(new Date().toISOString())}`,
    `DTSTART:${icsUtc(e.start)}`,
    `DTEND:${icsUtc(e.end)}`,
    `SUMMARY:${esc(e.title)}`,
    `LOCATION:${esc(e.place)}`,
    `DESCRIPTION:${esc(e.detail)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  const blob = new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `pernikahan-${s.brideNick}-${s.groomNick}.ics`.toLowerCase();
  a.click();
  URL.revokeObjectURL(url);
}

function googleCalUrl(s: Settings, mode: InviteMode) {
  const e = eventInfo(s, mode);
  return (
    "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" +
    encodeURIComponent(e.title) +
    `&dates=${icsUtc(e.start)}/${icsUtc(e.end)}&details=` +
    encodeURIComponent(e.detail) +
    "&location=" +
    encodeURIComponent(e.place)
  );
}

function Calendar({ iso }: { iso: string }) {
  const g = monthGrid(iso);
  return (
    <div className="card-paper relative mx-auto w-full max-w-sm px-5 pb-6 pt-8">
      <span className="washi -top-3 left-1/2 -ml-10 rotate-1" style={cv({ "--washi": "color-mix(in srgb, var(--color-navy) 40%, transparent)" })} />
      <Sprig className="a-sway absolute -right-3 -top-6 h-16 w-8 rotate-[24deg] text-sage" />
      <p className="text-center font-hand text-3xl">{g.title}</p>
      <div className="mt-4 grid grid-cols-7 gap-y-1 text-center text-[11px] uppercase tracking-wider text-navy/60">
        {["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"].map((d) => (
          <span key={d} className="pb-2">
            {d}
          </span>
        ))}
        {g.cells.map((n, i) => (
          <span key={i} className={`relative grid aspect-square place-items-center text-[13px] tabular ${n === g.day ? "font-bold text-terra" : "text-ink/70"}`}>
            {n}
            {n === g.day && (
              <>
                <InkCircle className="scale-[1.35] text-terra" />
                <Heart className="a-beat absolute -right-2 -top-2 h-3.5 w-3.5 text-terra" />
              </>
            )}
          </span>
        ))}
      </div>
    </div>
  );
}

export function DateSection({ s, visibility }: { s: Settings; visibility: Visibility }) {
  const mode = guestMode(visibility);
  const info = eventInfo(s, mode);
  const c = useCountdown(info.start);
  const dp = dateParts(info.start);
  const [menu, setMenu] = useState(false);
  const photo = mediaSrc(s.calendarPhoto);
  return (
    <Section id="tanggal" className="px-6 py-24 sm:py-32">
      <Flora pos="tl" size="clamp(110px, 26vw, 250px)" delay={0.2} opacity={0.95} />
      <Vine side="left" top={20} width="clamp(54px, 9vw, 110px)" delay={0.3} className="hidden sm:block" />
      <div className="relative z-10 mx-auto max-w-3xl">
        <SectionTitle kicker="Jangan sampai terlewat" title="Hitung Mundur" aside={mode === "resepsi" ? `Menuju Resepsi · ${s.weddingDateLabel}` : s.weddingDateLabel} />
        {c.done ? (
          <Reveal variant="zoom" className="text-center">
            <p className="font-hand text-4xl text-terra">Hari bahagia telah tiba ♥</p>
          </Reveal>
        ) : (
          <div className="mx-auto grid max-w-xl grid-cols-4 gap-3 sm:gap-5" aria-live="off">
            <CountBox value={c.d} label="Hari" delay={0} />
            <CountBox value={c.h} label="Jam" delay={120} />
            <CountBox value={c.m} label="Menit" delay={240} />
            <CountBox value={c.s} label="Detik" delay={360} />
          </div>
        )}

        <div className="mt-16 grid items-center gap-10 md:grid-cols-2">
          <Reveal variant="left">
            {photo ? (
              <div className="card-paper relative overflow-hidden p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo} alt="Kalender acara" loading="lazy" className="aspect-square w-full object-cover" />
                <span className="postmark !bottom-3 !right-3">
                  {dp.dd} · {dp.mm}
                  <br />
                  {dp.year}
                </span>
              </div>
            ) : (
              <Calendar iso={info.start} />
            )}
          </Reveal>
          <Reveal variant="right" className="text-center md:text-left">
            <p className="font-note text-[11px] uppercase tracking-[0.3em] text-navy/70">Simpan Tanggal</p>
            <p className="mt-2 font-hand text-5xl capitalize leading-none">{dp.weekday}</p>
            <p className="font-hand text-6xl capitalize leading-none text-terra">
              {dp.day} {dp.monthShort}
            </p>
            <p className="mt-3 text-sm leading-6 text-ink/65">{info.detail}. Tambahkan ke kalender agar tidak terlewat.</p>
            {s.showSaveCalendar && (
              <div className="relative mt-6 inline-block">
                <button type="button" className="btn btn-solid" onClick={() => setMenu((v) => !v)} aria-expanded={menu}>
                  <CalendarIcon /> Simpan ke Kalender
                </button>
                {menu && (
                  <div className="absolute left-0 top-full z-20 mt-2 w-full min-w-[15rem] border border-ink/15 bg-paper text-left shadow-xl">
                    <a href={googleCalUrl(s, mode)} target="_blank" rel="noreferrer" onClick={() => setMenu(false)} className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-paper2">
                      <CalendarIcon /> Google Calendar
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        downloadIcs(s, mode);
                        setMenu(false);
                      }}
                      className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm hover:bg-paper2"
                    >
                      <CalendarIcon /> Apple / iCal (.ics)
                    </button>
                  </div>
                )}
              </div>
            )}
          </Reveal>
        </div>
      </div>
    </Section>
  );
}

/* ═════════════ ACARA ═════════════ */

function EventCard({
  title,
  icon,
  time,
  place,
  note,
  dateLabel,
  variant,
  delay,
}: {
  title: string;
  icon: ReactNode;
  time: string;
  place: string;
  note?: string;
  dateLabel: string;
  variant: RevealVariant;
  delay: number;
}) {
  return (
    <Reveal variant={variant} delay={delay}>
      <article className="card-paper hover-lift relative px-7 pb-10 pt-12 text-center">
        <span className="washi -top-3 left-1/2 -ml-10 rotate-2" style={cv({ "--washi": variant === "left" ? "color-mix(in srgb, var(--color-sage) 60%, transparent)" : "color-mix(in srgb, var(--color-terra) 45%, transparent)" })} />
        <Sprig className="a-sway absolute -left-2 bottom-4 h-16 w-8 -rotate-[14deg] text-navy/80" />
        <Sprig className="a-sway absolute -right-2 bottom-4 h-16 w-8 rotate-[14deg] -scale-x-100 text-navy/80" style={cv({ "--delay": "-3s" })} />
        <div className="relative mx-auto grid h-16 w-16 place-items-center rounded-full border-[1.5px] border-dashed border-terra/70 text-terra">
          <span className="a-ripple absolute inset-0 rounded-full border border-terra/40" />
          {icon}
        </div>
        <h3 className="mt-4 font-hand text-4xl">{title}</h3>
        <p className="mt-1 text-sm text-ink/60">{dateLabel}</p>
        <div className="mx-auto my-5 h-px w-16 bg-terra/40" />
        <p className="flex items-center justify-center gap-2 font-semibold">
          <ClockIcon className="h-4 w-4 flex-none text-terra" /> {time}
        </p>
        <p className="mt-2 flex items-start justify-center gap-2 text-ink/75">
          <PinIcon className="mt-0.5 h-4 w-4 flex-none text-terra" /> <span>{place}</span>
        </p>
        {note && <p className="mt-4 font-note text-sm text-terra">{note}</p>}
      </article>
    </Reveal>
  );
}

export function Events({ s, visibility }: { s: Settings; visibility: Visibility }) {
  const both = visibility.showAkad && visibility.showResepsi;
  const mapImg = mediaSrc(s.mapsPhoto);
  const mode = guestMode(visibility);
  return (
    <Section id="acara" soft className="px-6 py-24 sm:py-32">
      <Flora pos="br" size="clamp(130px, 30vw, 290px)" delay={0.3} opacity={0.95} />
      <Vine side="right" top={10} width="clamp(54px, 9vw, 110px)" delay={0.5} className="hidden sm:block" />
      <FloatSprig className="left-[5%] top-[12%]" size={28} delay={0.2} rotate={-14} />
      <FloatSprig className="right-[8%] top-[56%]" size={24} color="text-terra" delay={0.8} rotate={18} speed={0.15} />
      <div className="relative z-10 mx-auto max-w-4xl">
        <SectionTitle kicker="Agenda" title={MODE_TITLE[mode]} aside="catat jamnya, ya" />
        <div className={`grid gap-10 ${both ? "md:grid-cols-2" : "mx-auto max-w-md md:grid-cols-1"}`}>
          {visibility.showAkad && (
            <EventCard title="Akad Nikah" icon={<MosqueIcon />} time={s.akadTime} place={s.akadPlace} dateLabel={s.weddingDateLabel} variant="left" delay={0} />
          )}
          {visibility.showResepsi && (
            <EventCard title="Resepsi" icon={<CakeIcon />} time={s.resepsiTime} place={s.resepsiPlace} note={s.resepsiNote} dateLabel={s.weddingDateLabel} variant="right" delay={both ? 150 : 0} />
          )}
        </div>

        <Reveal variant="zoom" className="mt-14" delay={100}>
          <div className="card-paper relative mx-auto max-w-xl px-6 pb-9 pt-12 text-center">
            <span className="washi -top-3 left-1/2 -ml-10 -rotate-2" />
            <Heart className="a-beat absolute right-5 top-5 h-5 w-5 text-terra" />
            <p className="font-note text-[11px] uppercase tracking-[0.3em] text-navy/70">Lokasi Acara</p>
            <h3 className="mt-2 font-hand text-4xl">{s.venue}</h3>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-ink/65">{s.address}</p>
            {mapImg && (
              <a href={s.mapsUrl} target="_blank" rel="noreferrer" aria-label={`Buka peta ${s.venue} di Google Maps`} className="group relative mt-6 block overflow-hidden border border-ink/15 bg-paper2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={mapImg} alt={`Peta lokasi ${s.venue}`} loading="lazy" className="max-h-[24rem] w-full object-cover transition duration-700 group-hover:scale-[1.04]" />
                <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 bg-paper/95 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-terra shadow">
                  <PinIcon className="h-3.5 w-3.5" /> Ketuk untuk membuka peta
                </span>
              </a>
            )}
            {s.showMapsEmbed && s.mapsEmbed ? (
              <iframe title="Peta lokasi" src={s.mapsEmbed} className="mt-5 h-56 w-full border-0" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
            ) : null}
            <a href={s.mapsUrl} target="_blank" rel="noreferrer" className="btn mt-6">
              <PinIcon className="h-4 w-4" /> Buka Google Maps
            </a>
          </div>
        </Reveal>
      </div>
    </Section>
  );
}
