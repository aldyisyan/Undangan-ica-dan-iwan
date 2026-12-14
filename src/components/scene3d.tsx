"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { Settings } from "@/lib/settings";
import { resolveLayers, SCENE_KEYS, sceneSrc, type ResolvedLayer } from "@/lib/scene";

/** Daun yang melayang jatuh (lembar daun dipakai ulang pada 3 kedalaman berbeda) */
interface Fall {
  id: string;
  x: number;
  w: number;
  z: number;
  par: number;
  dur: number;
  delay: number;
  blur: number;
  alpha: number;
  flip?: boolean;
  wide?: boolean;
}
const FALLS: Fall[] = [
  { id: "f1", x: -0.42, w: 0.78, z: -60, par: 0.8, dur: 46, delay: -12, blur: 0, alpha: 0.9 },
  { id: "f2", x: 0.5, w: 1.05, z: 160, par: 1.7, dur: 30, delay: -21, blur: 2.2, alpha: 0.85, flip: true },
  { id: "f3", x: 1.15, w: 0.7, z: -30, par: 0.9, dur: 52, delay: -30, blur: 0, alpha: 0.85, wide: true },
  { id: "f4", x: -1.2, w: 0.9, z: 120, par: 1.5, dur: 36, delay: -5, blur: 1.6, alpha: 0.8, flip: true, wide: true },
];

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

/** Mode edit langsung (dipakai pratinjau Admin): lapisan bisa dipilih & digeser. */
export interface SceneEdit {
  selected: string | null;
  onPick: (id: string) => void;
  onMove: (id: string, x: number, y: number) => void;
}

type OrientationCtor = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<"granted" | "denied"> };

/**
 * Adegan sampul parallax 3D.
 * Beberapa lapisan ilustrasi ditumpuk pada kedalaman berbeda; kamera bergeser mengikuti
 * kursor / sentuhan / kemiringan ponsel (dan bergerak pelan sendiri saat diam).
 * Saat `opening` aktif, kamera maju menembus gapura.
 */
export function ParallaxScene({ s, opening, className = "", edit }: { s: Settings; opening: boolean; className?: string; edit?: SceneEdit }) {
  const fx = s.fx;
  const stageRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const els = useRef<Record<string, HTMLDivElement | null>>({});
  const openAt = useRef<number | null>(null);
  const [needsPermission, setNeedsPermission] = useState(false);
  const [tiltGranted, setTiltGranted] = useState(false);
  const applyRef = useRef<((now: number) => void) | null>(null);

  const editing = !!edit;
  const dims = useRef({ u: 390, h: 800 });
  const layers = useMemo(() => resolveLayers(fx).filter((l) => !l.hidden), [fx.sceneLayers, fx.sceneExtra]); // eslint-disable-line react-hooks/exhaustive-deps
  const animated = fx.master && fx.scene3d;
  const strength = fx.sceneStrength;

  const srcs = useMemo(() => {
    const m: Record<string, string> = {};
    SCENE_KEYS.forEach((k) => (m[k] = sceneSrc(k, s)));
    return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.assets]);

  useEffect(() => {
    if (opening && openAt.current === null) openAt.current = performance.now();
    if (!opening) openAt.current = null;
  }, [opening]);

  useEffect(() => {
    const stage = stageRef.current;
    const world = worldRef.current;
    if (!stage || !world) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const live = animated && !reduce;

    const tgt = { x: 0, y: 0 };
    const cur = { x: 0, y: 0 };
    let lastInput = -1e9;
    let u = 390;
    let raf = 0;
    let askLater = 0;

    const measure = () => {
      const r = stage.getBoundingClientRect();
      u = Math.min(r.width, r.height * 0.58);
      dims.current = { u, h: r.height };
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(stage);

    const regs: { el: HTMLDivElement; z: number; par: number; fall: boolean }[] = [];
    const reg = (id: string, z: number, par: number, fall: boolean) => {
      const el = els.current[id];
      if (el) regs.push({ el, z, par, fall });
    };
    layers.forEach((l) => reg(l.id, l.z, l.par, false));
    FALLS.forEach((f) => reg(f.id, f.z, f.par, true));

    // alat uji (hanya mode dev): ?__dolly=0.5 membekukan posisi kamera
    const dbg = process.env.NODE_ENV !== "production" ? parseFloat(new URLSearchParams(window.location.search).get("__dolly") ?? "") : NaN;
    const apply = (now: number) => {
      const t = !Number.isNaN(dbg) ? clamp(dbg, 0, 1) : openAt.current === null ? 0 : clamp((now - openAt.current) / 1250, 0, 1);
      const dolly = ease(t);
      const amp = u * 0.042 * strength;
      world.style.transform = `rotateY(${(cur.x * 4.5 * strength).toFixed(3)}deg) rotateX(${(-cur.y * 2.6 * strength).toFixed(3)}deg)`;
      for (const l of regs) {
        const tx = -cur.x * l.par * amp;
        const ty = -cur.y * l.par * amp * 0.55;
        const z = l.z + dolly * (360 + 560 * l.par);
        const fade = clamp(1 - (z - 640) / 260, 0, 1);
        l.el.style.transform = `translate3d(${tx.toFixed(2)}px,${ty.toFixed(2)}px,${z.toFixed(1)}px)`;
        l.el.style.opacity = t > 0 ? String(fade) : "";
      }
    };

    const onPointer = (e: PointerEvent) => {
      tgt.x = clamp((e.clientX / window.innerWidth) * 2 - 1, -1, 1);
      tgt.y = clamp((e.clientY / window.innerHeight) * 2 - 1, -1, 1);
      lastInput = performance.now();
    };
    const onOrient = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      tgt.x = clamp(e.gamma / 22, -1, 1);
      tgt.y = clamp((e.beta - 55) / 24, -1, 1);
      lastInput = performance.now();
    };

    if (live && !editing) {
      window.addEventListener("pointermove", onPointer, { passive: true });
      if (fx.sceneTilt && window.matchMedia("(pointer: coarse)").matches && typeof DeviceOrientationEvent !== "undefined") {
        const Ctor = DeviceOrientationEvent as OrientationCtor;
        if (typeof Ctor.requestPermission === "function" && !tiltGranted) askLater = window.setTimeout(() => setNeedsPermission(true), 0);
        else window.addEventListener("deviceorientation", onOrient, true);
      }
    }

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (document.hidden) return;
      const idle = now - lastInput > 2600;
      if (editing) {
        // mode edit: kamera dikunci agar posisi yang terlihat = posisi sebenarnya
        tgt.x = 0;
        tgt.y = 0;
      } else if (idle) {
        // gerak kamera otomatis yang pelan (orbit kecil)
        tgt.x = Math.sin(now / 3600) * 0.62;
        tgt.y = Math.cos(now / 4700) * 0.34;
      }
      const k = editing ? 0.2 : idle ? 0.02 : 0.085;
      cur.x += (tgt.x - cur.x) * k;
      cur.y += (tgt.y - cur.y) * k;
      apply(now);
    };

    applyRef.current = apply;
    if (live) raf = requestAnimationFrame(loop);
    else apply(performance.now());

    return () => {
      applyRef.current = null;
      cancelAnimationFrame(raf);
      window.clearTimeout(askLater);
      ro.disconnect();
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("deviceorientation", onOrient, true);
    };
  }, [animated, strength, fx.sceneTilt, tiltGranted, layers, editing]);

  // gerak dimatikan / reduced-motion: kamera tetap maju singkat saat undangan dibuka
  useEffect(() => {
    if (!opening) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (animated && !reduce) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      applyRef.current?.(now);
      if (now - start < 1300) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [opening, animated]);

  const askTilt = async () => {
    try {
      const Ctor = DeviceOrientationEvent as OrientationCtor;
      const r = await Ctor.requestPermission?.();
      if (r === "granted") setTiltGranted(true);
    } catch {
      /* ditolak — adegan tetap bergerak otomatis */
    }
    setNeedsPermission(false);
  };

  const startDrag = (e: React.PointerEvent<HTMLDivElement>, l: ResolvedLayer) => {
    if (!edit) return;
    e.preventDefault();
    e.stopPropagation();
    edit.onPick(l.id);
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const sx = e.clientX;
    const sy = e.clientY;
    const sc = 1000 / (1000 - l.z); // perspektif: lapisan dekat tampak lebih besar
    const round = (v: number) => Math.round(v * 1000) / 1000;
    const move = (ev: PointerEvent) => {
      const { u, h } = dims.current;
      edit.onMove(l.id, round(l.x + (ev.clientX - sx) / sc / u), round(l.y - (ev.clientY - sy) / sc / h));
    };
    const up = () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
  };

  const layerStyle = (l: { x: number; y?: number; w: number; z: number }, top?: boolean): CSSProperties => ({
    left: "50%",
    ...(top ? { top: 0 } : { bottom: `${(l.y ?? 0) * 100}%` }),
    width: `calc(var(--u) * ${l.w})`,
    marginLeft: `calc(var(--u) * ${l.x - l.w / 2})`,
    transform: `translate3d(0,0,${l.z}px)`,
  });

  return (
    <div ref={stageRef} className={`sc-stage ${editing ? "sc-edit" : ""} ${className}`} aria-hidden="true" data-animated={animated ? "1" : "0"}>
      <div className="sc-sky" />
      <div className="sc-sun" />
      <div ref={worldRef} className="sc-world">
        {layers.map((l: ResolvedLayer) => (
          <div
            key={l.id}
            data-layer={l.id}
            ref={(el) => {
              els.current[l.id] = el;
            }}
            className={`sc-layer ${l.wide ? "sc-wide" : ""} ${edit?.selected === l.id ? "sc-sel" : ""}`}
            style={{ ...layerStyle(l), opacity: l.alpha }}
            onPointerDown={edit ? (e) => startDrag(e, l) : undefined}
          >
            <div className="sc-hold" style={{ transform: `rotate(${l.rot ?? 0}deg) scaleX(${l.flip ? -1 : 1})`, filter: l.blur ? `blur(${l.blur}px)` : undefined }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={srcs[l.key]}
                alt=""
                width={Math.round(l.ratio * 100)}
                height={100}
                draggable={false}
                decoding="async"
                fetchPriority={l.z > -60 ? "high" : "auto"}
                className={`sc-img ${l.breathe === "sway" ? "sc-sway" : l.breathe === "bob" ? "sc-bob" : ""}`}
                style={{ animationDelay: `${l.delay ?? 0}s` }}
              />
            </div>
          </div>
        ))}
        {fx.sceneLeaves &&
          FALLS.map((f) => (
            <div
              key={f.id}
              ref={(el) => {
                els.current[f.id] = el;
              }}
              className={`sc-layer sc-fallwrap ${f.wide ? "sc-wide" : ""}`}
              style={{ ...layerStyle({ x: f.x, w: f.w, z: f.z }, true), opacity: f.alpha, height: "100%", pointerEvents: "none" }}
            >
              <div className="sc-hold" style={{ transform: `scaleX(${f.flip ? -1 : 1})`, filter: f.blur ? `blur(${f.blur}px)` : undefined }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={srcs.leaves}
                  alt=""
                  draggable={false}
                  decoding="async"
                  className="sc-fall"
                  style={{ animationDuration: `${f.dur}s`, animationDelay: `${f.delay}s` }}
                />
              </div>
            </div>
          ))}
      </div>
      <div className="sc-mist" />
      <div className="sc-vignette" />
      {needsPermission && !editing && (
        <button type="button" className="sc-tilt" onClick={askTilt} aria-label="Aktifkan gerak 3D mengikuti kemiringan ponsel">
          Aktifkan gerak 3D
        </button>
      )}
    </div>
  );
}
