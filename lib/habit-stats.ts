import { addDays } from "./dates";
import type { HabitLogRow, HabitMeta, HabitRow, HabitStat, RestPassRow, WorkspaceData } from "./types";

export function defaultHabitMeta(): HabitMeta {
  return { category: "Personal", paused: false, pausedOn: null, favorite: false };
}

/** Current run ending on `anchor`, or on the day before if `anchor` itself is empty. */
export function streakEndingOn(active: Set<string>, anchor: string): number {
  let cursor = active.has(anchor) ? anchor : addDays(anchor, -1);
  let count = 0;
  while (active.has(cursor)) { count++; cursor = addDays(cursor, -1); }
  return count;
}

export function bestStreak(active: Set<string>): number {
  const sorted = Array.from(active).sort();
  let best = 0, run = 0, prev: string | null = null;
  for (const date of sorted) {
    run = prev !== null && addDays(prev, 1) === date ? run + 1 : 1;
    if (run > best) best = run;
    prev = date;
  }
  return best;
}

export function buildHabitStats(
  workspace: WorkspaceData, habits: HabitRow[], logs: HabitLogRow[], restPasses: RestPassRow[], todayStr: string,
): HabitStat[] {
  const yesterday = addDays(todayStr, -1);
  return habits.map((habit) => {
    const meta = workspace.habitMeta[habit.id] ?? defaultHabitMeta();
    const habitLogs = logs.filter((l) => l.habit_id === habit.id);
    const habitPasses = restPasses.filter((p) => p.habit_id === habit.id);
    const active = new Set<string>();
    habitLogs.forEach((l) => active.add(l.completed_date));
    habitPasses.forEach((p) => active.add(p.pass_date));
    const paused = Boolean(meta.paused);
    const anchor = paused ? meta.pausedOn ?? todayStr : todayStr;
    return {
      ...habit,
      completedToday: active.has(todayStr) && habitLogs.some((l) => l.completed_date === todayStr),
      missedYesterday: !active.has(yesterday),
      currentStreak: streakEndingOn(active, anchor),
      bestStreak: bestStreak(active),
      category: meta.category,
      paused,
      pausedOn: meta.pausedOn ?? null,
      favorite: Boolean(meta.favorite),
      completedDays: habitLogs.length,
      trackedDays: active.size,
      usedPasses: habitPasses.length,
    };
  });
}
