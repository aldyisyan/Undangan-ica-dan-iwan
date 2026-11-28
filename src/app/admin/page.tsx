"use client";

import { useCallback, useEffect, useState } from "react";
import { initSettings, useSettings } from "@/lib/store";
import type { WishDTO } from "@/lib/types";
import AdminShell, { AdminLogin, useAdminHeaders, type TabId } from "@/components/admin/AdminShell";
import { TabDress, TabGifts, TabSections, TabSettings, TabStats } from "@/components/admin/tabs-a";
import { TabCloud, TabDanger, TabGuests, TabWishes } from "@/components/admin/tabs-b";
import { Pill } from "@/components/admin/ui";

const STATUS_LABEL: Record<string, { tone: "ok" | "warn" | "info" | "muted" | "bad"; label: string }> = {
  offline: { tone: "muted", label: "Cloud nonaktif" },
  pending: { tone: "info", label: "Perubahan disimpan…" },
  syncing: { tone: "info", label: "Sync berjalan…" },
  synced: { tone: "ok", label: "Tersinkron" },
  error: { tone: "bad", label: "Sync gagal" },
};

export default function AdminPage() {
  const [authed, setAuthed] = useState(false);
  const [tab, setTab] = useState<TabId>("stats");
  const [wishes, setWishes] = useState<WishDTO[]>([]);
  const [syncStatus, setSyncStatus] = useState("offline");
  const { pin, savePin, headers } = useAdminHeaders();
  const cfg = useSettings();

  const loadWishes = useCallback(async () => {
    try {
      const res = await fetch("/api/wishes", { cache: "no-store" });
      const data = (await res.json()) as { wishes?: WishDTO[] };
      if (data.wishes) setWishes(data.wishes);
    } catch {
      /* ignore */
    }
  }, []);

  /* muat config + wishes setelah PIN benar */
  useEffect(() => {
    if (!authed) return;
    void (async () => {
      try {
        const res = await fetch("/api/settings", { cache: "no-store" });
        const data = (await res.json()) as { settings?: Parameters<typeof initSettings>[0] };
        if (data.settings) initSettings(data.settings);
      } catch {
        /* ignore */
      }
      await loadWishes();
    })();
  }, [authed, loadWishes]);

  /* status cloud */
  useEffect(() => {
    if (!authed) return;
    let alive = true;
    const check = async () => {
      try {
        const res = await fetch("/api/cloud", { headers: headers() });
        const data = (await res.json()) as { configured?: boolean };
        if (alive) setSyncStatus(data.configured ? "synced" : "offline");
      } catch {
        if (alive) setSyncStatus("offline");
      }
    };
    void check();
    const id = window.setInterval(check, 30000);
    return () => {
      alive = false;
      window.clearInterval(id);
    };
  }, [authed, headers]);

  /* cek sesi PIN yang tersimpan */
  useEffect(() => {
    const saved = typeof sessionStorage !== "undefined" ? sessionStorage.getItem("ica-iwan-admin-pin") : null;
    if (!saved) return;
    void (async () => {
      try {
        const res = await fetch("/api/admin/stats", { headers: { "x-admin-pin": saved } });
        if (res.ok) setAuthed(true);
      } catch {
        /* biarkan login */
      }
    })();
  }, []);

  if (!authed) {
    return <AdminLogin pin={pin} onSave={(p) => { savePin(p); setAuthed(true); }} />;
  }

  const status = STATUS_LABEL[syncStatus] ?? STATUS_LABEL.offline;

  return (
    <AdminShell tab={tab} setTab={setTab} status={status} onLogout={() => {
      sessionStorage.removeItem("ica-iwan-admin-pin");
      savePin("");
      setAuthed(false);
    }}>
      {tab === "stats" && <TabStats onNavigate={(t) => setTab(t as TabId)} />}
      {tab === "settings" && <TabSettings />}
      {tab === "sections" && <TabSections />}
      {tab === "dress" && <TabDress />}
      {tab === "gifts" && <TabGifts />}
      {tab === "guests" && <TabGuests wishes={wishes} />}
      {tab === "wishes" && <TabWishes wishes={wishes} onChanged={loadWishes} />}
      {tab === "cloud" && <TabCloud onChanged={loadWishes} />}
      {tab === "danger" && <TabDanger onChanged={() => { void loadWishes(); }} />}
      {cfg.updatedAt > 0 && (
        <p className="mt-10 text-center text-[11px] uppercase tracking-widest text-ink/30">
          Konfigurasi terakhir: {new Date(cfg.updatedAt).toLocaleString("id-ID")}
        </p>
      )}
      <div className="fixed bottom-4 left-4 z-50 hidden lg:block">
        <Pill tone="muted">v3 · Next.js + PostgreSQL + Supabase</Pill>
      </div>
    </AdminShell>
  );
}
