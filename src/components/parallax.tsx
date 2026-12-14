"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import {
  PARALLAX_DESKTOP_VIEWPORT,
  PARALLAX_MOBILE_VIEWPORT,
  assetsForSection,
  type ParallaxAsset,
  type ParallaxSectionKey,
  type ParallaxViewportKey,
} from "@/lib/parallax";
import { mediaSrc } from "@/lib/media";

export type StudioViewport = "mobile" | "desktop";
export type StudioZoom = "fit" | "75" | "100";

type MotionState = {
  x: number;
  y: number;
  scroll: number;
  time: number;
};

type MotionOpts = {
  scopeRef: React.RefObject<HTMLElement | null>;
  active?: boolean;
  auto?: boolean;
  enableScroll?: boolean;
  paused?: boolean;
};

type GestureState =
  | null
  | {
      type: "move" | "scale" | "rotate";
      id: string;
      startX: number;
      startY: number;
      base: ParallaxAsset;
    };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function assetWidth(imageUrl: string, viewport: StudioViewport | "public") {
  const src = imageUrl.toLowerCase();
  if (src.includes("ed579f04")) return viewport === "mobile" ? "88%" : "74%";
  if (src.includes("venue")) return viewport === "mobile" ? "84%" : "68%";
  if (src.includes("arch")) return viewport === "mobile" ? "62%" : "52%";
  if (src.includes("couple")) return viewport === "mobile" ? "34%" : "26%";
  if (src.includes("tree")) return viewport === "mobile" ? "38%" : "28%";
  if (src.includes("shrub")) return viewport === "mobile" ? "34%" : "24%";
  if (src.includes("flower")) return viewport === "mobile" ? "24%" : "18%";
  if (src.includes("leaf")) return viewport === "mobile" ? "42%" : "30%";
  return viewport === "mobile" ? "30%" : "22%";
}

function layerTransform(asset: ParallaxAsset, motion: MotionState, index: number) {
  const phase = index * 0.8 + asset.posX * 0.01 + asset.posY * 0.01;
  const ambientX = asset.ambientFloat ? Math.cos(motion.time / 1400 + phase) * 3.5 : 0;
  const ambientY = asset.ambientFloat ? Math.sin(motion.time / 1600 + phase) * 8 : 0;
  const driftX = motion.x * asset.parallaxSpeed * 26;
  const driftY = motion.y * asset.parallaxSpeed * 18 + motion.scroll * asset.parallaxSpeed * 54;
  const depth = asset.parallaxSpeed * 120;
  return `translate3d(-50%, -50%, ${depth.toFixed(1)}px) translate3d(${(ambientX + driftX).toFixed(2)}px, ${(ambientY + driftY).toFixed(2)}px, 0px) scale(${asset.scale}) rotate(${asset.rotate}deg)`;
}

function useSceneMotion({ scopeRef, active = true, auto = false, enableScroll = true, paused = false }: MotionOpts) {
  const [motion, setMotion] = useState<MotionState>({ x: 0, y: 0, scroll: 0, time: 0 });
  const pointer = useRef({ x: 0, y: 0 });
  const gyro = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (!active || paused) return;

    let frame = 0;
    const onPointer = (event: PointerEvent) => {
      const rect = scopeRef.current?.getBoundingClientRect();
      if (!rect) {
        pointer.current = {
          x: (event.clientX / window.innerWidth - 0.5) * 2,
          y: (event.clientY / window.innerHeight - 0.5) * 2,
        };
        return;
      }
      const x = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
      const y = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
      pointer.current = { x: clamp(x, -1, 1), y: clamp(y, -1, 1) };
    };

    const onLeave = () => {
      pointer.current = { x: 0, y: 0 };
    };

    const onGyro = (event: DeviceOrientationEvent) => {
      if (event.gamma == null || event.beta == null) return;
      gyro.current = {
        x: clamp(event.gamma / 35, -0.45, 0.45),
        y: clamp((event.beta - 45) / 90, -0.35, 0.35),
      };
    };

    const update = () => {
      const time = performance.now();
      const scroll = enableScroll ? clamp(window.scrollY / Math.max(window.innerHeight, 1), 0, 1.15) : 0;
      const demoX = auto ? Math.sin(time / 1600) * 0.3 : 0;
      const demoY = auto ? Math.cos(time / 2100) * 0.2 : 0;
      setMotion({
        x: clamp(pointer.current.x + gyro.current.x + demoX, -1, 1),
        y: clamp(pointer.current.y + gyro.current.y + demoY, -1, 1),
        scroll,
        time,
      });
      frame = window.requestAnimationFrame(update);
    };

    frame = window.requestAnimationFrame(update);
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("pointerleave", onLeave);
    window.addEventListener("deviceorientation", onGyro);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("deviceorientation", onGyro);
    };
  }, [active, auto, enableScroll, paused, scopeRef]);

  return motion;
}

function usePublicViewport(): ParallaxViewportKey {
  const [viewport, setViewport] = useState<ParallaxViewportKey>(() => {
    if (typeof window === "undefined") return "mobile";
    return window.innerWidth <= 820 ? "mobile" : "desktop";
  });

  useEffect(() => {
    const update = () => setViewport(window.innerWidth <= 820 ? "mobile" : "desktop");
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  return viewport;
}

function SceneShell({
  children,
  className = "",
  subtle = false,
}: {
  children?: ReactNode;
  className?: string;
  subtle?: boolean;
}) {
  return (
    <div
      className={`absolute inset-0 overflow-hidden ${className}`}
      style={{
        perspective: "1800px",
        transformStyle: "preserve-3d",
        background: subtle
          ? "radial-gradient(circle at 50% 24%, rgba(250,241,223,.9), rgba(250,246,238,.45) 34%, rgba(243,240,231,.18) 68%, transparent 100%), linear-gradient(180deg, rgba(255,252,248,.95), rgba(246,241,233,.78) 58%, rgba(239,237,226,.95))"
          : "radial-gradient(circle at 50% 18%, rgba(251,233,208,.95), rgba(252,249,244,.55) 36%, rgba(244,240,232,.15) 68%, transparent 100%), linear-gradient(180deg, rgba(255,252,248,.98), rgba(249,245,237,.72) 55%, rgba(236,239,227,.92))",
      }}
    >
      <div className="absolute inset-x-0 bottom-0 h-[34%] bg-[radial-gradient(circle_at_50%_0%,rgba(210,198,170,0.3),transparent_62%)]" />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent,rgba(255,255,255,0.24)_48%,rgba(37,30,26,0.04)_100%)]" />
      <div className="absolute inset-0 [transform-style:preserve-3d]">{children}</div>
    </div>
  );
}

function Layer({
  asset,
  motion,
  index,
  viewport,
  hiddenTone = false,
  highlight = false,
  onPointerDown,
  onSelect,
  selected,
  showLabel,
  opening,
  coverMode,
  children,
}: {
  asset: ParallaxAsset;
  motion: MotionState;
  index: number;
  viewport: StudioViewport | "public";
  hiddenTone?: boolean;
  highlight?: boolean;
  onPointerDown?: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onSelect?: () => void;
  selected?: boolean;
  showLabel?: boolean;
  opening?: boolean;
  coverMode?: boolean;
  children?: ReactNode;
}) {
  const src = mediaSrc(asset.imageUrl) || asset.imageUrl;
  const gateLeft = coverMode && asset.assetName.toLowerCase().includes("gate-left");
  const gateRight = coverMode && asset.assetName.toLowerCase().includes("gate-right");
  const width = assetWidth(asset.imageUrl, viewport);
  const maxWidth = viewport === "mobile" ? "21rem" : viewport === "desktop" ? "30rem" : "34rem";

  return (
    <div
      className={`group absolute ${highlight ? "cursor-grab active:cursor-grabbing" : "pointer-events-none"} ${selected ? "z-[250]" : ""}`}
      style={{
        left: `${asset.posX}%`,
        top: `${asset.posY}%`,
        zIndex: asset.zIndex,
        width,
        maxWidth,
        transform: layerTransform(asset, motion, index),
        transformStyle: "preserve-3d",
        willChange: "transform",
        opacity: asset.isVisible ? 1 : hiddenTone ? 0.22 : 0,
        transition: opening ? "transform 1.15s cubic-bezier(.6,0,.2,1), opacity .9s ease" : undefined,
      }}
      onPointerDown={onPointerDown}
      onClick={(event) => {
        event.stopPropagation();
        onSelect?.();
      }}
      data-gate={gateLeft ? "left" : gateRight ? "right" : undefined}
      data-opening={opening ? "true" : undefined}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={asset.assetName}
        draggable={false}
        className={`block w-full select-none ${highlight ? "pointer-events-none" : ""} ${selected ? "drop-shadow-[0_26px_38px_rgba(32,24,20,0.16)]" : "drop-shadow-[0_18px_28px_rgba(32,24,20,0.12)]"}`}
        style={{
          height: "auto",
          filter: asset.isVisible ? undefined : "grayscale(1)",
        }}
      />
      {showLabel && (
        <div className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2 -translate-y-[calc(100%+10px)] rounded-full border border-white/70 bg-[#fffdf8]/90 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-stone-700 shadow-sm opacity-0 transition group-hover:opacity-100 group-data-[selected=true]:opacity-100" data-selected={selected ? "true" : "false"}>
          {asset.assetName}
        </div>
      )}
      {children}
    </div>
  );
}

export function ParallaxCover({
  assets,
  guest,
  title,
  brideNick,
  groomNick,
  weddingDateLabel,
  coverNote,
  heroImage,
  opening,
  onOpen,
}: {
  assets: ParallaxAsset[];
  guest: string;
  title: string;
  brideNick: string;
  groomNick: string;
  weddingDateLabel: string;
  coverNote: string;
  heroImage?: string;
  opening: boolean;
  onOpen: () => void;
}) {
  const coverRef = useRef<HTMLDivElement>(null);
  const publicViewport = usePublicViewport();
  const motion = useSceneMotion({ scopeRef: coverRef, active: true, auto: opening, enableScroll: false });
  const layers = useMemo(() => assetsForSection(assets, "hero", publicViewport), [assets, publicViewport]);

  return (
    <div className={`cover fixed inset-0 z-[100] bg-paper ${opening ? "opening" : ""}`} role="dialog" aria-modal="true" aria-label="Sampul undangan">
      <div ref={coverRef} className="relative h-full w-full overflow-hidden">
        <SceneShell>
          {layers.map((asset, index) => (
            <Layer key={asset.id} asset={asset} motion={motion} index={index} viewport="public" opening={opening} coverMode />
          ))}
        </SceneShell>
        <div className="relative z-10 grid h-full place-items-center overflow-y-auto px-6 py-8">
          <div className="mx-auto flex w-full max-w-md flex-col items-center text-center">
            <p className="font-note text-[11px] uppercase tracking-[0.34em] text-navy/70">The Wedding of</p>

            <h1 className="mt-6 font-hand text-[clamp(3.9rem,18vw,6.6rem)] leading-[0.9] text-ink drop-shadow-[0_1px_0_rgba(255,255,255,0.5)] sm:text-[6.4rem]">
              {brideNick} <span className="a-beat text-terra">&amp;</span> {groomNick}
            </h1>
            <p className="mt-2 font-note text-lg text-navy/90">{weddingDateLabel}</p>
            <div className="mt-5 h-px w-24 bg-gradient-to-r from-transparent via-terra/70 to-transparent" />

            <p className="mt-7 text-sm text-ink/60">Kepada Yth.</p>
            <p className="mt-1 max-w-full break-words font-hand text-[clamp(2.3rem,10vw,4rem)] leading-none text-navy">{guest || "Tamu Undangan"}</p>
            <p className="text-sm text-ink/60">di tempat</p>

            <p className="mt-4 rounded-full border border-terra/30 bg-white/35 px-3.5 py-1.5 font-note text-[10px] uppercase tracking-[0.26em] text-terra backdrop-blur-[2px]">Undangan {title}</p>

            <div className="a-beat mt-7">
              <button type="button" className="btn btn-solid" onClick={onOpen}>
                Buka Undangan
              </button>
            </div>
            {coverNote && <p className="mt-5 max-w-[17rem] text-[11px] leading-5 text-ink/45">{coverNote}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ParallaxHero({
  assets,
  brideNick,
  groomNick,
  weddingDateLabel,
  venue,
  city,
  heroImage,
}: {
  assets: ParallaxAsset[];
  brideNick: string;
  groomNick: string;
  weddingDateLabel: string;
  venue: string;
  city: string;
  heroImage?: string;
}) {
  const heroRef = useRef<HTMLDivElement>(null);
  const publicViewport = usePublicViewport();
  const motion = useSceneMotion({ scopeRef: heroRef, active: true, auto: false, enableScroll: true });
  const layers = useMemo(() => assetsForSection(assets, "hero", publicViewport), [assets, publicViewport]);

  return (
    <section id="beranda" className="relative isolate flex min-h-[100dvh] flex-col items-center justify-end overflow-hidden px-5 pb-16 pt-20 sm:justify-center sm:px-8">
      <div ref={heroRef} className="absolute inset-0">
        <SceneShell>
          {layers.map((asset, index) => (
            <Layer key={asset.id} asset={asset} motion={motion} index={index} viewport="public" />
          ))}
        </SceneShell>
      </div>
      <div className="relative z-10 mx-auto flex w-full max-w-3xl flex-col items-center text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.42em] text-navy/70">The Wedding of</p>
        <h1 className="mt-4 font-hand text-[clamp(3.8rem,16vw,7.8rem)] leading-[0.88] text-ink drop-shadow-[0_1px_0_rgba(255,255,255,0.55)]">
          {brideNick} <span className="text-terra">&amp;</span> {groomNick}
        </h1>
        <p className="mt-4 px-4 py-1.5 text-sm font-semibold tracking-[0.18em] text-navy/85 [text-shadow:0_1px_0_rgba(255,255,255,0.75)]">
          {weddingDateLabel}
        </p>
        <p className="mt-3 max-w-md text-sm leading-6 text-ink/64 sm:text-base">
          {venue} · {city}
        </p>
      </div>
      <a href="#salam" className="absolute bottom-5 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-1 text-ink/55 transition-colors hover:text-terra">
        <span className="font-note text-sm">gulir ke bawah</span>
        <svg viewBox="0 0 20 28" className="h-6 w-5 animate-[bob_2s_ease-in-out_infinite]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
          <rect x="2" y="2" width="16" height="24" rx="8" />
          <path d="M10 8v5" />
        </svg>
      </a>
    </section>
  );
}

export function ParallaxSectionFrame({
  assets,
  section,
  children,
}: {
  assets: ParallaxAsset[];
  section: ParallaxSectionKey;
  children: ReactNode;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const publicViewport = usePublicViewport();
  const motion = useSceneMotion({ scopeRef: frameRef, active: true, auto: false, enableScroll: true });
  const layers = useMemo(() => assetsForSection(assets, section, publicViewport), [assets, section, publicViewport]);

  if (!layers.length) return <>{children}</>;

  return (
    <div ref={frameRef} className="relative isolate overflow-hidden">
      <SceneShell subtle className="opacity-[0.88]">
        {layers.map((asset, index) => (
          <Layer key={asset.id} asset={asset} motion={motion} index={index} viewport="public" />
        ))}
      </SceneShell>
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(253,251,247,0.18),rgba(253,251,247,0.06),rgba(253,251,247,0.16))]" />
      <div className="relative z-10">{children}</div>
    </div>
  );
}

export function ParallaxStudioCanvas({
  assets,
  section,
  selectedId,
  viewport,
  zoom,
  testParallax,
  onSelect,
  onAssetChange,
  onZIndex,
  onDuplicate,
  onDelete,
  onBeginGesture,
}: {
  assets: ParallaxAsset[];
  section: ParallaxSectionKey;
  selectedId: string | null;
  viewport: StudioViewport;
  zoom: StudioZoom;
  testParallax: boolean;
  onSelect: (id: string | null) => void;
  onAssetChange: (id: string, patch: Partial<ParallaxAsset>) => void;
  onZIndex: (id: string, delta: number) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onBeginGesture: () => void;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const shellRef = useRef<HTMLDivElement>(null);
  const [bounds, setBounds] = useState({ width: 0, height: 0 });
  const [gesture, setGesture] = useState<GestureState>(null);
  const layers = useMemo(() => assetsForSection(assets, section, viewport as ParallaxViewportKey), [assets, section, viewport]);
  const selected = layers.find((asset) => asset.id === selectedId) ?? null;
  const viewportSize = viewport === "mobile" ? PARALLAX_MOBILE_VIEWPORT : PARALLAX_DESKTOP_VIEWPORT;

  useEffect(() => {
    const node = shellRef.current;
    if (!node) return;
    const obs = new ResizeObserver(([entry]) => {
      setBounds({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    obs.observe(node);
    return () => obs.disconnect();
  }, []);

  const fitScale = useMemo(() => {
    if (!bounds.width || !bounds.height) return 1;
    return Math.min((bounds.width - 56) / viewportSize.width, (bounds.height - 56) / viewportSize.height, 1);
  }, [bounds.height, bounds.width, viewportSize.height, viewportSize.width]);

  const scale = zoom === "75" ? 0.75 : zoom === "100" ? 1 : fitScale;
  const motion = useSceneMotion({ scopeRef: frameRef, active: true, auto: testParallax, enableScroll: false, paused: !!gesture });

  const applyMove = useCallback(
    (event: PointerEvent, current: GestureState) => {
      if (!frameRef.current || !current) return;
      const rect = frameRef.current.getBoundingClientRect();
      if (current.type === "move") {
        const x = clamp(((event.clientX - rect.left) / rect.width) * 100, 0, 100);
        const y = clamp(((event.clientY - rect.top) / rect.height) * 100, 0, 100);
        onAssetChange(current.id, {
          posX: Math.abs(x - 50) < 1.2 ? 50 : x,
          posY: Math.abs(y - 50) < 1.2 ? 50 : y,
        });
        return;
      }
      if (current.type === "scale") {
        const delta = Math.max(event.clientX - current.startX, event.clientY - current.startY) / 180;
        onAssetChange(current.id, { scale: clamp(current.base.scale + delta, 0.1, 3) });
        return;
      }
      const centerX = rect.left + (rect.width * current.base.posX) / 100;
      const centerY = rect.top + (rect.height * current.base.posY) / 100;
      const startAngle = Math.atan2(current.startY - centerY, current.startX - centerX);
      const nextAngle = Math.atan2(event.clientY - centerY, event.clientX - centerX);
      onAssetChange(current.id, { rotate: clamp(current.base.rotate + ((nextAngle - startAngle) * 180) / Math.PI, -180, 180) });
    },
    [onAssetChange],
  );

  useEffect(() => {
    if (!gesture) return;
    const move = (event: PointerEvent) => applyMove(event, gesture);
    const stop = () => setGesture(null);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop, { once: true });
    window.addEventListener("pointercancel", stop, { once: true });
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
    };
  }, [applyMove, gesture]);

  return (
    <div className="flex h-full flex-col rounded-[1.75rem] border border-stone-200 bg-white shadow-[0_18px_60px_rgba(34,28,22,0.08)]">
      <div className="flex items-center justify-between gap-3 border-b border-stone-200 px-4 py-3 text-xs font-semibold text-stone-500">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          Live canvas · {viewport === "mobile" ? `${PARALLAX_MOBILE_VIEWPORT.width} × ${PARALLAX_MOBILE_VIEWPORT.height}` : `${PARALLAX_DESKTOP_VIEWPORT.width} × ${PARALLAX_DESKTOP_VIEWPORT.height}`}
        </div>
        <div className="font-mono text-[11px] text-stone-400">drag · scale · rotate</div>
      </div>

      <div ref={shellRef} className="bg-dots relative min-h-[32rem] flex-1 overflow-auto rounded-b-[1.75rem] p-5 sm:min-h-[42rem]">
        <div className="grid min-h-full place-items-center">
          <div className="relative rounded-[2rem] border border-stone-300/80 bg-white/70 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.6)] backdrop-blur">
            <div className="absolute inset-4 rounded-[1.4rem] border border-dashed border-stone-300/70" />
            <div className="relative" style={{ width: viewportSize.width * scale, height: viewportSize.height * scale }}>
              <div
                ref={frameRef}
                className="absolute left-0 top-0 overflow-hidden rounded-[2rem] border border-stone-300 bg-[#fffdf8] shadow-[0_28px_70px_rgba(34,28,22,0.16)]"
                style={{ width: viewportSize.width, height: viewportSize.height, transform: `scale(${scale})`, transformOrigin: "top left" }}
                onPointerDown={() => onSelect(null)}
              >
                <SceneShell />
                {(selected?.posX ?? 999) === 50 && <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-terra/60" />}
                {(selected?.posY ?? 999) === 50 && <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-terra/60" />}
                {layers.map((asset, index) => {
                  const chosen = asset.id === selectedId;
                  return (
                    <Layer
                      key={asset.id}
                      asset={asset}
                      motion={motion}
                      index={index}
                      viewport={viewport}
                      hiddenTone
                      highlight
                      selected={chosen}
                      showLabel
                      onSelect={() => onSelect(asset.id)}
                      onPointerDown={(event) => {
                        event.stopPropagation();
                        onSelect(asset.id);
                        onBeginGesture();
                        setGesture({ type: "move", id: asset.id, startX: event.clientX, startY: event.clientY, base: asset });
                      }}
                    >
                      <div className={`pointer-events-none absolute inset-0 rounded-[1.1rem] border transition ${chosen ? "border-terra border-dashed shadow-[0_0_0_1px_rgba(197,81,60,0.22)]" : "border-transparent group-hover:border-stone-400/70 group-hover:border-dashed"}`} />
                      {chosen && (
                        <>
                          <div className="absolute left-1/2 top-0 h-7 w-px -translate-x-1/2 -translate-y-full bg-terra/55" />
                          <button
                            type="button"
                            className="absolute left-1/2 top-0 h-5 w-5 -translate-x-1/2 -translate-y-[145%] rounded-full border border-terra bg-white shadow-sm"
                            onPointerDown={(event) => {
                              event.stopPropagation();
                              onBeginGesture();
                              setGesture({ type: "rotate", id: asset.id, startX: event.clientX, startY: event.clientY, base: asset });
                            }}
                            aria-label="Putar layer"
                          />
                          <button
                            type="button"
                            className="absolute bottom-0 right-0 h-5 w-5 translate-x-1/2 translate-y-1/2 rounded-sm border border-terra bg-white shadow-sm"
                            onPointerDown={(event) => {
                              event.stopPropagation();
                              onBeginGesture();
                              setGesture({ type: "scale", id: asset.id, startX: event.clientX, startY: event.clientY, base: asset });
                            }}
                            aria-label="Skalakan layer"
                          />
                          <div className="absolute left-1/2 top-0 z-20 -translate-x-1/2 -translate-y-[calc(100%+16px)] rounded-full border border-stone-200 bg-white px-2 py-1 shadow-lg">
                            <div className="flex items-center gap-1 text-[11px] font-semibold text-stone-700">
                              <button type="button" className="rounded-full px-2 py-1 hover:bg-stone-100" onClick={(event) => { event.stopPropagation(); onZIndex(asset.id, 1); }}>
                                +1
                              </button>
                              <button type="button" className="rounded-full px-2 py-1 hover:bg-stone-100" onClick={(event) => { event.stopPropagation(); onZIndex(asset.id, -1); }}>
                                -1
                              </button>
                              <button type="button" className="rounded-full px-2 py-1 hover:bg-stone-100" onClick={(event) => { event.stopPropagation(); onDuplicate(asset.id); }}>
                                Dupe
                              </button>
                              <button type="button" className="rounded-full px-2 py-1 text-red-600 hover:bg-red-50" onClick={(event) => { event.stopPropagation(); onDelete(asset.id); }}>
                                Hapus
                              </button>
                            </div>
                          </div>
                        </>
                      )}
                    </Layer>
                  );
                })}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-[linear-gradient(180deg,transparent,rgba(255,255,255,0.18),rgba(37,30,26,0.05))]" />
                <div className="absolute inset-x-0 bottom-0 h-10 bg-[linear-gradient(180deg,rgba(214,196,170,0),rgba(214,196,170,0.16))]" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
