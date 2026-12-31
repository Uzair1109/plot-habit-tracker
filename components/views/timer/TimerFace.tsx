"use client";

import { Icon, MorphIcon } from "../../icons";
import { IconButton, SwapText, cx } from "../../ui";
import type { useTimerEngine } from "./useTimerEngine";

export type TimerEngine = ReturnType<typeof useTimerEngine>;

const DIAL_SIZE = {
  card: "h-[248px] w-[248px] sm:h-[300px] sm:w-[300px]",
  compact: "h-[214px] w-[214px]",
  immersive: "h-[min(76vw,420px)] w-[min(76vw,420px)]",
} as const;
const TIME_SIZE = {
  card: "text-[clamp(2.55rem,9vw,3.55rem)]",
  compact: "text-[2.45rem]",
  immersive: "text-[clamp(3.2rem,11vw,5.6rem)]",
} as const;

export function TimerFace({ engine, variant = "card", className = "" }: { engine: TimerEngine; variant?: keyof typeof DIAL_SIZE; className?: string }) {
  const R = 138, C = 2 * Math.PI * R;
  const isBreak = engine.phase === "rest" || engine.phase === "long";
  const ringColor = isBreak ? "var(--water)" : "var(--progress)";
  const startLabel = engine.mode === "focus" ? (isBreak ? "Start rest" : "Start focus")
    : engine.mode === "countdown" ? "Start countdown" : engine.mode === "workout" ? (isBreak ? "Start rest" : "Start workout") : "Start";
  const status = engine.running ? "In motion" : engine.progress > 0.5 && engine.mode !== "stopwatch" ? "Paused" : "Ready when you are";

  return (
    <div className={cx("flex flex-col items-center", className)}>
      <div className={cx("relative shrink-0", DIAL_SIZE[variant])}>
        <svg viewBox="0 0 320 320" className="h-full w-full" role="img" aria-label={`${engine.phaseLabel}, ${engine.roundLabel}, ${engine.timeText} remaining`}>
          <circle cx="160" cy="160" r={R} fill="none" stroke="var(--recessed)" strokeWidth="10" />
          {Array.from({ length: 36 }, (_, i) => {
            const major = i % 3 === 0, a = (i * 10 * Math.PI) / 180;
            const r1 = major ? 121 : 123, r2 = 128;
            return <line key={i} x1={160 + r1 * Math.cos(a)} y1={160 + r1 * Math.sin(a)} x2={160 + r2 * Math.cos(a)} y2={160 + r2 * Math.sin(a)}
              stroke="var(--line-strong)" strokeWidth={major ? 1.5 : 1} strokeLinecap="round" opacity={major ? 0.65 : 0.38} />;
          })}
          <circle cx="160" cy="160" r="111" fill="color-mix(in srgb, var(--recessed) 34%, transparent)" />
          <circle cx="160" cy="160" r={R} fill="none" stroke={ringColor} strokeWidth="10" strokeLinecap="round"
            strokeDasharray={C} strokeDashoffset={C * (1 - Math.max(0, Math.min(100, engine.progress)) / 100)}
            transform="rotate(-90 160 160)" style={{ transition: "stroke-dashoffset 160ms linear, stroke 240ms ease" }} />
          {engine.progress > 0.5 ? (
            <circle cx="160" cy={160 - R} r="4.5" fill="var(--surface)" stroke={ringColor} strokeWidth="2.5"
              transform={`rotate(${Math.max(0, Math.min(100, engine.progress)) * 3.6} 160 160)`} />
          ) : null}
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center px-8 text-center">
          <p className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted"
            style={{ background: "color-mix(in srgb, var(--recessed) 68%, transparent)" }}>
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: ringColor, animation: engine.running ? "pulseSoft 1.8s ease-in-out infinite" : undefined }} />
            {engine.phaseLabel}
          </p>
          <p key={engine.timeText} className={cx("nums mt-2.5 font-mono font-medium leading-none tracking-[-0.045em] text-ink", TIME_SIZE[variant])} aria-live="off">{engine.timeText}</p>
          <p className="nums mt-2.5 text-[11.5px] font-semibold text-muted"><SwapText>{engine.roundLabel}</SwapText></p>
          {variant !== "compact" ? <p className="mt-1 text-[10.5px] font-medium text-muted/85"><SwapText>{status}</SwapText></p> : null}
        </div>
      </div>

      <div className={cx("mt-4 flex items-center justify-center gap-2", variant === "compact" && "mt-3")}>
        <IconButton label="Reset timer" onClick={engine.reset} variant="soft" className={variant === "immersive" ? "!h-12 !w-12" : ""}>
          <Icon name="rotate" className="h-[17px] w-[17px]" />
        </IconButton>
        <button type="button" onClick={engine.toggleRun} aria-pressed={engine.running}
          className={cx("btn btn-primary min-w-[152px]", variant === "immersive" ? "!px-7 !py-3.5 !text-[14px]" : "", variant === "compact" && "min-w-[148px]")}>
          <MorphIcon on={engine.running} a="play" b="pause" />
          <SwapText>{engine.running ? "Pause" : startLabel}</SwapText>
        </button>
        {engine.mode === "focus" || engine.mode === "workout" ? (
          <IconButton label="Skip to next phase" onClick={engine.skip} variant="soft" className={variant === "immersive" ? "!h-12 !w-12" : ""}>
            <Icon name="skip" className="h-[17px] w-[17px]" />
          </IconButton>
        ) : (
          <IconButton label="Reset timer" onClick={engine.reset} variant="soft" className="invisible" tabIndex={-1}><Icon name="rotate" className="h-[17px] w-[17px]" /></IconButton>
        )}
      </div>
    </div>
  );
}
