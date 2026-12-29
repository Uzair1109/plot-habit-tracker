export type GrowthStage = 0 | 1 | 2 | 3;
export interface StreakStats { current_streak: number; longest_streak: number; growth_stage: GrowthStage }

/** Accepts YYYY-MM-DD calendar dates. No Date parsing or UTC conversion is used. */
export function calculateStreaks(loggedDates: readonly string[], today: string): StreakStats {
  const valid = [...new Set(loggedDates.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)))].sort();
  const set = new Set(valid);
  let longest = 0;
  let run = 0;
  let previous: string | null = null;
  for (const date of valid) {
    if (previous && addCalendarDays(previous, 1) === date) run += 1;
    else run = 1;
    longest = Math.max(longest, run);
    previous = date;
  }
  const anchor = set.has(today) ? today : addCalendarDays(today, -1);
  let current = 0;
  let cursor = anchor;
  while (set.has(cursor)) { current += 1; cursor = addCalendarDays(cursor, -1); }
  const growth_stage: GrowthStage = current === 0 ? 0 : current <= 3 ? 1 : current <= 6 ? 2 : 3;
  return { current_streak: current, longest_streak: longest, growth_stage };
}

/** Calendar arithmetic performed at UTC noon to avoid DST boundary effects. */
export function addCalendarDays(isoDate: string, amount: number): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + amount, 12));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
}

/** Returns the browser's local calendar date, not the UTC date. */
export function getLocalDate(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
