/**
 * Sinkronisasi Supabase — sisi SERVER.
 *
 * Dua mode:
 *  1. Supabase Storage  → file JSON publik (settings/guests/wishes) di bucket.
 *  2. Supabase Postgres → via PostgREST bila storage tidak tersedia / policy belum siap.
 *
 * PostgreSQL lokal (Drizzle) tetap sumber kebenaran utama.
 *
 * PERBAIKAN v4:
 * - bisa menerima override config (url/bucket/anonKey) langsung dari form admin,
 *   jadi tombol "Uji Koneksi" tidak perlu menunggu config tersimpan ke DB dulu.
 * - diagnostik DATABASE_URL dibuat eksplisit agar di Vercel terlihat jelas bila DB belum di-set.
 */
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { guests, settings, wishes } from "@/db/schema";
import { DEFAULT_SETTINGS, mergeSettings, type Settings } from "@/lib/settings";
import type { Guest } from "@/lib/guest";

export interface CloudConfig {
  url: string;
  bucket: string;
  anonKey: string;
}

export interface CloudInput {
  url?: string;
  bucket?: string;
  anonKey?: string;
}

export interface DbStatus {
  ok: boolean;
  hint?: string;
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

function clean(v?: string | null) {
  return (v ?? "").trim();
}

/** Diagnostik database untuk admin / healthcheck. */
export async function getDbStatus(): Promise<DbStatus> {
  if (!process.env.DATABASE_URL) {
    return {
      ok: false,
      hint:
        "DATABASE_URL belum di-set di Vercel. Tanpa database, settings/tamu/ucapan tidak bisa disimpan atau disinkronkan.",
    };
  }
  try {
    await db.execute(sql`select 1`);
    return { ok: true };
  } catch (e) {
    return {
      ok: false,
      hint: e instanceof Error ? `Database gagal dihubungi: ${e.message}` : "Database gagal dihubungi.",
    };
  }
}

/** Ambil konfigurasi cloud: prioritas override form → settings DB → environment variable. */
export async function getCloudConfig(override?: CloudInput | null): Promise<CloudConfig | null> {
  const overUrl = clean(override?.url);
  const overKey = clean(override?.anonKey);
  const overBucket = clean(override?.bucket);
  if (overUrl && overKey) {
    return {
      url: overUrl.replace(/\/$/, ""),
      bucket: overBucket || "invite",
      anonKey: overKey,
    };
  }

  let fromDb: Partial<Settings> = {};
  try {
    const row = await db.select().from(settings).where(eq(settings.id, 1)).limit(1);
    if (row[0]) fromDb = (row[0].data ?? {}) as Partial<Settings>;
  } catch {
    fromDb = {};
  }

  const url = clean(fromDb.supabaseUrl) || clean(process.env.SUPABASE_URL);
  const anonKey = clean(fromDb.supabaseAnonKey) || clean(process.env.SUPABASE_ANON_KEY);
  const bucket = clean(fromDb.supabaseBucket) || clean(process.env.SUPABASE_BUCKET) || "invite";

  if (!url || !anonKey) return null;
  return { url: url.replace(/\/$/, ""), bucket, anonKey };
}

export function isCloudConfigured(cfg: CloudConfig | null): cfg is CloudConfig {
  return !!cfg && /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(cfg.url);
}

async function storagePut(cfg: CloudConfig, path: string, body: unknown): Promise<{ ok: boolean; status?: number; text?: string }> {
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
    return { ok: res.ok, status: res.status, text: await res.text().catch(() => "") };
  } catch (e) {
    return { ok: false, text: e instanceof Error ? e.message : "Koneksi gagal." };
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

export type PushResult = { ok: boolean; hint?: string; via: "storage" | "postgres" | "none" };

/** Push seluruh data ke Supabase. */
export async function pushToCloud(override?: CloudInput | null): Promise<PushResult> {
  const dbs = await getDbStatus();
  if (!dbs.ok) return { ok: false, hint: dbs.hint, via: "none" };

  const cfg = await getCloudConfig(override);
  if (!cfg) return { ok: false, hint: "Supabase belum dikonfigurasi. Isi Project URL dan Anon Key dulu.", via: "none" };
  if (!isCloudConfigured(cfg)) return { ok: false, hint: "Format Project URL salah. Harus seperti https://abcdefgh.supabase.co", via: "none" };

  const snap = await buildSnapshot();

  const files: [string, unknown][] = [
    ["site/settings.json", snap.settings],
    ["site/guests.json", snap.guests],
    ["site/wishes.json", snap.wishes],
    ["site/cloud.json", { url: cfg.url, bucket: cfg.bucket, anonKey: cfg.anonKey, exportedAt: snap.exportedAt }],
    ["site/snapshot.json", snap],
  ];

  let firstErr: { status?: number; text?: string } | null = null;
  for (const [path, body] of files) {
    const r = await storagePut(cfg, path, body);
    if (!r.ok) {
      firstErr = r;
      break;
    }
  }

  if (!firstErr) {
    await patchSettingsMeta({ lastSync: new Date().toISOString() });
    return { ok: true, via: "storage" };
  }

  // Fallback: tulis via PostgREST (hanya wishes). Berguna bila bucket policy belum siap,
  // tetapi tabel wishes di database Supabase sudah ada.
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
    /* ignore */
  }

  const hint =
    firstErr.status === 401 || firstErr.status === 403
      ? "Supabase menolak upload (401/403). Pastikan bucket Public = invite dan 4 policy RLS sudah dibuat."
      : firstErr.status === 404
        ? "Bucket / path tidak ditemukan. Pastikan nama bucket benar (biasanya invite)."
        : `Upload gagal${firstErr.status ? ` (${firstErr.status})` : ""}${firstErr.text ? `: ${firstErr.text.slice(0, 140)}` : ""}`;

  return { ok: false, hint, via: "none" };
}

export type PullResult = { ok: boolean; hint?: string; imported: number };

/** Tarik data dari Supabase dan timpa DB lokal. */
export async function pullFromCloud(override?: CloudInput | null): Promise<PullResult> {
  const dbs = await getDbStatus();
  if (!dbs.ok) return { ok: false, hint: dbs.hint, imported: 0 };

  const cfg = await getCloudConfig(override);
  if (!cfg) return { ok: false, hint: "Supabase belum dikonfigurasi.", imported: 0 };
  if (!isCloudConfigured(cfg)) return { ok: false, hint: "Format Project URL salah. Harus seperti https://abcdefgh.supabase.co", imported: 0 };

  const snap = await storageGet<CloudSnapshot>(cfg, "site/snapshot.json");
  if (!snap) return { ok: false, hint: "snapshot.json tidak ditemukan di bucket. Lakukan Push dari admin terlebih dahulu.", imported: 0 };

  const remoteSettings = mergeSettings((snap.settings ?? null) as Partial<Settings> | null);
  const localRow = await db.select().from(settings).where(eq(settings.id, 1)).limit(1);
  const localVersion = Number(((localRow[0]?.data ?? {}) as Partial<Settings>).updatedAt ?? 0);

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
            sentAt: g.sentAt ? new Date(g.sentAt) : null,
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

export type TestResult = { ok: boolean; hint?: string; status?: number };

/** Uji koneksi: tulis ping.txt lalu baca kembali. Tidak butuh DB. */
export async function testCloud(override?: CloudInput | null): Promise<TestResult> {
  const cfg = await getCloudConfig(override);
  if (!cfg) {
    return { ok: false, hint: "Isi Project URL dan Anon/Public Key terlebih dahulu." };
  }
  if (!isCloudConfigured(cfg)) {
    return { ok: false, hint: "Format Project URL salah. Harus seperti https://abcdefgh.supabase.co" };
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
        hint:
          put.status === 403 || put.status === 401
            ? "Ditolak (401/403). Aktifkan bucket Public dan jalankan 4 policy RLS di DEPLOY-GUIDE.md."
            : put.status === 404
              ? "Bucket tidak ditemukan. Pastikan nama bucket benar (biasanya invite)."
              : `Storage menolak${put.status ? ` (${put.status})` : ""}: ${txt.slice(0, 120)}`,
      };
    }
    const get = await fetch(`${cfg.url}/storage/v1/object/public/${cfg.bucket}/site/ping.txt?t=${Date.now()}`, {
      cache: "no-store",
    });
    if (!get.ok) return { ok: false, status: get.status, hint: "Bucket berhasil ditulis tetapi belum Public. Aktifkan Public bucket." };
    return { ok: true, hint: "Koneksi berhasil! Bucket dapat ditulis & dibaca." };
  } catch (e) {
    return { ok: false, hint: e instanceof Error ? e.message : "Koneksi gagal." };
  }
}

export const FALLBACK_SETTINGS = DEFAULT_SETTINGS;
