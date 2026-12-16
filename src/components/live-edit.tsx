"use client";

import { useEffect, useRef } from "react";
import { bucketNow, type Bucket, type ElemEdit, type LayoutMap } from "@/lib/layout";

/**
 * Mesin edit langsung.
 *  1. Memindai halaman & sampul, memberi kunci stabil pada teks / gambar / dekorasi.
 *  2. Menerapkan perubahan tersimpan (`settings.layout`) memakai properti CSS terpisah
 *     `translate`, `scale`, `rotate` — tidak bentrok dengan animasi yang memakai `transform`.
 *  3. Pada mode edit (pratinjau Admin): pilih, seret, panah keyboard, dan klik-ganda untuk ubah teks.
 */

export interface PickInfo {
  key: string;
  kind: "t" | "i" | "d";
  scope: string;
  tag: string;
  label: string;
  text: string;
  editable: boolean;
  orig: string;
}
export interface LiveEditApi {
  target: "text" | "deco";
  selected: string | null;
  onPick: (p: PickInfo | null) => void;
  onMove: (key: string, bucket: Bucket, x: number, y: number, orig: string) => void;
  onText: (key: string, text: string, orig: string) => void;
}

const TEXT_SEL = "h1,h2,h3,h4,h5,h6,p,span,a,button,label,li,small,time,div,em,strong,b,i,figcaption,blockquote,dt,dd";
const SKIP = ".sc-stage,[data-ed-skip],svg,input,textarea,select,option,script,style,noscript,.sc-tilt";
const NUMERIC = /^[\d\s.:,\-–/]+$/;

const scopeOf = (el: Element): string => {
  if (el.closest(".cover")) return "cover";
  const sec = el.closest("section[id]");
  if (sec?.id) return sec.id.replace(/[^\w-]/g, "").slice(0, 30) || "page";
  if (el.closest("header")) return "nav";
  if (el.closest("footer")) return "footer";
  return "page";
};

/** Simpul teks tunggal milik elemen (null bila elemen campuran / punya <br>) */
function soleTextNode(el: Element): Text | null {
  let found: Text | null = null;
  for (const n of Array.from(el.childNodes)) {
    if (n.nodeType === 3) {
      if ((n.nodeValue ?? "").trim()) {
        if (found) return null;
        found = n as Text;
      }
    } else if (n.nodeType === 1) return null;
  }
  return found;
}

function isTextLeaf(el: Element): boolean {
  let has = false;
  for (const n of Array.from(el.childNodes)) {
    if (n.nodeType === 3) {
      if ((n.nodeValue ?? "").trim()) has = true;
    } else if (n.nodeType === 1) {
      if ((n as Element).tagName !== "BR") return false;
    } else if (n.nodeType !== 8) return false;
  }
  return has;
}

const snippet = (s: string, n = 40) => s.replace(/\s+/g, " ").trim().slice(0, n);

interface Rec {
  el: HTMLElement;
  key: string;
  kind: "t" | "i" | "d";
  scope: string;
  orig: string;
}

function scan(): Rec[] {
  const out: Rec[] = [];
  const counters = new Map<string, number>();
  const next = (scope: string, kind: string) => {
    const k = `${scope}:${kind}`;
    const n = counters.get(k) ?? 0;
    counters.set(k, n + 1);
    return `${scope}:${kind}:${n}`;
  };
  const all = document.body.querySelectorAll<HTMLElement>(`${TEXT_SEL},img,[data-ed]`);
  all.forEach((el) => {
    if (el.closest(SKIP) && !el.matches("[data-ed]")) return;
    if (el.closest("[data-ed-skip]")) return;
    const scope = scopeOf(el);
    let kind: "t" | "i" | "d" | null = null;
    let orig = "";
    if (el.hasAttribute("data-ed")) {
      kind = "d";
      orig = `${el.tagName.toLowerCase()}.${(el.getAttribute("class") ?? "").split(/\s+/)[0] ?? ""}`.slice(0, 40);
    } else if (el.tagName === "IMG") {
      if (el.closest(".sc-layer")) return;
      kind = "i";
      orig = ((el as HTMLImageElement).getAttribute("src") ?? "").split("?")[0].split("/").pop()?.slice(0, 40) ?? "";
    } else if (isTextLeaf(el)) {
      const txt = (el.textContent ?? "").trim();
      if (!txt || txt.length > 400 || NUMERIC.test(txt)) return;
      kind = "t";
      if (el.dataset.leFull === undefined) el.dataset.leFull = soleTextNode(el)?.nodeValue ?? txt;
      orig = snippet(el.dataset.leFull ?? txt);
    }
    if (!kind) return;
    const key = next(scope, kind);
    el.dataset.leKey = key;
    el.dataset.leKind = kind;
    el.dataset.leOrig = orig;
    out.push({ el, key, kind, scope, orig });
  });
  return out;
}

function applyOne(r: Rec, ed: ElemEdit | undefined, bucket: Bucket, editing: boolean, skipKey: string | null) {
  const { el } = r;
  const valid = !!ed && (!ed.o || ed.o === r.orig);
  const xf = valid ? ed?.[bucket] : undefined;
  if (r.key !== skipKey) {
    const set = (prop: "translate" | "scale" | "rotate", v: string) => {
      if (v) el.style.setProperty(prop, v);
      else if (el.style.getPropertyValue(prop)) el.style.removeProperty(prop);
    };
    set("translate", xf && ((xf.x ?? 0) !== 0 || (xf.y ?? 0) !== 0) ? `${xf.x ?? 0}px ${xf.y ?? 0}px` : "");
    set("scale", xf?.s && xf.s !== 1 ? String(xf.s) : "");
    set("rotate", xf?.r ? `${xf.r}deg` : "");
  }
  // sembunyikan (di mode edit hanya diredupkan agar masih bisa dipilih)
  const hide = valid && !!ed?.h;
  if (hide && !editing) {
    if (el.style.display !== "none") {
      el.dataset.leDisp = el.style.display;
      el.style.display = "none";
    }
  } else if (el.dataset.leDisp !== undefined) {
    el.style.display = el.dataset.leDisp;
    delete el.dataset.leDisp;
  }
  if (hide && editing) {
    el.style.opacity = "0.25";
    el.dataset.leDim = "1";
  } else if (el.dataset.leDim) {
    el.style.removeProperty("opacity");
    delete el.dataset.leDim;
  }

  // teks
  if (r.kind === "t") {
    const node = soleTextNode(el);
    if (node && el.dataset.leEditing !== "1") {
      const full = el.dataset.leFull ?? node.nodeValue ?? "";
      const want = valid && ed?.t != null ? ed.t : null;
      const target = want ?? full;
      if (node.nodeValue !== target) node.nodeValue = target;
      el.dataset.leTxt = want != null ? "1" : "";
    }
  }
}

export function LiveEdit({ layout, edit }: { layout: LayoutMap; edit: LiveEditApi | null }) {
  const recs = useRef<Rec[]>([]);
  const layoutRef = useRef(layout);
  const editRef = useRef(edit);
  const drag = useRef<{ key: string | null }>({ key: null });
  const applyRef = useRef<() => void>(() => undefined);

  // simpan referensi terbaru tanpa memasang ulang listener
  useEffect(() => {
    layoutRef.current = layout;
    editRef.current = edit;
    applyRef.current();
  });

  // ── pindai + terapkan ──
  useEffect(() => {
    let raf = 0;
    let busy = false;
    const run = () => {
      raf = 0;
      busy = true;
      recs.current = scan();
      const b = bucketNow();
      const e = editRef.current;
      for (const r of recs.current) applyOne(r, layoutRef.current[r.key], b, !!e, drag.current.key);
      document.querySelectorAll("[data-le-sel]").forEach((n) => n.removeAttribute("data-le-sel"));
      if (e?.selected) document.querySelector(`[data-le-key="${CSS.escape(e.selected)}"]`)?.setAttribute("data-le-sel", "1");
      busy = false;
    };
    const schedule = () => {
      if (busy || raf) return;
      raf = requestAnimationFrame(run);
    };
    applyRef.current = () => {
      if (!raf) raf = requestAnimationFrame(run);
    };
    const mo = new MutationObserver(schedule);
    mo.observe(document.body, { childList: true, subtree: true, characterData: true });
    window.addEventListener("resize", schedule);
    schedule();
    return () => {
      mo.disconnect();
      window.removeEventListener("resize", schedule);
      if (raf) cancelAnimationFrame(raf);
      applyRef.current = () => undefined;
    };
  }, []);

  // ── mode edit ──
  const editing = !!edit;
  const target = edit?.target ?? "text";
  useEffect(() => {
    document.documentElement.classList.toggle("le-on", editing);
    document.documentElement.classList.toggle("le-text", editing && target === "text");
    document.documentElement.classList.toggle("le-deco", editing && target === "deco");
    return () => document.documentElement.classList.remove("le-on", "le-text", "le-deco");
  }, [editing, target]);

  useEffect(() => {
    if (!editing) return;

    /** Semua elemen yang bisa dipilih di titik ini, dari yang terkecil (paling spesifik) ke terbesar. */
    const candidates = (x: number, y: number): Rec[] => {
      const mode = editRef.current?.target ?? "text";
      const seen = new Set<Rec>();
      for (const n of document.elementsFromPoint(x, y)) {
        const els: (HTMLElement | null)[] = mode === "text" ? [n.closest<HTMLElement>('[data-le-kind="t"]')] : [n.closest<HTMLElement>("[data-ed]"), n.closest<HTMLElement>('[data-le-kind="i"]')];
        for (const el of els) {
          if (!el?.dataset.leKey) continue;
          const r = recs.current.find((q) => q.el === el);
          if (r) seen.add(r);
        }
      }
      const area = (r: Rec) => {
        const b = r.el.getBoundingClientRect();
        return b.width * b.height;
      };
      return [...seen].sort((a, b) => area(a) - area(b));
    };
    const info = (r: Rec): PickInfo => {
      const node = r.kind === "t" ? soleTextNode(r.el) : null;
      const text = r.kind === "t" ? (r.el.textContent ?? "").trim() : "";
      return {
        key: r.key,
        kind: r.kind,
        scope: r.scope,
        tag: r.el.tagName.toLowerCase(),
        label: r.kind === "t" ? snippet(text, 48) : r.kind === "i" ? `Gambar ${r.orig}` : `Dekorasi ${r.orig}`,
        text,
        editable: !!node,
        orig: r.orig,
      };
    };

    let startX = 0;
    let startY = 0;
    let x0 = 0;
    let y0 = 0;
    let cur: Rec | null = null;
    let moved = false;
    let rafPost = 0;
    let last = { x: 0, y: 0 };

    const xfOf = (r: Rec) => (layoutRef.current[r.key]?.[bucketNow()] ?? {}) as { x?: number; y?: number };

    let cycleList: Rec[] = [];
    let wasSelected = false;
    const onDown = (e: PointerEvent) => {
      const ed = editRef.current;
      if (!ed || e.button !== 0) return;
      if ((e.target as Element | null)?.closest("[contenteditable='plaintext-only'],[contenteditable='true']")) return;
      const list = candidates(e.clientX, e.clientY);
      e.preventDefault();
      e.stopPropagation();
      if (!list.length) {
        ed.onPick(null);
        return;
      }
      // bila elemen yang sedang dipilih ada di titik ini, tetap itu (agar bisa diseret); jika tidak, pilih yang terkecil
      const r = list.find((q) => q.key === ed.selected) ?? list[0];
      wasSelected = r.key === ed.selected;
      cycleList = list;
      ed.onPick(info(r));
      cur = r;
      moved = false;
      startX = e.clientX;
      startY = e.clientY;
      x0 = xfOf(r).x ?? 0;
      y0 = xfOf(r).y ?? 0;
      last = { x: x0, y: y0 };
      drag.current.key = r.key;
      window.addEventListener("pointermove", onMove, true);
      window.addEventListener("pointerup", onUp, true);
      window.addEventListener("pointercancel", onUp, true);
    };
    const onMove = (e: PointerEvent) => {
      if (!cur) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (!moved && Math.hypot(dx, dy) < 3) return;
      moved = true;
      e.preventDefault();
      last = { x: Math.round(x0 + dx), y: Math.round(y0 + dy) };
      cur.el.style.setProperty("translate", `${last.x}px ${last.y}px`);
      if (!rafPost) {
        rafPost = requestAnimationFrame(() => {
          rafPost = 0;
          if (cur) editRef.current?.onMove(cur.key, bucketNow(), last.x, last.y, cur.orig);
        });
      }
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove, true);
      window.removeEventListener("pointerup", onUp, true);
      window.removeEventListener("pointercancel", onUp, true);
      if (cur && moved) editRef.current?.onMove(cur.key, bucketNow(), last.x, last.y, cur.orig);
      else if (cur && wasSelected && cycleList.length > 1) {
        // klik ulang pada elemen yang sama (tanpa menyeret) → pilih lapisan di belakangnya
        const i = cycleList.findIndex((q) => q.key === cur?.key);
        const nx = cycleList[(i + 1) % cycleList.length];
        editRef.current?.onPick(info(nx));
      }
      drag.current.key = null;
      cur = null;
    };

    const swallow = (e: Event) => {
      if ((e.target as Element | null)?.closest("[contenteditable='plaintext-only'],[contenteditable='true']")) return;
      e.preventDefault();
      e.stopPropagation();
    };

    const onDbl = (e: MouseEvent) => {
      const ed = editRef.current;
      if (!ed || ed.target !== "text") return;
      const r = candidates(e.clientX, e.clientY)[0];
      if (!r || r.kind !== "t") return;
      const node = soleTextNode(r.el);
      if (!node) return;
      e.preventDefault();
      e.stopPropagation();
      const el = r.el;
      el.dataset.leEditing = "1";
      el.setAttribute("contenteditable", "plaintext-only");
      el.focus();
      const range = document.createRange();
      range.selectNodeContents(el);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
      const finish = (commit: boolean) => {
        el.removeEventListener("blur", onBlur);
        el.removeEventListener("keydown", onKey);
        const text = (el.textContent ?? "").replace(/\u00a0/g, " ");
        el.removeAttribute("contenteditable");
        // pulihkan satu simpul teks milik React agar tidak ada simpul yatim
        while (el.firstChild) el.removeChild(el.firstChild);
        node.nodeValue = commit ? text : (layoutRef.current[r.key]?.t ?? el.dataset.leFull ?? text);
        el.appendChild(node);
        delete el.dataset.leEditing;
        if (commit && text.trim()) editRef.current?.onText(r.key, text.trim(), r.orig);
        else applyRef.current();
      };
      const onBlur = () => finish(true);
      const onKey = (ev: KeyboardEvent) => {
        if (ev.key === "Enter" && !ev.shiftKey) {
          ev.preventDefault();
          el.blur();
        } else if (ev.key === "Escape") {
          ev.preventDefault();
          el.removeEventListener("blur", onBlur);
          finish(false);
        }
      };
      el.addEventListener("blur", onBlur);
      el.addEventListener("keydown", onKey);
    };

    const onKeyNudge = (e: KeyboardEvent) => {
      const ed = editRef.current;
      if (!ed?.selected) return;
      if ((e.target as Element | null)?.closest("[contenteditable='plaintext-only']")) return;
      const step = e.shiftKey ? 10 : 1;
      const d: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
      const v = d[e.key];
      if (!v) return;
      const r = recs.current.find((x) => x.key === ed.selected);
      if (!r) return;
      e.preventDefault();
      const xf = xfOf(r);
      ed.onMove(r.key, bucketNow(), (xf.x ?? 0) + v[0], (xf.y ?? 0) + v[1], r.orig);
    };

    const dragState = drag.current;
    document.addEventListener("pointerdown", onDown, true);
    document.addEventListener("click", swallow, true);
    document.addEventListener("auxclick", swallow, true);
    document.addEventListener("submit", swallow, true);
    document.addEventListener("dblclick", onDbl, true);
    document.addEventListener("keydown", onKeyNudge, true);
    return () => {
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("click", swallow, true);
      document.removeEventListener("auxclick", swallow, true);
      document.removeEventListener("submit", swallow, true);
      document.removeEventListener("dblclick", onDbl, true);
      document.removeEventListener("keydown", onKeyNudge, true);
      window.removeEventListener("pointermove", onMove, true);
      window.removeEventListener("pointerup", onUp, true);
      dragState.key = null;
    };
  }, [editing]);

  return null;
}
