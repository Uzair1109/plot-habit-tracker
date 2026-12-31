import { emptyDaily } from "./defaults";
import { monthKey, uid } from "./dates";
import { defaultHabitMeta } from "./habit-stats";
import type {
  BlockCategory, DailyTracker, Priority, TaskCategory, TimerSettings, WorkspaceData,
} from "./types";

export function updateDailyTracker(workspace: WorkspaceData, date: string, patch: Partial<DailyTracker>): { workspace: WorkspaceData; tracker: DailyTracker } {
  const current = workspace.daily[date] ?? emptyDaily();
  const next: DailyTracker = {
    ...current, ...patch,
    reflection: patch.reflection ? { ...current.reflection, ...patch.reflection } : current.reflection,
  };
  return { workspace: { ...workspace, daily: { ...workspace.daily, [date]: next } }, tracker: next };
}

/** Toggles a routine step for one date; supplement steps also mirror into the daily tracker. */
export function toggleRoutineStepForDate(workspace: WorkspaceData, stepId: string, date: string): WorkspaceData {
  const log = new Set(workspace.routineLog[date] ?? []);
  const isSupp = workspace.routines.some((r) => r.area === "supplements" && r.steps.some((s) => s.id === stepId));
  const removing = log.has(stepId);
  if (removing) log.delete(stepId); else log.add(stepId);
  const routineLog = { ...workspace.routineLog, [date]: Array.from(log) };
  if (!isSupp) return { ...workspace, routineLog };
  const tracker = workspace.daily[date] ?? emptyDaily();
  const supplements = removing ? tracker.supplements.filter((id) => id !== stepId) : Array.from(new Set([...tracker.supplements, stepId]));
  return { ...workspace, routineLog, daily: { ...workspace.daily, [date]: { ...tracker, supplements } } };
}

export function addTask(workspace: WorkspaceData, input: { title: string; dueDate: string; category: TaskCategory; priority: Priority }, todayStr: string): WorkspaceData {
  const task = {
    id: uid("task"), title: input.title, dueDate: input.dueDate, category: input.category,
    completed: false, completedAt: null, priority: input.priority, createdAt: todayStr,
  };
  return { ...workspace, tasks: [...workspace.tasks, task] };
}

export function toggleTask(workspace: WorkspaceData, id: string, todayStr: string): WorkspaceData {
  return {
    ...workspace,
    tasks: workspace.tasks.map((t) => (t.id === id
      ? { ...t, completed: !t.completed, completedAt: !t.completed ? todayStr : null }
      : t)),
  };
}

export function deleteTask(workspace: WorkspaceData, id: string): WorkspaceData {
  return { ...workspace, tasks: workspace.tasks.filter((t) => t.id !== id) };
}

export function addBlock(workspace: WorkspaceData, input: { date: string; title: string; start: number; end: number; category: BlockCategory }): WorkspaceData {
  const block = { id: uid("blk"), ...input, kind: "planned" as const };
  return { ...workspace, blocks: [...workspace.blocks, block] };
}

export function updateTimerSettings(workspace: WorkspaceData, patch: Partial<TimerSettings>): WorkspaceData {
  return { ...workspace, timer: { ...workspace.timer, ...patch } };
}

export function incrementWorkout(workspace: WorkspaceData, todayStr: string): WorkspaceData {
  const month = monthKey(todayStr);
  const stat = workspace.monthStats[month] ?? { workouts: 0, learningHours: 0, booksFinished: 0 };
  return { ...workspace, monthStats: { ...workspace.monthStats, [month]: { ...stat, workouts: stat.workouts + 1 } } };
}

export function ensureHabitMeta(workspace: WorkspaceData, habitId: string): WorkspaceData {
  if (workspace.habitMeta[habitId]) return workspace;
  return { ...workspace, habitMeta: { ...workspace.habitMeta, [habitId]: defaultHabitMeta() } };
}

export function toggleHabitPause(workspace: WorkspaceData, habitId: string, todayStr: string): WorkspaceData {
  const meta = workspace.habitMeta[habitId] ?? defaultHabitMeta();
  const next = meta.paused
    ? { ...meta, paused: false, pausedOn: null }
    : { ...meta, paused: true, pausedOn: todayStr };
  return { ...workspace, habitMeta: { ...workspace.habitMeta, [habitId]: next } };
}

export function toggleHabitFavorite(workspace: WorkspaceData, habitId: string): WorkspaceData {
  const meta = workspace.habitMeta[habitId] ?? defaultHabitMeta();
  return { ...workspace, habitMeta: { ...workspace.habitMeta, [habitId]: { ...meta, favorite: !meta.favorite } } };
}

export function removeHabitMeta(workspace: WorkspaceData, habitId: string): WorkspaceData {
  const habitMeta = { ...workspace.habitMeta };
  delete habitMeta[habitId];
  return { ...workspace, habitMeta };
}
