"use client";

import { useEffect } from "react";
import type { Settings } from "@/lib/settings";
import { initSettings, useEventVisibility, useGuestRecord, useGuestName, useSettings } from "@/lib/store";
import type { WishDTO } from "@/lib/types";
import Invitation from "./invitation";

/**
 * Jembatan server → klien:
 *  - settings dari DB (Postgres) diinisialisasi ke store SEBELUM render
 *    supaya HTML server sudah utuh (SEO + tidak ada kedip kosong),
 *  - catatan tamu (?gid= / ?to=) ditarik dari /api/guest,
 *  - visibilitas akad/resepsi dihitung per tamu.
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
  // inisialisasi sinkron saat render (server & klien sama) → tidak ada hydration mismatch
  initSettings(settings);

  useEffect(() => {
    initSettings(settings);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.updatedAt]);

  return <Shell gid={gid} guestName={guestName} initialWishes={initialWishes} />;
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
