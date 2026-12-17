"use client";

import { useState } from "react";

/**
 * Gambar yang kotaknya otomatis mengikuti rasio asli gambar
 * (tanpa terpotong / letterbox). Sebelum termuat memakai rasio cadangan agar tidak melompat.
 */
export function RatioImg({ src, alt, className = "", fallbackRatio = 4 / 5, loading = "lazy" }: { src: string; alt: string; className?: string; fallbackRatio?: number; loading?: "lazy" | "eager" }) {
  const [ratio, setRatio] = useState(fallbackRatio);
  return (
    <div className={`w-full overflow-hidden transition-[aspect-ratio] duration-300 ${className}`} style={{ aspectRatio: ratio }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        loading={loading}
        decoding="async"
        onLoad={(e) => {
          const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
          if (w > 0 && h > 0) setRatio(w / h);
        }}
        className="block h-full w-full object-contain"
      />
    </div>
  );
}
