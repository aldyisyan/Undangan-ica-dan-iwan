"use client";

import { useRef, useState, type PointerEvent as RPointerEvent, type ReactNode } from "react";

export interface SortItem {
  id: string;
}

/**
 * Daftar yang bisa diurutkan dengan seret (mouse maupun sentuhan) lewat gagang ⠿,
 * plus tombol ▲ ▼ sebagai cadangan (keyboard / layar kecil).
 * Urutan diperbarui langsung saat menyeret; `onChange` dipanggil sekali saat dilepas.
 */
export function SortList<T extends SortItem>({ items, onChange, render }: { items: T[]; onChange: (next: T[]) => void; render: (item: T) => ReactNode }) {
  const [draft, setDraft] = useState<T[] | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const rows = useRef<Record<string, HTMLLIElement | null>>({});
  const list = draft ?? items;

  const move = (id: string, to: number) => {
    const from = list.findIndex((x) => x.id === id);
    if (from < 0 || to < 0 || to >= list.length || from === to) return list;
    const next = [...list];
    const [it] = next.splice(from, 1);
    next.splice(to, 0, it);
    return next;
  };

  const onMove = (e: RPointerEvent<HTMLButtonElement>, id: string) => {
    if (dragId !== id) return;
    const others = list.filter((x) => x.id !== id);
    // posisi baru = jumlah baris lain yang titik tengahnya berada di atas pointer
    let to = 0;
    for (const o of others) {
      const r = rows.current[o.id]?.getBoundingClientRect();
      if (r && r.top + r.height / 2 < e.clientY) to += 1;
    }
    const next = move(id, to);
    if (next !== list) setDraft(next);
  };

  const end = () => {
    if (draft) onChange(draft);
    setDraft(null);
    setDragId(null);
  };

  return (
    <ul className="space-y-2">
      {list.map((it, i) => (
        <li
          key={it.id}
          ref={(el) => {
            rows.current[it.id] = el;
          }}
          className={`flex items-center gap-2 rounded-xl border bg-white px-2 py-2 transition ${dragId === it.id ? "border-terra shadow-lg ring-2 ring-terra/25" : "border-stone-200"}`}
        >
          <button
            type="button"
            aria-label="Seret untuk mengurutkan"
            title="Seret untuk mengurutkan"
            className="grid h-9 w-8 flex-none cursor-grab touch-none select-none place-items-center rounded-md text-lg leading-none text-stone-400 hover:bg-stone-100 hover:text-terra active:cursor-grabbing"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              setDragId(it.id);
            }}
            onPointerMove={(e) => onMove(e, it.id)}
            onPointerUp={end}
            onPointerCancel={end}
          >
            ⠿
          </button>
          <div className="min-w-0 flex-1">{render(it)}</div>
          <div className="flex flex-none flex-col">
            <button type="button" aria-label="Naikkan" disabled={i === 0} className="h-4 px-1.5 text-[10px] leading-none text-stone-400 hover:text-terra disabled:opacity-25" onClick={() => onChange(move(it.id, i - 1))}>
              ▲
            </button>
            <button type="button" aria-label="Turunkan" disabled={i === list.length - 1} className="h-4 px-1.5 text-[10px] leading-none text-stone-400 hover:text-terra disabled:opacity-25" onClick={() => onChange(move(it.id, i + 1))}>
              ▼
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
