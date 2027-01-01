export type PlotTab = "day" | "habits" | "calendar" | "timer" | "goals" | "money" | "vision" | "routines";

export type EventCategory = "todo" | "event" | "birthday" | "deadline";
export interface PlannerEventRow {
  id: string; user_id: string; event_date: string; title: string; notes: string;
  category: EventCategory; is_highlighted: boolean; is_completed: boolean; created_at: string;
}
export interface HabitRow {
  id: string; user_id: string; title: string; plant_type?: string;
  current_streak?: number; longest_streak?: number; growth_stage?: number; created_at: string;
}
export interface HabitLogRow { id: string; habit_id: string; user_id: string; completed_date: string; }
export interface RestPassRow { id: string; habit_id: string; user_id: string; pass_date: string; }
export interface DailyCheckinRow {
  user_id: string; checkin_date: string; water_glasses: number | null;
  mood: string | null; reflection_note: string | null; updated_at?: string;
}

export type MoodOption = "Low" | "Okay" | "Good" | "Great";
export const TRACKER_LEVELS: MoodOption[] = ["Low", "Okay", "Good", "Great"];

export type BlockCategory = "work" | "fitness" | "self-care" | "learning" | "personal";
export interface TimeBlock {
  id: string; date: string; title: string; category: BlockCategory;
  /** Minutes from midnight. */ start: number; end: number; kind: "planned" | "actual";
}
export type TaskCategory = "personal" | "work";
export type Priority = "High" | "Medium" | "Low";
export interface TaskItem {
  id: string; title: string; dueDate: string; category: TaskCategory;
  completed: boolean; completedAt?: string | null; priority: Priority; createdAt: string;
}

export type GoalCategory = "Career" | "Health" | "Learning" | "Finance" | "Personal";
export interface Milestone { id: string; title: string; done: boolean; }
export interface Goal {
  id: string; title: string; note: string; category: GoalCategory; priority: Priority;
  targetDate: string; milestones: Milestone[]; favorite: boolean; completed: boolean; createdAt: string;
}

export type TransactionType = "income" | "expense";
export interface Transaction {
  id: string; type: TransactionType; amount: number; category: string; note: string; date: string; createdAt: string;
}
export interface FinanceHistoryRow { month: string; income: number; spent: number; }

export interface RoutineStep { id: string; title: string; note?: string; }
export interface Routine {
  id: string; area: "self-care" | "supplements"; title: string; subtitle: string;
  /** 0 = Sunday … 6 = Saturday. */ days: number[]; steps: RoutineStep[];
}
export interface WeightEntry { id: string; date: string; kg: number; }
export interface PRItem { id: string; lift: string; value: string; date: string; }

export interface DailyTracker {
  water: number; mood: MoodOption | null; energy: MoodOption | null; supplements: string[];
  reflection: { wentWell: string; couldBeBetter: string; learned: string };
}
export type ReflectionKey = keyof DailyTracker["reflection"];

export type TimerSound = "none" | "chime" | "wood" | "bowl";
export interface TimerSettings {
  workMin: number; restMin: number; longRestMin: number; rounds: number; longEvery: number;
  countdownMin: number; workoutWorkSec: number; workoutRestSec: number; workoutRounds: number;
  sound: TimerSound; autoStartBreaks: boolean; autoStartWork: boolean;
}

export type VisionCategory = "Places" | "Home" | "Growth" | "Quotes";
export interface VisionItem {
  id: string; type: "image" | "quote"; src?: string; alt?: string; title?: string; caption?: string;
  quote?: string; author?: string; category: VisionCategory; tall?: boolean;
}

export interface HabitMeta {
  category: "Work" | "Fitness" | "Self-care" | "Learning" | "Personal";
  paused: boolean; pausedOn?: string | null; favorite?: boolean;
}
export interface MonthlyStat { workouts: number; learningHours: number; booksFinished: number; }

export interface WorkspaceData {
  version: 2;
  /** `name` is the user's custom display name; `nameIsCustom` is true once they saved it (empty then means "no name"). */
  profile: { name: string; intention: string; nameIsCustom?: boolean };
  tasks: TaskItem[];
  blocks: TimeBlock[];
  daily: Record<string, DailyTracker>;
  goals: Goal[];
  transactions: Transaction[];
  monthlyBudget: number;
  financeHistory: FinanceHistoryRow[];
  routines: Routine[];
  routineLog: Record<string, string[]>;
  weights: WeightEntry[];
  prs: PRItem[];
  timer: TimerSettings;
  vision: VisionItem[];
  habitMeta: Record<string, HabitMeta>;
  monthStats: Record<string, MonthlyStat>;
}

export type Notify = (message: string, actionLabel?: string, onAction?: () => void) => void;

export interface ToastMessage {
  id: number; message: string; actionLabel?: string; onAction?: () => void; leaving?: boolean;
}

export interface HabitStat extends HabitRow {
  completedToday: boolean; missedYesterday: boolean; currentStreak: number; bestStreak: number;
  category: HabitMeta["category"]; paused: boolean; pausedOn?: string | null; favorite: boolean;
  completedDays: number; trackedDays: number; usedPasses: number;
}
