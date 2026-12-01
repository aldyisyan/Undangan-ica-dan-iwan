/**
 * Preview langsung di Admin memuat undangan di dalam <iframe>.
 *  - Hosting biasa (http/https/file) : iframe ke halaman yang sama dengan ?preview=1
 *  - Disajikan lewat srcdoc/blob/data : iframe memakai salinan HTML asli (srcdoc) —
 *    parameter preview disuntik lewat window.__II_QUERY__.
 */
let html = "";

/** Panggil sekali sebelum React dirender (HTML masih bersih). */
export function captureShell() {
  if (typeof document === "undefined" || html) return;
  html = `<!doctype html>\n${document.documentElement.outerHTML}`;
}

export function previewTarget(query: string): { src?: string; srcDoc?: string } {
  if (typeof window === "undefined") return {};
  const { protocol, pathname } = window.location;
  const urlOk = (protocol === "http:" || protocol === "https:" || protocol === "file:") && pathname !== "srcdoc";
  if (urlOk || !html) return { src: `${pathname}?${query}` };
  return { srcDoc: html.replace("<head>", `<head><script>window.__II_QUERY__=${JSON.stringify(query)};</script>`) };
}
