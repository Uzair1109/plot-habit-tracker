"use client";

import type { DailyTracker, HabitStat, MoodOption, WorkspaceData } from "@/lib/types";
import { TRACKER_LEVELS } from "@/lib/types";
import { emptyDaily } from "@/lib/defaults";
import { formatMediumDate } from "@/lib/dates";
import { Icon } from "../../icons";
import { CardHead, CheckButton, Panel, PopNumber } from "../../ui";

function LevelPills({ value, onChange, label }: { value: MoodOption | null; onChange: (next: MoodOption) => void; label: string }) {
  return (
    <div className="grid grid-cols-4 gap-1.5" role="group" aria-label={label}>
      {TRACKER_LEVELS.map((level) => {
        const active = value === level;
        return (
          <button key={level} type="button" aria-pressed={active} onClick={() => onChange(level)}
            className={`whitespace-nowrap rounded-full border px-1 py-1.5 text-[11.5px] font-semibold transition-all duration-200 active:scale-95 ${active ? "border-accent bg-accent text-on-accent shadow-[0_8px_14px_-10px_color-mix(in_srgb,var(--accent)_70%,transparent)]" : "border-line bg-recessed text-muted hover:border-line-strong hover:text-ink"}`}>
            {level}
          </button>
        );
      })}
    </div>
  );
}

export function TrackersCard({
  workspace, selectedDate, todayStr, habitStats, onToggleHabit, onUpdateDaily, onToggleSupplement, onGoHabits,
}: {
  workspace: WorkspaceData; selectedDate: string; todayStr: string; habitStats: HabitStat[];
  onToggleHabit: (id: string) => void; onUpdateDaily: (date: string, patch: Partial<DailyTracker>) => void;
  onToggleSupplement: (stepId: string, date: string) => void; onGoHabits: () => void;
}) {
  const tracker = workspace.daily[selectedDate] ?? emptyDaily();
  const logToday = new Set(workspace.routineLog[selectedDate] ?? []);
  const supplementSteps = workspace.routines.filter((r) => r.area === "supplements").flatMap((r) => r.steps);
  const water = Math.min(8, Math.max(0, tracker.water));
  const setWater = (next: number) => onUpdateDaily(selectedDate, { water: Math.max(0, Math.min(12, next)) });
  const quickHabits = habitStats.slice(0, 5);
  const isToday = selectedDate === todayStr;

  return (
    <Panel className="flex flex-col p-5 sm:p-6 lg:col-span-5 lg:row-span-2">
      <CardHead eyebrow="Trackers" title={isToday ? "Today's rhythm" : formatMediumDate(selectedDate)}
        action={<span className="chip"><Icon name="droplet" className="h-3 w-3" /><span className="nums">{water}/8</span> water</span>} />

      <div className="mt-5">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-[12.5px] font-semibold text-ink">Water intake</p>
            <p className="mt-0.5 text-[11.5px] font-medium text-muted">Eight small glasses, one at a time.</p>
          </div>
          <p className="shrink-0 whitespace-nowrap font-serif text-[1.55rem] leading-none tracking-[-0.03em] text-ink">
            <PopNumber value={water} /><span className="nums text-[13px] font-sans font-semibold text-muted"> / 8</span>
          </p>
        </div>
        <div className="mt-3.5 grid grid-cols-8 gap-1.5" role="group" aria-label="Water intake counter">
          {Array.from({ length: 8 }, (_, i) => {
            const filled = i < water;
            return (
              <button key={i} type="button" aria-label={`${filled ? "Remove" : "Add"} glass ${i + 1}`} aria-pressed={filled}
                onClick={() => setWater(filled && i === water - 1 ? i : i + 1)}
                className={`flex h-10 items-center justify-center rounded-[12px] border transition-all duration-200 active:scale-90 ${filled ? "border-transparent text-on-accent shadow-[0_8px_14px_-10px_color-mix(in_srgb,var(--water)_75%,transparent)]" : "border-line bg-recessed text-muted hover:-translate-y-0.5 hover:border-line-strong hover:text-ink"}`}
                style={filled ? { background: "var(--water)" } : undefined}>
                <Icon name="droplet" className="h-4 w-4" />
              </button>
            );
          })}
        </div>
        <div className="mt-2 flex items-center justify-between">
          <button type="button" onClick={() => setWater(water - 1)} disabled={water <= 0} className="btn btn-ghost btn-sm px-2.5" aria-label="Remove one glass"><Icon name="minus" className="h-3.5 w-3.5" />Less</button>
          <button type="button" onClick={() => setWater(water + 1)} disabled={water >= 8} className="btn btn-ghost btn-sm px-2.5" aria-label="Add one glass"><Icon name="plus" className="h-3.5 w-3.5" />Glass</button>
        </div>
      </div>

      <div className="mt-5 border-t border-line pt-4">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <p className="text-[12.5px] font-semibold text-ink">Mood</p>
          <span className="text-[11px] font-medium text-muted">How the inside feels</span>
        </div>
        <LevelPills value={tracker.mood} onChange={(next) => onUpdateDaily(selectedDate, { mood: next })} label="Mood" />
        <div className="mb-2.5 mt-4 flex items-center justify-between gap-2">
          <p className="text-[12.5px] font-semibold text-ink">Energy</p>
          <span className="text-[11px] font-medium text-muted">What the body can give</span>
        </div>
        <LevelPills value={tracker.energy} onChange={(next) => onUpdateDaily(selectedDate, { energy: next })} label="Energy" />
      </div>

      <div className="mt-5 border-t border-line pt-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="text-[12.5px] font-semibold text-ink">Supplements</p>
          <span className="nums text-[11px] font-semibold text-muted">{supplementSteps.filter((s) => logToday.has(s.id) || tracker.supplements.includes(s.id)).length} / {supplementSteps.length}</span>
        </div>
        {supplementSteps.length === 0 ? (
          <p className="text-[12px] font-medium text-muted">Add supplements from the Routines tab.</p>
        ) : (
          <ul className="space-y-1.5">
            {supplementSteps.map((step) => {
              const checked = logToday.has(step.id) || tracker.supplements.includes(step.id);
              return (
                <li key={step.id} className="flex items-center gap-2.5 rounded-xl px-1 py-1">
                  <CheckButton size="sm" checked={checked} onChange={() => onToggleSupplement(step.id, selectedDate)} label={`${checked ? "Untick" : "Tick"} ${step.title}`} />
                  <span className={`min-w-0 flex-1 truncate text-[12.5px] font-medium ${checked ? "text-muted line-through decoration-line-strong" : "text-ink"}`}>{step.title}</span>
                  {step.note ? <span className="hidden shrink-0 rounded-full bg-recessed px-2 py-0.5 text-[10.5px] font-medium text-muted sm:inline">{step.note}</span> : null}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="mt-5 flex flex-1 flex-col border-t border-line pt-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="text-[12.5px] font-semibold text-ink">Quick habits</p>
          <button type="button" onClick={onGoHabits} className="link-arrow"><span>All habits</span><Icon name="arrowRight" className="h-3.5 w-3.5" /></button>
        </div>
        {quickHabits.length === 0 ? (
          <p className="text-[12px] font-medium text-muted">No habits planted yet. Add one in Habits.</p>
        ) : (
          <ul className="space-y-2">
            {quickHabits.map((habit) => (
              <li key={habit.id} className="flex items-center gap-2.5">
                <CheckButton checked={habit.completedToday} disabled={!isToday || habit.paused} onChange={() => onToggleHabit(habit.id)} label={`${habit.completedToday ? "Untick" : "Tick"} ${habit.title}`} />
                <span className={`min-w-0 flex-1 truncate text-[12.5px] font-medium ${habit.completedToday ? "text-muted line-through decoration-line-strong" : "text-ink"}`}>{habit.title}</span>
                <span className="nums shrink-0 whitespace-nowrap text-[11px] font-semibold text-muted"><Icon name="flame" className="mr-1 inline h-3 w-3 text-accent" />{habit.currentStreak}d</span>
              </li>
            ))}
          </ul>
        )}
        {!isToday ? <p className="mt-3 text-[11.5px] font-medium text-muted">Habits can only be ticked for today. You are viewing {formatMediumDate(selectedDate)}.</p> : null}
      </div>
    </Panel>
  );
}
