"use client";

import { useEffect, useMemo, useRef } from "react";
import type { PetalKind } from "@/lib/settings";
import { useDecor } from "@/lib/art";
import { useSettings } from "@/lib/store";
import { Heart } from "./decor";
import { cv } from "./motion";

/* ───────── ilustrasi yang dipakai ledakan hati ───────── */
const HEART_SVG =
  '<svg viewBox="0 0 24 24"><path style="fill:var(--color-terra)" d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.8 6.5 4.8c2 0 3.7 1.1 5.5 3.2 1.8-2.1 3.5-3.2 5.5-3.2 3.5 0 5.6 3.6 4.1 7C19.5 16.4 12 21 12 21z"/></svg>';
const LEAF_SVG =
  '<svg viewBox="0 0 24 24"><path style="fill:var(--color-navy)" d="M3 21C3 10 10 3 21 3C21 14 14 21 3 21Z"/></svg>';
const STAR_SVG =
  '<svg viewBox="0 0 24 24"><path style="fill:var(--color-terra)" d="M12 0C13 8 16 11 24 12C16 13 13 16 12 24C11 16 8 13 0 12C8 11 11 8 12 0Z"/></svg>';

/** Memunculkan ledakan hati / daun / bintang di posisi layar tertentu */
export function burst(x: number, y: number, n = 8) {
  if (typeof document === "undefined" || n <= 0) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (document.documentElement.getAttribute("data-fx") === "off") return;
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
type PetalDef = { l: number; s: number; dur: number; delay: number; dx: number; rot: number; shape: number };

function buildPetals(count: number, kinds: PetalKind[]): PetalDef[] {
  return Array.from({ length: count }, (_, i) => {
    const r = (n: number) => {
      const x = Math.sin(i * 97.13 + n * 31.7) * 10000;
      return x - Math.floor(x);
    };
    const kind = kinds[i % kinds.length];
    const shape = kind === "heart" ? 2 : kind === "leaf" ? (i % 2 ? 1 : 4) : i % 2 ? 0 : 3;
    return {
      l: Math.round(r(1) * 96),
      s: Math.round(11 + r(2) * 15),
      dur: Math.round((15 + r(3) * 15) * 10) / 10,
      delay: -Math.round(r(4) * 300) / 10,
      dx: Math.round((r(5) - 0.5) * 240),
      rot: Math.round(180 + r(6) * 540),
      shape,
    };
  });
}

const PETAL_PATH = "M12 2C19 6 20 15 12 22C4 15 5 6 12 2Z";
const LEAF_PATH = "M3 21C3 10 10 3 21 3C21 14 14 21 3 21Z";
const HEART_PATH = "M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.8 6.5 4.8c2 0 3.7 1.1 5.5 3.2 1.8-2.1 3.5-3.2 5.5-3.2 3.5 0 5.6 3.6 4.1 7C19.5 16.4 12 21 12 21z";
const SHAPES: { d: string; fill: string; o: number }[] = [
  { d: PETAL_PATH, fill: "var(--color-terra)", o: 0.62 },
  { d: LEAF_PATH, fill: "var(--color-navy)", o: 0.5 },
  { d: HEART_PATH, fill: "var(--color-terra)", o: 0.5 },
  { d: PETAL_PATH, fill: "var(--color-nude)", o: 0.95 },
  { d: LEAF_PATH, fill: "var(--color-sage)", o: 0.65 },
];

function FallingPetals() {
  const fx = useSettings().fx;
  const list = useMemo(() => buildPetals(fx.petalCount, fx.petalKinds), [fx.petalCount, fx.petalKinds]);
  if (!fx.petals || list.length === 0) return null;
  return (
    <div aria-hidden="true">
      {list.map((p, i) => (
        <span
          key={i}
          className="petal"
          style={cv({ "--l": `${p.l}%`, "--s": `${Math.round(p.s * fx.petalSize)}px`, "--dur": `${p.dur}s`, "--delay": `${p.delay}s`, "--dx": `${p.dx}px`, "--rot": `${p.rot}deg` })}
        >
          <svg viewBox="0 0 24 24">
            <path d={SHAPES[p.shape].d} fill={SHAPES[p.shape].fill} opacity={SHAPES[p.shape].o} />
          </svg>
        </span>
      ))}
    </div>
  );
}

/* ───────── sulur di tepi layar (fixed) ───────── */
function EdgeVines() {
  const fx = useSettings().fx;
  const decor = useDecor();
  if (!fx.edgeVines) return null;
  const vines: { s: "tl" | "tr" | "bl" | "br"; dur: number; delay: number }[] = [
    { s: "tl", dur: 7, delay: 0 },
    { s: "tr", dur: 8.5, delay: -2 },
    { s: "bl", dur: 9, delay: -4 },
    { s: "br", dur: 7.5, delay: -1 },
  ];
  return (
    <div className="edge-layer" aria-hidden="true" style={{ opacity: "var(--fx-deco, 1)" }}>
      {vines.map((v) => (
        <div key={v.s} className="edge-vine" data-s={v.s}>
          <div className={v.s.startsWith("t") ? "a-sway-top" : "a-sway-bottom"} style={cv({ "--dur": `${v.dur}s`, "--delay": `${v.delay}s` })}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={decor.vine}
              alt=""
              draggable={false}
              style={{ transform: `${v.s.startsWith("b") ? "scaleY(-1) " : ""}${v.s.endsWith("r") ? "scaleX(-1)" : ""}` }}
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
  const on = useSettings().fx.scrollBar;
  useEffect(() => {
    if (!on) return;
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
  }, [on]);
  if (!on) return null;
  return (
    <div ref={ref} className="scroll-bar" aria-hidden="true">
      <div className="scroll-bar__fill" />
      <Heart className="scroll-bar__heart a-beat" />
    </div>
  );
}

/* ───────── sentuh di mana saja → hati beterbangan ───────── */
function TapBurst() {
  const { tapBurst, tapBurstCount } = useSettings().fx;
  useEffect(() => {
    if (!tapBurst) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as HTMLElement | null;
      if (t?.closest("input, textarea, select, audio, [role=slider]")) return;
      burst(e.clientX, e.clientY, tapBurstCount);
    };
    window.addEventListener("pointerdown", onDown, { passive: true });
    return () => window.removeEventListener("pointerdown", onDown);
  }, [tapBurst, tapBurstCount]);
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
