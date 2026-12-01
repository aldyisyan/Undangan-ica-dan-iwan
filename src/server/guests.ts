import { type Guest } from "@/lib/guest";
import { PATHS, readJson, writeJson } from "./storage";

/** Alfabet kode pendek (tanpa karakter yang mudah tertukar). */
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const CODE_LEN = 8;

export function newCode(taken: Set<string>): string {
  for (let attempt = 0; attempt < 50; attempt++) {
    let code = "";
    for (let i = 0; i < CODE_LEN; i++) code += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
    if (!taken.has(code)) return code;
  }
  return `X${Date.now().toString(36).toUpperCase().slice(-CODE_LEN - 1)}`;
}

export const loadGuests = async (): Promise<Guest[]> => (await readJson<Guest[]>(PATHS.guests)) ?? [];

export const saveGuests = async (list: Guest[]): Promise<{ ok: boolean; error?: string }> => writeJson(PATHS.guests, list);

/** Beri kode pendek pada tamu yang belum punya (tautan lama tetap bisa dipakai). */
export async function ensureCodes(list: Guest[]): Promise<{ list: Guest[]; changed: boolean }> {
  const taken = new Set(list.flatMap((g) => (g.code ? [g.code] : [])));
  let changed = false;
  const next = list.map((g) => {
    if (g.code) return g;
    const code = newCode(taken);
    taken.add(code);
    changed = true;
    return { ...g, code };
  });
  return { list: next, changed };
}

/** Cari tamu lewat kode pendek (?g=) atau id lama (?gid=). */
export async function findGuestByRef(ref: string): Promise<Guest | null> {
  const list = await loadGuests();
  const v = ref.trim();
  if (!v) return null;
  return list.find((g) => g.code === v || g.id === v) ?? null;
}
