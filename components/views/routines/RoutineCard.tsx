"use client";

import { useEffect, useRef, useState } from "react";
import type { Routine } from "@/lib/types";
import { Icon, type IconName } from "../../icons";
import { CardHead, CheckButton, Panel, Ring } from "../../ui";

const DAY_LABELS = ["S", "M", "T", "W", "T", "F", "S"];
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function RoutineCard({
  routine, logToday, todayDow, showDays = true, icon, onToggleStep, onAddStep, onRemoveStep, onToggleDay,
}: {
  routine: Routine; logToday: Set<string>; todayDow: number; showDays?: boolean; icon: IconName;
  onToggleStep: (stepId: string) => void; onAddStep: (title: string) => void; onRemoveStep: (stepId: string) => void; onToggleDay: (day: number) => void;
}) {
  const [stepTitle, setStepTitle] = useState("");
  const [shake, setShake] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const done = routine.steps.filter((s) => logToday.has(s.id)).length;
  const total = routine.steps.length;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  const scheduledToday = routine.days.includes(todayDow);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!stepTitle.trim()) {
      setShake(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setShake(false), 360);
      return;
    }
    onAddStep(stepTitle.trim());
    setStepTitle("");
  };

  return (
    <Panel className="flex flex-col p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2.5">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent"><Icon name={icon} className="h-4 w-4" /></span>
          <div className="min-w-0">
            <p className="eyebrow !text-[10px]">{routine.area === "self-care" ? "Self-care ritual" : "Daily supplement"}</p>
            <h3 className="font-serif text-[1.32rem] leading-tight tracking-[-0.025em] text-ink">{routine.title}</h3>
            <p className="mt-0.5 text-[11.5px] font-medium text-muted">{routine.subtitle}</p>
          </div>
        </div>
        <Ring value={pct} size={58} stroke={5.5} color={routine.area === "supplements" ? "var(--water)" : "var(--progress)"} ariaLabel={`${routine.title} today: ${pct} percent`}>
          <span className="nums text-[11.5px] font-bold text-ink">{pct}%</span>
        </Ring>
      </div>

      {showDays ? (
        <div className="mt-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1" role="group" aria-label={`${routine.title} schedule`}>
            {DAY_LABELS.map((label, day) => {
              const active = routine.days.includes(day), isToday = day === todayDow;
              return (
                <button key={day} type="button" onClick={() => onToggleDay(day)} aria-pressed={active} aria-label={`${DAY_NAMES[day]}${isToday ? " (today)" : ""}`}
                  className="flex h-7 w-7 items-center justify-center rounded-full border text-[10.5px] font-bold transition-all duration-200 active:scale-90"
                  style={{
                    background: active ? "var(--accent)" : "var(--recessed)", color: active ? "var(--on-accent)" : "var(--muted)",
                    borderColor: isToday ? "var(--ink)" : active ? "var(--accent)" : "var(--line)",
                    borderWidth: isToday ? 1.5 : 1,
                  }}>
                  {label}
                </button>
              );
            })}
          </div>
          <span className={`chip !text-[10.5px] ${scheduledToday ? "chip-accent" : ""}`}>{scheduledToday ? "Scheduled today" : "Rest day"}</span>
        </div>
      ) : (
        <div className="mt-4 flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-muted">Ticked automatically with your daily trackers.</span>
          <span className={`chip !text-[10.5px] ${scheduledToday ? "chip-accent" : ""}`}>{scheduledToday ? "Today" : "Rest day"}</span>
        </div>
      )}

      <div className="mt-4 flex-1">
        {total === 0 ? (
          <p className="rounded-2xl border border-dashed border-line px-4 py-5 text-center text-[12px] font-medium text-muted">No steps yet. Add the first small step below.</p>
        ) : (
          <ul className="space-y-0.5">
            {routine.steps.map((step) => {
              const checked = logToday.has(step.id);
              return (
                <li key={step.id} className="group flex items-center gap-2.5 rounded-xl px-1.5 py-1.5 transition-colors duration-150 hover:bg-recessed/55">
                  <CheckButton checked={checked} onChange={() => onToggleStep(step.id)} label={`${checked ? "Untick" : "Tick"} ${step.title}`} />
                  <div className="min-w-0 flex-1">
                    <p className={`truncate text-[12.5px] leading-snug ${checked ? "font-medium text-muted line-through decoration-line-strong" : "font-semibold text-ink"}`}>{step.title}</p>
                    {step.note ? <p className="truncate text-[10.5px] font-medium text-muted">{step.note}</p> : null}
                  </div>
                  <button type="button" onClick={() => onRemoveStep(step.id)} aria-label={`Remove step ${step.title}`}
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-muted opacity-100 transition-all hover:bg-surface hover:text-ink sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100">
                    <Icon name="x" className="h-3 w-3" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <form onSubmit={submit} className={`mt-3 flex items-center gap-1.5 border-t border-line pt-3.5 ${shake ? "shake" : ""}`}>
        <label htmlFor={`step-add-${routine.id}`} className="sr-only">Add a step to {routine.title}</label>
        <input id={`step-add-${routine.id}`} value={stepTitle} onChange={(e) => setStepTitle(e.target.value)} placeholder="Add a step…" maxLength={60}
          className="field min-w-0 flex-1" style={{ paddingTop: 7, paddingBottom: 7 }} />
        <button type="submit" aria-label={`Add step to ${routine.title}`} className="btn btn-soft btn-icon h-8 w-8 shrink-0"><Icon name="plus" className="h-3.5 w-3.5" /></button>
      </form>
    </Panel>
  );
}
