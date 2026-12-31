"use client";

import { useCallback, useEffect, useState } from "react";
import type { Notify, TimerSettings, WorkspaceData } from "@/lib/types";
import { Icon, type IconName } from "../icons";
import { CardHead, FilterPills, PageHeading, Panel, Toggle, cx } from "../ui";
import { OrbitClock } from "./timer/OrbitClock";
import { OrbitWeek } from "./timer/OrbitWeek";
import { TimerFace } from "./timer/TimerFace";
import { durationLabel } from "./timer/colors";
import { playTimerSound } from "./timer/sound";
import { useTimerEngine, type TimerMode } from "./timer/useTimerEngine";

const MODES: Array<{ id: TimerMode; label: string; icon: IconName }> = [
  { id: "focus", label: "Focus", icon: "target" },
  { id: "countdown", label: "Countdown", icon: "timer" },
  { id: "stopwatch", label: "Stopwatch", icon: "clock" },
  { id: "workout", label: "Workout", icon: "dumbbell" },
];
const SOUNDS: Array<{ value: TimerSettings["sound"]; label: string }> = [
  { value: "chime", label: "Soft chime" }, { value: "wood", label: "Wooden block" },
  { value: "bowl", label: "Singing bowl" }, { value: "none", label: "Silent" },
];

function NumField({ label, value, onChange, min, max, step = 1, disabled }: {
  label: string; value: number; onChange: (next: number) => void; min: number; max: number; step?: number; disabled?: boolean;
}) {
  return (
    <label className="block">
      <span className="field-label">{label}</span>
      <input type="number" inputMode="numeric" min={min} max={max} step={step} value={value} disabled={disabled}
        onChange={(e) => { const n = Number(e.target.value); if (Number.isFinite(n)) onChange(Math.max(min, Math.min(max, Math.round(n)))); }}
        className="field nums" />
    </label>
  );
}

export default function TimerView({
  workspace, todayStr, onUpdateTimer, onCompleteWorkout, notify, celebrate,
}: {
  workspace: WorkspaceData; todayStr: string; onUpdateTimer: (patch: Partial<TimerSettings>) => void;
  onCompleteWorkout: () => void; notify: Notify; celebrate: () => void;
}) {
  const settings = workspace.timer;
  const engine = useTimerEngine(settings, { onWorkoutComplete: onCompleteWorkout, celebrate, notify });
  const [orbitTab, setOrbitTab] = useState<"clock" | "week">("clock");
  const [immersive, setImmersive] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const locked = engine.running;

  const exitImmersive = useCallback(() => {
    setImmersive(false);
    if (typeof document !== "undefined" && document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
  }, []);

  const enterImmersive = async () => {
    setDrawer(false); setImmersive(true);
    try { await document.documentElement.requestFullscreen?.(); } catch { /* windowed immersive mode still works */ }
  };

  useEffect(() => {
    const onFs = () => { if (!document.fullscreenElement) setImmersive(false); };
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  useEffect(() => {
    if (!immersive && !drawer) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (drawer) setDrawer(false); else exitImmersive();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [immersive, drawer, exitImmersive]);

  const focusTotal = (() => {
    if (engine.mode !== "focus") return 0;
    let total = settings.workMin * 60;
    for (let r = 1; r < settings.rounds; r++) total += (r % Math.max(1, settings.longEvery) === 0 ? settings.longRestMin : settings.restMin) * 60;
    return total;
  })();
  const workoutTotal = settings.workoutRounds * settings.workoutWorkSec + Math.max(0, settings.workoutRounds - 1) * settings.workoutRestSec;

  return (
    <div className="animate-plot-in">
      <PageHeading kicker="Timer & time orbit" title="Protect the next hour." description="A pomodoro for deep work, a plain countdown, an open stopwatch and a round-based workout timer — all sharing one quiet clock."
        actions={
          <>
            <button type="button" onClick={() => setDrawer(true)} className="btn btn-soft"><Icon name="panelRight" className="h-4 w-4" />Floating timer</button>
            <button type="button" onClick={enterImmersive} className="btn btn-primary"><Icon name="maximize" className="h-4 w-4" />Immersive mode</button>
          </>
        } />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Panel className="flex flex-col p-4 sm:p-6 lg:col-span-8">
          <div className="no-bar flex items-center gap-1 overflow-x-auto rounded-full border border-line bg-recessed p-1 sm:w-fit" role="tablist" aria-label="Timer mode">
            {MODES.map((m) => {
              const active = engine.mode === m.id;
              return (
                <button key={m.id} type="button" role="tab" aria-selected={active} onClick={() => engine.setMode(m.id)}
                  className={cx("flex flex-1 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-[12px] font-semibold transition-all duration-200 sm:flex-none", active ? "bg-accent text-on-accent shadow-[0_8px_16px_-10px_color-mix(in_srgb,var(--accent)_70%,transparent)]" : "text-muted hover:text-ink")}>
                  <Icon name={m.icon} className="h-3.5 w-3.5" />{m.label}
                </button>
              );
            })}
          </div>

          <div className="mt-6 flex flex-1 flex-col items-center justify-center">
            <TimerFace engine={engine} variant="card" />
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
            <p className="text-[11.5px] font-medium leading-relaxed text-muted">
              {engine.mode === "focus" ? "Work gently, rest properly. Breaks arrive on their own when auto-start is on."
                : engine.mode === "countdown" ? "One bell, one finish line. Set the minutes in the panel beside the dial."
                : engine.mode === "stopwatch" ? "No target and no pressure. The ring simply completes one hour as you work."
                : "Intervals for strength or mobility. Finishing all rounds logs a workout for this month."}
            </p>
            <div className="flex shrink-0 items-center gap-1.5">
              <button type="button" onClick={() => setDrawer(true)} className="btn btn-ghost btn-sm"><Icon name="panelRight" className="h-3.5 w-3.5" />Drawer</button>
              <button type="button" onClick={enterImmersive} className="btn btn-ghost btn-sm"><Icon name="maximize" className="h-3.5 w-3.5" />Full screen</button>
            </div>
          </div>
        </Panel>

        <Panel className="flex flex-col p-5 sm:p-6 lg:col-span-4">
          <CardHead eyebrow="Timer settings" title="Shape the session"
            action={locked ? <span className="chip"><span className="h-1.5 w-1.5 rounded-full bg-accent" style={{ animation: "pulseSoft 1.8s ease-in-out infinite" }} />Live</span> : null} />

          <div className="mt-4 flex-1">
            {engine.mode === "focus" ? (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <NumField label="Focus (min)" value={settings.workMin} min={1} max={120} disabled={locked} onChange={(n) => onUpdateTimer({ workMin: n })} />
                  <NumField label="Short rest (min)" value={settings.restMin} min={1} max={60} disabled={locked} onChange={(n) => onUpdateTimer({ restMin: n })} />
                  <NumField label="Long rest (min)" value={settings.longRestMin} min={1} max={90} disabled={locked} onChange={(n) => onUpdateTimer({ longRestMin: n })} />
                  <NumField label="Rounds" value={settings.rounds} min={1} max={12} disabled={locked} onChange={(n) => onUpdateTimer({ rounds: n })} />
                  <NumField label="Long rest every" value={settings.longEvery} min={2} max={12} disabled={locked} onChange={(n) => onUpdateTimer({ longEvery: n })} />
                  <div className="flex flex-col justify-end">
                    <span className="field-label">Session length</span>
                    <div className="field flex items-center justify-between gap-1 !bg-accent-soft"><span className="text-[11.5px] font-medium text-muted">Total</span><span className="nums text-[12.5px] font-bold text-ink">{durationLabel(focusTotal / 60)}</span></div>
                  </div>
                </div>
                <div className="mt-4 space-y-2.5 rounded-2xl border border-line bg-recessed/40 p-3.5">
                  <div className="flex items-center justify-between gap-3"><div><p className="text-[12.5px] font-semibold text-ink">Auto-start breaks</p><p className="text-[11px] font-medium text-muted">Rest begins the moment focus ends</p></div><Toggle checked={settings.autoStartBreaks} onChange={(v) => onUpdateTimer({ autoStartBreaks: v })} label="Auto-start breaks" /></div>
                  <div className="flex items-center justify-between gap-3 border-t border-line pt-2.5"><div><p className="text-[12.5px] font-semibold text-ink">Auto-start next round</p><p className="text-[11px] font-medium text-muted">Begin work again after a break</p></div><Toggle checked={settings.autoStartWork} onChange={(v) => onUpdateTimer({ autoStartWork: v })} label="Auto-start next round" /></div>
                </div>
              </>
            ) : null}

            {engine.mode === "countdown" ? (
              <div className="grid grid-cols-2 gap-3">
                <NumField label="Countdown (min)" value={settings.countdownMin} min={1} max={180} disabled={locked} onChange={(n) => onUpdateTimer({ countdownMin: n })} />
                <div className="flex flex-col justify-end"><span className="field-label">Finishes at</span>
                  <div className="field nums flex items-center !bg-accent-soft text-[12.5px] font-bold text-ink">
                    {new Date(Date.now() + settings.countdownMin * 60000).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace(" ", "")}
                  </div>
                </div>
                <p className="col-span-2 text-[11.5px] font-medium leading-relaxed text-muted">Use it for tea, a power nap, a focused sprint or anything that needs a clear finish line.</p>
              </div>
            ) : null}

            {engine.mode === "stopwatch" ? (
              <div className="rounded-2xl border border-dashed border-line px-4 py-6 text-center">
                <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-accent-soft text-accent"><Icon name="clock" className="h-4 w-4" /></span>
                <p className="mt-2.5 text-[13px] font-semibold text-ink">No settings to fiddle with.</p>
                <p className="mx-auto mt-1 max-w-[230px] text-[11.5px] font-medium leading-relaxed text-muted">The stopwatch counts up quietly. Pause, reset, or send it to the floating drawer while you work.</p>
              </div>
            ) : null}

            {engine.mode === "workout" ? (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <NumField label="Work (sec)" value={settings.workoutWorkSec} min={5} max={600} step={5} disabled={locked} onChange={(n) => onUpdateTimer({ workoutWorkSec: n })} />
                  <NumField label="Rest (sec)" value={settings.workoutRestSec} min={5} max={300} step={5} disabled={locked} onChange={(n) => onUpdateTimer({ workoutRestSec: n })} />
                  <NumField label="Rounds" value={settings.workoutRounds} min={1} max={30} disabled={locked} onChange={(n) => onUpdateTimer({ workoutRounds: n })} />
                  <div className="flex flex-col justify-end"><span className="field-label">Session length</span>
                    <div className="field flex items-center justify-between gap-1 !bg-accent-soft"><span className="text-[11.5px] font-medium text-muted">Total</span><span className="nums text-[12.5px] font-bold text-ink">{durationLabel(workoutTotal / 60)}</span></div>
                  </div>
                </div>
                <div className="mt-4 space-y-2.5 rounded-2xl border border-line bg-recessed/40 p-3.5">
                  <div className="flex items-center justify-between gap-3"><div><p className="text-[12.5px] font-semibold text-ink">Auto-start rest</p><p className="text-[11px] font-medium text-muted">Recovery starts on its own</p></div><Toggle checked={settings.autoStartBreaks} onChange={(v) => onUpdateTimer({ autoStartBreaks: v })} label="Auto-start rest" /></div>
                  <div className="flex items-center justify-between gap-3 border-t border-line pt-2.5"><div><p className="text-[12.5px] font-semibold text-ink">Auto-start next set</p><p className="text-[11px] font-medium text-muted">Keep moving without a tap</p></div><Toggle checked={settings.autoStartWork} onChange={(v) => onUpdateTimer({ autoStartWork: v })} label="Auto-start next set" /></div>
                </div>
              </>
            ) : null}
          </div>

          <div className="mt-4 border-t border-line pt-4">
            <span className="field-label">Completion sound</span>
            <div className="flex items-center gap-2">
              <label htmlFor="timer-sound" className="sr-only">Completion sound</label>
              <select id="timer-sound" value={settings.sound} onChange={(e) => onUpdateTimer({ sound: e.target.value as TimerSettings["sound"] })} className="field">
                {SOUNDS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
              <button type="button" onClick={() => playTimerSound(settings.sound)} disabled={settings.sound === "none"} aria-label="Preview completion sound" className="btn btn-soft btn-sm shrink-0">
                <Icon name="volume" className="h-3.5 w-3.5" />Test
              </button>
            </div>
            <p className="mt-2 text-[11px] font-medium text-muted">Synthesised in your browser with Web Audio — no downloads.</p>
          </div>
        </Panel>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow">Time orbit</p>
          <h2 className="mt-1 font-serif text-[1.45rem] tracking-[-0.025em] text-ink">Planned time, lived time</h2>
        </div>
        <FilterPills options={[{ value: "clock", label: "Orbit clock" }, { value: "week", label: "Orbit week" }]} value={orbitTab} onChange={setOrbitTab} />
      </div>
      <div className="mt-3">{orbitTab === "clock" ? <OrbitClock workspace={workspace} todayStr={todayStr} /> : <OrbitWeek workspace={workspace} todayStr={todayStr} />}</div>

      {immersive ? (
        <div role="dialog" aria-modal="true" aria-label="Immersive timer" className="fixed inset-0 z-[160] flex flex-col overflow-y-auto"
          style={{ background: "radial-gradient(70rem 46rem at 50% 12%, color-mix(in srgb, var(--accent-soft) 78%, transparent), transparent 68%), var(--canvas)" }}>
          <div className="flex items-center justify-between gap-3 px-5 py-4 sm:px-8">
            <span className="inline-flex items-center gap-2 font-serif text-[1.25rem] tracking-[-0.04em] text-ink"><span className="h-2 w-2 rounded-full bg-accent" />plot. <span className="font-sans text-[11.5px] font-semibold uppercase tracking-[0.14em] text-muted">Immersive timer</span></span>
            <button type="button" onClick={exitImmersive} className="btn btn-soft btn-sm"><Icon name="minimize" className="h-3.5 w-3.5" />Exit immersive</button>
          </div>
          <div className="flex flex-1 flex-col items-center justify-center px-4 py-6">
            <TimerFace engine={engine} variant="immersive" />
            <p className="mt-7 max-w-sm text-center text-[12px] font-medium leading-relaxed text-muted">
              {engine.running ? "Everything else can wait. The dial will call you back when it is time." : "Take a breath, settle in, and begin when it feels right."}
            </p>
          </div>
        </div>
      ) : null}

      <div className={cx("overlay-group fixed inset-0 z-[145]", drawer ? "pointer-events-auto" : "pointer-events-none")} data-open={drawer} aria-hidden={!drawer}>
        <button type="button" tabIndex={drawer ? 0 : -1} onClick={() => setDrawer(false)} aria-label="Close floating timer" className="absolute inset-0 h-full w-full cursor-default" style={{ background: "color-mix(in srgb, var(--ink) 30%, transparent)", backdropFilter: "blur(3px)" }} />
        <aside aria-label="Floating timer" className={cx("absolute right-0 top-0 flex h-full w-[min(370px,94vw)] flex-col overflow-y-auto border-l border-line bg-surface p-5 shadow-[var(--shadow-float)] transition-transform duration-300 ease-[cubic-bezier(.22,1,.36,1)] sm:p-6", drawer ? "translate-x-0" : "translate-x-full")}>
          <div className="flex items-start justify-between gap-3">
            <div><p className="eyebrow mb-1">Floating timer</p><h2 className="font-serif text-[1.35rem] tracking-[-0.025em] text-ink">Keeps ticking while you wander.</h2></div>
            <button type="button" onClick={() => setDrawer(false)} aria-label="Close floating timer" className="btn btn-ghost btn-icon h-9 w-9 shrink-0"><Icon name="x" className="h-4 w-4" /></button>
          </div>
          <div className="mt-5 flex flex-1 flex-col items-center justify-center rounded-[22px] border border-line bg-recessed/35 py-6">
            <TimerFace engine={engine} variant="compact" />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <div className="rounded-2xl border border-line bg-surface p-3"><p className="eyebrow !text-[10px]">Mode</p><p className="mt-1 text-[12.5px] font-semibold text-ink">{engine.phaseLabel}</p></div>
            <div className="rounded-2xl border border-line bg-surface p-3"><p className="eyebrow !text-[10px]">Progress</p><p className="nums mt-1 text-[12.5px] font-semibold text-ink">{Math.round(engine.progress)}%</p></div>
          </div>
          <div className="mt-4 space-y-2">
            {MODES.map((m) => (
              <button key={m.id} type="button" onClick={() => engine.setMode(m.id)}
                className={cx("flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-[12.5px] font-semibold transition-colors", engine.mode === m.id ? "bg-accent-soft text-ink" : "text-muted hover:bg-recessed hover:text-ink")}>
                <span className="flex items-center gap-2"><Icon name={m.icon} className="h-3.5 w-3.5" />{m.label}</span>
                {engine.mode === m.id ? <span className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-accent">Active</span> : null}
              </button>
            ))}
          </div>
          <button type="button" onClick={enterImmersive} className="btn btn-soft mt-4 w-full"><Icon name="maximize" className="h-4 w-4" />Open immersive mode</button>
        </aside>
      </div>
    </div>
  );
}
