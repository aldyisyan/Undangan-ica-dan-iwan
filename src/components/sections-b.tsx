"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useArt } from "@/lib/art";
import type { Settings } from "@/lib/settings";
import { mediaSrc } from "@/lib/media";
import { Daisy, Flora, FloatSprig, Heart, Sparkle, Sprig, Sticker, Twinkles, Vine } from "./decor";
import { cv, Reveal, Section } from "./motion";
import { RatioImg } from "./ratio-img";
import { ArrowIcon, CheckIcon, CrossIcon, Frame, SectionTitle } from "./ui";

/* ═════════════ LOVE STORY ═════════════ */

export function Story({ stories }: { stories: { date: string; title: string; text: string; caption: string; img: string }[] }) {
  const A = useArt();
  const olRef = useRef<HTMLOListElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = olRef.current;
      const fill = fillRef.current;
      if (!el || !fill) return;
      const r = el.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (window.innerHeight * 0.6 - r.top) / r.height));
      fill.style.height = `${(p * 100).toFixed(2)}%`;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <Section id="cerita" className="px-6 py-24 sm:py-32">
      <Flora pos="tr" size="clamp(120px, 28vw, 260px)" delay={0.2} opacity={0.95} />
      <Vine side="left" top={60} width="clamp(50px, 8vw, 100px)" delay={0.2} speed={0.04} className="hidden md:block" />
      <Vine side="right" top="45%" width="clamp(50px, 8vw, 100px)" delay={0.6} speed={0.04} className="hidden md:block" />
      <Sticker img={A.picnic} size={96} bs="250%" bp="14% 88%" className="left-[3%] top-[22%] hidden xl:block" delay={0.3} rotate={-9} />
      <Sticker img={A.rings} size={92} bs="250%" bp="50% 20%" className="right-[3%] top-[68%] hidden xl:block" delay={0.7} rotate={9} speed={0.1} />

      <div className="relative z-10 mx-auto max-w-4xl">
        <SectionTitle kicker="Love Story" title="Perjalanan Kami" aside="dari payung bersama sampai hari bahagia" />

        <ol ref={olRef} className="relative">
          <div className="absolute bottom-0 left-[15px] top-0 w-px -translate-x-1/2 bg-ink/15 md:left-1/2" />
          <div ref={fillRef} className="absolute left-[15px] top-0 w-[2px] -translate-x-1/2 bg-terra md:left-1/2" style={{ height: "0%" }}>
            <Heart className="a-beat absolute -bottom-2 left-1/2 h-4 w-4 -translate-x-1/2 text-terra" />
          </div>

          {stories.map((s, i) => {
            const right = i % 2 === 1;
            return (
              <li key={`${i}-${s.title}`}
                className={`relative pb-16 pl-12 last:pb-0 md:w-1/2 ${right ? "md:ml-auto md:pl-14" : "md:pl-0 md:pr-14"}`}
              >
                <span
                  className={`absolute top-8 grid h-[30px] w-[30px] place-items-center rounded-full border-[1.5px] border-terra bg-paper text-terra left-0 ${right ? "md:-left-[15px]" : "md:left-auto md:-right-[15px]"}`}
                >
                  <Heart className="a-beat h-3.5 w-3.5" />
                </span>
                <Reveal variant={right ? "right" : "left"}>
                  <article className="card-paper hover-lift group p-3 pb-5" style={{ rotate: `${right ? 1.2 : -1.2}deg` }}>
                    <span className={`washi -top-3 ${right ? "right-8 rotate-6" : "left-8 -rotate-6"}`} style={cv({ "--washi": i % 2 ? "color-mix(in srgb, var(--color-terra) 45%, transparent)" : "color-mix(in srgb, var(--color-sage) 60%, transparent)" })} />
                    <div className="relative overflow-hidden bg-paper2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={s.img} alt={s.title} loading="lazy" className="aspect-[5/4] w-full object-cover transition duration-1000 group-hover:scale-110" />
                      <span className="postmark !bottom-3 !right-3">{s.date.split(" · ")[0]}</span>
                    </div>
                    <div className="px-2 pt-4">
                      <p className="font-note text-xs uppercase tracking-[0.24em] text-terra">{s.date}</p>
                      <h3 className="mt-1 font-hand text-4xl leading-none">{s.title}</h3>
                      <p className="mt-3 text-sm leading-6 text-ink/70">{s.text}</p>
                      <p className="mt-3 font-note text-sm text-navy/70">— {s.caption}</p>
                    </div>
                    <Daisy className="a-spin absolute -bottom-4 -right-3 h-10 w-10 text-sage" />
                    <Sprig className="a-sway absolute -left-4 bottom-10 h-14 w-7 -rotate-[20deg] text-navy" />
                  </article>
                </Reveal>
              </li>
            );
          })}
        </ol>
      </div>
    </Section>
  );
}

/* ═════════════ GALERI ═════════════ */

function Lightbox({ index, items, onClose, onNav }: { index: number; items: readonly GalleryItem[]; onClose: () => void; onNav: (d: number) => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") onNav(-1);
      if (e.key === "ArrowRight") onNav(1);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose, onNav]);

  const item = items[index];
  return (
    <div className="fixed inset-0 z-[150] grid place-items-center bg-ink/88 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" onClick={onClose}>
      <button type="button" onClick={onClose} aria-label="Tutup" className="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full border border-paper/40 text-paper transition hover:rotate-90 hover:bg-paper/10">
        <CrossIcon className="h-5 w-5" />
      </button>
      <button type="button" onClick={(e) => { e.stopPropagation(); onNav(-1); }} aria-label="Sebelumnya" className="absolute left-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-paper/40 text-paper transition hover:bg-paper/10 sm:left-8">
        <ArrowIcon />
      </button>
      <button type="button" onClick={(e) => { e.stopPropagation(); onNav(1); }} aria-label="Berikutnya" className="absolute right-3 top-1/2 grid h-11 w-11 -translate-y-1/2 rotate-180 place-items-center rounded-full border border-paper/40 text-paper transition hover:bg-paper/10 sm:right-8">
        <ArrowIcon />
      </button>
      <figure key={index} className="reveal in relative max-w-[min(92vw,720px)] bg-[#fffdf8] p-3 pb-4 shadow-2xl" style={{ animation: "bloom .6s cubic-bezier(.2,.8,.2,1) both" }} onClick={(e) => e.stopPropagation()}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={item.src} alt={item.caption} className="max-h-[72vh] w-full object-contain" />
        <figcaption className="pt-3 text-center font-hand text-2xl">{item.caption}</figcaption>
        <Heart className="a-beat absolute -right-3 -top-3 h-8 w-8 text-terra" />
      </figure>
    </div>
  );
}

export type GalleryItem = { src: string; caption: string; kind: string; tilt: number };

export function Gallery({ items }: { items: readonly GalleryItem[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const nav = useCallback((d: number) => setOpen((i) => (i === null ? i : (i + d + items.length) % items.length)), [items.length]);
  const close = useCallback(() => setOpen(null), []);

  return (
    <Section id="galeri" soft className="px-6 py-24 sm:py-32">
      <Flora pos="tl" size="clamp(110px, 26vw, 240px)" delay={0.2} opacity={0.95} />
      <Flora pos="br" size="clamp(110px, 26vw, 240px)" delay={0.5} opacity={0.95} />
      <Vine side="right" top={20} width="clamp(50px, 8vw, 100px)" delay={0.4} speed={0.04} className="hidden md:block" />
      <Twinkles spots={[[8, 14, 14], [92, 40, 12], [6, 60, 10], [88, 82, 16], [50, 3, 12]]} />
      <FloatSprig className="left-[4%] top-[34%] hidden sm:block" size={26} delay={0.3} rotate={-16} />
      <FloatSprig className="right-[5%] top-[70%] hidden sm:block" size={26} color="text-terra" delay={0.7} rotate={16} speed={0.14} />

      <div className="relative z-10 mx-auto max-w-5xl">
        <SectionTitle kicker="Galeri" title="Potongan Kenangan" aside="tiap foto mendapat bingkai berbeda" />
        <div className="columns-1 gap-8 sm:columns-2 lg:columns-3 [&>*]:mb-10">
          {items.map((g, i) => (
            <Reveal key={`${i}-${g.src}`} variant={i % 3 === 0 ? "left" : i % 3 === 1 ? "pop" : "right"} delay={(i % 3) * 120} className="break-inside-avoid">
              <Frame src={g.src} caption={g.caption} kind={g.kind as never} tilt={g.tilt} onOpen={() => setOpen(i)} />
            </Reveal>
          ))}
        </div>
        <p className="mt-2 text-center font-note text-sm text-ink/50">ketuk foto untuk memperbesar</p>
      </div>
      {open !== null && <Lightbox index={open} items={items} onClose={close} onNav={nav} />}
    </Section>
  );
}

/* ═════════════ DRESS CODE ═════════════ */

function DosList({ title, items, dont, delay, variant }: { title: string; items: string[]; dont: string; delay: number; variant: "left" | "right" }) {
  return (
    <Reveal variant={variant} delay={delay}>
      <div className="card-paper hover-lift relative h-full px-6 pb-8 pt-10">
        <span className="washi -top-3 left-1/2 -ml-10 rotate-1" style={cv({ "--washi": variant === "left" ? "color-mix(in srgb, var(--color-navy) 40%, transparent)" : "color-mix(in srgb, var(--color-terra) 45%, transparent)" })} />
        <Sprig className="a-sway absolute right-3 top-3 h-12 w-6 rotate-[18deg] text-navy/70" />
        <h3 className="font-hand text-4xl">{title}</h3>
        <ul className="mt-4 space-y-3 text-sm leading-6 text-ink/80">
          {items.filter(Boolean).map((t) => (
            <li key={t} className="flex gap-3">
              <span className="mt-0.5 grid h-5 w-5 flex-none place-items-center rounded-full border border-terra/60 text-terra">
                <CheckIcon className="h-3 w-3" />
              </span>
              {t}
            </li>
          ))}
        </ul>
        <p className="mt-5 flex gap-3 border-t border-dashed border-ink/20 pt-4 text-sm leading-6 text-navy/80">
          <span className="mt-0.5 grid h-5 w-5 flex-none place-items-center rounded-full border border-navy/50 text-navy">
            <CrossIcon className="h-3 w-3" />
          </span>
          {dont}
        </p>
      </div>
    </Reveal>
  );
}

export function DressCode({ s }: { s: Settings }) {
  const A = useArt();
  const woman = mediaSrc(s.dressWomanPhoto);
  const man = mediaSrc(s.dressManPhoto);
  return (
    <Section id="dresscode" className="px-6 py-24 sm:py-32">
      <Flora pos="bl" size="clamp(120px, 28vw, 260px)" delay={0.3} opacity={0.95} />
      <Flora pos="tr" size="clamp(100px, 22vw, 210px)" delay={0.6} opacity={0.9} />
      <Sticker img={A.rings} size={100} bs="260%" bp="0% 100%" className="right-[4%] bottom-[12%] hidden lg:block" delay={0.4} rotate={-8} />
      <FloatSprig className="left-[6%] top-[10%]" size={26} delay={0.2} rotate={-14} />

      <div className="relative z-10 mx-auto max-w-4xl">
        <SectionTitle kicker={s.dressKicker} title={s.dressTitle} aside={s.dressAside} />
        <div className="mx-auto flex max-w-xl flex-wrap justify-center gap-x-8 gap-y-6 sm:gap-x-12">
          {s.dressSwatches.map((s, i) => (
            <Reveal key={s.hex} variant="pop" delay={i * 140}>
              <div className="a-float text-center" style={cv({ "--dur": `${5 + i}s`, "--delay": `${-i}s` })}>
                <div className="relative mx-auto h-20 w-20 transition-transform duration-500 hover:scale-110 hover:rotate-12 sm:h-24 sm:w-24">
                  <svg className="a-spin absolute -inset-2 h-[calc(100%+1rem)] w-[calc(100%+1rem)] text-ink/35" style={cv({ "--dur": "28s" })} viewBox="0 0 100 100" aria-hidden="true">
                    <circle cx="50" cy="50" r="49" fill="none" stroke="currentColor" strokeWidth="0.6" strokeDasharray="2 3" />
                  </svg>
                  <span className="block h-full w-full rounded-full border-4 border-[#fffdf8] shadow-[0_10px_18px_-8px_rgba(30,27,24,0.55)]" style={{ background: `radial-gradient(circle at 30% 28%, rgba(255,255,255,.35), transparent 45%), ${s.hex}` }} />
                  <Sparkle className="a-twinkle absolute -right-1 -top-1 h-4 w-4 text-terra" style={cv({ "--delay": `${-i * 0.7}s` })} />
                </div>
                <p className="mt-3 font-note text-sm">{s.name}</p>
                <p className="text-[11px] uppercase tracking-widest text-ink/45">{s.hex}</p>
              </div>
            </Reveal>
          ))}
        </div>
        <Reveal className="mt-8 text-center">
          <p className="mx-auto max-w-md text-sm leading-6 text-ink/65">{s.dressNote}</p>
        </Reveal>

        {woman || man ? (
          // gambar panduan: wanita di atas, pria di bawah — rasio mengikuti gambar asli
          <div className="mx-auto mt-14 max-w-xl space-y-8">
            {woman && (
              <Reveal variant="up">
                <div className="card-paper relative p-3">
                  <span className="washi -top-3 left-1/2 -ml-10 rotate-1" style={cv({ "--washi": "color-mix(in srgb, var(--color-terra) 45%, transparent)" })} />
                  <RatioImg src={woman} alt="Panduan dress code untuk wanita" />
                </div>
              </Reveal>
            )}
            {man && (
              <Reveal variant="up" delay={120}>
                <div className="card-paper relative p-3">
                  <span className="washi -top-3 left-1/2 -ml-10 -rotate-1" style={cv({ "--washi": "color-mix(in srgb, var(--color-navy) 40%, transparent)" })} />
                  <RatioImg src={man} alt="Panduan dress code untuk pria" />
                </div>
              </Reveal>
            )}
          </div>
        ) : (
          <div className="mt-14 grid gap-8 md:grid-cols-2">
            <DosList title="Untuk Pria" items={s.dressMaleDos} dont={s.dressMaleDont} delay={0} variant="left" />
            <DosList title="Untuk Wanita" items={s.dressFemaleDos} dont={s.dressFemaleDont} delay={150} variant="right" />
          </div>
        )}
      </div>
    </Section>
  );
}
