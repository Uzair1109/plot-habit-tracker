import type { SupabaseClient } from "@supabase/supabase-js";
import { createEmptyWorkspace, createSeedWorkspace, DEFAULT_TIMER, emptyDaily, SEED_IDS, SEED_PROFILE } from "./defaults";
import { cleanDisplayName } from "./display-name";
import type { DemoCore } from "./demo-core";
import type { WorkspaceData } from "./types";

const WORKSPACE_PREFIX = "plot.workspace.v2:";
const CORE_PREFIX = "plot.core.v2:";

const seedSet = (ids: string[]) => new Set(ids);
const SEED = {
  tasks: seedSet(SEED_IDS.tasks), goals: seedSet(SEED_IDS.goals), tx: seedSet(SEED_IDS.transactions),
  weights: seedSet(SEED_IDS.weights), prs: seedSet(SEED_IDS.prs), vision: seedSet(SEED_IDS.vision),
  habits: seedSet(SEED_IDS.habits), routineSteps: seedSet(SEED_IDS.routineSteps),
  dailyMarkers: seedSet(SEED_IDS.dailyMarkers),
};

export function workspaceKey(userId: string): string { return `${WORKSPACE_PREFIX}${userId}`; }
export function coreKey(userId: string): string { return `${CORE_PREFIX}${userId}`; }

export interface HydrateOptions { demo?: boolean; }

/**
 * Earlier builds autosaved the preview seed into real accounts. Seed rows have fixed ids
 * (`task-1`, `tx-3`, `r-morning-s1`, …) while anything a user creates gets `uid()`, so the
 * seed can be peeled away without touching real entries.
 */
function stripSeedWorkspace(raw: Partial<WorkspaceData>): Partial<WorkspaceData> {
  const out: Partial<WorkspaceData> = { ...raw };
  const list = <T extends { id: string }>(value: T[] | undefined, drop: (item: T) => boolean): T[] | undefined =>
    (Array.isArray(value) ? value.filter((item) => !drop(item)) : value);

  const hadSeedTx = Array.isArray(raw.transactions) && raw.transactions.some((t) => SEED.tx.has(t.id));
  const hadSeedHistory = Array.isArray(raw.financeHistory) && raw.financeHistory.length > 0;

  out.tasks = list(raw.tasks, (t) => SEED.tasks.has(t.id));
  out.goals = list(raw.goals, (g) => SEED.goals.has(g.id));
  out.transactions = list(raw.transactions, (t) => SEED.tx.has(t.id));
  // Seed blocks are `blk-<YYYY-MM-DD>-<n>-<p|a>`; user blocks are `blk-<timestamp>-<rand>` from uid().
  out.blocks = list(raw.blocks, (b) => /^blk-\d{4}-\d{2}-\d{2}-\d+-[pa]$/.test(b.id));
  out.weights = list(raw.weights, (w) => SEED.weights.has(w.id));
  out.prs = list(raw.prs, (p) => SEED.prs.has(p.id));
  out.vision = list(raw.vision, (v) => SEED.vision.has(v.id));
  out.financeHistory = [];
  out.monthlyBudget = raw.monthlyBudget === 42000 && (hadSeedTx || hadSeedHistory) ? 0 : raw.monthlyBudget;
  out.profile = stripSeedProfile(raw.profile);
  out.monthStats = stripSeedMonthStats(raw.monthStats);
  out.habitMeta = stripSeedHabitMeta(raw.habitMeta);
  out.daily = stripSeedDaily(raw.daily);
  out.routines = stripSeedRoutines(raw.routines);
  out.routineLog = stripSeedRoutineLog(raw.routineLog, out.routines);
  return out;
}

/**
 * Keeps the user's own display name and intention; only the sample profile is peeled away.
 * A name the user explicitly saved (`nameIsCustom`) is always kept — even if it happens to match the sample name.
 * Older builds autosaved the auth-derived name here without the flag; that stays unflagged so the live account
 * fallback wins in `resolveDisplayName`.
 */
function stripSeedProfile(profile: WorkspaceData["profile"] | undefined): WorkspaceData["profile"] {
  const name = cleanDisplayName(profile?.name ?? "");
  const intention = (profile?.intention ?? "").trim();
  const isSeedIntention = intention === SEED_PROFILE.intention;
  if (profile?.nameIsCustom) {
    return { name, intention: isSeedIntention ? "" : intention, nameIsCustom: true };
  }
  if (name === SEED_PROFILE.name || isSeedIntention) return { name: "", intention: "", nameIsCustom: false };
  return { name, intention, nameIsCustom: false };
}

function stripSeedMonthStats(stats: WorkspaceData["monthStats"] | undefined): WorkspaceData["monthStats"] | undefined {
  if (!stats || typeof stats !== "object") return stats;
  const out: WorkspaceData["monthStats"] = {};
  for (const [month, row] of Object.entries(stats)) {
    if (!row || typeof row !== "object") continue;
    let workouts = row.workouts ?? 0, learningHours = row.learningHours ?? 0, booksFinished = row.booksFinished ?? 0;
    // Seed months carried fixed learning/book numbers; keep only workout ticks the user earned.
    if (learningHours === 18.5 && booksFinished === 3) { workouts = Math.max(0, workouts - 9); learningHours = 0; booksFinished = 0; }
    else if (learningHours === 14 && booksFinished === 2) { workouts = Math.max(0, workouts - 7); learningHours = 0; booksFinished = 0; }
    if (workouts > 0 || learningHours > 0 || booksFinished > 0) out[month] = { workouts, learningHours, booksFinished };
  }
  return out;
}

function stripSeedHabitMeta(meta: WorkspaceData["habitMeta"] | undefined): WorkspaceData["habitMeta"] | undefined {
  if (!meta || typeof meta !== "object") return meta;
  const out: WorkspaceData["habitMeta"] = {};
  for (const [id, value] of Object.entries(meta)) if (!SEED.habits.has(id)) out[id] = value;
  return out;
}

function stripSeedDaily(daily: WorkspaceData["daily"] | undefined): WorkspaceData["daily"] | undefined {
  if (!daily || typeof daily !== "object") return daily;
  const out: WorkspaceData["daily"] = {};
  for (const [date, tracker] of Object.entries(daily)) {
    if (!tracker || typeof tracker !== "object") continue;
    const reflection = tracker.reflection ?? { wentWell: "", couldBeBetter: "", learned: "" };
    const marker = reflection.wentWell || reflection.couldBeBetter || reflection.learned;
    const supplements = Array.isArray(tracker.supplements) ? tracker.supplements : [];
    const derivedFromSeed = SEED.dailyMarkers.has(marker) || supplements.some((id) => SEED.routineSteps.has(id));
    if (derivedFromSeed) continue;
    out[date] = { ...emptyDaily(), ...tracker, reflection: { ...emptyDaily().reflection, ...reflection }, supplements: [...supplements] };
  }
  return out;
}

function stripSeedRoutines(routines: WorkspaceData["routines"] | undefined): WorkspaceData["routines"] | undefined {
  if (!Array.isArray(routines)) return routines;
  // Routine cards stay, their pre-filled steps go. Steps the user added keep their uid ids.
  return routines.map((routine) => ({
    ...routine,
    days: Array.isArray(routine.days) ? routine.days : [],
    steps: (routine.steps ?? []).filter((step) => !SEED.routineSteps.has(step.id)),
  }));
}

function stripSeedRoutineLog(
  log: WorkspaceData["routineLog"] | undefined, routines: WorkspaceData["routines"] | undefined,
): WorkspaceData["routineLog"] | undefined {
  if (!log || typeof log !== "object") return log;
  const allowed = new Set((routines ?? []).flatMap((routine) => (routine.steps ?? []).map((step) => step.id)));
  const out: WorkspaceData["routineLog"] = {};
  for (const [date, ids] of Object.entries(log)) {
    if (!Array.isArray(ids)) continue;
    const next = ids.filter((id) => allowed.has(id) && !SEED.routineSteps.has(id));
    if (next.length > 0) out[date] = next;
  }
  return out;
}

/** Legacy fallback events created by the preview seed (ev-1…ev-8) never belong to a real user. */
export function stripSeedEvents<T extends { id: string }>(events: T[]): T[] {
  return events.filter((event) => !/^ev-\d+$/.test(event.id));
}

export function hydrateWorkspace(raw: unknown, options: HydrateOptions = {}): WorkspaceData {
  const demo = Boolean(options.demo);
  const base = demo ? createSeedWorkspace() : createEmptyWorkspace();
  if (!raw || typeof raw !== "object") return base;
  const r = (demo ? raw : stripSeedWorkspace(raw)) as Partial<WorkspaceData>;
  const array = <T,>(value: T[] | undefined, fallback: T[]): T[] => (Array.isArray(value) ? value : fallback);
  const profile = r.profile && typeof r.profile === "object" ? r.profile : base.profile;
  const timer = r.timer && typeof r.timer === "object" ? r.timer : {};
  return {
    ...base, ...r,
    version: 2,
    profile: { ...base.profile, ...profile },
    timer: { ...DEFAULT_TIMER, ...timer },
    daily: { ...base.daily, ...(r.daily ?? {}) },
    routineLog: { ...base.routineLog, ...(r.routineLog ?? {}) },
    habitMeta: { ...base.habitMeta, ...(r.habitMeta ?? {}) },
    monthStats: { ...base.monthStats, ...(r.monthStats ?? {}) },
    tasks: array(r.tasks, base.tasks), blocks: array(r.blocks, base.blocks), goals: array(r.goals, base.goals),
    transactions: array(r.transactions, base.transactions), financeHistory: array(r.financeHistory, base.financeHistory),
    routines: array(r.routines, base.routines), weights: array(r.weights, base.weights), prs: array(r.prs, base.prs),
    vision: array(r.vision, base.vision),
    monthlyBudget: typeof r.monthlyBudget === "number" && Number.isFinite(r.monthlyBudget)
      ? Math.max(0, r.monthlyBudget) : base.monthlyBudget,
  };
}

export function loadLocalWorkspace(userId: string, options: HydrateOptions = {}): WorkspaceData | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(workspaceKey(userId));
    return raw ? hydrateWorkspace(JSON.parse(raw), options) : null;
  } catch { return null; }
}

export function saveLocalWorkspace(userId: string, data: WorkspaceData): void {
  if (typeof window === "undefined") return;
  try { localStorage.setItem(workspaceKey(userId), JSON.stringify(data)); } catch { /* quota or privacy mode */ }
}

/**
 * Loads a real account's workspace. Never returns preview seed data. `cloudReady` is true when
 * the `plot_workspaces` table is reachable, so an account with no row yet still syncs on first edit.
 */
export async function loadWorkspace(
  supabase: SupabaseClient | null, userId: string,
): Promise<{ data: WorkspaceData; source: "supabase" | "local"; cloudReady: boolean }> {
  if (supabase) {
    try {
      const { data, error } = await supabase.from("plot_workspaces").select("data").eq("user_id", userId).maybeSingle();
      if (!error) {
        if (data?.data) return { data: hydrateWorkspace(data.data), source: "supabase", cloudReady: true };
        // No cloud row yet: carry over anything saved on this device before the migration, else start blank.
        return { data: loadLocalWorkspace(userId) ?? createEmptyWorkspace(), source: "local", cloudReady: true };
      }
    } catch { /* table not migrated yet — fall through to local */ }
  }
  const local = loadLocalWorkspace(userId);
  return { data: local ?? createEmptyWorkspace(), source: "local", cloudReady: false };
}

export async function saveWorkspaceCloud(supabase: SupabaseClient, userId: string, data: WorkspaceData): Promise<boolean> {
  try {
    const { error } = await supabase.from("plot_workspaces").upsert(
      { user_id: userId, data, updated_at: new Date().toISOString() }, { onConflict: "user_id" },
    );
    return !error;
  } catch { return false; }
}

export function loadLocalCore(userId: string): DemoCore | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(coreKey(userId));
    return raw ? (JSON.parse(raw) as DemoCore) : null;
  } catch { return null; }
}

export function saveLocalCore(userId: string, core: DemoCore): void {
  if (typeof window === "undefined") return;
  try { localStorage.setItem(coreKey(userId), JSON.stringify(core)); } catch { /* ignore */ }
}

export function loadFallback<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(`plot.fallback.v2:${key}`);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch { return fallback; }
}

export function saveFallback<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try { localStorage.setItem(`plot.fallback.v2:${key}`, JSON.stringify(value)); } catch { /* ignore */ }
}
