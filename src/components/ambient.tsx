"use client";

import { useEffect, useRef } from "react";
import { decor } from "@/lib/config";
import { Heart } from "./decor";
import { cv } from "./motion";

/* ───────── ilustrasi yang dipakai ledakan hati ───────── */
const HEART_SVG =
  '<svg viewBox="0 0 24 24"><path fill="#b5533c" d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.8 6.5 4.8c2 0 3.7 1.1 5.5 3.2 1.8-2.1 3.5-3.2 5.5-3.2 3.5 0 5.6 3.6 4.1 7C19.5 16.4 12 21 12 21z"/></svg>';
const LEAF_SVG =
  '<svg viewBox="0 0 24 24"><path fill="#2c3e63" d="M3 21C3 10 10 3 21 3C21 14 14 21 3 21Z"/></svg>';
const STAR_SVG =
  '<svg viewBox="0 0 24 24"><path fill="#c9805f" d="M12 0C13 8 16 11 24 12C16 13 13 16 12 24C11 16 8 13 0 12C8 11 11 8 12 0Z"/></svg>';

/** Memunculkan ledakan hati / daun / bintang di posisi layar tertentu */
export function burst(x: number, y: number, n = 8) {
  if (typeof document === "undefined") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const kinds = [HEART_SVG, LEAF_SVG, HEART_SVG, STAR_SVG];
  for (let i = 0; i < n; i++) {
    const s = document.createElement("span");
    s.className = "burst";
    const ang = (Math.PI * 2 * i) / n + Math.random() * 0.7;
    const dist = 46 + Math.random() * 64;
    s.style.left = `${x}px`;
    s.style.top = `${y}px`;
    s.style.setProperty("--bx", `${(Math.cos(ang) * dist).toFixed(1)}px`);
    s.style.setProperty("--by", `${(Math.sin(ang) * dist - 34).toFixed(1)}px`);
    s.style.setProperty("--br", `${(Math.random() * 120 - 60).toFixed(0)}deg`);
    s.style.width = s.style.height = `${12 + Math.random() * 10}px`;
    s.innerHTML = kinds[i % kinds.length];
    document.body.appendChild(s);
    s.addEventListener("animationend", () => s.remove());
  }
}

/* ───────── kelopak, daun & hati yang jatuh perlahan ───────── */
type PetalDef = { l: number; s: number; dur: number; delay: number; dx: number; rot: number; kind: number };

const PETALS: PetalDef[] = Array.from({ length: 16 }, (_, i) => {
  const r = (n: number) => {
    const x = Math.sin(i * 97.13 + n * 31.7) * 10000;
    return x - Math.floor(x);
  };
  return {
    l: Math.round(r(1) * 96),
    s: Math.round(11 + r(2) * 15),
    dur: Math.round((15 + r(3) * 15) * 10) / 10,
    delay: -Math.round(r(4) * 300) / 10,
    dx: Math.round((r(5) - 0.5) * 240),
    rot: Math.round(180 + r(6) * 540),
    kind: i % 5,
  };
});

function PetalShape({ kind }: { kind: number }) {
  switch (kind) {
    case 0:
      return (
        <svg viewBox="0 0 24 24">
          <path d="M12 2C19 6 20 15 12 22C4 15 5 6 12 2Z" fill="#b5533c" opacity="0.62" />
        </svg>
      );
    case 1:
      return (
        <svg viewBox="0 0 24 24">
          <path d="M3 21C3 10 10 3 21 3C21 14 14 21 3 21Z" fill="#2c3e63" opacity="0.5" />
        </svg>
      );
    case 2:
      return (
        <svg viewBox="0 0 24 24">
          <path
            d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.8 6.5 4.8c2 0 3.7 1.1 5.5 3.2 1.8-2.1 3.5-3.2 5.5-3.2 3.5 0 5.6 3.6 4.1 7C19.5 16.4 12 21 12 21z"
            fill="#b5533c"
            opacity="0.5"
          />
        </svg>
      );
    case 3:
      return (
        <svg viewBox="0 0 24 24">
          <path d="M12 2C19 6 20 15 12 22C4 15 5 6 12 2Z" fill="#d9a38f" opacity="0.8" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24">
          <path d="M3 21C3 10 10 3 21 3C21 14 14 21 3 21Z" fill="#7d8471" opacity="0.65" />
        </svg>
      );
  }
}

function FallingPetals() {
  return (
    <div aria-hidden="true">
      {PETALS.map((p, i) => (
        <span
          key={i}
          className="petal"
          style={cv({ "--l": `${p.l}%`, "--s": `${p.s}px`, "--dur": `${p.dur}s`, "--delay": `${p.delay}s`, "--dx": `${p.dx}px`, "--rot": `${p.rot}deg` })}
        >
          <PetalShape kind={p.kind} />
        </span>
      ))}
    </div>
  );
}

/* ───────── sulur di tepi layar (fixed) ───────── */
function EdgeVines() {
  const vines: { s: "tl" | "tr" | "bl" | "br"; dur: number; delay: number }[] = [
    { s: "tl", dur: 7, delay: 0 },
    { s: "tr", dur: 8.5, delay: -2 },
    { s: "bl", dur: 9, delay: -4 },
    { s: "br", dur: 7.5, delay: -1 },
  ];
  return (
    <div className="edge-layer" aria-hidden="true">
      {vines.map((v) => (
        <div key={v.s} className="edge-vine" data-s={v.s}>
          <div
            className={v.s.startsWith("t") ? "a-sway-top" : "a-sway-bottom"}
            style={cv({ "--dur": `${v.dur}s`, "--delay": `${v.delay}s` })}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={decor.vine}
              alt=""
              draggable={false}
              style={{
                transform: `${v.s.startsWith("b") ? "scaleY(-1) " : ""}${v.s.endsWith("r") ? "scaleX(-1)" : ""}`,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ───────── progress scroll dengan hati yang berjalan ───────── */
function ScrollBar() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      ref.current?.style.setProperty("--p", p.toFixed(4));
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
    <div ref={ref} className="scroll-bar" aria-hidden="true">
      <div className="scroll-bar__fill" />
      <Heart className="scroll-bar__heart a-beat" />
    </div>
  );
}

/* ───────── sentuh di mana saja → hati beterbangan ───────── */
function TapBurst() {
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      const t = e.target as HTMLElement | null;
      if (t?.closest("input, textarea, select")) return;
      burst(e.clientX, e.clientY, 7);
    };
    window.addEventListener("pointerdown", onDown, { passive: true });
    return () => window.removeEventListener("pointerdown", onDown);
  }, []);
  return null;
}

export function Ambient() {
  return (
    <>
      <EdgeVines />
      <FallingPetals />
      <ScrollBar />
      <TapBurst />
    </>
  );
}
