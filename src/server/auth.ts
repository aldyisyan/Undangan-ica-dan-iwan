import { randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { PATHS, readJson, writeJson } from "./storage";

/**
 * Otentikasi admin berbasis PIN.
 *  - PIN disimpan sebagai hash scrypt (site/auth.json), tidak pernah dikirim ke browser.
 *  - Opsional: env AUTH_SECRET sebagai "pepper" agar hash tidak bisa dipecahkan dari file bucket.
 *  - Data lama (PIN teks biasa di settings.json) otomatis dimigrasi saat login pertama.
 *  - Bila belum ada PIN tersimpan: env ADMIN_PIN, atau bawaan 140626.
 */
const DEFAULT_PIN = "140626";

interface AuthFile {
  salt: string;
  hash: string;
}

const hashPin = (pin: string, salt: string) => scryptSync(pin, salt + (process.env.AUTH_SECRET ?? ""), 32).toString("hex");

function same(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export async function setPin(pin: string): Promise<void> {
  const salt = randomBytes(16).toString("hex");
  const r = await writeJson(PATHS.auth, { salt, hash: hashPin(pin, salt) } satisfies AuthFile);
  if (!r.ok) throw new Error(r.error ?? "Gagal menyimpan PIN.");
}

export async function verifyPin(input: string): Promise<boolean> {
  const pin = input.trim();
  if (!pin || pin.length > 64) return false;

  const stored = await readJson<AuthFile>(PATHS.auth);
  if (stored?.hash && stored.salt) return same(hashPin(pin, stored.salt), stored.hash);

  // belum ada hash: pakai PIN lama di settings.json (migrasi), env, atau bawaan
  const legacy = await readJson<{ adminPin?: string }>(PATHS.settings);
  const expected = (legacy?.adminPin || process.env.ADMIN_PIN || DEFAULT_PIN).trim();
  if (!same(pin, expected)) return false;
  try {
    await setPin(pin);
  } catch {
    /* migrasi gagal tidak menghalangi login */
  }
  return true;
}

/* ───────── pembatas percobaan salah (best-effort per instance) ───────── */
const fails = new Map<string, { n: number; until: number }>();
const MAX_FAILS = 8;
const LOCK_MS = 10 * 60 * 1000;

function clientIp(req: Request): string {
  return (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || req.headers.get("x-real-ip") || "local";
}

/** Kembalikan Response error bila PIN salah / terkunci; null bila admin sah. */
export async function guard(req: Request): Promise<NextResponse | null> {
  const ip = clientIp(req);
  const f = fails.get(ip);
  if (f && f.n >= MAX_FAILS && f.until > Date.now()) {
    return NextResponse.json({ error: "Terlalu banyak percobaan. Coba lagi beberapa menit lagi." }, { status: 429 });
  }
  if (await verifyPin(req.headers.get("x-admin-pin") ?? "")) {
    fails.delete(ip);
    return null;
  }
  const n = (f && f.until > Date.now() ? f.n : 0) + 1;
  fails.set(ip, { n, until: Date.now() + LOCK_MS });
  return NextResponse.json({ error: "PIN salah." }, { status: 401 });
}
