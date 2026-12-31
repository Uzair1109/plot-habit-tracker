import type { SupabaseClient } from "@supabase/supabase-js";
import { createSeedWorkspace } from "./defaults";
import type { DemoCore } from "./demo-core";
import type { WorkspaceData } from "./types";

const WORKSPACE_PREFIX = "plot.workspace.v2:";
const CORE_PREFIX = "plot.core.v2:";

export function workspaceKey(userId: string): string { return `${WORKSPACE_PREFIX}${userId}`; }
export function coreKey(userId: string): string { return `${CORE_PREFIX}${userId}`; }

export function hydrateWorkspace(raw: unknown): WorkspaceData {
  const base = createSeedWorkspace();
  if (!raw || typeof raw !== "object") return base;
  const r = raw as Partial<WorkspaceData>;
  const array = <T,>(value: T[] | undefined, fallback: T[]): T[] => (Array.isArray(value) ? value : fallback);
  return {
    ...base, ...r,
    profile: { ...base.profile, ...(r.profile ?? {}) },
    timer: { ...base.timer, ...(r.timer ?? {}) },
    daily: { ...base.daily, ...(r.daily ?? {}) },
    routineLog: { ...base.routineLog, ...(r.routineLog ?? {}) },
    habitMeta: { ...base.habitMeta, ...(r.habitMeta ?? {}) },
    monthStats: { ...base.monthStats, ...(r.monthStats ?? {}) },
    tasks: array(r.tasks, base.tasks), blocks: array(r.blocks, base.blocks), goals: array(r.goals, base.goals),
    transactions: array(r.transactions, base.transactions), financeHistory: array(r.financeHistory, base.financeHistory),
    routines: array(r.routines, base.routines), weights: array(r.weights, base.weights), prs: array(r.prs, base.prs),
    vision: array(r.vision, base.vision),
  };
}

export function loadLocalWorkspace(userId: string): WorkspaceData | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(workspaceKey(userId));
    return raw ? hydrateWorkspace(JSON.parse(raw)) : null;
  } catch { return null; }
}

export function saveLocalWorkspace(userId: string, data: WorkspaceData): void {
  if (typeof window === "undefined") return;
  try { localStorage.setItem(workspaceKey(userId), JSON.stringify(data)); } catch { /* quota or privacy mode */ }
}

export async function loadWorkspace(
  supabase: SupabaseClient | null, userId: string,
): Promise<{ data: WorkspaceData; source: "supabase" | "local" }> {
  if (supabase) {
    try {
      const { data, error } = await supabase.from("plot_workspaces").select("data").eq("user_id", userId).maybeSingle();
      if (!error && data?.data) return { data: hydrateWorkspace(data.data), source: "supabase" };
    } catch { /* table not migrated yet — fall through to local */ }
  }
  const local = loadLocalWorkspace(userId);
  return { data: local ?? createSeedWorkspace(), source: "local" };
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
