"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useDecor } from "@/lib/art";
import { useSettings } from "@/lib/store";

/** helper untuk CSS custom property inline */
export const cv = (o: Record<string, string | number>) => o as CSSProperties;

export function useInView<T extends HTMLElement>(threshold = 0.15) {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setSeen(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold, rootMargin: "0px 0px -6% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return [ref, seen] as const;
}

export type RevealVariant = "up" | "left" | "right" | "zoom" | "drop" | "pop";

export function Reveal({
  children,
  delay = 0,
  variant = "up",
  className = "",
  style,
}: {
  children: ReactNode;
  delay?: number;
  variant?: RevealVariant;
  className?: string;
  style?: CSSProperties;
}) {
  const [ref, seen] = useInView<HTMLDivElement>(0.12);
  const fx = useSettings().fx;
  const v = fx.reveal === "original" ? variant : fx.reveal === "slide" ? "up" : fx.reveal;
  return (
    <div
      ref={ref}
      data-v={v}
      className={`reveal ${seen ? "in" : ""} ${className}`}
      style={{ ...style, "--d": `${delay}ms` } as CSSProperties}
    >
      {children}
    </div>
  );
}

/** Section: menambahkan kelas `in` saat masuk layar → memicu "bloom" dekorasi di dalamnya */
export function Section({
  id,
  children,
  className = "",
  soft = false,
}: {
  id?: string;
  children: ReactNode;
  className?: string;
  soft?: boolean;
}) {
  const [ref, seen] = useInView<HTMLElement>(0.06);
  return (
    <section
      id={id}
      ref={ref}
      className={`sec relative overflow-hidden ${seen ? "in" : ""} ${soft ? "bg-paper2/70 bg-dots" : ""} ${className}`}
    >
      {children}
    </section>
  );
}

/** Parallax ringan: elemen bergeser mengikuti scroll */
export function Parallax({
  children,
  speed = 0.1,
  className = "",
  style,
}: {
  children: ReactNode;
  speed?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const fx = useSettings().fx;
  const k = fx.parallax && fx.master ? fx.parallaxStrength : 0;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.transform = "";
    if (k === 0) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let cur = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const baseCenter = r.top - cur + r.height / 2;
      cur = -(baseCenter - window.innerHeight / 2) * speed * k;
      el.style.transform = `translate3d(0, ${cur.toFixed(1)}px, 0)`;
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
  }, [speed, k]);
  return (
    <div ref={ref} className={className} style={style}>
      {children}
    </div>
  );
}

/** Pembatas karangan bunga yang "tumbuh" dari tengah */
export function Garland({ className = "", flip = false }: { className?: string; flip?: boolean }) {
  const [ref, seen] = useInView<HTMLDivElement>(0.2);
  const decor = useDecor();
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={`garland ${seen ? "in" : ""} ${className}`}
      style={{ ...cv({ "--garland-img": `url("${decor.garland}")` }), opacity: "var(--fx-deco, 1)", transform: flip ? "scaleY(-1)" : undefined }}
    />
  );
}

/** Pembatas antar section — hilang sepenuhnya (tanpa margin) bila dimatikan dari Admin. */
export function GarlandRow({ flip = false }: { flip?: boolean }) {
  const on = useSettings().fx.garland;
  if (!on) return null;
  return (
    <div className="relative z-[3] -my-8">
      <Garland flip={flip} />
    </div>
  );
}
