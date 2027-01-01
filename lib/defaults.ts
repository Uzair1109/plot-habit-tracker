import { addDays, getLocalDateStr, getWeekDays, monthKey, shiftMonthKey, toDateStr } from "./dates";
import type {
  DailyTracker, Goal, Routine, TimeBlock, TaskItem, TimerSettings, Transaction, WorkspaceData,
} from "./types";

export function emptyDaily(): DailyTracker {
  return { water: 0, mood: null, energy: null, supplements: [], reflection: { wentWell: "", couldBeBetter: "", learned: "" } };
}

export const DEFAULT_TIMER: TimerSettings = {
  workMin: 25, restMin: 5, longRestMin: 15, rounds: 4, longEvery: 4, countdownMin: 10,
  workoutWorkSec: 40, workoutRestSec: 20, workoutRounds: 8, sound: "chime", autoStartBreaks: true, autoStartWork: false,
};

/** The preview seed's profile. Real accounts never keep these values. */
export const SEED_PROFILE = { name: "Aarav", intention: "Make room for steady, unhurried progress." };

/** Ids that only ever belong to the preview seed. Anything a real user creates uses `uid()`. */
export const SEED_IDS = {
  tasks: Array.from({ length: 9 }, (_, i) => `task-${i + 1}`),
  goals: Array.from({ length: 6 }, (_, i) => `goal-${i + 1}`),
  transactions: Array.from({ length: 10 }, (_, i) => `tx-${i + 1}`),
  weights: Array.from({ length: 8 }, (_, i) => `weight-${i + 1}`),
  prs: Array.from({ length: 4 }, (_, i) => `pr-${i + 1}`),
  vision: ["vision-1", "vision-2", "vision-3", "vision-4", "vision-5", "vision-6", "vision-7", "vision-8", "vision-9", "vision-q1", "vision-q2", "vision-q3"],
  habits: ["h1", "h2", "h3", "h4", "h5", "h6"],
  events: Array.from({ length: 8 }, (_, i) => `ev-${i + 1}`),
  routineIds: ["r-morning", "r-evening", "r-hair", "r-sup-am", "r-sup-pm"],
  routineSteps: [
    "r-morning-s1", "r-morning-s2", "r-morning-s3", "r-morning-s4",
    "r-evening-s1", "r-evening-s2", "r-evening-s3", "r-evening-s4",
    "r-hair-s1", "r-hair-s2", "r-hair-s3", "r-hair-s4",
    "r-sup-am-s1", "r-sup-am-s2", "r-sup-pm-s1", "r-sup-pm-s2",
  ],
  dailyMarkers: [
    "Walked before opening my laptop and protected the first deep-work hour.",
    "Lunch ran long; I will set a quieter alarm for the afternoon block.",
    "Small rituals work best when they are easy to begin.",
    "Finished the studio draft.",
    "Move earlier.",
    "Mornings set the tone.",
  ],
};

/** A blank account: empty lists, zeroed totals, routine cards with no steps. */
export function createEmptyWorkspace(): WorkspaceData {
  const everyDay = [0, 1, 2, 3, 4, 5, 6];
  const routines: Routine[] = [
    { id: "r-morning", area: "self-care", title: "Morning skin", subtitle: "Keep it gentle and repeatable", days: everyDay, steps: [] },
    { id: "r-evening", area: "self-care", title: "Evening skin", subtitle: "Repair while you rest", days: everyDay, steps: [] },
    { id: "r-hair", area: "self-care", title: "Hair", subtitle: "Wash days, without the fuss", days: [1, 4], steps: [] },
    { id: "r-sup-am", area: "supplements", title: "Morning supplements", subtitle: "With breakfast", days: everyDay, steps: [] },
    { id: "r-sup-pm", area: "supplements", title: "Evening supplements", subtitle: "After dinner", days: everyDay, steps: [] },
  ];
  return {
    version: 2,
    profile: { name: "", intention: "", nameIsCustom: false },
    tasks: [], blocks: [], daily: {}, goals: [], transactions: [], monthlyBudget: 0, financeHistory: [],
    routines, routineLog: {}, weights: [], prs: [], timer: { ...DEFAULT_TIMER }, vision: [], habitMeta: {}, monthStats: {},
  };
}

function dayInMonth(today: string, wanted: number): string {
  const d = new Date(`${monthKey(today)}-01T12:00:00`);
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0, 12).getDate();
  const todayDay = Number(today.slice(8, 10));
  const day = Math.max(1, Math.min(wanted, todayDay, last));
  d.setDate(day);
  return toDateStr(d);
}

/** Preview-only sample workspace for `/?preview=1`. Never hydrated into a real account. */
export function createSeedWorkspace(): WorkspaceData {
  const today = getLocalDateStr(0);
  const week = getWeekDays(today);
  const month = monthKey(today);
  const prev = shiftMonthKey(month, -1);
  const nowIso = new Date().toISOString();

  const tasks: TaskItem[] = [
    ["Send studio invoice", -2, "work", true, "High"],
    ["Book annual health check", 0, "personal", false, "Medium"],
    ["Draft week-ahead plan", 0, "work", false, "High"],
    ["Pick up dry cleaning", 1, "personal", false, "Low"],
    ["Review portfolio allocation", 2, "personal", false, "Medium"],
    ["Share case study with Mira", 3, "work", true, "Medium"],
    ["Renew library card", 5, "personal", false, "Low"],
    ["Plan Sunday hike", 8, "personal", false, "Medium"],
    ["Finish Plot case study", 11, "work", false, "High"],
  ].map(([title, offset, category, completed, priority], i) => {
    const dueDate = addDays(today, offset as number);
    return {
      id: `task-${i + 1}`, title: title as string, dueDate,
      category: category as TaskItem["category"], completed: completed as boolean,
      completedAt: completed ? (offset === 0 ? today : dueDate) : null,
      priority: priority as TaskItem["priority"], createdAt: addDays(today, -10 + i),
    };
  });

  const templates: Array<{ title: string; category: TimeBlock["category"]; start: number; end: number }> = [
    { title: "Morning ritual", category: "self-care", start: 7 * 60, end: 8 * 60 },
    { title: "Deep work — studio project", category: "work", start: 9 * 60, end: 11 * 60 + 30 },
    { title: "Strength training", category: "fitness", start: 17 * 60 + 30, end: 18 * 60 + 30 },
    { title: "Reading & notes", category: "learning", start: 21 * 60, end: 21 * 60 + 45 },
  ];
  const blocks: TimeBlock[] = [];
  week.forEach((day, dayIndex) => {
    const dayDate = new Date(`${day.date}T12:00:00`).getTime();
    const todayDate = new Date(`${today}T12:00:00`).getTime();
    templates.forEach((tpl, i) => {
      if ((dayIndex === 5 || dayIndex === 6) && i === 1) return;
      if ((dayIndex === 5 || dayIndex === 6) && i === 2) {
        blocks.push({ id: `blk-${day.date}-${i}-p`, date: day.date, ...tpl, title: "Long walk", category: "fitness", start: 10 * 60, end: 11 * 60, kind: "planned" });
      } else {
        blocks.push({ id: `blk-${day.date}-${i}-p`, date: day.date, ...tpl, kind: "planned" });
      }
      if (dayDate <= todayDate) {
        const shift = i === 0 ? 8 : i === 1 ? 14 : i === 2 ? -10 : 6;
        const actual = blocks[blocks.length - 1];
        blocks.push({
          ...actual, id: `blk-${day.date}-${i}-a`, kind: "actual",
          start: Math.max(0, actual.start + shift), end: Math.min(1439, actual.end + (i === 2 ? 8 : -5)),
        });
      }
    });
  });
  const goal = (
    id: string, title: string, note: string, category: Goal["category"], priority: Goal["priority"],
    offset: number, ms: Array<[string, boolean]>, favorite = false, completed = false,
  ): Goal => ({
    id, title, note, category, priority, targetDate: addDays(today, offset),
    milestones: ms.map(([t, done], i) => ({ id: `${id}-m${i + 1}`, title: t, done })),
    favorite, completed, createdAt: addDays(today, -35),
  });
  const goals: Goal[] = [
    goal("goal-1", "Run a sub-30 5K", "Easy miles first. Speed follows consistency.", "Health", "High", 42, [
      ["Run 3× a week for three weeks", true], ["Complete a 5K time trial", true],
      ["Add one hill session weekly", true], ["Run a sub-30 5K", false],
    ], true),
    goal("goal-2", "Ship Plot v2 publicly", "A calm home for habits, time, money and attention.", "Career", "High", 21, [
      ["Finish the bento dashboard", true], ["Move check-ins to daily workspace", true],
      ["Run five user walkthroughs", false], ["Publish launch note", false],
    ], true),
    goal("goal-3", "Read 24 books this year", "Two slow books a month beats twenty skimmed ones.", "Learning", "Medium", 90, [
      ["Read 6 books", true], ["Read 12 books", true], ["Read 18 books", true],
      ["Keep a common-place notebook", false], ["Finish 24 books", false],
    ]),
    goal("goal-4", "Build a six-month fund", "Quiet security, one transfer at a time.", "Finance", "High", 120, [
      ["Set up auto-transfer", true], ["Reach three months", true], ["Reach six months", false],
    ]),
    goal("goal-5", "Take a ceramics course", "Learn to make everyday bowls by hand.", "Personal", "Low", 70, [
      ["Find a studio nearby", false], ["Complete an eight-week term", false],
    ]),
    goal("goal-6", "Hold a 60-second handstand", "Daily wall practice, no rush.", "Health", "Medium", -12, [
      ["Wall hold for 30 seconds", true], ["Find balance without the wall", true], ["Hold for 60 seconds", true],
    ], false, true),
  ];
  const txSeed: Array<[Transaction["type"], number, string, string, number]> = [
    ["income", 85000, "Salary", "Monthly salary", 1],
    ["income", 18000, "Freelance", "Brand identity sprint", 12],
    ["expense", 22000, "Bills", "Apartment rent", 2],
    ["expense", 6400, "Food", "Groceries — weekly run", 5],
    ["expense", 900, "Transit", "Metro card top-up", 7],
    ["expense", 5200, "Gear", "Desk lamp & notebook", 14],
    ["expense", 1800, "Bills", "Electricity bill", 10],
    ["expense", 2400, "Food", "Dinner with friends", 18],
    ["expense", 850, "Other", "Design books", 20],
    ["expense", 620, "Food", "Coffee & beans", 22],
  ];
  const transactions: Transaction[] = txSeed.map(([type, amount, category, note, day], i) => ({
    id: `tx-${i + 1}`, type, amount, category, note, date: dayInMonth(today, day), createdAt: nowIso,
  }));
  const historyBase = [
    { income: 96000, spent: 58500 }, { income: 101000, spent: 62800 }, { income: 97000, spent: 55100 },
    { income: 103000, spent: 67400 }, { income: 102000, spent: 61000 },
  ];
  const financeHistory = historyBase.map((row, i) => ({ month: shiftMonthKey(month, i - 5), ...row }));

  const step = (rid: string, n: number, title: string, note?: string) => ({ id: `${rid}-s${n}`, title, note });
  const everyDay = [0, 1, 2, 3, 4, 5, 6];
  const routines: WorkspaceData["routines"] = [
    { id: "r-morning", area: "self-care", title: "Morning skin", subtitle: "Keep it gentle and repeatable", days: everyDay, steps: [
      step("r-morning", 1, "Cleanse", "Lukewarm water"), step("r-morning", 2, "Vitamin C serum"),
      step("r-morning", 3, "Moisturiser"), step("r-morning", 4, "Sunscreen", "Two fingers, every morning"),
    ] },
    { id: "r-evening", area: "self-care", title: "Evening skin", subtitle: "Repair while you rest", days: everyDay, steps: [
      step("r-evening", 1, "Double cleanse"), step("r-evening", 2, "Retinal", "Alternate nights"),
      step("r-evening", 3, "Barrier cream"), step("r-evening", 4, "Lip balm"),
    ] },
    { id: "r-hair", area: "self-care", title: "Hair", subtitle: "Wash days, without the fuss", days: [1, 4], steps: [
      step("r-hair", 1, "Scalp oil", "20 minutes before wash"), step("r-hair", 2, "Gentle shampoo"),
      step("r-hair", 3, "Conditioner — mid-lengths"), step("r-hair", 4, "Air dry"),
    ] },
    { id: "r-sup-am", area: "supplements", title: "Morning supplements", subtitle: "With breakfast", days: everyDay, steps: [
      step("r-sup-am", 1, "Vitamin D", "With fats"), step("r-sup-am", 2, "Omega-3"),
    ] },
    { id: "r-sup-pm", area: "supplements", title: "Evening supplements", subtitle: "After dinner", days: everyDay, steps: [
      step("r-sup-pm", 1, "Magnesium", "Glycinate"), step("r-sup-pm", 2, "Zinc"),
    ] },
  ];
  const yesterday = addDays(today, -1);
  const daily: Record<string, DailyTracker> = {
    [today]: {
      water: 5, mood: "Good", energy: "Okay", supplements: ["r-sup-am-s1", "r-sup-am-s2"],
      reflection: {
        wentWell: "Walked before opening my laptop and protected the first deep-work hour.",
        couldBeBetter: "Lunch ran long; I will set a quieter alarm for the afternoon block.",
        learned: "Small rituals work best when they are easy to begin.",
      },
    },
    [yesterday]: {
      water: 8, mood: "Great", energy: "Good", supplements: ["r-sup-am-s1", "r-sup-am-s2", "r-sup-pm-s1", "r-sup-pm-s2"],
      reflection: { wentWell: "Finished the studio draft.", couldBeBetter: "Move earlier.", learned: "Mornings set the tone." },
    },
  };
  const routineLog: Record<string, string[]> = {
    [today]: ["r-morning-s1", "r-morning-s2", "r-morning-s3", "r-sup-am-s1"],
    [yesterday]: ["r-morning-s1", "r-morning-s2", "r-morning-s3", "r-morning-s4", "r-evening-s1", "r-evening-s2", "r-evening-s3", "r-evening-s4", "r-sup-am-s1", "r-sup-am-s2", "r-sup-pm-s1", "r-sup-pm-s2"],
  };
  const weights = [73.8, 73.5, 73.4, 73.0, 72.8, 72.6, 72.4, 72.1].map((kg, i, arr) => ({
    id: `weight-${i + 1}`, kg, date: addDays(today, -(arr.length - 1 - i) * 7),
  }));
  const prs: WorkspaceData["prs"] = [
    { id: "pr-1", lift: "Bench press", value: "60 kg", date: addDays(today, -28) },
    { id: "pr-2", lift: "Back squat", value: "85 kg", date: addDays(today, -19) },
    { id: "pr-3", lift: "Deadlift", value: "110 kg", date: addDays(today, -41) },
    { id: "pr-4", lift: "5K run", value: "27:40", date: addDays(today, -12) },
  ];
  const timer: WorkspaceData["timer"] = { ...DEFAULT_TIMER };
  const habitMeta: WorkspaceData["habitMeta"] = {
    h1: { category: "Fitness", paused: false, favorite: true },
    h2: { category: "Learning", paused: false },
    h3: { category: "Self-care", paused: false, favorite: true },
    h4: { category: "Self-care", paused: false },
    h5: { category: "Work", paused: false },
    h6: { category: "Personal", paused: false },
  };
  const img = (id: number, src: string, alt: string, title: string, category: WorkspaceData["vision"][number]["category"], tall = false) => ({
    id: `vision-${id}`, type: "image" as const, src: `https://images.unsplash.com/${src}?auto=format&fit=crop&w=900&q=80`,
    alt, title, category, tall,
  });
  const vision: WorkspaceData["vision"] = [
    img(1, "photo-1441974231531-c6227db76b6e", "Sunlight through a quiet forest", "Slow mornings outside", "Places", true),
    { id: "vision-q1", type: "quote", quote: "Make room for the things that make you feel alive.", author: "Plot note", category: "Quotes" },
    img(2, "photo-1499750310107-5fef28a66643", "A calm writing desk by a window", "A desk with a view", "Growth"),
    img(3, "photo-1507525428034-b723cf961d3e", "Pale sand and still sea", "The quiet coast", "Places", true),
    img(4, "photo-1484154218962-a197022b5858", "Warm minimalist living room", "Warm, uncluttered home", "Home"),
    { id: "vision-q2", type: "quote", quote: "Small rituals, repeated kindly, become a life.", author: "Plot note", category: "Quotes" },
    img(5, "photo-1512820790803-83ca734da794", "Stacked books and a cup of tea", "Read slowly, widely", "Growth"),
    img(6, "photo-1519681393784-d120267933ba", "Snowy mountain under starlight", "High places", "Places"),
    img(7, "photo-1524758631624-e2822e304c36", "A quiet studio table with plants", "Studio of my own", "Home", true),
    { id: "vision-q3", type: "quote", quote: "You do not need more time. You need a clearer yes.", author: "Plot note", category: "Quotes" },
    img(8, "photo-1500530855697-b586d89ba3ee", "Open road through golden hills", "The long way home", "Places"),
    img(9, "photo-1497366754035-f200968a6e72", "Green plants around a shared studio", "Work that feels like play", "Growth"),
  ];
  return {
    version: 2,
    profile: { ...SEED_PROFILE },
    tasks, blocks, daily, goals, transactions, monthlyBudget: 42000, financeHistory, routines, routineLog,
    weights, prs, timer, vision, habitMeta,
    monthStats: {
      [month]: { workouts: 9, learningHours: 18.5, booksFinished: 3 },
      [prev]: { workouts: 7, learningHours: 14, booksFinished: 2 },
    },
  };
}
