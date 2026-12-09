"use client";

import { useEffect } from "react";
import { fontStack, loadFonts } from "@/lib/fonts";
import { useSettings } from "@/lib/store";

const FLAGS = ["sway", "float", "beat", "ripple", "spin", "shine", "ken"] as const;
const VARS = [
  "--color-terra", "--color-navy", "--color-sage", "--color-ink", "--color-paper", "--color-paper2", "--color-nude",
  "--font-hand", "--font-note", "--font-serif", "--font-sans",
  "--fx-speed", "--fx-deco", "--rv-dur", "--rv-dist", "--petal-speed", "--grain",
];

/** Menerapkan warna, font, dan pengaturan animasi dari Admin ke seluruh halaman undangan. */
export function ThemeApplier() {
  const { theme, fonts, fx } = useSettings();

  useEffect(() => {
    const root = document.documentElement;
    const vars: Record<string, string> = {
      "--color-terra": theme.terra,
      "--color-navy": theme.navy,
      "--color-sage": theme.sage,
      "--color-ink": theme.ink,
      "--color-paper": theme.paper,
      "--color-paper2": theme.paper2,
      "--color-nude": theme.nude,
      "--font-hand": fontStack(fonts.hand, "hand"),
      "--font-note": fontStack(fonts.note, "note"),
      "--font-serif": fontStack(fonts.serif, "serif"),
      "--font-sans": fontStack(fonts.sans, "sans"),
      "--fx-speed": String(fx.speed),
      "--fx-deco": String(fx.intensity),
      "--rv-dur": `${fx.revealDuration}ms`,
      "--rv-dist": String(fx.revealDistance),
      "--petal-speed": String(fx.petalSpeed),
      "--grain": String(fx.grainOpacity),
    };
    Object.entries(vars).forEach(([k, v]) => root.style.setProperty(k, v));
    loadFonts([fonts.hand, fonts.note, fonts.serif, fonts.sans]);
    FLAGS.forEach((k) => (fx[k] ? root.removeAttribute(`data-fx-${k}`) : root.setAttribute(`data-fx-${k}`, "off")));
    if (fx.master) root.removeAttribute("data-fx");
    else root.setAttribute("data-fx", "off");
  }, [theme, fonts, fx]);

  useEffect(
    () => () => {
      const root = document.documentElement;
      VARS.forEach((k) => root.style.removeProperty(k));
      FLAGS.forEach((k) => root.removeAttribute(`data-fx-${k}`));
      root.removeAttribute("data-fx");
    },
    [],
  );

  return null;
}
