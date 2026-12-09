"use client";

import { useEffect, useState } from "react";
import type { Settings } from "@/lib/settings";
import { getApi } from "@/lib/api";
import {
  forceInitSettings,
  getUrlParams,
  isPreview,
  useEventVisibility,
  useGuestName,
  useGuestRecord,
  useLiveSettings,
  useSettings,
} from "@/lib/store";
import type { WishDTO } from "@/lib/types";
import { Heart } from "./decor";
import { ThemeApplier } from "./theme";
import Invitation from "./invitation";

/**
 * Jembatan data → undangan. Dua cara pakai:
 *  • Next.js : page.tsx (server) mengirim `settings`, `gid`, `guestName`, `initialWishes` sebagai props.
 *  • Vite/SPA: tanpa props — settings, ucapan, dan parameter tamu dimuat di sini lewat getApi().
 */
export default function App({
  settings,
  gid,
  guestName,
  initialWishes,
}: {
  settings?: Settings;
  gid?: string;
  guestName?: string;
  initialWishes?: WishDTO[];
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
      gid={gid ?? pick("gid")}
      guestName={guestName ?? pick("to", "kepada", "guest")}
      initialWishes={initialWishes ?? []}
    />
  );
}

function Shell({ hasInitial, gid, guestName, initialWishes }: { hasInitial: boolean; gid: string; guestName: string; initialWishes: WishDTO[] }) {
  const loaded = useLiveSettings(hasInitial);
  const cfg = useSettings();
  const [wishes, setWishes] = useState<WishDTO[]>(initialWishes);
  const guest = useGuestRecord(gid || null, guestName || null);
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

  return <Invitation settings={cfg} guest={name} guestId={guest?.id ?? null} visibility={visibility} initialWishes={wishes} />;
}
