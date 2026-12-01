"use client";

import { useBgm } from "@/lib/audio";

/** Hook musik latar (mesin audio ada di src/lib/audio.ts). */
export function useMusic() {
  return useBgm();
}

/**
 * Tombol musik melayang.
 *  - menyala  : batang equalizer bergerak
 *  - di-duck  : voice note sedang diputar → ikon mikrofon, musik otomatis lanjut setelah selesai
 *  - mati     : ikon not musik dicoret
 */
export function MusicButton({
  wanted,
  playing,
  ducked,
  onToggle,
  title,
}: {
  wanted: boolean;
  playing: boolean;
  ducked: boolean;
  onToggle: () => void;
  title?: string;
}) {
  const label = ducked ? "Musik dijeda sementara — voice note sedang diputar" : wanted ? "Matikan musik" : "Putar musik";
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={label}
      aria-pressed={wanted}
      title={title ? `${label} · ${title}` : label}
      className="music-btn fixed right-4 z-[80] grid h-12 w-12 place-items-center rounded-full border border-ink/20 bg-paper/95 text-terra shadow-[0_8px_20px_-8px_rgba(30,27,24,0.5)] backdrop-blur transition hover:scale-110 sm:right-6"
    >
      {(playing || ducked) && <span className="a-ripple absolute inset-0 rounded-full border border-terra/50" />}
      {ducked ? (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="9" y="3" width="6" height="11" rx="3" />
          <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
        </svg>
      ) : playing ? (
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
          {!wanted && <path d="M3 3l18 18" opacity="0.7" />}
        </svg>
      )}
    </button>
  );
}
