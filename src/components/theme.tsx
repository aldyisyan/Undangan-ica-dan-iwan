"use client";

import { useEffect } from "react";
import { fontHref, fontStack, loadFonts } from "@/lib/fonts";
import { useSettings } from "@/lib/store";

const FLAGS = ["sway", "float", "beat", "ripple", "spin", "shine", "ken"] as const;
const VARS = [
  "--color-terra", "--color-navy", "--color-sage", "--color-ink", "--color-paper", "--color-paper2", "--color-nude",
  "--font-hand", "--font-note", "--font-serif", "--font-sans",
  "--fx-speed", "--fx-deco", "--rv-dur", "--rv-dist", "--petal-speed", "--grain",
];

const BASE_FONTS = new Set(["Caveat", "Gochi Hand", "Fraunces", "Karla"]);

function buildVars(theme: ReturnType<typeof useSettings>["theme"], fonts: ReturnType<typeof useSettings>["fonts"], fx: ReturnType<typeof useSettings>["fx"]): Record<string, string> {
  return {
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
}

/**
 * Menerapkan warna, font, dan pengaturan animasi dari Admin ke seluruh halaman undangan.
 * Variabel juga dirender sebagai <style> di sisi server → tidak ada kilasan font/warna bawaan sebelum hidrasi.
 */
export function ThemeApplier() {
  const { theme, fonts, fx } = useSettings();
  const extra = [...new Set([fonts.hand, fonts.note, fonts.serif, fonts.sans])].filter((n) => !BASE_FONTS.has(n));
  const css = `:root{${Object.entries(buildVars(theme, fonts, fx))
    .map(([k, v]) => `${k}:${v.replace(/[<>{}]/g, "")}`)
    .join(";")}}`;

  useEffect(() => {
    const root = document.documentElement;
    const vars = buildVars(theme, fonts, fx);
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

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: css }} />
      {extra.length > 0 && <link rel="stylesheet" href={fontHref(extra)} />}
    </>
  );
}
