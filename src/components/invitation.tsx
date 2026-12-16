"use client";

import { useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import type { Settings } from "@/lib/settings";
import type { WishDTO } from "@/lib/types";
import { mediaSrc } from "@/lib/media";
import { useArt } from "@/lib/art";
import { adminHref } from "@/lib/api";
import { getBus } from "@/lib/audio";
import { guestMode, MODE_TITLE } from "@/lib/guest";
import { getUrlParams, isPreview } from "@/lib/store";
import { Ambient } from "./ambient";
import { Daisy, Flora, FloatSprig, Heart, HeartsRise, Orbit, Sparkle, Sprig, Squiggle, Twinkles } from "./decor";
import { MusicButton, useMusic } from "./music";
import { cv, GarlandRow } from "./motion";
import { ThemeApplier } from "./theme";
import { VoiceSection } from "./voice";
import { Closing, Gifts, Rsvp, Ucapan } from "./sections-c";
import { Couple, DateSection, Events, Greeting } from "./sections-a";
import { DressCode, Gallery, Story } from "./sections-b";
import { MailIcon } from "./ui";
import { ParallaxScene, type SceneEdit } from "./scene3d";
import { LiveEdit, type LiveEditApi, type PickInfo } from "./live-edit";
import { sceneSrc } from "@/lib/scene";

export interface Visibility {
  showAkad: boolean;
  showResepsi: boolean;
}

/* ═════════════ SAMPUL ═════════════ */

function Cover({ guest, opening, onOpen, s, title }: { guest: string; opening: boolean; onOpen: () => void; s: Settings; title: string }) {
  const A = useArt();
  const ring: ReactNode[] = [
    <Sprig key="1" className="h-9 w-[18px] text-navy" />,
    <Heart key="2" className="h-4 w-4 text-terra" />,
    <Daisy key="3" className="h-6 w-6 text-terra" />,
    <Sprig key="4" className="h-9 w-[18px] text-sage" />,
    <Sparkle key="5" className="h-3.5 w-3.5 text-terra" />,
    <Sprig key="6" className="h-9 w-[18px] text-navy" />,
    <Heart key="7" className="h-4 w-4 text-navy/70" />,
    <Daisy key="8" className="h-6 w-6 text-sage" />,
    <Sprig key="9" className="h-9 w-[18px] text-sage" />,
    <Sparkle key="10" className="h-3.5 w-3.5 text-navy/70" />,
  ];
  const hero = mediaSrc(s.heroCoverPhoto) || A.hero;

  return (
    <div className={`cover in fixed inset-0 z-[100] overflow-hidden bg-paper ${opening ? "opening" : ""}`} role="dialog" aria-modal="true" aria-label="Sampul undangan">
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
      <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(ellipse at 50% 45%, color-mix(in srgb, var(--color-nude) 50%, transparent), transparent 62%)" }} />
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

          <p className="mt-4 border border-dashed border-terra/60 px-3.5 py-1.5 font-note text-[10px] uppercase tracking-[0.26em] text-terra">Undangan {title}</p>

          <div className="a-beat mt-7">
            <button type="button" className="btn btn-solid" onClick={onOpen}>
              <MailIcon /> Buka Undangan
            </button>
          </div>
          {s.texts.coverNote && <p className="mt-5 max-w-[17rem] text-[11px] leading-5 text-ink/45">{s.texts.coverNote}</p>}
        </div>
      </div>
    </div>
  );
}

/* ═════════════ SAMPUL 3D (parallax berlapis) ═════════════ */

function Cover3D({ guest, opening, onOpen, s, title, edit }: { guest: string; opening: boolean; onOpen: () => void; s: Settings; title: string; edit?: SceneEdit }) {
  return (
    <div className={`cover cover3d in fixed inset-0 z-[100] overflow-hidden bg-paper ${opening ? "opening" : ""} ${edit ? "editing" : ""}`} role="dialog" aria-modal="true" aria-label="Sampul undangan">
      <ParallaxScene s={s} opening={opening} edit={edit} />

      <div className="cv-ui pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-between px-5 pb-[max(1.1rem,env(safe-area-inset-bottom))] pt-[max(1.6rem,env(safe-area-inset-top))] text-center">
        <div className="cv-title">
          <p className="font-note text-[11px] uppercase tracking-[0.34em] text-navy/80">The Wedding of</p>
          <h1 className="mt-1 font-hand text-[clamp(3.2rem,15vw,5.2rem)] leading-[0.95]">
            {s.brideNick} <span className="a-beat text-terra">&amp;</span> {s.groomNick}
          </h1>
          <p className="mt-1 font-note text-lg">{s.weddingDateLabel}</p>
        </div>

        <div className="cv-plate pointer-events-auto w-full max-w-sm rounded-2xl px-5 py-3.5">
          <p className="text-[12px] leading-none text-ink/60">Kepada Yth.</p>
          <p className="mt-1 max-w-full break-words font-hand text-[clamp(1.6rem,7.4vw,2.1rem)] leading-[1.05] text-navy">{guest || "Tamu Undangan"}</p>
          <p className="mt-1.5 inline-block border border-dashed border-terra/60 px-2.5 py-0.5 font-note text-[9.5px] uppercase tracking-[0.22em] text-terra">Undangan {title}</p>
          <div className="a-beat mt-3">
            <button type="button" className="btn btn-solid !min-h-[2.6rem] !py-2" onClick={onOpen}>
              <MailIcon /> Buka Undangan
            </button>
          </div>
          {s.texts.coverNote && <p className="mx-auto mt-2 max-w-[19rem] text-[10px] leading-[1.15rem] text-ink/45">{s.texts.coverNote}</p>}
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
  const links: [string, string, boolean][] = [
    ["#acara", "Acara", true],
    ["#cerita", "Cerita", s.showStory],
    ["#galeri", "Galeri", s.showGallery],
    ["#rsvp", "RSVP", s.showRsvp],
    ["#ucapan", "Ucapan", s.showUcapan],
  ];
  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 border-b border-dashed border-ink/20 bg-paper/92 backdrop-blur transition-all duration-500 ${shown ? "translate-y-0 opacity-100" : "pointer-events-none -translate-y-full opacity-0"}`}
    >
      <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-4 px-5 py-3">
        <a href="#beranda" className="font-hand text-2xl leading-none">
          {s.brideNick} <span className="text-terra">&amp;</span> {s.groomNick}
        </a>
        <nav className="hidden gap-5 text-[11px] font-bold uppercase tracking-[0.16em] text-navy/75 sm:flex" aria-label="Navigasi">
          {links.filter((l) => l[2]).map(([href, label]) => (
            <a key={href} className="transition hover:text-terra" href={href}>
              {label}
            </a>
          ))}
        </nav>
        <p className="truncate text-[10px] font-bold uppercase tracking-[0.22em] text-navy/75">{s.weddingDateLabel}</p>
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
  const A = useArt();
  const wreath: ReactNode[] = Array.from({ length: 22 }, (_, i) => {
    const k = i % 5;
    if (k === 0) return <Sprig key={i} className="h-10 w-5 text-navy" />;
    if (k === 1) return <Heart key={i} className="h-4 w-4 text-terra" />;
    if (k === 2) return <Daisy key={i} className="h-6 w-6 text-terra" />;
    if (k === 3) return <Sprig key={i} className="h-8 w-4 text-sage" />;
    return <Sparkle key={i} className="h-3 w-3 text-navy/70" />;
  });
  const hasPhoto = !!s.heroCoverPhoto;
  const hero = mediaSrc(s.heroCoverPhoto) || A.hero;
  const city = s.address.split(",").slice(-2).join(",").trim() || s.address;

  return (
    <section id="beranda" className={`sec relative flex min-h-[100svh] flex-col items-center justify-center overflow-hidden px-6 pb-24 pt-16 ${ready ? "in" : ""}`}>
      <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(ellipse at 50% 42%, color-mix(in srgb, var(--color-nude) 55%, transparent), transparent 64%)" }} />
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
          <h1 className="mt-1 font-hand text-[clamp(3.4rem,17vw,5.4rem)] leading-[0.95] sm:text-[8rem]">
            {s.brideNick} <span className="a-beat text-terra">&amp;</span> {s.groomNick}
          </h1>
        </Rv>

        {hasPhoto ? (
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
          <Daisy className="a-spin absolute -right-5 top-[58%] h-9 w-9 text-sage" style={cv({ "--dur": "30s" })} />
          <Heart className="a-beat absolute -right-3 top-[18%] h-7 w-7 text-terra" />
          <HeartsRise count={8} className="inset-x-[10%] bottom-[6%]" rise={-300} />
        </Rv>

        ) : (
          <Rv ready={ready} v="zoom" d={300} className="relative mt-6 w-[min(80vw,340px)]">
            <div className="pointer-events-none absolute left-1/2 top-1/2 aspect-square -translate-x-1/2 -translate-y-1/2" style={{ width: "190%" }} aria-hidden="true">
              <Orbit className="inset-0 opacity-50" dur={110} items={wreath} />
            </div>
            <div className="relative aspect-[4/5] w-full">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={sceneSrc("arch", s)} alt="" className="absolute inset-x-[6%] top-0 h-[92%] w-[88%] object-contain" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={sceneSrc("couple", s)} alt={`Ilustrasi ${s.brideNick} dan ${s.groomNick}`} className="sc-bob absolute bottom-[8%] left-1/2 w-[74%] -translate-x-1/2" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={sceneSrc("bushRound", s)} alt="" className="a-sway-bottom absolute -bottom-[2%] -left-[12%] w-[52%]" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={sceneSrc("bushLeafy", s)} alt="" className="a-sway-bottom absolute -bottom-[3%] -right-[12%] w-[50%] -scale-x-100" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={sceneSrc("flower", s)} alt="" className="a-sway absolute -bottom-[6%] left-[22%] w-[24%] rotate-[-10deg]" />
              <HeartsRise count={8} className="inset-x-[10%] bottom-[10%]" rise={-300} />
            </div>
          </Rv>
        )}

        <Rv ready={ready} d={500} className="relative z-10">
          <p className="mt-12 font-note text-xl tracking-wide">{s.weddingDateLabel}</p>
          <p className="mx-auto mt-1 max-w-xs text-sm leading-6 text-ink/60">
            {s.venue} · {city}
          </p>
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
  // Hidrasi aman: server selalu "bukan preview"; klien membaca mode preview sesudah hidrasi
  // (sebelumnya sampul hasil render server tertinggal sebagai salinan statis di pratinjau Admin).
  const preview = useSyncExternalStore(
    () => () => undefined,
    isPreview,
    () => false,
  );
  const [coverAsked, setCoverAsked] = useState(false); // admin menekan "Sampul"
  const autoHideCover = preview && getUrlParams().get("cover") !== "1" && !coverAsked;
  const [opening, setOpening] = useState(false);
  const [goneState, setGone] = useState(false);
  const gone = goneState || autoHideCover;
  // editor teks & dekorasi langsung (hanya di pratinjau Admin)
  const [layoutEdit, setLayoutEdit] = useState<{ target: "text" | "deco"; selected: string | null } | null>(null);
  const layoutApi = useMemo<LiveEditApi | null>(
    () =>
      layoutEdit
        ? {
            target: layoutEdit.target,
            selected: layoutEdit.selected,
            onPick: (p: PickInfo | null) => {
              setLayoutEdit((c) => (c ? { ...c, selected: p?.key ?? null } : c));
              window.parent?.postMessage({ type: "ii:elPick", pick: p }, "*");
            },
            onMove: (key, bucket, x, y, orig) => window.parent?.postMessage({ type: "ii:elMove", key, bucket, x, y, orig }, "*"),
            onText: (key, text, orig) => window.parent?.postMessage({ type: "ii:elText", key, text, orig }, "*"),
          }
        : null,
    [layoutEdit],
  );
  // editor adegan 3D langsung (hanya di pratinjau Admin)
  const [sceneEdit, setSceneEdit] = useState<{ selected: string | null } | null>(null);
  const sceneEditApi = useMemo<SceneEdit | undefined>(
    () =>
      sceneEdit
        ? {
            selected: sceneEdit.selected,
            onPick: (id) => {
              setSceneEdit({ selected: id });
              window.parent?.postMessage({ type: "ii:scenePick", id }, "*");
            },
            onMove: (id, x, y) => window.parent?.postMessage({ type: "ii:sceneMove", id, x, y }, "*"),
          }
        : undefined,
    [sceneEdit],
  );
  const music = useMusic();
  const A = useArt();
  const mode = guestMode(visibility);

  useEffect(() => {
    document.body.style.overflow = gone ? "" : "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [gone]);

  // musik latar: sumber, volume & loop mengikuti pengaturan admin
  const musicUrl = s.musicEnabled ? mediaSrc(s.musicSrc) : "";
  useEffect(() => {
    getBus().configure({ src: musicUrl, volume: s.musicVolume, loop: s.musicLoop });
  }, [musicUrl, s.musicVolume, s.musicLoop]);
  useEffect(() => {
    if (!s.musicEnabled) music.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.musicEnabled]);
  useEffect(() => () => getBus().shutdown(), []);

  // kontrol dari panel preview admin
  useEffect(() => {
    if (!preview) return;
    const onMsg = (e: MessageEvent) => {
      const d = e.data as { type?: string; id?: string; show?: boolean } | null;
      if (!d || typeof d !== "object") return;
      if (d.type === "ii:scroll" && d.id) document.getElementById(d.id)?.scrollIntoView({ behavior: "smooth", block: "start" });
      if (d.type === "ii:layoutEdit") {
        const m = d as { on?: boolean; target?: "text" | "deco"; selected?: string | null };
        setLayoutEdit(m.on ? { target: m.target === "deco" ? "deco" : "text", selected: m.selected ?? null } : null);
        return;
      }
      if (d.type === "ii:sceneEdit") {
        const m = d as { on?: boolean; selected?: string | null };
        setSceneEdit(m.on ? { selected: m.selected ?? null } : null);
        return;
      }
      if (d.type === "ii:cover") {
        if (d.show) {
          setCoverAsked(true);
          setGone(false);
          setOpening(false);
          window.scrollTo({ top: 0 });
        } else {
          setOpening(true);
          window.setTimeout(() => setGone(true), 1250);
        }
      }
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, [preview]);

  const open = () => {
    if (opening) return;
    setOpening(true);
    if (!preview && s.musicEnabled && s.musicAutoplay) void music.start();
    window.scrollTo({ top: 0 });
    window.setTimeout(() => setGone(true), 1250);
  };

  const storyFallback = [A.meet, A.picnic, A.trip, A.proposal, A.closing];
  const stories = s.stories.map((st, i) => ({ ...st, img: mediaSrc(st.img) || storyFallback[i % storyFallback.length] }));
  const gallery = useMemo(
    () => s.gallery.map((g) => ({ ...g, src: mediaSrc(g.src) })).filter((g) => g.src),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [s.gallery, s.assets],
  );
  const showVoice = s.showVoiceNote && s.voiceNoteEnabled && !!s.voiceNoteSrc;

  return (
    <>
      <ThemeApplier />
      {s.fx.master && s.fx.paperGrain && <div className="paper-grain" aria-hidden="true" />}
      <Ambient />
      {(preview || Object.keys(s.layout ?? {}).length > 0) && <LiveEdit layout={s.layout ?? {}} edit={layoutApi} />}
      {!gone &&
        (s.fx.scene3d ? (
          <Cover3D guest={guest} opening={opening} onOpen={open} s={s} title={MODE_TITLE[mode]} edit={sceneEditApi} />
        ) : (
          <Cover guest={guest} opening={opening} onOpen={open} s={s} title={MODE_TITLE[mode]} />
        ))}
      <StickyHeader s={s} />

      <main>
        <Hero ready={opening || autoHideCover} s={s} />
        <GarlandRow />
        <Greeting s={s} />
        <GarlandRow flip />
        <Couple s={s} />
        <GarlandRow />
        <DateSection s={s} visibility={visibility} />
        <Events s={s} visibility={visibility} />
        {s.showStory && s.stories.length > 0 && (
          <>
            <GarlandRow flip />
            <Story stories={stories} />
          </>
        )}
        {s.showGallery && gallery.length > 0 && <Gallery items={gallery} />}
        {s.showDressCode && <DressCode s={s} />}
        {showVoice && <VoiceSection s={s} />}
        {s.showRsvp && (
          <>
            <GarlandRow />
            <Rsvp s={s} guest={guest} guestId={guestId} />
          </>
        )}
        {s.showUcapan && (
          <>
            <GarlandRow flip />
            <Ucapan guest={guest} initialWishes={initialWishes} />
          </>
        )}
        {s.showGifts && <Gifts s={s} />}
        <GarlandRow flip />
        <Closing s={s} adminHref={adminHref()} />
      </main>

      {s.musicEnabled && (
        <MusicButton wanted={music.wanted} playing={music.playing} ducked={music.wanted && music.voice} onToggle={music.toggle} title={s.musicTitle} />
      )}
    </>
  );
}
