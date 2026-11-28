"use client";

import { useEffect } from "react";
import type { Settings } from "@/lib/settings";
import {
  forceInitSettings,
  useEventVisibility,
  useGuestRecord,
  useGuestName,
  useSettings,
  useLiveSettings,
} from "@/lib/store";
import type { WishDTO } from "@/lib/types";
import Invitation from "./invitation";

/**
 * Jembatan server → klien.
 *
 * ALUR GAMBAR (perbaikan):
 *  1. SSR page.tsx membaca settings dari Supabase → pass ke App via props
 *  2. App.tsx langsung init store dengan settings SSR (render awal cepat)
 *  3. useLiveSettings() di Shell melakukan re-fetch client-side dari /api/settings
 *     agar gambar yang baru diupload admin langsung terlihat TANPA perlu redeploy
 *  4. Polling setiap 30 detik untuk update otomatis
 */
export default function App({
  settings,
  gid,
  guestName,
  initialWishes,
}: {
  settings: Settings;
  gid: string;
  guestName: string;
  initialWishes: WishDTO[];
}) {
  // Init sinkron dari SSR (agar render pertama tidak kosong)
  forceInitSettings(settings);

  useEffect(() => {
    // Update jika SSR mengirim versi lebih baru
    forceInitSettings(settings);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.updatedAt]);

  return (
    <Shell gid={gid} guestName={guestName} initialWishes={initialWishes} />
  );
}

function Shell({
  gid,
  guestName,
  initialWishes,
}: {
  gid: string;
  guestName: string;
  initialWishes: WishDTO[];
}) {
  // RE-FETCH settings terbaru dari Supabase setiap kali halaman dibuka
  // Ini yang membuat gambar baru langsung muncul tanpa redeploy
  useLiveSettings();

  const cfg = useSettings();
  const guest = useGuestRecord(gid || null, guestName || null);
  const visibility = useEventVisibility(guest);
  const name = useGuestName(guest, guestName);

  return (
    <Invitation
      settings={cfg}
      guest={name}
      guestId={guest?.id ?? null}
      visibility={visibility}
      initialWishes={initialWishes}
    />
  );
}
