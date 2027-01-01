"use client";

import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from "react";

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

export function Panel({ className = "", flat = false, ...props }: HTMLAttributes<HTMLDivElement> & { flat?: boolean }) {
  return <div className={cx(flat ? "surface-flat" : "surface", className)} {...props} />;
}

export function PageHeading({
  kicker, title, description, actions, plainTitle = false,
}: { kicker: string; title: ReactNode; description?: ReactNode; actions?: ReactNode; plainTitle?: boolean }) {
  return (
    <header className="mb-5 flex flex-col gap-4 lg:mb-7 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0 max-w-3xl">
        <p className="eyebrow mb-2.5 flex items-center gap-2">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-accent" />
          {kicker}
        </p>
        <h1 className="font-serif text-[clamp(2.05rem,4.2vw,3.35rem)] leading-[1.02] tracking-[-0.035em] text-ink">
          {/* `plainTitle` skips the overflow-hidden reveal mask so inline controls inside the title keep their focus ring. */}
          {plainTitle ? title : <span className="reveal-mask"><span>{title}</span></span>}
        </h1>
        {description ? <p className="mt-3 max-w-2xl text-[13.5px] leading-relaxed text-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2 lg:justify-end">{actions}</div> : null}
    </header>
  );
}

export function CardHead({
  eyebrow, title, action, className = "",
}: { eyebrow?: string; title: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cx("flex items-start justify-between gap-3", className)}>
      <div className="min-w-0">
        {eyebrow ? <p className="eyebrow mb-1">{eyebrow}</p> : null}
        <h2 className="font-serif text-[1.16rem] leading-snug tracking-[-0.018em] text-ink">{title}</h2>
      </div>
      {action ? <div className="flex shrink-0 items-center gap-1.5">{action}</div> : null}
    </div>
  );
}

export function PopNumber({ value, className = "" }: { value: string | number; className?: string }) {
  return <span key={String(value)} className={cx("number-pop nums inline-block", className)}>{value}</span>;
}

export function SwapText({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <span key={String(children)} className={cx("text-swap", className)}>{children}</span>;
}

export function CheckPath() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path className="check-path" d="M5 12.5l4.2 4.2L19 7" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function CheckButton({
  checked, onChange, label, round = false, className = "", disabled, size = "md",
}: {
  checked: boolean; onChange: () => void; label: string; round?: boolean; className?: string; disabled?: boolean; size?: "sm" | "md";
}) {
  return (
    <button
      type="button" role="checkbox" aria-checked={checked} aria-label={label} disabled={disabled}
      onClick={(e) => { e.stopPropagation(); onChange(); }}
      data-checked={checked} data-round={round}
      style={size === "sm" ? { width: "1.05rem", height: "1.05rem", borderRadius: round ? 999 : 6 } : undefined}
      className={cx("check-box", className)}
    >
      <CheckPath />
    </button>
  );
}

export function ProgressBar({
  value, className = "", color = "var(--progress)", height = 6, label,
}: { value: number; className?: string; color?: string; height?: number; label?: string }) {
  const safe = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
  return (
    <div
      className={cx("w-full overflow-hidden rounded-full bg-recessed", className)}
      style={{ height }} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(safe)} aria-label={label}
    >
      <div className="h-full w-full rounded-full transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)]"
        style={{ transform: `scaleX(${safe / 100})`, transformOrigin: "left center", background: color }} />
    </div>
  );
}

export function Ring({
  value, size = 68, stroke = 7, color = "var(--progress)", track = "var(--recessed)", children, ariaLabel,
}: { value: number; size?: number; stroke?: number; color?: string; track?: string; children?: ReactNode; ariaLabel?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const safe = Math.max(0, Math.min(100, value));
  return (
    <div className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }} role="img" aria-label={ariaLabel ?? `${Math.round(safe)} percent`}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - safe / 100)}
          style={{ transition: "stroke-dashoffset 650ms cubic-bezier(.22,1,.36,1)" }} />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center">{children}</span>
    </div>
  );
}

export function Toggle({
  checked, onChange, label, disabled,
}: { checked: boolean; onChange: (next: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => onChange(!checked)}
      className={cx("relative inline-flex h-[24px] w-[42px] shrink-0 items-center rounded-full border transition-colors duration-200",
        checked ? "border-accent bg-accent" : "border-line-strong bg-recessed")}>
      <span className={cx("inline-block h-[16px] w-[16px] rounded-full bg-surface shadow-sm transition-transform duration-200 ease-[cubic-bezier(.22,1.2,.36,1)]", checked ? "translate-x-[20px]" : "translate-x-[3px]")}
        style={{ background: checked ? "var(--on-accent)" : "var(--muted)" }} />
    </button>
  );
}

export function IconButton({
  label, children, className = "", variant = "soft", ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; variant?: "soft" | "ghost" | "primary" | "outline" }) {
  const variantClass = variant === "primary" ? "btn-primary" : variant === "ghost" ? "btn-ghost" : variant === "outline" ? "btn-outline" : "btn-soft";
  return <button type="button" aria-label={label} title={label} className={cx("btn btn-icon", variantClass, className)} {...props}>{children}</button>;
}

export function FilterPills<T extends string>({
  options, value, onChange, className = "",
}: { options: Array<{ value: T; label: string }>; value: T; onChange: (next: T) => void; className?: string }) {
  return (
    <div className={cx("inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-line bg-recessed p-1 no-bar", className)} role="tablist">
      {options.map((opt) => (
        <button key={opt.value} type="button" role="tab" aria-selected={value === opt.value} data-active={value === opt.value}
          onClick={() => onChange(opt.value)} className="filter-pill">
          {opt.label}
        </button>
      ))}
    </div>
  );
}

export function EmptyLine({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl border border-dashed border-line px-4 py-6 text-center text-[12.5px] font-medium leading-relaxed text-muted">{children}</p>;
}
