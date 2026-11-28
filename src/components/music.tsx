"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/* Musik latar sederhana yang dibuat langsung di browser (WebAudio):
   arpeggio lembut dengan progresi Cmaj7 – Am7 – Fmaj7 – G. */

const CHORDS = [
  [261.63, 329.63, 392.0, 493.88],
  [220.0, 261.63, 329.63, 392.0],
  [174.61, 220.0, 261.63, 329.63],
  [196.0, 246.94, 293.66, 392.0],
];
const PATTERN = [0, 1, 2, 3, 2, 1, 2, 3];
const STEP = 0.46;

export function useMusic() {
  const ctxRef = useRef<AudioContext | null>(null);
  const masterRef = useRef<GainNode | null>(null);
  const timerRef = useRef<number | null>(null);
  const nextRef = useRef(0);
  const stepRef = useRef(0);
  const [playing, setPlaying] = useState(false);

  const note = useCallback((freq: number, t: number, dur: number, vol: number) => {
    const ctx = ctxRef.current;
    const master = masterRef.current;
    if (!ctx || !master) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }, []);

  const schedule = useCallback(() => {
    const ctx = ctxRef.current;
    if (!ctx) return;
    while (nextRef.current < ctx.currentTime + 0.5) {
      const s = stepRef.current;
      const chord = CHORDS[Math.floor(s / 8) % CHORDS.length];
      const i = s % 8;
      if (i === 0) note(chord[0] / 2, nextRef.current, 3.2, 0.1);
      note(chord[PATTERN[i]] * (i === 3 || i === 7 ? 2 : 1), nextRef.current, 1.1, i % 2 === 0 ? 0.07 : 0.05);
      nextRef.current += STEP;
      stepRef.current += 1;
    }
  }, [note]);

  const start = useCallback(async () => {
    try {
      if (!ctxRef.current) {
        const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new Ctor();
        const master = ctx.createGain();
        master.gain.value = 0;
        master.connect(ctx.destination);
        ctxRef.current = ctx;
        masterRef.current = master;
      }
      const ctx = ctxRef.current;
      const master = masterRef.current;
      if (!ctx || !master) return;
      if (ctx.state === "suspended") await ctx.resume();
      nextRef.current = ctx.currentTime + 0.1;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
      master.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 1.5);
      if (timerRef.current) window.clearInterval(timerRef.current);
      schedule();
      timerRef.current = window.setInterval(schedule, 200);
      setPlaying(true);
    } catch {
      setPlaying(false);
    }
  }, [schedule]);

  const stop = useCallback(() => {
    const ctx = ctxRef.current;
    const master = masterRef.current;
    if (ctx && master) {
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
      master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.6);
    }
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setPlaying(false);
  }, []);

  useEffect(
    () => () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      ctxRef.current?.close().catch(() => {});
    },
    [],
  );

  return { playing, start, stop, toggle: () => (playing ? stop() : start()) };
}

export function MusicButton({ playing, onToggle }: { playing: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={playing ? "Matikan musik" : "Putar musik"}
      className="fixed bottom-4 right-4 z-[80] grid h-12 w-12 place-items-center rounded-full border border-ink/20 bg-paper/95 text-terra shadow-[0_8px_20px_-8px_rgba(30,27,24,0.5)] transition hover:scale-110 sm:bottom-6 sm:right-6"
    >
      {playing && <span className="a-ripple absolute inset-0 rounded-full border border-terra/50" />}
      {playing ? (
        <span className="eq" aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
      ) : (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M9 18V6l10-2v12" />
          <circle cx="6.5" cy="18" r="2.5" />
          <circle cx="16.5" cy="16" r="2.5" />
          <path d="M3 3l18 18" opacity="0.7" />
        </svg>
      )}
    </button>
  );
}
