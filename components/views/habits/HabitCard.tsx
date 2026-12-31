"use client";

import { useState } from "react";
import type { HabitLogRow, HabitStat, RestPassRow } from "@/lib/types";
import { addDays } from "@/lib/dates";
import { Icon, type IconName } from "../../icons";
import { CheckButton, Panel, ProgressBar } from "../../ui";

const PLANT_ICON: Record<string, IconName> = { bonsai: "leaf", fern: "leaf", monstera: "leaf", cactus: "leaf" };

export function HabitCard({
  habit, logs, restPasses, todayStr, availablePasses, onToggle, onSpendPass, onDelete, onTogglePause, onToggleFavorite,
}: {
  habit: HabitStat; logs: HabitLogRow[]; restPasses: RestPassRow[]; todayStr: string; availablePasses: number;
  onToggle: (id: string) => void; onSpendPass: (id: string) => void; onDelete: (id: string) => void;
  onTogglePause: (id: string) => void; onToggleFavorite: (id: string) => void;
}) {
  const [starKey, setStarKey] = useState(0);
  const doneDates = new Set(logs.filter((l) => l.habit_id === habit.id).map((l) => l.completed_date));
  const passDates = new Set(restPasses.filter((p) => p.habit_id === habit.id).map((p) => p.pass_date));
  const trackedDays = Math.max(1, habit.trackedDays);
  const pct = Math.min(100, Math.round((habit.completedDays / trackedDays) * 100));
  const days = Array.from({ length: 28 }, (_, i) => addDays(todayStr, i - 27));

  return (
    <Panel className={`group flex flex-col p-5 transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-line-strong ${habit.paused ? "opacity-85" : ""}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
            <Icon name={PLANT_ICON[habit.plant_type ?? "fern"] ?? "leaf"} className="h-[18px] w-[18px]" />
          </span>
          <div className="min-w-0">
            <p className="eyebrow !text-[10px]">{habit.category}</p>
            <h3 className={`truncate text-[14px] font-semibold leading-snug text-ink ${habit.completedToday ? "text-muted" : ""}`}>{habit.title}</h3>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <button type="button" aria-label={habit.favorite ? `Unfavourite ${habit.title}` : `Favourite ${habit.title}`} aria-pressed={habit.favorite}
            onClick={() => { setStarKey((k) => k + 1); onToggleFavorite(habit.id); }}
            className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors duration-150 hover:bg-recessed ${habit.favorite ? "text-accent" : "text-muted hover:text-ink"}`}>
            <span key={starKey} className={habit.favorite ? "star-pop inline-flex" : "inline-flex"}>
              <Icon name="star" className="h-4 w-4" strokeWidth={habit.favorite ? 2 : 1.6} style={habit.favorite ? { fill: "currentColor" } : undefined} />
            </span>
          </button>
          <button type="button" aria-label={`Delete ${habit.title}`} onClick={() => onDelete(habit.id)}
            className="flex h-8 w-8 items-center justify-center rounded-full text-muted transition-colors duration-150 hover:bg-recessed hover:text-ink">
            <Icon name="trash" className="h-[15px] w-[15px]" />
          </button>
        </div>
      </div>

      <div className="mt-4 flex items-end justify-between gap-3">
        <div>
          <p className="font-serif text-[2rem] leading-none tracking-[-0.04em] text-ink">
            <span className="nums">{habit.currentStreak}</span>
            <span className="ml-1.5 font-sans text-[12px] font-semibold tracking-normal text-muted">day streak</span>
          </p>
          <p className="mt-1.5 text-[11.5px] font-medium text-muted">
            Best <span className="nums font-semibold text-ink">{habit.bestStreak}</span> days
            {habit.paused ? <span className="ml-2 rounded-full bg-recessed px-2 py-0.5 text-[10.5px] font-semibold text-muted">Paused</span> : null}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <CheckButton checked={habit.completedToday} disabled={habit.paused} onChange={() => onToggle(habit.id)}
            label={`${habit.completedToday ? "Untick" : "Tick"} ${habit.title} for today`} className="!h-10 !w-10 !rounded-[13px]" />
          <span className="text-[10.5px] font-semibold text-muted">{habit.completedToday ? "Done today" : habit.paused ? "Resting" : "Tap to tick"}</span>
        </div>
      </div>

      <div className="mt-4">
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-[11px] font-semibold text-muted">% of tracked days</span>
          <span className="nums text-[11.5px] font-bold text-ink">{pct}%</span>
        </div>
        <ProgressBar value={pct} label={`${habit.title} completion rate`} height={6} />
      </div>

      <div className="mt-4 rounded-2xl border border-line bg-recessed/45 p-2.5">
        <div className="grid grid-cols-7 gap-1.5" aria-label={`Last 28 days for ${habit.title}`}>
          {days.map((date) => {
            const done = doneDates.has(date), pass = passDates.has(date), future = date > todayStr;
            return (
              <span key={date} title={`${date}: ${done ? "Completed" : pass ? "Rest pass" : future ? "Upcoming" : "Missed"}`}
                className="aspect-square w-full rounded-[5px] transition-transform duration-150 hover:scale-110"
                style={{
                  background: done ? "var(--accent)" : pass ? "var(--water)" : "var(--recessed)",
                  border: date === todayStr ? "1.5px solid var(--ink)" : "1px solid color-mix(in srgb, var(--line) 65%, transparent)",
                  opacity: future ? 0.42 : 1,
                }} />
            );
          })}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] font-medium text-muted">
          <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-[3px]" style={{ background: "var(--accent)" }} />Done</span>
          <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-[3px]" style={{ background: "var(--water)" }} />Rest pass</span>
          <span className="ml-auto nums">{habit.completedDays}/{trackedDays} days</span>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3.5">
        <button type="button" onClick={() => onTogglePause(habit.id)} aria-pressed={habit.paused} className="btn btn-ghost btn-sm px-2">
          <Icon name={habit.paused ? "play" : "pause"} className="h-3.5 w-3.5" />{habit.paused ? "Resume streak" : "Pause streak"}
        </button>
        {habit.missedYesterday && !habit.paused && availablePasses > 0 ? (
          <button type="button" onClick={() => onSpendPass(habit.id)} className="btn btn-soft btn-sm">
            <Icon name="droplet" className="h-3.5 w-3.5 text-water" />Free rest pass
          </button>
        ) : (
          <span className="nums px-1 text-[11px] font-medium text-muted">{habit.usedPasses} {habit.usedPasses === 1 ? "pass" : "passes"} used</span>
        )}
      </div>
    </Panel>
  );
}
