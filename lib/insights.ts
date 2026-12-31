import { hashUnit } from "./dates";
import type { DailyTracker, HabitLogRow, MoodOption, TimeBlock, Transaction } from "./types";

export type PixelCategory = "all" | "mood" | "habits" | "fitness" | "learning" | "spending";
export const PIXEL_CATEGORIES: Array<{ id: PixelCategory; label: string }> = [
  { id: "all", label: "All Activity" }, { id: "mood", label: "Mood" }, { id: "habits", label: "Habits" },
  { id: "fitness", label: "Fitness" }, { id: "learning", label: "Learning" }, { id: "spending", label: "Spending" },
];

export function normalizeMood(value: string | null | undefined): MoodOption | null {
  if (!value) return null;
  if (value === "Low" || value === "Okay" || value === "Good" || value === "Great") return value;
  if (value === "calm" || value === "focused" || value === "steady") return "Good";
  if (value === "drained") return "Low";
  return null;
}

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

export function pixelValue(
  category: PixelCategory, date: string,
  ctx: { habitsCount: number; logs: HabitLogRow[]; blocks: TimeBlock[]; transactions: Transaction[]; daily: Record<string, DailyTracker> },
): number {
  const dayLogs = ctx.logs.filter((l) => l.completed_date === date).length;
  const habit = ctx.habitsCount > 0 ? clamp01(dayLogs / ctx.habitsCount) : 0;
  const dayBlocks = ctx.blocks.filter((b) => b.date === date && b.kind === "actual");
  const fitnessMins = dayBlocks.filter((b) => b.category === "fitness" || b.category === "self-care").reduce((s, b) => s + (b.end - b.start), 0);
  const learningMins = dayBlocks.filter((b) => b.category === "learning").reduce((s, b) => s + (b.end - b.start), 0);
  const fitness = fitnessMins > 0 ? clamp01(fitnessMins / 90) : clamp01((hashUnit(`fit:${date}`) - 0.25) * 1.15);
  const learning = learningMins > 0 ? clamp01(learningMins / 90) : clamp01((hashUnit(`learn:${date}`) - 0.2) * 0.95);
  const moodLabel = ctx.daily[date]?.mood;
  const mood = moodLabel ? (["Low", "Okay", "Good", "Great"].indexOf(moodLabel) + 1) / 4 : clamp01(0.25 + hashUnit(`mood:${date}`) * 0.65);
  const spent = ctx.transactions.filter((t) => t.type === "expense" && t.date === date).reduce((s, t) => s + t.amount, 0);
  const spending = spent > 0 ? clamp01(spent / 2500) : hashUnit(`spend:${date}`) > 0.58 ? clamp01((hashUnit(`spendv:${date}`) - 0.45) * 1.4) : 0;
  if (category === "habits") return habit;
  if (category === "mood") return mood;
  if (category === "fitness") return fitness;
  if (category === "learning") return learning;
  if (category === "spending") return spending;
  return clamp01((habit + mood + fitness + learning) / 4);
}

export function pixelLevel(value: number): 0 | 1 | 2 | 3 | 4 {
  if (value <= 0.02) return 0;
  if (value < 0.25) return 1;
  if (value < 0.5) return 2;
  if (value < 0.75) return 3;
  return 4;
}
