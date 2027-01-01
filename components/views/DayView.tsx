"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { DailyTracker, HabitLogRow, HabitStat, Priority, TaskCategory, WorkspaceData } from "@/lib/types";
import {
  addDays, formatCurrency, formatLongDate, getWeekDays, monthKey, shiftMonthKey,
} from "@/lib/dates";
import { emptyDaily } from "@/lib/defaults";
import { cleanDisplayName } from "@/lib/display-name";
import { Icon } from "../icons";
import { PageHeading, Panel, PopNumber } from "../ui";
import { CategoryCard, FocusCard } from "./day/FocusCards";
import { ScheduleCard } from "./day/ScheduleCard";
import { TrackersCard } from "./day/TrackersCard";
import { TasksCard } from "./day/TasksCard";
import { ReflectionCard } from "./day/ReflectionCard";

interface Kpi { label: string; value: string; delta: { text: string; up: boolean } | null; note: string; }

function pctDelta(current: number, previous: number): { text: string; up: boolean } {
  if (previous === 0) return { text: current === 0 ? "0%" : current > 0 ? "+100%" : "−100%", up: current >= 0 };
  const d = Math.round(((current - previous) / Math.abs(previous)) * 100);
  return { text: `${d >= 0 ? "+" : "−"}${Math.abs(d)}%`, up: d >= 0 };
}

function daysInMonthKey(key: string): number {
  const [y, m] = key.split("-").map(Number);
  return new Date(y, m, 0, 12).getDate();
}

export default function DayView({
  workspace, habitStats, logs, todayStr, displayName, onSaveDisplayName, onToggleHabit, onUpdateDaily, onToggleSupplement,
  onAddTask, onToggleTask, onDeleteTask, onAddBlock, onOpenTimer, onGoTab,
}: {
  workspace: WorkspaceData; habitStats: HabitStat[]; logs: HabitLogRow[]; todayStr: string;
  /** Effective display name (custom → account fallback → empty). */
  displayName: string; onSaveDisplayName: (name: string) => void;
  onToggleHabit: (id: string) => void; onUpdateDaily: (date: string, patch: Partial<DailyTracker>) => void;
  onToggleSupplement: (stepId: string, date: string) => void;
  onAddTask: (input: { title: string; dueDate: string; category: TaskCategory; priority: Priority }) => void;
  onToggleTask: (id: string) => void; onDeleteTask: (id: string) => void;
  onAddBlock: (input: { date: string; title: string; start: number; end: number; category: WorkspaceData["blocks"][number]["category"] }) => void;
  onOpenTimer: () => void; onGoTab: (tab: "goals" | "habits" | "routines") => void;
}) {
  const [weekAnchor, setWeekAnchor] = useState(todayStr);
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const weekDays = useMemo(() => getWeekDays(weekAnchor), [weekAnchor]);
  const tracker = workspace.daily[selectedDate] ?? emptyDaily();
  const selectedIsToday = selectedDate === todayStr;

  const shiftWeek = (direction: -1 | 1) => {
    const nextAnchor = addDays(weekAnchor, direction * 7);
    setWeekAnchor(nextAnchor);
    setSelectedDate(getWeekDays(nextAnchor)[0].date);
  };
  const backToToday = () => { setWeekAnchor(todayStr); setSelectedDate(todayStr); };

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  // Inline display-name editor: Enter or the check saves, Escape or the x cancels, leaving the field saves too.
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(displayName);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const finishNameRef = useRef(false);
  useEffect(() => { if (!editingName) setNameDraft(displayName); }, [displayName, editingName]);
  useEffect(() => {
    if (!editingName) return;
    const input = nameInputRef.current;
    if (input) { input.focus(); input.select(); }
  }, [editingName]);
  const startNameEdit = () => { finishNameRef.current = false; setNameDraft(displayName); setEditingName(true); };
  const finishNameEdit = (next: string | null) => {
    if (finishNameRef.current) return;
    finishNameRef.current = true;
    setEditingName(false);
    if (next !== null) onSaveDisplayName(cleanDisplayName(next));
  };
  const greetingTitle = editingName ? (
    <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1.5 align-middle"
      onBlur={(e) => {
        if (finishNameRef.current) return;
        if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
        finishNameEdit(nameDraft);
      }}>
      {displayName ? <span>{greeting},</span> : null}
      <span className="inline-flex items-center gap-1.5 align-middle">
        <input ref={nameInputRef} value={nameDraft} onChange={(e) => setNameDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") { e.preventDefault(); finishNameEdit(nameDraft); }
            else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); finishNameEdit(null); }
          }}
          placeholder="Your name" aria-label="Display name" maxLength={40} autoComplete="off" spellCheck={false} className="greet-input" />
        <button type="button" onClick={() => finishNameEdit(nameDraft)} aria-label="Save display name" title="Save name" className="btn btn-primary btn-icon !h-8 !w-8"><Icon name="check" className="h-3.5 w-3.5" strokeWidth={2.4} /></button>
        <button type="button" onClick={() => finishNameEdit(null)} aria-label="Cancel name edit" title="Cancel" className="btn btn-soft btn-icon !h-8 !w-8"><Icon name="x" className="h-3.5 w-3.5" /></button>
      </span>
    </span>
  ) : displayName ? (
    <span>
      {greeting},{" "}
      <button type="button" onClick={startNameEdit} className="greet-name-btn" title="Edit display name" aria-label={`Edit display name, currently ${displayName}`}>
        <span>{displayName}.</span>
        <Icon name="pencil" className="greet-pencil h-[0.4em] w-[0.4em] self-center" />
      </button>
    </span>
  ) : (
    <span>
      {greeting}.
      <button type="button" onClick={startNameEdit} className="greet-add-btn ml-1" title="Add your name" aria-label="Add display name">
        <Icon name="pencil" className="h-4 w-4" />
      </button>
    </span>
  );

  const kpis = useMemo<Kpi[]>(() => {
    const thisMonth = monthKey(todayStr), prevMonth = shiftMonthKey(thisMonth, -1);
    const daysElapsed = Number(todayStr.slice(8, 10));
    const totalHabits = habitStats.length;

    const todayDoneHabits = habitStats.filter((h) => h.completedToday).length;
    const todayDoneTasks = workspace.tasks.filter((t) => t.completed && t.completedAt === todayStr).length;
    const todayWins = todayDoneHabits + todayDoneTasks + tracker.water + (workspace.routineLog[todayStr]?.length ?? 0);

    const doneMonth = workspace.tasks.filter((t) => t.completed && (t.completedAt ?? t.dueDate).startsWith(thisMonth)).length;
    const donePrev = workspace.tasks.filter((t) => t.completed && (t.completedAt ?? t.dueDate).startsWith(prevMonth)).length;

    const monthLogs = logs.filter((l) => monthKey(l.completed_date) === thisMonth).length;
    const prevLogs = logs.filter((l) => monthKey(l.completed_date) === prevMonth).length;
    const consistency = totalHabits * daysElapsed > 0 ? Math.min(100, Math.round((monthLogs / (totalHabits * daysElapsed)) * 100)) : 0;
    const prevConsistency = totalHabits > 0 ? Math.min(100, Math.round((prevLogs / (totalHabits * daysInMonthKey(prevMonth))) * 100)) : 0;

    const stats = workspace.monthStats[thisMonth] ?? { workouts: 0, learningHours: 0, booksFinished: 0 };
    const prevStats = workspace.monthStats[prevMonth] ?? { workouts: 0, learningHours: 0, booksFinished: 0 };
    const monthTx = workspace.transactions.filter((t) => t.date.startsWith(thisMonth));
    const income = monthTx.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
    const spent = monthTx.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
    const net = income - spent;
    const prevRow = workspace.financeHistory.find((r) => r.month === prevMonth);
    const prevNet = prevRow ? prevRow.income - prevRow.spent : 0;
    const signed = (n: number, unit = "") => `${n >= 0 ? "+" : "−"}${Math.abs(n)}${unit}`;
    const up = (current: number, previous: number) => ({ up: current >= previous });

    // A comparison only appears when the previous period holds real data to compare against.
    return [
      { label: "Today", value: String(todayWins), delta: null, note: "so far today" },
      { label: "Tasks done", value: String(doneMonth), delta: donePrev > 0 ? pctDelta(doneMonth, donePrev) : null, note: "this month" },
      { label: "Habit consistency", value: `${consistency}%`, delta: totalHabits > 0 && prevLogs > 0 ? pctDelta(consistency, prevConsistency) : null, note: "this month" },
      { label: "Workouts", value: String(stats.workouts), delta: prevStats.workouts > 0 ? { text: signed(stats.workouts - prevStats.workouts), ...up(stats.workouts, prevStats.workouts) } : null, note: "this month" },
      { label: "Net saved", value: formatCurrency(net, true), delta: prevRow ? pctDelta(net, prevNet) : null, note: "this month" },
      { label: "Learning hours", value: `${stats.learningHours}`, delta: prevStats.learningHours > 0 ? { text: signed(Number((stats.learningHours - prevStats.learningHours).toFixed(1)), "h"), ...up(stats.learningHours, prevStats.learningHours) } : null, note: "this month" },
      { label: "Books finished", value: String(stats.booksFinished), delta: prevStats.booksFinished > 0 ? { text: signed(stats.booksFinished - prevStats.booksFinished), ...up(stats.booksFinished, prevStats.booksFinished) } : null, note: "this month" },
    ];
  }, [habitStats, logs, todayStr, tracker.water, workspace]);

  return (
    <div className="animate-plot-in">
      <PageHeading kicker={formatLongDate(todayStr)} title={greetingTitle} description={workspace.profile.intention || undefined} plainTitle />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-1.5 rounded-full border border-line bg-surface p-1.5 shadow-[var(--shadow-card)]">
          <button type="button" onClick={() => shiftWeek(-1)} aria-label="Previous week" className="btn btn-ghost btn-icon h-8 w-8 shrink-0"><Icon name="chevronLeft" className="h-4 w-4" /></button>
          <div className="grid min-w-0 flex-1 grid-cols-7 gap-1">
            {weekDays.map((day) => {
              const active = selectedDate === day.date;
              return (
                <button key={day.date} type="button" onClick={() => setSelectedDate(day.date)} aria-pressed={active} aria-label={day.weekdayLong + " " + day.dayNum}
                  className={`relative flex min-w-0 flex-col items-center rounded-full px-1 py-1.5 transition-all duration-200 active:scale-95 ${active ? "bg-accent text-on-accent shadow-[0_8px_16px_-10px_color-mix(in_srgb,var(--accent)_70%,transparent)]" : "text-muted hover:bg-recessed hover:text-ink"}`}>
                  <span className="text-[10.5px] font-semibold uppercase tracking-[0.06em] opacity-80">{day.weekdayShort}</span>
                  <span className="nums mt-0.5 text-[14px] font-bold leading-none">{day.dayNum}</span>
                  <span className={`absolute bottom-1 h-1 w-1 rounded-full ${day.isToday ? (active ? "bg-on-accent" : "bg-accent") : "bg-transparent"}`} />
                </button>
              );
            })}
          </div>
          <button type="button" onClick={() => shiftWeek(1)} aria-label="Next week" className="btn btn-ghost btn-icon h-8 w-8 shrink-0"><Icon name="chevronRight" className="h-4 w-4" /></button>
        </div>
        <div className="flex shrink-0 items-center justify-between gap-2 sm:justify-end">
          <span className="text-[11.5px] font-medium text-muted">{selectedIsToday ? "You are viewing today" : `Viewing ${formatLongDate(selectedDate)}`}</span>
          {!selectedIsToday || weekAnchor !== todayStr ? <button type="button" onClick={backToToday} className="btn btn-soft btn-sm shrink-0">Back to today</button> : null}
        </div>
      </div>

      <Panel className="mb-4 overflow-hidden p-0" aria-label="Monthly summary">
        <div className="grid grid-cols-2 gap-px bg-line sm:grid-cols-4 xl:grid-cols-7">
          {kpis.map((kpi, i) => (
            <div key={kpi.label} className={`min-w-0 bg-surface p-3.5 sm:p-4 ${i === 6 ? "col-span-2 sm:col-span-2 xl:col-span-1" : ""}`}>
              <p className="truncate text-[10.5px] font-semibold uppercase tracking-[0.11em] text-muted">{kpi.label}</p>
              <p className="mt-1.5 font-serif text-[1.55rem] leading-none tracking-[-0.035em] text-ink"><PopNumber value={kpi.value} /></p>
              {kpi.delta ? (
                <p className={`mt-2 flex items-center gap-1 whitespace-nowrap text-[10.5px] font-semibold ${kpi.delta.up ? "text-accent" : "text-muted"}`}>
                  <Icon name={kpi.delta.up ? "trendUp" : "trendDown"} className="h-3.5 w-3.5 shrink-0" />
                  <span className="nums">{kpi.delta.text}</span><span className="font-medium text-muted">vs last month</span>
                </p>
              ) : (
                <p className="mt-2 flex items-center gap-1 whitespace-nowrap text-[10.5px] font-medium text-muted">
                  <span className="h-1 w-1 rounded-full bg-line-strong" />{kpi.note}
                </p>
              )}
            </div>
          ))}
        </div>
      </Panel>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <FocusCard workspace={workspace} todayStr={todayStr} onToggleTask={onToggleTask} onOpenTimer={onOpenTimer} />
        <TrackersCard workspace={workspace} selectedDate={selectedDate} todayStr={todayStr} habitStats={habitStats}
          onToggleHabit={onToggleHabit} onUpdateDaily={onUpdateDaily} onToggleSupplement={onToggleSupplement} onGoHabits={() => onGoTab("habits")} />
        <CategoryCard workspace={workspace} habitStats={habitStats} todayStr={todayStr} />
        <ScheduleCard workspace={workspace} selectedDate={selectedDate} todayStr={todayStr} onAddBlock={onAddBlock} />
        <TasksCard workspace={workspace} todayStr={todayStr} onAddTask={onAddTask} onToggleTask={onToggleTask} onDeleteTask={onDeleteTask} />
        <ReflectionCard workspace={workspace} selectedDate={selectedDate} todayStr={todayStr} onUpdateDaily={onUpdateDaily} />
      </div>
    </div>
  );
}
