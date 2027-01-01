"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Icon } from "./icons";
import { cx } from "./ui";
import type { ToastMessage } from "@/lib/types";

export interface DropdownOption { value: string; label: string; }

export function Dropdown({
  label, value, options, onChange, className = "", align = "left",
}: { label: string; value: string; options: DropdownOption[]; onChange: (next: string) => void; className?: string; align?: "left" | "right" }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", down); document.removeEventListener("keydown", key); };
  }, [open]);
  const active = options.find((opt) => opt.value === value) ?? options[0];
  return (
    <div ref={ref} className={cx("relative", className)}>
      <button type="button" aria-haspopup="listbox" aria-expanded={open} aria-label={label} onClick={() => setOpen((v) => !v)}
        className="btn btn-soft btn-sm w-full justify-between gap-2">
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="text-muted">{label}</span>
          <span className="truncate text-ink">{active?.label}</span>
        </span>
        <Icon name="chevronDown" className={cx("h-3.5 w-3.5 shrink-0 transition-transform duration-200", open && "rotate-180")} />
      </button>
      <div role="listbox" aria-label={label} data-open={open} className={cx("morph-menu absolute top-[calc(100%+6px)] z-40 w-max min-w-full max-w-[250px] rounded-2xl border border-line bg-surface p-1.5 shadow-[var(--shadow-float)]", align === "right" ? "right-0" : "left-0")}
        style={{ "--origin": align === "right" ? "top right" : "top left" } as CSSProperties}>
        {options.map((opt) => {
          const selected = opt.value === active?.value;
          return (
            <button key={opt.value} type="button" role="option" aria-selected={selected} tabIndex={open ? 0 : -1}
              onClick={() => { onChange(opt.value); setOpen(false); }}
              className={cx("flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors duration-150", selected ? "bg-accent-soft text-ink" : "text-muted hover:bg-recessed hover:text-ink")}>
              {opt.label}
              {selected ? <Icon name="check" className="h-3.5 w-3.5 text-accent" /> : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function TiltCard({ children, className = "", intensity = 5 }: { children: ReactNode; className?: string; intensity?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const reset = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
  };
  return (
    <div ref={ref} className={cx("tilt-card", className)}
      onPointerMove={(e) => {
        if (e.pointerType === "touch" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const el = ref.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        el.style.setProperty("--ry", `${(px * intensity * 2).toFixed(2)}deg`);
        el.style.setProperty("--rx", `${(-py * intensity * 2).toFixed(2)}deg`);
      }}
      onPointerLeave={reset} onPointerCancel={reset}>
      {children}
    </div>
  );
}

export function SearchField({
  value, onChange, placeholder = "Search…", ariaLabel, className = "",
}: { value: string; onChange: (next: string) => void; placeholder?: string; ariaLabel: string; className?: string }) {
  const [dissolving, setDissolving] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const clear = () => {
    if (dissolving) return;
    setDissolving(true);
    timer.current = setTimeout(() => { onChange(""); setDissolving(false); }, 145);
  };
  return (
    <div className={cx("relative", className)}>
      <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={ariaLabel}
        style={{ paddingTop: 8, paddingBottom: 8 }} className={cx("field field-icon w-full", dissolving && "dissolve")} />
      {value ? (
        <button type="button" onClick={clear} aria-label="Clear search" className="absolute right-2.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface hover:text-ink">
          <Icon name="x" className="h-3.5 w-3.5" />
        </button>
      ) : null}
    </div>
  );
}

export function ToastHost({ toast, onDismiss }: { toast: ToastMessage | null; onDismiss: () => void }) {
  if (!toast) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-[140] flex justify-center px-4">
      <div key={toast.id} role="status" aria-live="polite" className={cx("pointer-events-auto flex max-w-[94vw] items-center gap-3 rounded-full border border-line bg-ink px-4 py-2.5 text-canvas shadow-[var(--shadow-float)]", toast.leaving ? "toast-out" : "toast-in")}>
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full" style={{ background: "var(--accent)", color: "var(--on-accent)" }}>
          <Icon name="check" className="h-3.5 w-3.5" />
        </span>
        <span className="min-w-0 truncate text-[12.5px] font-semibold">{toast.message}</span>
        {toast.actionLabel && toast.onAction ? (
          <button type="button" onClick={() => { onDismiss(); toast.onAction?.(); }} className="shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-[11.5px] font-bold transition-transform duration-150 hover:-translate-y-px active:scale-95" style={{ background: "var(--canvas)", color: "var(--ink)" }}>
            {toast.actionLabel}
          </button>
        ) : null}
        <button type="button" onClick={onDismiss} aria-label="Dismiss notification" className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full opacity-70 transition-opacity hover:opacity-100">
          <Icon name="x" className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

export function ConfettiOverlay({ burst }: { burst: number }) {
  if (!burst) return null;
  const colors = ["var(--accent)", "var(--progress)", "var(--water)", "var(--accent-soft)", "var(--ink)", "var(--line-strong)"];
  const pieces = Array.from({ length: 22 }, (_, i) => {
    const angle = (Math.PI * 2 * i) / 22 + ((i * 17) % 9) * 0.03;
    const dist = 104 + ((i * 53) % 118);
    return {
      tx: Math.cos(angle) * dist, ty: Math.sin(angle) * dist - 46, rot: (i % 2 ? 1 : -1) * (160 + i * 23),
      delay: (i % 6) * 16, color: colors[i % colors.length], w: i % 3 === 0 ? 5 : 8, h: i % 4 === 0 ? 8 : 13,
    };
  });
  return (
    <div key={burst} className="pointer-events-none fixed inset-0 z-[130] overflow-hidden" aria-hidden="true">
      {pieces.map((p, i) => (
        <span key={i} className="confetti-piece"
          style={{ "--tx": `${p.tx.toFixed(1)}px`, "--ty": `${p.ty.toFixed(1)}px`, "--rot": `${p.rot}deg`, "--delay": `${p.delay}ms`, background: p.color, width: p.w, height: p.h } as CSSProperties} />
      ))}
    </div>
  );
}

export function AvatarStack() {
  const people = [
    { initial: "M", name: "Mira", bg: "var(--accent)", color: "var(--on-accent)" },
    { initial: "R", name: "Rohan", bg: "var(--ink)", color: "var(--canvas)" },
    { initial: "I", name: "Ira", bg: "var(--water)", color: "var(--on-accent)" },
    { initial: "+2", name: "Two more friends", bg: "var(--recessed)", color: "var(--muted)" },
  ];
  return (
    <div className="flex items-center gap-3" title="Accountability circle: Mira, Rohan, Ira, Kabir and Dev">
      <div className="avatar-stack flex items-center pl-2" aria-label="Accountability circle: Mira, Rohan, Ira, Kabir and Dev">
        {people.map((p) => (
          <span key={p.name} className="flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-bold shadow-sm" style={{ background: p.bg, color: p.color, boxShadow: "0 0 0 2px var(--surface)" }} title={p.name}>
            {p.initial}
          </span>
        ))}
      </div>
      <div className="hidden leading-tight sm:block">
        <p className="text-[12px] font-semibold text-ink">Quiet circle</p>
        <p className="text-[11px] font-medium text-muted">5 friends cheering quietly</p>
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="min-h-[100svh] overflow-x-clip px-4 pb-10 pt-4 sm:px-6 lg:px-8" role="status" aria-label="Loading your workspace">
      <div className="mx-auto max-w-[1400px]">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between rounded-full border border-line bg-surface px-4">
          <div className="skeleton h-5 w-16" /><div className="skeleton hidden h-8 w-[430px] rounded-full sm:block" /><div className="skeleton h-8 w-8 rounded-full" />
        </div>
        <div className="mt-10 flex items-end justify-between gap-4">
          <div><div className="skeleton h-3 w-28" /><div className="skeleton mt-3 h-11 w-[min(420px,72vw)]" /></div>
          <div className="skeleton hidden h-12 w-72 rounded-full md:block" />
        </div>
        <div className="mt-7 grid grid-cols-2 gap-3 rounded-[22px] border border-line bg-surface p-4 sm:grid-cols-4 xl:grid-cols-7">
          {Array.from({ length: 7 }, (_, i) => <div key={i} className={cx("space-y-2", i === 6 && "col-span-2 sm:col-span-2 xl:col-span-1")}><div className="skeleton h-2.5 w-14" /><div className="skeleton h-7 w-20" /><div className="skeleton h-2.5 w-24" /></div>)}
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="skeleton h-[290px] rounded-[22px] lg:col-span-7" />
          <div className="skeleton h-[290px] rounded-[22px] lg:col-span-5 lg:row-span-2 lg:h-full" />
          <div className="skeleton h-[190px] rounded-[22px] lg:col-span-7" />
          <div className="skeleton h-[330px] rounded-[22px] lg:col-span-7" />
          <div className="skeleton h-[260px] rounded-[22px] lg:col-span-5" />
          <div className="skeleton h-[290px] rounded-[22px] lg:col-span-7" />
        </div>
      </div>
    </div>
  );
}
