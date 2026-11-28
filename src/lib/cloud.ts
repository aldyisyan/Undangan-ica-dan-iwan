/**
 * Sinkronisasi Supabase — sisi SERVER.
 *
 * Dua mode:
 *  1. Supabase Storage  → file JSON publik (settings/guests/wishes) di bucket.
 *     Dipakai bila ada `SUPABASE_URL` + `SUPABASE_ANON_KEY`, atau diisi admin.
 *  2. Supabase Postgres → via PostgREST kalau storage gagal / tidak dipakai.
 *
 * PostgreSQL lokal (Drizzle) tetap jadi sumber kebenaran utama; Supabase berperan
 * sebagai mirror cloud agar Vercel & Supabase selalu menyala di data yang sama.
 */
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { guests, settings, wishes } from "@/db/schema";
import { DEFAULT_SETTINGS, mergeSettings, type Settings } from "@/lib/settings";
import type { Guest } from "@/lib/guest";

export interface CloudConfig {
  url: string;
  bucket: string;
  anonKey: string;
}

export interface CloudSnapshot {
  settings: Settings;
  guests: Guest[];
  wishes: CloudWish[];
  exportedAt: string;
}

export interface CloudWish {
  id?: number;
  clientRef?: string | null;
  name: string;
  attendance: string;
  guests: number;
  message: string;
  createdAt: string;
}

/** Ambil konfigurasi cloud: prioritas settings.json → environment variable. */
export async function getCloudConfig(): Promise<CloudConfig | null> {
  let fromDb: Partial<Settings> = {};
  try {
    const row = await db.select().from(settings).where(eq(settings.id, 1)).limit(1);
    if (row[0]) fromDb = (row[0].data ?? {}) as Partial<Settings>;
  } catch {
    fromDb = {};
  }
  const url = (fromDb.supabaseUrl || process.env.SUPABASE_URL || "").trim();
  const anonKey = (fromDb.supabaseAnonKey || process.env.SUPABASE_ANON_KEY || "").trim();
  const bucket = (fromDb.supabaseBucket || process.env.SUPABASE_BUCKET || "invite").trim() || "invite";
  if (!url || !anonKey) return null;
  return { url: url.replace(/\/$/, ""), bucket, anonKey };
}

export function isCloudConfigured(cfg: CloudConfig | null): cfg is CloudConfig {
  return !!cfg && /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(cfg.url);
}

async function storagePut(cfg: CloudConfig, path: string, body: unknown): Promise<boolean> {
  try {
    const res = await fetch(`${cfg.url}/storage/v1/object/${cfg.bucket}/${path}`, {
      method: "POST",
      headers: {
        apikey: cfg.anonKey,
        authorization: `Bearer ${cfg.anonKey}`,
        "content-type": "application/json; charset=utf-8",
        "x-upsert": "true",
        "cache-control": "public, max-age=0, must-revalidate",
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function storageGet<T>(cfg: CloudConfig, path: string): Promise<T | null> {
  try {
    const res = await fetch(`${cfg.url}/storage/v1/object/public/${cfg.bucket}/${path}?t=${Date.now()}`, {
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

/** Baca seluruh data lokal menjadi snapshot cloud. */
export async function buildSnapshot(): Promise<CloudSnapshot> {
  const [sRow, gRows, wRows] = await Promise.all([
    db.select().from(settings).where(eq(settings.id, 1)).limit(1),
    db.select().from(guests).orderBy(guests.createdAt),
    db.select().from(wishes).orderBy(desc(wishes.createdAt)).limit(500),
  ]);
  return {
    settings: mergeSettings((sRow[0]?.data ?? null) as Partial<Settings> | null),
    guests: gRows.map((g) => ({
      id: g.id,
      name: g.name,
      phone: g.phone,
      showAkad: g.showAkad === 1,
      showResepsi: g.showResepsi === 1,
      sentAt: g.sentAt?.toISOString() ?? null,
      createdAt: g.createdAt.toISOString(),
    })),
    wishes: wRows.map((w) => ({
      id: w.id,
      clientRef: w.clientRef,
      name: w.name,
      attendance: w.attendance,
      guests: w.guests,
      message: w.message,
      createdAt: w.createdAt.toISOString(),
    })),
    exportedAt: new Date().toISOString(),
  };
}

/** Tulis ulang metadata sync ke settings. */
export async function patchSettingsMeta(meta: Partial<Pick<Settings, "lastSync" | "lastPull">>) {
  const row = await db.select().from(settings).where(eq(settings.id, 1)).limit(1);
  const current = mergeSettings((row[0]?.data ?? null) as Partial<Settings> | null);
  const next = { ...current, ...meta };
  await db
    .insert(settings)
    .values({ id: 1, data: next as unknown as Settings, updatedAt: new Date() })
    .onConflictDoUpdate({ target: settings.id, set: { data: next as unknown as Settings, updatedAt: new Date() } });
}

/* ─────────────────────────── PUSH ─────────────────────────── */

export type PushResult = { ok: boolean; hint?: string; via: "storage" | "postgres" | "none" };

/** Push seluruh data ke Supabase. */
export async function pushToCloud(): Promise<PushResult> {
  const cfg = await getCloudConfig();
  if (!isCloudConfigured(cfg)) return { ok: false, hint: "Supabase belum dikonfigurasi.", via: "none" };
  const snap = await buildSnapshot();

  // 1. Coba Supabase Storage (format sama dengan repo GitHub)
  const files: [string, unknown][] = [
    ["site/settings.json", snap.settings],
    ["site/guests.json", snap.guests],
    ["site/wishes.json", snap.wishes],
    ["site/cloud.json", { url: cfg.url, bucket: cfg.bucket, anonKey: cfg.anonKey, exportedAt: snap.exportedAt }],
    ["site/snapshot.json", snap],
  ];
  let allOk = true;
  for (const [path, body] of files) {
    const ok = await storagePut(cfg, path, body);
    if (!ok) allOk = false;
  }

  if (allOk) {
    await patchSettingsMeta({ lastSync: new Date().toISOString() });
    return { ok: true, via: "storage" };
  }

  // 2. Fallback: tulis via PostgREST (bila storage policy belum di-set)
  try {
    const rows = snap.wishes.map((w) => ({
      client_ref: w.clientRef,
      name: w.name,
      attendance: w.attendance,
      guests: w.guests,
      message: w.message,
      created_at: w.createdAt,
    }));
    const res = await fetch(`${cfg.url}/rest/v1/wishes`, {
      method: "POST",
      headers: {
        apikey: cfg.anonKey,
        authorization: `Bearer ${cfg.anonKey}`,
        "content-type": "application/json",
        prefer: "resolution=merge-duplicates",
      },
      body: JSON.stringify(rows),
      cache: "no-store",
    });
    if (res.ok) {
      await patchSettingsMeta({ lastSync: new Date().toISOString() });
      return { ok: true, via: "postgres" };
    }
  } catch {
    /* jatuh ke bawah */
  }
  return { ok: false, hint: "Upload gagal. Cek policy RLS bucket (lihat DEPLOY-GUIDE.md).", via: "none" };
}

/* ─────────────────────────── PULL ─────────────────────────── */

export type PullResult = { ok: boolean; hint?: string; imported: number };

/** Tarik data dari Supabase dan timpa DB lokal. */
export async function pullFromCloud(): Promise<PullResult> {
  const cfg = await getCloudConfig();
  if (!isCloudConfigured(cfg)) return { ok: false, hint: "Supabase belum dikonfigurasi.", imported: 0 };

  const snap = await storageGet<CloudSnapshot>(cfg, "site/snapshot.json");
  if (!snap) return { ok: false, hint: "snapshot.json tidak ditemukan di bucket.", imported: 0 };

  const remoteSettings = mergeSettings((snap.settings ?? null) as Partial<Settings> | null);
  const localRow = await db.select().from(settings).where(eq(settings.id, 1)).limit(1);
  const localVersion = Number(((localRow[0]?.data ?? {}) as Partial<Settings>).updatedAt ?? 0);

  // settings: jangan timpa config yang lebih baru (sama dgn repo: updatedAt guard)
  if (Number(remoteSettings.updatedAt ?? 0) >= localVersion) {
    const next: Settings = { ...remoteSettings, lastPull: new Date().toISOString() };
    await db
      .insert(settings)
      .values({ id: 1, data: next as unknown as Settings, updatedAt: new Date() })
      .onConflictDoUpdate({ target: settings.id, set: { data: next as unknown as Settings, updatedAt: new Date() } });
  }

  let imported = 0;
  if (Array.isArray(snap.guests)) {
    for (const g of snap.guests) {
      if (!g?.id || !g.name) continue;
      await db
        .insert(guests)
        .values({
          id: g.id,
          name: g.name,
          phone: g.phone ?? "",
          showAkad: g.showAkad === false ? 0 : 1,
          showResepsi: g.showResepsi === false ? 0 : 1,
          sentAt: g.sentAt ? new Date(g.sentAt) : null,
        })
        .onConflictDoUpdate({
          target: guests.id,
          set: {
            name: g.name,
            phone: g.phone ?? "",
            showAkad: g.showAkad === false ? 0 : 1,
            showResepsi: g.showResepsi === false ? 0 : 1,
          },
        });
      imported++;
    }
  }

  if (Array.isArray(snap.wishes)) {
    for (const w of snap.wishes) {
      if (!w?.name) continue;
      const ts = w.createdAt ? new Date(w.createdAt) : new Date();
      if (w.clientRef) {
        const existing = await db.select().from(wishes).where(eq(wishes.clientRef, w.clientRef)).limit(1);
        if (existing.length) continue;
      }
      await db.insert(wishes).values({
        clientRef: w.clientRef ?? null,
        name: w.name,
        attendance: w.attendance ?? "hadir",
        guests: Number(w.guests ?? 1),
        message: w.message ?? "",
        createdAt: Number.isNaN(ts.getTime()) ? new Date() : ts,
      });
      imported++;
    }
  }

  await patchSettingsMeta({ lastPull: new Date().toISOString() });
  return { ok: true, imported };
}

/* ─────────────────────────── TEST ─────────────────────────── */

export type TestResult = { ok: boolean; hint?: string; status?: number };

/** Uji koneksi: tulis ping.txt lalu baca kembali (sesuai repo). */
export async function testCloud(): Promise<TestResult> {
  const cfg = await getCloudConfig();
  if (!isCloudConfigured(cfg)) {
    return { ok: false, hint: "Isi Supabase URL & Anon Key dulu (atau set env SUPABASE_URL/SUPABASE_ANON_KEY)." };
  }
  if (!cfg.anonKey.startsWith("eyJ") && !cfg.anonKey.startsWith("sb_publishable")) {
    return { ok: false, hint: "Gunakan anon/publishable key (diawali eyJ atau sb_publishable)." };
  }
  try {
    const put = await fetch(`${cfg.url}/storage/v1/object/${cfg.bucket}/site/ping.txt`, {
      method: "POST",
      headers: {
        apikey: cfg.anonKey,
        authorization: `Bearer ${cfg.anonKey}`,
        "content-type": "text/plain",
        "x-upsert": "true",
      },
      body: "ping",
      cache: "no-store",
    });
    if (!put.ok) {
      const txt = await put.text().catch(() => "");
      return {
        ok: false,
        status: put.status,
        hint: put.status === 403 || put.status === 401 ? "Ditolak (403) — jalankan 4 policy RLS di DEPLOY-GUIDE.md." : `Storage menolak: ${txt.slice(0, 120)}`,
      };
    }
    const get = await fetch(`${cfg.url}/storage/v1/object/public/${cfg.bucket}/site/ping.txt?t=${Date.now()}`, {
      cache: "no-store",
    });
    if (!get.ok) return { ok: false, status: get.status, hint: "Bucket tidak publik — aktifkan Public bucket." };
    return { ok: true, hint: "✓ Koneksi berhasil! Bucket dapat diakses." };
  } catch (e) {
    return { ok: false, hint: e instanceof Error ? e.message : "Koneksi gagal." };
  }
}

export const FALLBACK_SETTINGS = DEFAULT_SETTINGS;
