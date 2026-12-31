import { uid } from "./dates";
import { emptyDaily } from "./defaults";
import type { VisionItem, WorkspaceData } from "./types";

export function addRoutineStep(workspace: WorkspaceData, routineId: string, title: string): WorkspaceData {
  return {
    ...workspace,
    routines: workspace.routines.map((r) => (r.id === routineId
      ? { ...r, steps: [...r.steps, { id: uid(`${routineId}-s`), title }] }
      : r)),
  };
}

export function removeRoutineStep(workspace: WorkspaceData, routineId: string, stepId: string): WorkspaceData {
  const routines = workspace.routines.map((r) => (r.id === routineId ? { ...r, steps: r.steps.filter((s) => s.id !== stepId) } : r));
  const routineLog: WorkspaceData["routineLog"] = {};
  for (const [date, ids] of Object.entries(workspace.routineLog)) {
    const next = ids.filter((id) => id !== stepId);
    if (next.length > 0) routineLog[date] = next;
  }
  const daily: WorkspaceData["daily"] = {};
  for (const [date, tracker] of Object.entries(workspace.daily)) {
    daily[date] = tracker.supplements.includes(stepId)
      ? { ...tracker, supplements: tracker.supplements.filter((id) => id !== stepId) }
      : tracker;
  }
  return { ...workspace, routines, routineLog, daily };
}

export function toggleRoutineDay(workspace: WorkspaceData, routineId: string, day: number): WorkspaceData {
  return {
    ...workspace,
    routines: workspace.routines.map((r) => {
      if (r.id !== routineId) return r;
      const has = r.days.includes(day);
      const days = has ? r.days.filter((d) => d !== day) : [...r.days, day].sort((a, b) => a - b);
      return { ...r, days };
    }),
  };
}

export function addWeightEntry(workspace: WorkspaceData, kg: number, date: string): WorkspaceData {
  const others = workspace.weights.filter((w) => w.date !== date);
  const entry = { id: uid("weight"), kg: Math.round(kg * 10) / 10, date };
  return { ...workspace, weights: [...others, entry].sort((a, b) => a.date.localeCompare(b.date)) };
}

export function addPR(workspace: WorkspaceData, lift: string, value: string, date: string): WorkspaceData {
  return { ...workspace, prs: [{ id: uid("pr"), lift, value, date }, ...workspace.prs] };
}

export function addVisionItem(workspace: WorkspaceData, input: Omit<VisionItem, "id">): WorkspaceData {
  return { ...workspace, vision: [{ ...input, id: uid("vision") }, ...workspace.vision] };
}

export function removeVisionItem(workspace: WorkspaceData, id: string): WorkspaceData {
  return { ...workspace, vision: workspace.vision.filter((item) => item.id !== id) };
}

export function restoreVisionItem(workspace: WorkspaceData, item: VisionItem): WorkspaceData {
  if (workspace.vision.some((v) => v.id === item.id)) return workspace;
  return { ...workspace, vision: [item, ...workspace.vision] };
}

/** Daily tracker helper used when the Routines page toggles a supplement. */
export function mirrorSupplementForDate(workspace: WorkspaceData, stepId: string, date: string, checked: boolean): WorkspaceData {
  const tracker = workspace.daily[date] ?? emptyDaily();
  const supplements = checked
    ? Array.from(new Set([...tracker.supplements, stepId]))
    : tracker.supplements.filter((id) => id !== stepId);
  return { ...workspace, daily: { ...workspace.daily, [date]: { ...tracker, supplements } } };
}
