"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  BlockCategory, DailyTracker, EventCategory, GoalCategory, MoodOption, PlotTab, Priority, TaskCategory,
  TimerSettings, TransactionType, VisionItem,
} from "@/lib/types";
import { getLocalDateStr } from "@/lib/dates";
import { cleanDisplayName, resolveDisplayName } from "@/lib/display-name";
import { buildHabitStats } from "@/lib/habit-stats";
import {
  addBlock, addTask, deleteTask, ensureHabitMeta, incrementWorkout, removeHabitMeta, toggleHabitFavorite,
  toggleHabitPause, toggleRoutineStepForDate, toggleTask, updateDailyTracker, updateTimerSettings,
} from "@/lib/day-ops";
import {
  addGoal, addMilestone, removeGoal, restoreGoal, setGoalCompleted, toggleGoalFavorite, toggleMilestone,
} from "@/lib/goal-ops";
import { addTransaction, removeTransaction, restoreTransaction, setMonthlyBudget } from "@/lib/money-ops";
import {
  addPR, addRoutineStep, addVisionItem, addWeightEntry, removeRoutineStep, removeVisionItem,
  restoreVisionItem, toggleRoutineDay,
} from "@/lib/routine-ops";
import { useTheme } from "@/lib/theme";
import FloatingNav from "./FloatingNav";
import ThemeStudio from "./ThemeStudio";
import { ConfettiOverlay, DashboardSkeleton, ToastHost } from "./interactions";
import { Icon } from "./icons";
import { usePlotBoot, type BootMode } from "./plot/usePlotBoot";
import { usePlotCore } from "./plot/usePlotCore";
import { usePlotWorkspace } from "./plot/usePlotWorkspace";
import CalendarView from "./views/CalendarView";
import DayView from "./views/DayView";
import GoalsView from "./views/GoalsView";
import HabitsView from "./views/HabitsView";
import MoneyView from "./views/MoneyView";
import RoutinesView from "./views/RoutinesView";
import TimerView from "./views/TimerView";
import VisionView from "./views/VisionView";

export default function PlotApp() {
  const router = useRouter();
  const { theme, selectPalette, toggleDark, setCustom, resetCustom, pondColor } = useTheme();
  const dark = theme.dark || theme.palette === "moss";
  const todayStr = useMemo(() => getLocalDateStr(0), []);
  const [activeTab, setActiveTab] = useState<PlotTab>("day");
  const [themeOpen, setThemeOpen] = useState(false);
  const [bootMode, setBootMode] = useState<BootMode | null>(null);
  /** Account fallback name (auth metadata → email prefix); only used until a custom name is saved. */
  const [accountName, setAccountName] = useState("");

  const supabaseRef = useRef<SupabaseClient | null>(null);
  const localModeRef = useRef(true);
  const userIdRef = useRef("");
  const checkinTableRef = useRef(false);

  const {
    workspace, workspaceRef, updateWorkspace, configure, hydrate: hydrateWorkspace,
    errorMsg, setErrorMsg, toast, notify, dismissToast, burst, celebrate,
  } = usePlotWorkspace();
  const core = usePlotCore(notify, setErrorMsg);

  const loading = usePlotBoot({
    core, configure, hydrateWorkspace, replace: (href) => router.replace(href), setErrorMsg, setMode: setBootMode, setAuthName: setAccountName,
    refs: { supabaseRef, localModeRef, userIdRef, checkinTableRef },
  });

  const displayName = useMemo(() => resolveDisplayName(workspace?.profile, accountName), [accountName, workspace?.profile]);

  const handleSaveDisplayName = (raw: string) => {
    const next = cleanDisplayName(raw);
    updateWorkspace((prev) => ({ ...prev, profile: { ...prev.profile, name: next, nameIsCustom: true } }));
    // Mirror to Supabase auth metadata when signed in so the name can follow the account to other devices.
    const client = supabaseRef.current;
    if (!localModeRef.current && client) {
      void client.auth.updateUser({ data: { display_name: next } }).then(({ error }) => {
        if (error) setErrorMsg("Display name saved in your workspace, but the account profile could not be updated. It still greets you correctly on this device.");
      });
    }
    notify(next ? `Saved — you’ll be greeted as ${next}.` : "Name cleared — your greeting stays a simple hello.");
  };

  const habitStats = useMemo(() => (workspace
    ? buildHabitStats(workspace, core.habits, core.logs, core.restPasses, todayStr)
    : []), [core.habits, core.logs, core.restPasses, todayStr, workspace]);
  const availablePasses = useMemo(() => {
    const earned = habitStats.reduce((sum, h) => sum + Math.floor(h.bestStreak / 7), 0);
    return Math.max(0, earned - core.restPasses.length);
  }, [core.restPasses.length, habitStats]);
  const completedTodayCount = habitStats.filter((h) => h.completedToday).length;

  const handleSignOut = async () => {
    if (!localModeRef.current && supabaseRef.current) await supabaseRef.current.auth.signOut();
    router.replace("/login");
  };

  const handleToggleHabit = (id: string) => { void core.toggleHabit(id); };
  const handleSpendRestPass = (id: string) => { void core.spendPass(id, availablePasses); };
  const handleAddHabit = (title: string, plantType: string) => {
    void core.addHabit(title, plantType, (id) => updateWorkspace((prev) => ensureHabitMeta(prev, id)));
  };
  const handleDeleteHabit = (id: string) => {
    const previousMeta = workspaceRef.current?.habitMeta[id];
    void core.deleteHabit(id, {
      onDeleted: () => updateWorkspace((prev) => removeHabitMeta(prev, id)),
      onRestored: () => updateWorkspace((prev) => (previousMeta
        ? { ...prev, habitMeta: { ...prev.habitMeta, [id]: previousMeta } }
        : ensureHabitMeta(prev, id))),
    });
  };
  const handleTogglePause = (id: string) => {
    const stat = habitStats.find((h) => h.id === id);
    const willPause = !(stat?.paused);
    updateWorkspace((prev) => toggleHabitPause(prev, id, todayStr));
    notify(willPause ? `“${stat?.title ?? "Habit"}” paused — your streak is held where it is.` : `“${stat?.title ?? "Habit"}” resumed — welcome back.`);
  };
  const handleToggleFavorite = (id: string) => updateWorkspace((prev) => toggleHabitFavorite(prev, id));

  const handleUpdateDaily = (date: string, patch: Partial<DailyTracker>) => {
    const prev = workspaceRef.current;
    if (!prev) return;
    const result = updateDailyTracker(prev, date, patch);
    updateWorkspace(() => result.workspace);
    const client = supabaseRef.current;
    if (date === todayStr && !localModeRef.current && client && checkinTableRef.current) {
      const tracker = result.tracker;
      void client.from("daily_checkins").upsert({
        user_id: userIdRef.current, checkin_date: todayStr, water_glasses: tracker.water,
        mood: tracker.mood, reflection_note: tracker.reflection.wentWell, updated_at: new Date().toISOString(),
      }, { onConflict: "user_id,checkin_date" }).then(({ error }) => { if (error) setErrorMsg(error.message); });
    }
  };
  const handleToggleSupplement = (stepId: string, date: string) => updateWorkspace((prev) => toggleRoutineStepForDate(prev, stepId, date));

  const handleAddTask = (input: { title: string; dueDate: string; category: TaskCategory; priority: Priority }) => {
    updateWorkspace((prev) => addTask(prev, input, todayStr));
    notify("Task added.");
  };
  const handleToggleTask = (id: string) => {
    const task = workspaceRef.current?.tasks.find((t) => t.id === id);
    updateWorkspace((prev) => toggleTask(prev, id, todayStr));
    if (task && !task.completed) notify(`“${task.title}” done.`);
  };
  const handleDeleteTask = (id: string) => {
    const task = workspaceRef.current?.tasks.find((t) => t.id === id);
    if (!task) return;
    updateWorkspace((prev) => deleteTask(prev, id));
    notify("Task removed.", "Undo", () => updateWorkspace((prev) => (prev.tasks.some((t) => t.id === task.id) ? prev : { ...prev, tasks: [...prev.tasks, task] })));
  };
  const handleAddBlock = (input: { date: string; title: string; start: number; end: number; category: BlockCategory }) => {
    updateWorkspace((prev) => addBlock(prev, input));
    notify("Time block added to your plan.");
  };

  const handleUpdateTimer = (patch: Partial<TimerSettings>) => updateWorkspace((prev) => updateTimerSettings(prev, patch));
  const handleWorkoutComplete = () => updateWorkspace((prev) => incrementWorkout(prev, todayStr));

  const handleAddEvent = (payload: { event_date: string; title: string; category: EventCategory; is_highlighted: boolean }) => { void core.addEvent(payload); };
  const handleToggleEventComplete = (ev: Parameters<typeof core.updateEvent>[0]) => { void core.updateEvent(ev, { is_completed: !ev.is_completed }); };
  const handleToggleEventHighlight = (ev: Parameters<typeof core.updateEvent>[0]) => { void core.updateEvent(ev, { is_highlighted: !ev.is_highlighted }); };
  const handleDeleteEvent = (id: string) => { void core.deleteEvent(id); };

  const handleAddGoal = (input: { title: string; note: string; category: GoalCategory; priority: Priority; targetDate: string }) => {
    updateWorkspace((prev) => addGoal(prev, input, todayStr));
    notify("Goal added — break it into small steps.");
  };
  const handleToggleMilestone = (goalId: string, milestoneId: string) => {
    const prev = workspaceRef.current;
    if (!prev) return;
    const result = toggleMilestone(prev, goalId, milestoneId);
    updateWorkspace(() => result.workspace);
    if (result.justCompleted) {
      celebrate();
      notify(`“${result.justCompleted.title}” complete — every step done.`);
    }
  };
  const handleAddMilestone = (goalId: string, title: string) => updateWorkspace((prev) => addMilestone(prev, goalId, title));
  const handleSetGoalCompleted = (goalId: string, completed: boolean) => {
    const goal = workspaceRef.current?.goals.find((g) => g.id === goalId);
    updateWorkspace((prev) => setGoalCompleted(prev, goalId, completed));
    if (completed) { celebrate(); notify(`“${goal?.title ?? "Goal"}” marked complete.`); }
    else notify("Goal reopened — room to keep going.");
  };
  const handleToggleGoalFavorite = (goalId: string) => updateWorkspace((prev) => toggleGoalFavorite(prev, goalId));
  const handleDeleteGoal = (goalId: string) => {
    const goal = workspaceRef.current?.goals.find((g) => g.id === goalId);
    if (!goal) return;
    updateWorkspace((prev) => removeGoal(prev, goalId));
    notify("Goal removed.", "Undo", () => updateWorkspace((prev) => restoreGoal(prev, goal)));
  };

  const handleAddTransaction = (input: { type: TransactionType; amount: number; category: string; note: string; date: string }): string => {
    const prev = workspaceRef.current;
    if (!prev) return "";
    const result = addTransaction(prev, input);
    updateWorkspace(() => result.workspace);
    return result.transaction.id;
  };
  const handleDeleteTransaction = (id: string) => updateWorkspace((prev) => removeTransaction(prev, id));
  const handleRestoreTransaction = (tx: Parameters<typeof restoreTransaction>[1]) => updateWorkspace((prev) => restoreTransaction(prev, tx));
  const handleSetBudget = (amount: number) => updateWorkspace((prev) => setMonthlyBudget(prev, amount));

  const handleAddVision = (input: Omit<VisionItem, "id">) => updateWorkspace((prev) => addVisionItem(prev, input));
  const handleDeleteVision = (id: string) => {
    const item = workspaceRef.current?.vision.find((v) => v.id === id);
    if (!item) return;
    updateWorkspace((prev) => removeVisionItem(prev, id));
    notify("Vision card removed.", "Undo", () => updateWorkspace((prev) => restoreVisionItem(prev, item)));
  };

  const handleToggleRoutineStep = (stepId: string, date: string) => updateWorkspace((prev) => toggleRoutineStepForDate(prev, stepId, date));
  const handleAddRoutineStep = (routineId: string, title: string) => updateWorkspace((prev) => addRoutineStep(prev, routineId, title));
  const handleRemoveRoutineStep = (routineId: string, stepId: string) => {
    updateWorkspace((prev) => removeRoutineStep(prev, routineId, stepId));
    notify("Step removed from routine.");
  };
  const handleToggleRoutineDay = (routineId: string, day: number) => updateWorkspace((prev) => toggleRoutineDay(prev, routineId, day));
  const handleAddWeight = (kg: number, date: string) => updateWorkspace((prev) => addWeightEntry(prev, kg, date));
  const handleAddPR = (lift: string, value: string, date: string) => updateWorkspace((prev) => addPR(prev, lift, value, date));

  if (loading || !workspace) return <DashboardSkeleton />;

  return (
    <div className="relative min-h-[100svh] overflow-x-clip pb-20 pt-3 sm:pt-4">
      <FloatingNav
        activeTab={activeTab} onChangeTab={setActiveTab} completedTodayCount={completedTodayCount}
        totalHabits={core.habits.length} availablePasses={availablePasses} dark={dark}
        onToggleDark={toggleDark} onOpenTheme={() => setThemeOpen(true)} onSignOut={() => { void handleSignOut(); }}
      />

      <main className="mx-auto w-full max-w-[1320px] px-3 pb-8 pt-6 sm:px-5 sm:pt-8 lg:px-7">
        {bootMode === "preview" || bootMode === "local" ? (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-full border border-line bg-surface/80 px-4 py-2 text-[11.5px] font-medium text-muted shadow-[var(--shadow-card)] backdrop-blur-sm">
            <span className="inline-flex items-center gap-2">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
              {bootMode === "preview"
                ? "Local preview · sample data is editable and saved in this browser."
                : "Local mode · saved in this browser. Connect Supabase to sync across devices."}
            </span>
            {bootMode === "preview" ? (
              <Link href="/login" className="link-arrow"><span>Sign in to sync</span><Icon name="arrowRight" className="h-3.5 w-3.5" /></Link>
            ) : null}
          </div>
        ) : null}

        {errorMsg ? (
          <div role="alert" className="mb-4 flex items-start justify-between gap-3 rounded-2xl border border-line bg-surface px-4 py-3 text-[12.5px] font-medium text-ink shadow-[var(--shadow-card)]">
            <span className="flex items-start gap-2">
              <Icon name="info" className="mt-0.5 h-4 w-4 shrink-0" style={{ color: "var(--danger)" }} />
              <span>{errorMsg}</span>
            </span>
            <button type="button" onClick={() => setErrorMsg(null)} aria-label="Dismiss message" className="btn btn-ghost btn-icon h-7 w-7 shrink-0">
              <Icon name="x" className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : null}

        <div key={activeTab}>
          {activeTab === "day" ? (
            <DayView
              workspace={workspace} habitStats={habitStats} logs={core.logs} todayStr={todayStr}
              displayName={displayName} onSaveDisplayName={handleSaveDisplayName}
              onToggleHabit={handleToggleHabit} onUpdateDaily={handleUpdateDaily} onToggleSupplement={handleToggleSupplement}
              onAddTask={handleAddTask} onToggleTask={handleToggleTask} onDeleteTask={handleDeleteTask} onAddBlock={handleAddBlock}
              onOpenTimer={() => setActiveTab("timer")} onGoTab={(tab) => setActiveTab(tab)}
            />
          ) : null}

          {activeTab === "habits" ? (
            <HabitsView
              workspace={workspace} habitStats={habitStats} logs={core.logs} restPasses={core.restPasses} todayStr={todayStr}
              availablePasses={availablePasses} pondColor={pondColor} dark={dark} onToggleDark={toggleDark}
              onToggleHabit={handleToggleHabit} onSpendRestPass={handleSpendRestPass} onAddHabit={handleAddHabit}
              onDeleteHabit={handleDeleteHabit} onTogglePause={handleTogglePause} onToggleFavorite={handleToggleFavorite}
            />
          ) : null}

          {activeTab === "calendar" ? (
            <CalendarView
              events={core.events} todayStr={todayStr} onAddEvent={handleAddEvent}
              onToggleComplete={handleToggleEventComplete} onToggleHighlight={handleToggleEventHighlight} onDeleteEvent={handleDeleteEvent}
            />
          ) : null}

          {activeTab === "timer" ? (
            <TimerView
              workspace={workspace} todayStr={todayStr} onUpdateTimer={handleUpdateTimer}
              onCompleteWorkout={handleWorkoutComplete} notify={notify} celebrate={celebrate}
            />
          ) : null}

          {activeTab === "goals" ? (
            <GoalsView
              goals={workspace.goals} todayStr={todayStr} onAddGoal={handleAddGoal} onToggleMilestone={handleToggleMilestone}
              onAddMilestone={handleAddMilestone} onSetGoalCompleted={handleSetGoalCompleted}
              onToggleFavorite={handleToggleGoalFavorite} onDeleteGoal={handleDeleteGoal}
            />
          ) : null}

          {activeTab === "money" ? (
            <MoneyView
              transactions={workspace.transactions} monthlyBudget={workspace.monthlyBudget} financeHistory={workspace.financeHistory}
              todayStr={todayStr} onAddTransaction={handleAddTransaction} onDeleteTransaction={handleDeleteTransaction}
              onRestoreTransaction={handleRestoreTransaction} onSetBudget={handleSetBudget} notify={notify}
            />
          ) : null}

          {activeTab === "vision" ? (
            <VisionView vision={workspace.vision} onAddVision={handleAddVision} onDeleteVision={handleDeleteVision} notify={notify} />
          ) : null}

          {activeTab === "routines" ? (
            <RoutinesView
              workspace={workspace} todayStr={todayStr} onToggleRoutineStep={handleToggleRoutineStep}
              onAddRoutineStep={handleAddRoutineStep} onRemoveRoutineStep={handleRemoveRoutineStep}
              onToggleRoutineDay={handleToggleRoutineDay} onAddWeight={handleAddWeight} onAddPR={handleAddPR} notify={notify}
            />
          ) : null}
        </div>
      </main>

      <ThemeStudio
        open={themeOpen} onClose={() => setThemeOpen(false)} theme={theme}
        selectPalette={selectPalette} toggleDark={toggleDark} setCustom={setCustom} resetCustom={resetCustom}
        displayName={displayName} onSaveDisplayName={handleSaveDisplayName}
      />
      <ToastHost toast={toast} onDismiss={dismissToast} />
      <ConfettiOverlay burst={burst} />
    </div>
  );
}
