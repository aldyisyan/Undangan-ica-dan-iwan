"use client";

import type { CSSProperties, ReactNode } from "react";
import { useDecor, type BirdsKey } from "@/lib/art";
import { useSettings } from "@/lib/store";
import { cv, Parallax } from "./motion";

type P = { className?: string; style?: CSSProperties };

/* ─────────── SVG kecil (vektor, warna ikut currentColor) ─────────── */

export function Heart({ className = "", style, filled = true }: P & { filled?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={className} style={style} aria-hidden="true">
      <path
        d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.8 6.5 4.8c2 0 3.7 1.1 5.5 3.2 1.8-2.1 3.5-3.2 5.5-3.2 3.5 0 5.6 3.6 4.1 7C19.5 16.4 12 21 12 21z"
        fill={filled ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Sprig({ className = "", style, berries = true }: P & { berries?: boolean }) {
  return (
    <svg viewBox="0 0 40 80" className={className} style={style} aria-hidden="true">
      <path d="M20 78C21 55 19 30 22 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <g fill="currentColor">
        <path d="M20 66C10 64 7 56 9 50C16 52 20 58 20 66Z" />
        <path d="M21 57C30 55 34 47 33 41C26 43 21 49 21 57Z" />
        <path d="M20 45C12 43 9 36 10 30C17 32 20 38 20 45Z" />
        <path d="M22 35C29 33 32 26 31 21C25 23 22 28 22 35Z" />
        <path d="M22 23C17 20 16 14 18 9C22 11 23 17 22 23Z" />
      </g>
      {berries && (
        <g style={{ fill: "var(--color-terra)" }}>
          <circle cx="30" cy="63" r="2.3" />
          <circle cx="34" cy="58" r="1.8" />
        </g>
      )}
    </svg>
  );
}

export function Leaf({ className = "", style }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} style={style} aria-hidden="true">
      <path d="M3 21C3 10 10 3 21 3C21 14 14 21 3 21Z" fill="currentColor" />
      <path d="M4 20C8 14 12 10 18 6" stroke="var(--color-paper)" strokeWidth="1" strokeLinecap="round" fill="none" opacity="0.6" />
    </svg>
  );
}

export function Daisy({ className = "", style }: P) {
  return (
    <svg viewBox="0 0 40 40" className={className} style={style} aria-hidden="true">
      <g fill="currentColor">
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
          <ellipse key={a} cx="20" cy="9.5" rx="3.8" ry="8" transform={`rotate(${a} 20 20)`} />
        ))}
      </g>
      <circle cx="20" cy="20" r="5" style={{ fill: "var(--color-navy)" }} />
      <circle cx="20" cy="20" r="2" style={{ fill: "var(--color-paper2)" }} opacity="0.8" />
    </svg>
  );
}

export function Sparkle({ className = "", style }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} style={style} aria-hidden="true">
      <path d="M12 0C13 8 16 11 24 12C16 13 13 16 12 24C11 16 8 13 0 12C8 11 11 8 12 0Z" fill="currentColor" />
    </svg>
  );
}

/** garis bawah ala tulisan tangan yang menggambar dirinya sendiri */
export function Squiggle({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 14" className={`draw ${className}`} aria-hidden="true">
      <path
        pathLength={1}
        d="M2 8C20 2 34 13 52 7S86 3 104 8 138 12 158 5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** lingkaran tinta untuk menandai tanggal */
export function InkCircle({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 60 60" className={`draw pointer-events-none absolute inset-0 h-full w-full ${className}`} aria-hidden="true">
      <path
        pathLength={1}
        d="M31 4C47 3 58 15 56 31C54 47 41 57 27 55C12 53 3 42 5 28C7 14 19 5 34 6"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/* ─────────── dekorasi gambar (WebP transparan hasil ilustrasi) ─────────── */

const FLIP = { bl: "none", br: "scaleX(-1)", tl: "scaleY(-1)", tr: "scale(-1,-1)" } as const;
const ORIGIN = { bl: "0% 100%", br: "100% 100%", tl: "0% 0%", tr: "100% 0%" } as const;

/** Karangan bunga di sudut — mekar saat section terlihat, lalu bergoyang pelan */
export function Flora({
  pos = "bl",
  size = "clamp(150px, 36vw, 340px)",
  delay = 0,
  offset = -10,
  opacity = 1,
  dur = 9,
}: {
  pos?: keyof typeof FLIP;
  size?: string;
  delay?: number;
  offset?: number;
  opacity?: number;
  dur?: number;
}) {
  const fx = useSettings().fx;
  const decor = useDecor();
  if (!fx.flora) return null;
  const place: CSSProperties = {
    [pos.startsWith("t") ? "top" : "bottom"]: offset,
    [pos.endsWith("l") ? "left" : "right"]: offset,
    width: fx.floraScale === 1 ? size : `calc(${size} * ${fx.floraScale})`,
    opacity: `calc(var(--fx-deco, 1) * ${opacity})`,
  };
  return (
    <div aria-hidden="true" data-ed="flora" className="pointer-events-none absolute z-0" style={place}>
      <div className="bloom" style={cv({ "--bd": `${delay}s`, transformOrigin: ORIGIN[pos] })}>
        <div className="a-sway" style={cv({ "--origin": ORIGIN[pos], "--dur": `${dur}s`, "--delay": `${-delay}s` })}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={decor.flora} alt="" draggable={false} className="block h-auto w-full select-none" style={{ transform: FLIP[pos] }} />
        </div>
      </div>
    </div>
  );
}

/** Sulur menjuntai yang berayun dan bergeser saat scroll */
export function Vine({
  side = "left",
  top = 0,
  width = "clamp(64px, 11vw, 140px)",
  delay = 0,
  speed = 0.06,
  className = "",
}: {
  side?: "left" | "right";
  top?: number | string;
  width?: string;
  delay?: number;
  speed?: number;
  className?: string;
}) {
  const fx = useSettings().fx;
  const decor = useDecor();
  if (!fx.vines) return null;
  return (
    <div
      aria-hidden="true"
      data-ed="vine"
      className={`pointer-events-none absolute z-0 ${className}`}
      style={{ top, [side]: "-2%", width, opacity: "var(--fx-deco, 1)" }}
    >
      <Parallax speed={speed}>
        <div className="bloom" style={cv({ "--bd": `${delay}s` })}>
          <div className="a-sway-top" style={cv({ "--dur": `${6.5 + delay}s`, "--delay": `${-delay * 2}s` })}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={decor.vine} alt="" draggable={false} className="block h-auto w-full select-none" style={{ transform: side === "right" ? "scaleX(-1)" : undefined }} />
          </div>
        </div>
      </Parallax>
    </div>
  );
}

/** Sepasang burung cinta + hati yang melayang */
export function Lovebirds({ className = "", width = 190, slot = "birds" }: { className?: string; width?: number; slot?: BirdsKey }) {
  const decor = useDecor();
  return (
    <div data-ed="birds" className={`relative inline-block ${className}`} style={{ width }}>
      <div className="a-float" style={cv({ "--dur": "6s" })}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={decor[slot]} alt="Sepasang burung cinta" draggable={false} className="block h-auto w-full select-none" />
      </div>
      <HeartsRise count={4} className="inset-x-[20%] bottom-[55%]" rise={-90} />
    </div>
  );
}

/** Potongan ilustrasi berbentuk stiker bulat yang melayang di pinggir section */
export function Sticker({
  img,
  size = 120,
  className = "",
  style,
  speed = 0.08,
  delay = 0,
  rotate = 0,
}: {
  img: string;
  size?: number;
  /** (tidak dipakai lagi — gambar kini ditampilkan utuh, tanpa potongan) */
  bs?: string;
  bp?: string;
  className?: string;
  style?: CSSProperties;
  speed?: number;
  delay?: number;
  rotate?: number;
}) {
  const fx = useSettings().fx;
  if (!fx.stickers) return null;
  return (
    <div aria-hidden="true" data-ed="sticker" className={`pointer-events-none absolute z-[1] ${className}`} style={style}>
      <Parallax speed={speed}>
        <div className="bloom" style={cv({ "--bd": `${delay}s`, "--br0": "-25deg" })}>
          <div className="a-float" style={cv({ "--dur": `${7 + delay * 2}s`, "--delay": `${-delay * 3}s` })}>
            <div style={{ transform: `rotate(${rotate}deg)` }}>
              {/* PNG/WebP bertransparan: tanpa bingkai, tanpa latar, rasio asli gambar */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img data-ed-skip src={img} alt="" loading="lazy" decoding="async" draggable={false} className="block h-auto max-w-none select-none" style={{ width: size * 1.25 }} />
            </div>
          </div>
        </div>
      </Parallax>
    </div>
  );
}

/** Item-item yang mengelilingi sebuah lingkaran (berputar pelan) */
export function Orbit({
  items,
  dur = 40,
  reverse = false,
  className = "",
}: {
  items: ReactNode[];
  dur?: number;
  reverse?: boolean;
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      data-ed="orbit"
      className={`pointer-events-none absolute ${reverse ? "a-spin-rev" : "a-spin"} ${className}`}
      style={cv({ "--dur": `${dur}s` })}
    >
      {items.map((node, i) => (
        <div key={i} className="absolute inset-0" style={{ transform: `rotate(${((360 / items.length) * i).toFixed(2)}deg)` }}>
          <div className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2">{node}</div>
        </div>
      ))}
    </div>
  );
}

/** Hati-hati kecil yang naik perlahan */
export function HeartsRise({
  count = 6,
  className = "",
  rise = -240,
  color = "text-terra",
}: {
  count?: number;
  className?: string;
  rise?: number;
  color?: string;
}) {
  const fx = useSettings().fx;
  if (!fx.heartsRise) return null;
  return (
    <div aria-hidden="true" className={`pointer-events-none absolute ${className}`}>
      {Array.from({ length: count }, (_, i) => {
        const left = ((i * 37 + 11) % 100).toFixed(0);
        const size = 12 + ((i * 5) % 12);
        return (
          <Heart
            key={i}
            className={`a-rise absolute ${i % 3 === 2 ? "text-navy/70" : color}`}
            style={cv({
              left: `${left}%`,
              bottom: 0,
              width: size,
              height: size,
              "--dur": `${5 + (i % 4)}s`,
              "--delay": `${(-(i * 1.7)).toFixed(1)}s`,
              "--dx": `${((i % 2 ? 1 : -1) * (8 + i * 4)).toFixed(0)}px`,
              "--rot": `${(i % 2 ? 1 : -1) * 18}deg`,
              "--rise": `${rise}px`,
            })}
          />
        );
      })}
    </div>
  );
}

/** Bintang-bintang berkelip pada posisi yang ditentukan (dalam %) */
export function Twinkles({ spots, color = "text-terra" }: { spots: [number, number, number][]; color?: string }) {
  const on = useSettings().fx.twinkles;
  if (!on) return null;
  return (
    <>
      {spots.map(([x, y, s], i) => (
        <Sparkle
          key={i}
          className={`a-twinkle pointer-events-none absolute ${i % 2 ? "text-navy/70" : color}`}
          style={cv({ left: `${x}%`, top: `${y}%`, width: s, height: s, "--dur": `${2.4 + (i % 4) * 0.7}s`, "--delay": `${-i * 0.6}s` })}
        />
      ))}
    </>
  );
}

/** Ranting kecil (sprig) yang melayang di pinggir, dengan parallax */
export function FloatSprig({
  className = "",
  size = 44,
  color = "text-navy",
  delay = 0,
  speed = 0.12,
  rotate = 0,
}: {
  className?: string;
  size?: number;
  color?: string;
  delay?: number;
  speed?: number;
  rotate?: number;
}) {
  const fx = useSettings().fx;
  if (!fx.sprigs) return null;
  return (
    <div aria-hidden="true" data-ed="sprig" className={`pointer-events-none absolute z-[1] ${className}`}>
      <Parallax speed={speed}>
        <div className="bloom" style={cv({ "--bd": `${delay}s`, "--br0": "-40deg" })}>
          <div className="a-float" style={cv({ "--dur": `${6 + delay * 2}s`, "--delay": `${-delay * 2}s` })}>
            <Sprig className={color} style={{ width: size, height: size * 2, transform: `rotate(${rotate}deg)` }} />
          </div>
        </div>
      </Parallax>
    </div>
  );
}
