"use client";

import type { CSSProperties, ReactNode } from "react";
import { Daisy, Heart, Sprig, Squiggle } from "./decor";
import { cv, Reveal } from "./motion";

export function SectionTitle({ kicker, title, aside }: { kicker: string; title: string; aside?: string }) {
  return (
    <Reveal className="relative mb-12 text-center sm:mb-16">
      <p className="font-note text-[11px] uppercase tracking-[0.32em] text-navy/70">{kicker}</p>
      <div className="relative mt-2 inline-block max-w-full px-9 sm:px-2">
        <Sprig className="a-sway absolute left-0 top-1/2 h-12 w-6 -translate-y-1/2 -rotate-[28deg] text-navy sm:-left-12" />
        <h2 className="font-hand text-5xl leading-none sm:text-6xl">{title}</h2>
        <Sprig className="a-sway absolute right-0 top-1/2 h-12 w-6 -translate-y-1/2 rotate-[28deg] -scale-x-100 text-navy sm:-right-12" />
      </div>
      <Squiggle className="mx-auto mt-2 h-4 w-40 text-terra" />
      {aside && <p className="mt-3 font-note text-sm text-terra/80">{aside}</p>}
    </Reveal>
  );
}

/* ───────── Bingkai foto: tiap foto punya gaya berbeda ───────── */

export type FrameKind = "polaroid" | "taped" | "mount" | "ink" | "clip" | "corners";

const FRAME_CLASS: Record<FrameKind, string> = {
  polaroid: "f-polaroid",
  taped: "f-taped",
  mount: "f-mount",
  ink: "f-ink",
  clip: "f-clip",
  corners: "f-corners",
};

function Spark({ children, style }: { children: ReactNode; style: CSSProperties }) {
  return (
    <span className="spark" style={style}>
      {children}
    </span>
  );
}

export function Frame({
  src,
  caption,
  kind,
  tilt = 0,
  onOpen,
  alt,
}: {
  src: string;
  caption: string;
  kind: FrameKind;
  tilt?: number;
  onOpen?: () => void;
  alt?: string;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Perbesar foto: ${caption}`}
      className={`scrap ${FRAME_CLASS[kind]}`}
      style={cv({ "--tilt": `${tilt}deg` })}
    >
      {kind === "polaroid" && <span className="washi -top-3 left-1/2 -ml-10 -rotate-3" style={cv({ "--washi": "color-mix(in srgb, var(--color-terra) 50%, transparent)" })} />}
      {kind === "taped" && (
        <>
          <span className="washi -left-6 -top-1 -rotate-[38deg]" />
          <span className="washi -bottom-1 -right-6 -rotate-[38deg]" style={cv({ "--washi": "color-mix(in srgb, var(--color-navy) 45%, transparent)" })} />
        </>
      )}
      {kind === "ink" && (
        <svg className="scrap__ink" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path
            d="M1.5 2.5C30 1 70 3 98.5 1.8C99.5 30 98 70 98.3 98.4C70 99.6 30 98 1.7 99C2.6 70 1 30 1.5 2.5Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      )}
      {kind === "clip" && (
        <svg className="paperclip" viewBox="0 0 24 52" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
          <path d="M8 18V40a4 4 0 0 0 8 0V10a6 6 0 0 0-12 0v30a8 8 0 0 0 16 0V16" />
        </svg>
      )}
      {kind === "corners" && (
        <>
          <span className="pcorner pcorner--tl" />
          <span className="pcorner pcorner--tr" />
          <span className="pcorner pcorner--bl" />
          <span className="pcorner pcorner--br" />
        </>
      )}

      <span className="scrap__win">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt ?? caption} loading="lazy" draggable={false} />
      </span>
      <span className="scrap__cap">{caption}</span>

      {/* stiker kecil yang muncul saat bingkai disentuh */}
      <Spark style={{ top: "-0.9rem", right: "-0.6rem" }}>
        <Heart className="h-full w-full text-terra" />
      </Spark>
      <Spark style={{ bottom: "1.6rem", left: "-1rem", transitionDelay: "60ms" }}>
        <Sprig className="h-full w-full text-navy" />
      </Spark>
      <Spark style={{ top: "42%", right: "-1.1rem", transitionDelay: "120ms" }}>
        <Daisy className="h-full w-full text-[#d9a38f]" />
      </Spark>
    </button>
  );
}

/* ───────── ikon ───────── */

type IconProps = { className?: string };
const base = { fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round", strokeLinejoin: "round" } as const;

export const ClockIcon = ({ className = "h-5 w-5" }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} {...base} aria-hidden="true">
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
);
export const PinIcon = ({ className = "h-5 w-5" }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} {...base} aria-hidden="true">
    <path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z" />
    <circle cx="12" cy="9.5" r="2.5" />
  </svg>
);
export const CopyIcon = ({ className = "h-4 w-4" }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} {...base} aria-hidden="true">
    <rect x="9" y="9" width="11" height="11" rx="2" />
    <path d="M5 15V6a2 2 0 0 1 2-2h9" />
  </svg>
);
export const CheckIcon = ({ className = "h-4 w-4" }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} {...base} aria-hidden="true">
    <path d="m5 12.5 4.5 4.5L19 7" />
  </svg>
);
export const CrossIcon = ({ className = "h-4 w-4" }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} {...base} aria-hidden="true">
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);
export const CalendarIcon = ({ className = "h-4 w-4" }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} {...base} aria-hidden="true">
    <rect x="3.5" y="5" width="17" height="15" rx="2" />
    <path d="M3.5 10h17M8 3v4M16 3v4" />
  </svg>
);
export const MailIcon = ({ className = "h-4 w-4" }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} {...base} aria-hidden="true">
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="m3.5 7 8.5 6 8.5-6" />
  </svg>
);
export const SendIcon = ({ className = "h-4 w-4" }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} {...base} aria-hidden="true">
    <path d="M21 3 10 14M21 3l-7 18-4-7-7-4 18-7z" />
  </svg>
);
export const ArrowIcon = ({ className = "h-5 w-5" }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} {...base} aria-hidden="true">
    <path d="m15 5-7 7 7 7" />
  </svg>
);
export const RingIcon = ({ className = "h-6 w-6" }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} {...base} aria-hidden="true">
    <circle cx="12" cy="15" r="6" />
    <path d="m9 6 3-3 3 3-3 3z" />
  </svg>
);
export const MosqueIcon = ({ className = "h-6 w-6" }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} {...base} aria-hidden="true">
    <path d="M5 21v-7a7 7 0 0 1 14 0v7M3 21h18M12 3v3M9 21v-4a3 3 0 0 1 6 0v4" />
  </svg>
);
export const CakeIcon = ({ className = "h-6 w-6" }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} {...base} aria-hidden="true">
    <path d="M4 21h16v-8H4zM4 16c3 2 5-2 8 0s5 2 8 0M12 13V8M12 5c-1 1-1 2 0 3 1-1 1-2 0-3z" />
  </svg>
);
