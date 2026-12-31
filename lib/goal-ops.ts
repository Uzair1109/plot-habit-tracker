import { uid } from "./dates";
import type { Goal, GoalCategory, Priority, WorkspaceData } from "./types";

export interface GoalAddInput { title: string; note: string; category: GoalCategory; priority: Priority; targetDate: string; }

export function addGoal(workspace: WorkspaceData, input: GoalAddInput, todayStr: string): WorkspaceData {
  const goal: Goal = {
    id: uid("goal"), title: input.title, note: input.note, category: input.category, priority: input.priority,
    targetDate: input.targetDate, milestones: [], favorite: false, completed: false, createdAt: todayStr,
  };
  return { ...workspace, goals: [...workspace.goals, goal] };
}

export interface MilestoneToggleResult { workspace: WorkspaceData; justCompleted: Goal | null; }

export function toggleMilestone(workspace: WorkspaceData, goalId: string, milestoneId: string): MilestoneToggleResult {
  let justCompleted: Goal | null = null;
  const goals = workspace.goals.map((goal) => {
    if (goal.id !== goalId) return goal;
    const milestones = goal.milestones.map((m) => (m.id === milestoneId ? { ...m, done: !m.done } : m));
    const allDone = milestones.length > 0 && milestones.every((m) => m.done);
    if (allDone && !goal.completed) {
      justCompleted = { ...goal, milestones, completed: true };
      return justCompleted;
    }
    return { ...goal, milestones };
  });
  return { workspace: { ...workspace, goals }, justCompleted };
}

export function addMilestone(workspace: WorkspaceData, goalId: string, title: string): WorkspaceData {
  return {
    ...workspace,
    goals: workspace.goals.map((goal) => (goal.id === goalId
      ? { ...goal, milestones: [...goal.milestones, { id: uid("ms"), title, done: false }] }
      : goal)),
  };
}

export function setGoalCompleted(workspace: WorkspaceData, goalId: string, completed: boolean): WorkspaceData {
  return { ...workspace, goals: workspace.goals.map((goal) => (goal.id === goalId ? { ...goal, completed } : goal)) };
}

export function toggleGoalFavorite(workspace: WorkspaceData, goalId: string): WorkspaceData {
  return { ...workspace, goals: workspace.goals.map((goal) => (goal.id === goalId ? { ...goal, favorite: !goal.favorite } : goal)) };
}

export function removeGoal(workspace: WorkspaceData, goalId: string): WorkspaceData {
  return { ...workspace, goals: workspace.goals.filter((goal) => goal.id !== goalId) };
}

export function restoreGoal(workspace: WorkspaceData, goal: Goal): WorkspaceData {
  if (workspace.goals.some((g) => g.id === goal.id)) return workspace;
  return { ...workspace, goals: [...workspace.goals, goal] };
}
