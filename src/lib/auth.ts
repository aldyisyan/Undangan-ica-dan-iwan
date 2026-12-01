import { storageRead } from "@/lib/supabase";
import type { Settings } from "@/lib/settings";

/**
 * Mendapatkan PIN admin terbaru dari Supabase.
 * Berguna agar API tetap sinkron walau PIN diubah lewat Admin Panel.
 */
export async function getLatestPIN(): Promise<string> {
  try {
    const data = await storageRead<Partial<Settings>>("site/settings.json");
    return data?.adminPin || process.env.ADMIN_PIN || "140626";
  } catch {
    return process.env.ADMIN_PIN || "140626";
  }
}
