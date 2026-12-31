import { addDays, getLocalDateStr, hashUnit } from "./dates";
import type { DailyCheckinRow, HabitLogRow, HabitRow, PlannerEventRow, RestPassRow } from "./types";

export interface DemoCore {
  habits: HabitRow[];
  logs: HabitLogRow[];
  restPasses: RestPassRow[];
  events: PlannerEventRow[];
  checkin: DailyCheckinRow | null;
}

const HABITS: Array<[string, string, string, string, number]> = [
  ["h1", "Morning walk", "fern", "Fitness", 0.74],
  ["h2", "Read 20 pages", "bonsai", "Learning", 0.68],
  ["h3", "Drink 2L water", "monstera", "Self-care", 0.82],
  ["h4", "Morning skin ritual", "cactus", "Self-care", 0.78],
  ["h5", "Deep work block", "bonsai", "Work", 0.62],
  ["h6", "Lights out by 11", "fern", "Personal", 0.6],
];

/** Deterministic, editable sample data used only in local preview / missing-table fallback. */
export function createDemoCore(): DemoCore {
  const today = getLocalDateStr(0);
  const yesterday = addDays(today, -1);
  const nowIso = new Date().toISOString();
  const habits: HabitRow[] = HABITS.map(([id, title, plant, ,], i) => ({
    id, user_id: "local", title, plant_type: plant, created_at: `${addDays(today, -320 + i)}T08:00:00.000Z`,
  }));
  const logs: HabitLogRow[] = [];
  HABITS.forEach(([id, , , , p], habitIndex) => {
    for (let offset = -364; offset <= 0; offset++) {
      const date = addDays(today, offset);
      if (offset === 0 && habitIndex >= 3) continue;
      if (offset === -1 && habitIndex === 4) continue;
      const boost = offset > -14 ? 0.05 : 0;
      if (hashUnit(`${id}:${date}`) < p + boost) {
        logs.push({ id: `log-${id}-${date}`, habit_id: id, user_id: "local", completed_date: date });
      }
    }
  });
  const restPasses: RestPassRow[] = [
    { id: "pass-h5-yesterday", habit_id: "h5", user_id: "local", pass_date: yesterday },
  ];
  const eventSeed: Array<[number, string, string, PlannerEventRow["category"], boolean, boolean]> = [
    [0, "Deep work sprint", "Two protected hours before lunch.", "event", true, false],
    [0, "Send studio invoice", "Finance admin — 15 minutes.", "todo", false, false],
    [1, "Strength session", "Lower body, 45 minutes.", "todo", false, false],
    [3, "Dinner with Riya", "Book the corner table.", "birthday", true, false],
    [6, "Portfolio review", "Pick three pieces to refine.", "deadline", true, false],
    [9, "Weekend hike", "Leave before sunrise.", "event", false, false],
    [-4, "Library books due", "Return the two design books.", "deadline", false, true],
    [14, "Quarterly money review", "Rebalance and set next month's budget.", "deadline", true, false],
  ];
  const events: PlannerEventRow[] = eventSeed.map(([offset, title, notes, category, highlighted, completed], i) => ({
    id: `ev-${i + 1}`, user_id: "local", event_date: addDays(today, offset), title, notes, category,
    is_highlighted: highlighted, is_completed: completed, created_at: nowIso,
  }));
  const checkin: DailyCheckinRow = {
    user_id: "local", checkin_date: today, water_glasses: 5, mood: "Good",
    reflection_note: "A steady day.", updated_at: nowIso,
  };
  return { habits, logs, restPasses, events, checkin };
}

export const DEMO_HABIT_TITLES = Object.fromEntries(HABITS.map(([id, title]) => [id, title]));
