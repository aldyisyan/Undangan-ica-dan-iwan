/**
 * Penyimpanan media lokal (IndexedDB) — dipakai saat Supabase belum dikonfigurasi,
 * sehingga upload gambar/audio tetap bisa dicoba dan bertahan setelah reload.
 * Nilai di settings berbentuk "idb:<key>".
 */
const DB = "ii-media";
const STORE = "blobs";
const urls = new Map<string, string>();

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function putLocalMedia(key: string, blob: Blob): Promise<void> {
  const db = await open();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(blob, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
  urls.set(key, URL.createObjectURL(blob));
}

export async function preloadLocalMedia(): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  try {
    const db = await open();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE, "readonly");
      const req = tx.objectStore(STORE).openCursor();
      req.onsuccess = () => {
        const cur = req.result;
        if (!cur) return;
        const key = String(cur.key);
        if (!urls.has(key) && cur.value instanceof Blob) urls.set(key, URL.createObjectURL(cur.value));
        cur.continue();
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
    db.close();
  } catch {
    /* IndexedDB tidak tersedia — abaikan */
  }
}

export function localMediaUrl(key: string): string {
  return urls.get(key) ?? "";
}
