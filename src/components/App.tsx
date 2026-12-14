"use client";

import { useEffect, useState } from "react";
import type { Settings } from "@/lib/settings";
import type { Guest } from "@/lib/guest";
import type { ParallaxAsset } from "@/lib/parallax";
import { getApi } from "@/lib/api";
import {
  forceInitSettings,
  getUrlParams,
  isPreview,
  useEventVisibility,
  useGuestName,
  useLiveSettings,
  useSettings,
} from "@/lib/store";
import type { WishDTO } from "@/lib/types";
import { Heart } from "./decor";
import { ThemeApplier } from "./theme";
import Invitation from "./invite-page";

/**
 * Jembatan data → undangan.
 * page.tsx (server) mengirim `settings`, `guest` (hasil tarikan database), `guestName`, `initialWishes`.
 */
export default function App({
  settings,
  guest,
  guestName,
  initialWishes,
  initialParallaxAssets,
}: {
  settings?: Settings;
  guest?: Guest | null;
  guestName?: string;
  initialWishes?: WishDTO[];
  initialParallaxAssets?: ParallaxAsset[];
}) {
  // init sinkron sekali (render awal tidak kosong)
  useState(() => {
    if (settings) forceInitSettings(settings);
    return true;
  });

  const params = getUrlParams();
  const pick = (...keys: string[]) => {
    for (const k of keys) {
      const v = params.get(k);
      if (v && v.trim()) return v.trim().slice(0, 80);
    }
    return "";
  };

  return (
    <Shell
      hasInitial={!!settings}
      guest={guest ?? null}
      guestName={guestName ?? pick("to", "kepada", "guest")}
      initialWishes={initialWishes ?? []}
      initialParallaxAssets={initialParallaxAssets ?? []}
    />
  );
}

function Shell({
  hasInitial,
  guest,
  guestName,
  initialWishes,
  initialParallaxAssets,
}: {
  hasInitial: boolean;
  guest: Guest | null;
  guestName: string;
  initialWishes: WishDTO[];
  initialParallaxAssets: ParallaxAsset[];
}) {
  const loaded = useLiveSettings(hasInitial);
  const cfg = useSettings();
  const [wishes, setWishes] = useState<WishDTO[]>(initialWishes);
  const [parallaxAssets, setParallaxAssets] = useState<ParallaxAsset[]>(initialParallaxAssets);
  const visibility = useEventVisibility(guest);
  const name = useGuestName(guest, guestName);

  useEffect(() => {
    if (hasInitial || isPreview()) return;
    let alive = true;
    getApi()
      .getWishes()
      .then((w) => alive && setWishes(w))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [hasInitial]);

  useEffect(() => {
    if (isPreview()) return;
    let alive = true;
    const api = getApi();
    const refresh = async () => {
      try {
        const next = await api.getParallaxAssets();
        if (alive) setParallaxAssets(next.length ? next : initialParallaxAssets);
      } catch {
        /* abaikan — pakai layout yang ada */
      }
    };
    void refresh();
    const id = window.setInterval(() => void refresh(), 30_000);
    return () => {
      alive = false;
      window.clearInterval(id);
    };
  }, []);

  if (!loaded) {
    return (
      <div className="grid min-h-[100svh] place-items-center bg-paper">
        <ThemeApplier />
        <div className="text-center text-terra">
          <Heart className="a-beat mx-auto h-9 w-9" />
          <p className="mt-3 font-note text-sm text-ink/55">Menyiapkan undangan…</p>
        </div>
      </div>
    );
  }

  return (
    <Invitation
      settings={cfg}
      guest={name}
      guestId={guest?.id ?? null}
      visibility={visibility}
      initialWishes={wishes}
      parallaxAssets={parallaxAssets}
    />
  );
}
