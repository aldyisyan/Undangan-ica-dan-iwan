"use client";

import type { ReactNode } from "react";

export function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`border border-ink/15 bg-[#fffdf8] p-5 sm:p-7 ${className}`}>{children}</div>;
}

export function TabHeading({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="font-hand text-4xl leading-none">{title}</h2>
        {sub && <p className="mt-2 max-w-2xl text-sm text-ink/60">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.16em] text-navy/70">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-ink/45">{hint}</span>}
    </label>
  );
}

export function TextInput({
  value,
  onChange,
  placeholder,
  type = "text",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <input
      type={type}
      className="input"
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

export function TextArea({
  value,
  onChange,
  rows = 4,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  rows?: number;
  placeholder?: string;
}) {
  return (
    <textarea
      className="input resize-y leading-7"
      rows={rows}
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border-2 transition-all duration-300 ${on ? "border-terra bg-terra" : "border-ink/30 bg-ink/10"}`}
    >
      <span className={`pointer-events-none h-[1.15rem] w-[1.15rem] rounded-full bg-paper shadow-sm transition-transform duration-300 ${on ? "translate-x-[1.35rem]" : "translate-x-[0.15rem]"}`} />
    </button>
  );
}

export function ToggleRow({ label, desc, on, onChange }: { label: string; desc: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-6 py-4">
      <div className="min-w-0">
        <p className="font-semibold">{label}</p>
        <p className="mt-0.5 text-[13px] text-ink/60">{desc}</p>
      </div>
      <Toggle on={on} onChange={onChange} label={label} />
    </div>
  );
}

export function Btn({
  children,
  onClick,
  tone = "ghost",
  disabled,
  className = "",
  type = "button",
}: {
  children: ReactNode;
  onClick?: () => void;
  tone?: "ghost" | "solid" | "danger";
  disabled?: boolean;
  className?: string;
  type?: "button" | "submit";
}) {
  const tones = {
    ghost: "border-ink/30 bg-paper text-ink hover:border-terra hover:text-terra",
    solid: "border-terra bg-terra text-paper hover:opacity-90",
    danger: "border-terra/60 bg-paper text-terra hover:bg-terra hover:text-paper",
  };
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center gap-2 border px-4 py-2.5 text-[11px] font-bold uppercase tracking-[0.16em] transition-all duration-200 disabled:opacity-50 ${tones[tone]} ${className}`}
    >
      {children}
    </button>
  );
}

export function Pill({ tone = "muted", children }: { tone?: "ok" | "warn" | "info" | "muted" | "bad"; children: ReactNode }) {
  const tones = {
    ok: "border-sage/50 bg-sage/10 text-sage",
    warn: "border-terra/50 bg-terra/10 text-terra",
    info: "border-navy/40 bg-navy/10 text-navy",
    muted: "border-ink/25 bg-ink/5 text-ink/55",
    bad: "border-terra bg-terra text-paper",
  };
  return <span className={`inline-block border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] ${tones[tone]}`}>{children}</span>;
}

export function Toast({ msg, tone = "ok" }: { msg: string; tone?: "ok" | "err" | "info" }) {
  if (!msg) return null;
  const tones = { ok: "border-sage/60 text-sage", err: "border-terra/60 text-terra", info: "border-navy/50 text-navy" };
  return <div className={`fixed bottom-24 left-1/2 z-[120] -translate-x-1/2 border bg-[#fffdf8] px-5 py-3 text-sm font-semibold shadow-lg ${tones[tone]}`}>{msg}</div>;
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <div className="border border-dashed border-ink/25 p-10 text-center text-ink/55">{children}</div>;
}

/* ikon sidebar admin */
const PATHS: Record<string, string> = {
  stats: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  settings: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1A1.7 1.7 0 0 0 7 19.4l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 13.6H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 7l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10 3V3a2 2 0 1 1 4 0v.1A1.7 1.7 0 0 0 16.9 4.6l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z",
  media: "M3 5h18v14H3zM3 15l5-5 4 4 3-3 6 6",
  sections: "M4 6h16M4 12h16M4 18h16",
  dress: "M8 3l4 3 4-3 4 4-3 2v12H7V9L4 7z",
  gifts: "M20 12v9H4v-9M2 7h20v5H2zM12 22V7M12 7H7.5A2.5 2.5 0 1 1 12 4.5V7zM12 7h4.5A2.5 2.5 0 1 0 12 4.5V7z",
  guests: "M17 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9.5 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8",
  wishes: "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z",
  cloud: "M18 10h-1.3A7 7 0 1 0 4 16.2M12 12v9M8 17l4 4 4-4",
  danger: "M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z",
};

export function TabIcon({ name, className = "h-4 w-4" }: { name: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name] ?? PATHS.stats} />
    </svg>
  );
}
