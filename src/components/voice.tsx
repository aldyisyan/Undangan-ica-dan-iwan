"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { getBus, useBgm } from "@/lib/audio";
import { mediaSrc } from "@/lib/media";
import type { Settings } from "@/lib/settings";
import { Flora, Heart, Sprig, Twinkles } from "./decor";
import { Section } from "./motion";
import { SectionTitle } from "./ui";

const fmt = (t: number) => {
  if (!Number.isFinite(t) || t < 0) return "0:00";
  return `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
};

/**
 * Pemutar voice note.
 * Saat diputar → musik latar berhenti otomatis. Saat selesai/dijeda → musik latar lanjut lagi.
 * (Koordinasinya ada di src/lib/audio.ts → getBus().setVoice)
 */
export function VoicePlayer({ src }: { src: string }) {
  const ref = useRef<HTMLAudioElement>(null);
  const bgm = useBgm();
  const [playing, setPlaying] = useState(false);
  const [cur, setCur] = useState(0);
  const [dur, setDur] = useState(0);
  const [failed, setFailed] = useState(false);

  const bars = useMemo(
    () => Array.from({ length: 36 }, (_, i) => 22 + Math.round(Math.abs(Math.sin(i * 1.7) * 0.6 + Math.sin(i * 0.53) * 0.4) * 78)),
    [],
  );

  const mark = (p: boolean) => {
    setPlaying(p);
    getBus().setVoice(p);
  };

  // lepas "duck" bila komponen hilang / sumber diganti
  useEffect(() => () => getBus().setVoice(false), []);
  useEffect(() => {
    setFailed(false);
    setCur(0);
    setDur(0);
    mark(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src]);

  const toggle = async () => {
    const a = ref.current;
    if (!a) return;
    if (a.paused) {
      try {
        await a.play();
      } catch {
        setFailed(true);
        mark(false);
      }
    } else {
      a.pause();
    }
  };

  const seek = (v: number) => {
    const a = ref.current;
    if (a && Number.isFinite(a.duration)) a.currentTime = (v / 1000) * a.duration;
  };

  const progress = dur > 0 ? cur / dur : 0;

  return (
    <div className="card-paper relative px-5 pb-6 pt-8 sm:px-8">
      <span className="washi -top-3 left-1/2 -ml-10 rotate-1" />
      <audio
        ref={ref}
        src={src}
        preload="metadata"
        onPlay={() => mark(true)}
        onPause={() => mark(false)}
        onEnded={() => {
          mark(false);
          setCur(0);
        }}
        onError={() => {
          setFailed(true);
          mark(false);
        }}
        onTimeUpdate={(e) => setCur(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDur(e.currentTarget.duration)}
      />

      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? "Jeda voice note" : "Putar voice note"}
          className="relative grid h-14 w-14 flex-none place-items-center rounded-full bg-terra text-paper shadow-[0_10px_18px_-10px_rgba(181,83,60,0.9)] transition hover:scale-105 active:scale-95"
        >
          {playing && <span className="a-ripple absolute inset-0 rounded-full border border-terra/60" />}
          {playing ? (
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden="true">
              <rect x="6" y="5" width="4" height="14" rx="1.2" />
              <rect x="14" y="5" width="4" height="14" rx="1.2" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" className="ml-0.5 h-6 w-6" fill="currentColor" aria-hidden="true">
              <path d="M8 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72l-11-6.8A1 1 0 0 0 8 5.2z" />
            </svg>
          )}
        </button>

        <div className="min-w-0 flex-1">
          <div className="relative h-10">
            <div className="absolute inset-0 flex items-center gap-[3px]" aria-hidden="true">
              {bars.map((h, i) => (
                <span
                  key={i}
                  className={`flex-1 rounded-full transition-colors duration-200 ${i / bars.length < progress ? "bg-terra" : "bg-ink/20"}`}
                  style={{ height: `${h}%`, opacity: playing && i / bars.length < progress ? 1 : undefined }}
                />
              ))}
            </div>
            <input
              type="range"
              min={0}
              max={1000}
              value={Math.round(progress * 1000)}
              onChange={(e) => seek(Number(e.target.value))}
              aria-label="Posisi voice note"
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          </div>
          <div className="mt-1 flex justify-between font-note text-sm tabular text-ink/55">
            <span>{fmt(cur)}</span>
            <span>{fmt(dur)}</span>
          </div>
        </div>
      </div>

      <p className="mt-4 min-h-5 text-center text-xs text-ink/55" aria-live="polite">
        {failed
          ? "Voice note tidak dapat dimuat. Coba muat ulang halaman."
          : playing && bgm.wanted
            ? "♪ Musik latar berhenti sementara — akan lanjut otomatis setelah pesan selesai"
            : "Ketuk tombol putar untuk mendengarkan pesan dari kami"}
      </p>
      <Heart className="a-beat absolute -right-3 -top-3 h-7 w-7 text-terra" />
    </div>
  );
}

export function VoiceSection({ s }: { s: Settings }) {
  return (
    <Section id="voice" className="px-6 py-20 sm:py-28">
      <Flora pos="tl" size="clamp(100px, 22vw, 210px)" delay={0.2} opacity={0.9} />
      <Flora pos="br" size="clamp(100px, 22vw, 210px)" delay={0.5} opacity={0.9} />
      <Twinkles spots={[[10, 18, 12], [90, 30, 14], [14, 80, 10], [86, 74, 12]]} />
      <div className="relative z-10 mx-auto max-w-xl">
        <SectionTitle kicker="Voice Note" title={s.voiceNoteTitle} aside={s.voiceNoteHint} />
        <VoicePlayer src={mediaSrc(s.voiceNoteSrc)} />
        <div className="mt-6 flex justify-center">
          <Sprig className="a-sway h-10 w-5 text-sage" />
        </div>
      </div>
    </Section>
  );
}
