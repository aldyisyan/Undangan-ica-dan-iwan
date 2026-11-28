"use client";

import { useEffect, useState, type ReactNode } from "react";
import { art, DEFAULT_GALLERY, DEFAULT_STORIES } from "@/lib/config";
import type { Settings } from "@/lib/settings";
import type { WishDTO } from "@/lib/types";
import { mediaSrc } from "@/lib/media";
import { Ambient } from "./ambient";
import { Daisy, Flora, FloatSprig, Heart, HeartsRise, Orbit, Sparkle, Sprig, Squiggle, Twinkles } from "./decor";
import { MusicButton, useMusic } from "./music";
import { cv, Garland } from "./motion";
import { Closing, Gifts, Rsvp } from "./sections-c";
import { Couple, DateSection, Events, Greeting } from "./sections-a";
import { DressCode, Gallery, Story } from "./sections-b";
import { MailIcon } from "./ui";

export interface Visibility {
  showAkad: boolean;
  showResepsi: boolean;
}

/* ═════════════ SAMPUL ═════════════ */

function Cover({ guest, opening, onOpen, s }: { guest: string; opening: boolean; onOpen: () => void; s: Settings }) {
  const ring: ReactNode[] = [
    <Sprig key="1" className="h-9 w-[18px] text-navy" />,
    <Heart key="2" className="h-4 w-4 text-terra" />,
    <Daisy key="3" className="h-6 w-6 text-terra" />,
    <Sprig key="4" className="h-9 w-[18px] text-sage" />,
    <Sparkle key="5" className="h-3.5 w-3.5 text-terra" />,
    <Sprig key="6" className="h-9 w-[18px] text-navy" />,
    <Heart key="7" className="h-4 w-4 text-navy/70" />,
    <Daisy key="8" className="h-6 w-6 text-[#d9a38f]" />,
    <Sprig key="9" className="h-9 w-[18px] text-sage" />,
    <Sparkle key="10" className="h-3.5 w-3.5 text-navy/70" />,
  ];
  const hero = mediaSrc(s.heroCoverPhoto) || art.hero;

  return (
    <div className={`cover in fixed inset-0 z-[100] overflow-hidden bg-paper ${opening ? "opening" : ""}`} role="dialog" aria-label="Sampul undangan">
      <div className="fly pointer-events-none absolute inset-0" data-d="tl">
        <Flora pos="tl" size="clamp(190px, 52vw, 440px)" offset={-14} delay={0.1} />
      </div>
      <div className="fly pointer-events-none absolute inset-0" data-d="br">
        <Flora pos="br" size="clamp(190px, 52vw, 440px)" offset={-14} delay={0.35} />
      </div>
      <div className="fly pointer-events-none absolute inset-0" data-d="tr">
        <Flora pos="tr" size="clamp(110px, 28vw, 240px)" offset={-10} delay={0.6} opacity={0.9} />
      </div>
      <div className="fly pointer-events-none absolute inset-0" data-d="bl">
        <Flora pos="bl" size="clamp(110px, 28vw, 240px)" offset={-10} delay={0.8} opacity={0.9} />
      </div>
      <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(231,211,190,0.5), transparent 62%)" }} />
      <Twinkles spots={[[16, 24, 14], [84, 20, 12], [10, 52, 10], [90, 60, 14], [26, 84, 12], [76, 88, 10]]} />

      <div className="relative z-10 grid h-full place-items-center overflow-y-auto px-6 py-8">
        <div className="mx-auto flex w-full max-w-md flex-col items-center text-center">
          <p className="font-note text-[11px] uppercase tracking-[0.34em] text-navy/70">The Wedding of</p>

          <div className="relative mt-5 h-40 w-40 sm:h-44 sm:w-44">
            <Orbit className="-inset-[16%]" dur={46} items={ring} />
            <span className="a-ripple pointer-events-none absolute inset-0 rounded-full border border-terra/50" />
            <span className="a-ripple pointer-events-none absolute inset-0 rounded-full border border-navy/30" style={cv({ "--delay": "1.9s" })} />
            <div className="relative h-full w-full overflow-hidden rounded-full border-[6px] border-[#fffdf8] bg-paper2 shadow-[0_24px_36px_-22px_rgba(30,27,24,0.85)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={hero} alt={`Ilustrasi ${s.brideNick} dan ${s.groomNick}`} className="a-ken h-full w-full scale-125 object-cover object-[50%_78%]" />
            </div>
          </div>

          <h1 className="mt-6 font-hand text-6xl leading-none sm:text-7xl">
            {s.brideNick} <span className="a-beat text-terra">&amp;</span> {s.groomNick}
          </h1>
          <p className="mt-2 font-note text-lg">{s.weddingDateLabel}</p>
          <Squiggle className="in mx-auto mt-3 h-4 w-32 text-terra" />

          <p className="mt-6 text-sm text-ink/60">Kepada Yth.</p>
          <p className="mt-1 max-w-full break-words font-hand text-3xl text-navy sm:text-4xl">{guest || "Tamu Undangan"}</p>
          <p className="text-sm text-ink/60">di tempat</p>

          <div className="a-beat mt-8">
            <button type="button" className="btn btn-solid" onClick={onOpen}>
              <MailIcon /> Buka Undangan
            </button>
          </div>
          <p className="mt-5 max-w-[17rem] text-[11px] leading-5 text-ink/45">Mohon maaf apabila ada kesalahan penulisan nama atau gelar.</p>
        </div>
      </div>
    </div>
  );
}

/* ═════════════ HEADER ═════════════ */

function StickyHeader({ s }: { s: Settings }) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const onScroll = () => setShown(window.scrollY > 220);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 border-b border-dashed border-ink/20 bg-paper/92 backdrop-blur transition-all duration-500 ${shown ? "translate-y-0 opacity-100" : "-translate-y-full opacity-0"}`}
    >
      <div className="mx-auto flex w-full max-w-4xl items-center justify-between px-5 py-3">
        <a href="#beranda" className="font-hand text-2xl leading-none">
          {s.brideNick} <span className="text-terra">&amp;</span> {s.groomNick}
        </a>
        <nav className="hidden gap-5 text-[11px] font-semibold uppercase tracking-[0.16em] text-navy/75 sm:flex">
          <a className="transition hover:text-terra" href="#acara">Acara</a>
          <a className="transition hover:text-terra" href="#cerita">Cerita</a>
          <a className="transition hover:text-terra" href="#galeri">Galeri</a>
          <a className="transition hover:text-terra" href="#rsvp">RSVP</a>
        </nav>
        <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-navy/75">{s.weddingDateLabel}</p>
      </div>
    </header>
  );
}

/* ═════════════ HERO ═════════════ */

function Rv({ ready, v = "up", d = 0, className = "", children }: { ready: boolean; v?: string; d?: number; className?: string; children: ReactNode }) {
  return (
    <div data-v={v} className={`reveal ${ready ? "in" : ""} ${className}`} style={cv({ "--d": `${d}ms` })}>
      {children}
    </div>
  );
}

function Hero({ ready, s }: { ready: boolean; s: Settings }) {
  const wreath: ReactNode[] = Array.from({ length: 22 }, (_, i) => {
    const k = i % 5;
    if (k === 0) return <Sprig key={i} className="h-10 w-5 text-navy" />;
    if (k === 1) return <Heart key={i} className="h-4 w-4 text-terra" />;
    if (k === 2) return <Daisy key={i} className="h-6 w-6 text-terra" />;
    if (k === 3) return <Sprig key={i} className="h-8 w-4 text-sage" />;
    return <Sparkle key={i} className="h-3 w-3 text-navy/70" />;
  });
  const hero = mediaSrc(s.heroCoverPhoto) || art.hero;
  const city = s.address.split(",").slice(-2).join(",").trim() || "Jakarta";

  return (
    <section id="beranda" className={`sec relative flex min-h-[100svh] flex-col items-center justify-center overflow-hidden px-6 pb-24 pt-16 ${ready ? "in" : ""}`}>
      <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(ellipse at 50% 42%, rgba(231,211,190,0.55), transparent 64%)" }} />
      <Flora pos="tl" size="clamp(170px, 44vw, 400px)" delay={0.4} />
      <Flora pos="br" size="clamp(170px, 44vw, 400px)" delay={0.7} />
      <Flora pos="tr" size="clamp(90px, 20vw, 190px)" delay={1} opacity={0.85} />
      <Flora pos="bl" size="clamp(90px, 20vw, 190px)" delay={1.2} opacity={0.85} />
      <FloatSprig className="left-[7%] top-[26%]" size={30} delay={0.3} rotate={-16} />
      <FloatSprig className="right-[8%] top-[34%]" size={26} color="text-terra" delay={0.6} rotate={18} speed={0.18} />
      <FloatSprig className="left-[12%] bottom-[22%]" size={24} color="text-sage" delay={0.9} rotate={-24} speed={0.14} />
      <FloatSprig className="right-[10%] bottom-[16%]" size={30} delay={1.1} rotate={20} speed={0.1} />
      <Twinkles spots={[[14, 14, 16], [82, 12, 12], [8, 44, 12], [92, 52, 16], [30, 90, 12], [70, 84, 14], [50, 6, 10]]} />

      <div className="relative z-10 flex w-full flex-col items-center text-center">
        <Rv ready={ready} v="drop" className="relative z-10">
          <p className="font-note text-[11px] uppercase tracking-[0.36em] text-navy/70">The Wedding of</p>
        </Rv>
        <Rv ready={ready} v="pop" d={150} className="relative z-10">
          <h1 className="mt-1 font-hand text-[5.4rem] leading-[0.95] sm:text-[8rem]">
            {s.brideNick} <span className="a-beat text-terra">&amp;</span> {s.groomNick}
          </h1>
        </Rv>

        <Rv ready={ready} v="zoom" d={300} className="relative mt-8 w-[min(62vw,290px)]">
          <div className="pointer-events-none absolute left-1/2 top-1/2 aspect-square -translate-x-1/2 -translate-y-1/2" style={{ width: "230%" }} aria-hidden="true">
            <Orbit className="inset-0 opacity-60" dur={110} items={wreath} />
            <Orbit className="inset-[9%] opacity-40" dur={140} reverse items={wreath.slice(0, 14)} />
          </div>
          <span className="a-ripple pointer-events-none absolute -inset-2.5 rounded-b-3xl rounded-t-full border border-terra/50" />
          <span className="a-ripple pointer-events-none absolute -inset-2.5 rounded-b-3xl rounded-t-full border border-navy/30" style={cv({ "--delay": "1.9s" })} />
          <div className="relative aspect-[3/4] overflow-hidden rounded-b-3xl rounded-t-full border-[6px] border-[#fffdf8] bg-paper2 shadow-[0_30px_50px_-28px_rgba(30,27,24,0.85)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={hero} alt={`Ilustrasi ${s.brideNick} dan ${s.groomNick}`} className="a-ken h-full w-full object-cover object-[50%_100%]" />
          </div>
          <Daisy className="a-spin absolute -left-6 top-[40%] h-11 w-11 text-terra" />
          <Daisy className="a-spin absolute -right-5 top-[58%] h-9 w-9 text-[#d9a38f]" style={cv({ "--dur": "30s" })} />
          <Heart className="a-beat absolute -right-3 top-[18%] h-7 w-7 text-terra" />
          <HeartsRise count={8} className="inset-x-[10%] bottom-[6%]" rise={-300} />
        </Rv>

        <Rv ready={ready} d={500} className="relative z-10">
          <p className="mt-12 font-note text-xl tracking-wide">{s.weddingDateLabel}</p>
          <p className="mt-1 text-sm text-ink/60">{s.venue} · {city}</p>
        </Rv>
      </div>

      <a href="#salam" className="absolute bottom-6 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-1 text-ink/55 transition-colors hover:text-terra">
        <span className="font-note text-sm">gulir ke bawah</span>
        <svg viewBox="0 0 20 28" className="a-bob h-6 w-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
          <rect x="2" y="2" width="16" height="24" rx="8" />
          <path d="M10 8v5" />
        </svg>
      </a>
    </section>
  );
}

/* ═════════════ ROOT ═════════════ */

export default function Invitation({
  settings: s,
  guest,
  guestId,
  visibility,
  initialWishes,
}: {
  settings: Settings;
  guest: string;
  guestId: string | null;
  visibility: Visibility;
  initialWishes: WishDTO[];
}) {
  const [opening, setOpening] = useState(false);
  const [gone, setGone] = useState(false);
  const music = useMusic();

  useEffect(() => {
    document.body.style.overflow = gone ? "" : "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [gone]);

  const open = () => {
    if (opening) return;
    setOpening(true);
    void music.start();
    window.scrollTo({ top: 0 });
    window.setTimeout(() => setGone(true), 1250);
  };

  const stories = DEFAULT_STORIES.map((st, i) => ({
    ...st,
    img: mediaSrc(s.storyPhotos?.[i] ?? "") || st.img,
  }));
  const galleryPhotos = (s.galleryPhotos?.map(mediaSrc).filter(Boolean) ?? []);
  const gallery =
    galleryPhotos.length > 0
      ? galleryPhotos.map((src, i) => ({ ...DEFAULT_GALLERY[i % DEFAULT_GALLERY.length], src }))
      : DEFAULT_GALLERY;

  return (
    <>
      <div className="paper-grain" aria-hidden="true" />
      <Ambient />
      {!gone && <Cover guest={guest} opening={opening} onOpen={open} s={s} />}
      <StickyHeader s={s} />

      <main>
        <Hero ready={opening} s={s} />
        <div className="relative z-[3] -mb-8 -mt-8"><Garland /></div>
        <Greeting s={s} />
        <div className="relative z-[3] -my-8"><Garland flip /></div>
        <Couple s={s} />
        <div className="relative z-[3] -my-8"><Garland /></div>
        <DateSection s={s} />
        <Events s={s} visibility={visibility} />
        {s.showStory && (
          <>
            <div className="relative z-[3] -my-8"><Garland flip /></div>
            <Story stories={stories} />
          </>
        )}
        {s.showGallery && <Gallery items={gallery} />}
        {s.showDressCode && <DressCode s={s} />}
        {s.showVoiceNote && s.voiceNoteEnabled && s.voiceNoteSrc && (
          <section className="relative overflow-hidden px-6 py-16">
            <div className="card-paper relative mx-auto max-w-xl px-6 py-8 text-center">
              <p className="font-note text-[11px] uppercase tracking-[0.3em] text-navy/70">{s.voiceNoteTitle}</p>
              <p className="mt-1 font-hand text-3xl">{s.voiceNoteHint}</p>
              <audio controls preload="none" src={mediaSrc(s.voiceNoteSrc)} className="mt-4 w-full">
                <track kind="captions" />
              </audio>
            </div>
          </section>
        )}
        {s.showRsvp && (
          <>
            <div className="relative z-[3] -my-8"><Garland /></div>
            <Rsvp s={s} guest={guest} guestId={guestId} initialWishes={initialWishes} />
          </>
        )}
        {s.showGifts && <Gifts s={s} />}
        <div className="relative z-[3] -my-8"><Garland flip /></div>
        <Closing s={s} />
      </main>

      <MusicButton playing={music.playing} onToggle={music.toggle} />
    </>
  );
}
