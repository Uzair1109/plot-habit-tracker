"use client";

import { useCallback, useRef, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { DemoCore } from "@/lib/demo-core";
import { getLocalDateStr, uid } from "@/lib/dates";
import type {
  EventCategory, HabitLogRow, HabitRow, Notify, PlannerEventRow, RestPassRow,
} from "@/lib/types";
import { saveFallback, saveLocalCore } from "@/lib/workspace";

export interface CoreContext {
  supabase: SupabaseClient | null; userId: string; localMode: boolean;
  passesTable: boolean; eventsTable: boolean;
}
interface Snapshot { habit: HabitRow; logs: HabitLogRow[]; passes: RestPassRow[]; }
interface MetaHooks { onDeleted: () => void; onRestored: () => void; }

function useTrackedList<T>(initial: T[]) {
  const [items, setItems] = useState<T[]>(initial);
  const ref = useRef<T[]>(initial);
  const commit = useCallback((next: T[]) => { ref.current = next; setItems(next); }, []);
  return [items, ref, commit] as const;
}

export function usePlotCore(notify: Notify, setErrorMsg: (message: string | null) => void) {
  const [habits, habitsRef, commitHabits] = useTrackedList<HabitRow>([]);
  const [logs, logsRef, commitLogs] = useTrackedList<HabitLogRow>([]);
  const [restPasses, passesRef, commitPasses] = useTrackedList<RestPassRow>([]);
  const [events, eventsRef, commitEvents] = useTrackedList<PlannerEventRow>([]);
  const ctxRef = useRef<CoreContext>({ supabase: null, userId: "", localMode: true, passesTable: true, eventsTable: true });

  const persist = useCallback(() => {
    const ctx = ctxRef.current;
    if (!ctx.userId) return;
    if (ctx.localMode) {
      saveLocalCore(ctx.userId, {
        habits: habitsRef.current, logs: logsRef.current, restPasses: passesRef.current,
        events: eventsRef.current, checkin: null,
      });
      return;
    }
    if (!ctx.passesTable) saveFallback(`passes:${ctx.userId}`, passesRef.current);
    if (!ctx.eventsTable) saveFallback(`events:${ctx.userId}`, eventsRef.current);
  }, [habitsRef, logsRef, passesRef, eventsRef]);

  const hydrate = useCallback((data: DemoCore, ctx: CoreContext) => {
    ctxRef.current = ctx;
    commitHabits(data.habits); commitLogs(data.logs); commitPasses(data.restPasses); commitEvents(data.events);
  }, [commitHabits, commitLogs, commitPasses, commitEvents]);

  const toggleHabit = useCallback(async (habitId: string) => {
    const ctx = ctxRef.current;
    if (!ctx.userId) return;
    const today = getLocalDateStr(0);
    const existing = logsRef.current.find((l) => l.habit_id === habitId && l.completed_date === today);
    if (existing) {
      commitLogs(logsRef.current.filter((l) => l.id !== existing.id)); persist();
      if (!ctx.localMode && ctx.supabase) {
        const { error } = await ctx.supabase.from("habit_logs").delete().eq("id", existing.id);
        if (error) { commitLogs([...logsRef.current, existing]); persist(); setErrorMsg(error.message); }
      }
      return;
    }
    const tempId = `temp-${Date.now()}`;
    const temp: HabitLogRow = { id: tempId, habit_id: habitId, user_id: ctx.userId, completed_date: today };
    commitLogs([...logsRef.current, temp]); persist();
    if (ctx.localMode || !ctx.supabase) return;
    const { data, error } = await ctx.supabase.from("habit_logs")
      .insert({ user_id: ctx.userId, habit_id: habitId, completed_date: today }).select().single();
    if (error) {
      commitLogs(logsRef.current.filter((l) => l.id !== tempId)); persist(); setErrorMsg(error.message);
    } else if (data) {
      commitLogs(logsRef.current.map((l) => (l.id === tempId ? (data as HabitLogRow) : l))); persist();
    }
  }, [commitLogs, logsRef, persist, setErrorMsg]);

  const spendPass = useCallback(async (habitId: string, availablePasses: number) => {
    const ctx = ctxRef.current;
    if (!ctx.userId) return;
    if (availablePasses <= 0) { notify("No rest passes yet — seven kept days earn one."); return; }
    const row: RestPassRow = { id: uid("pass"), habit_id: habitId, user_id: ctx.userId, pass_date: getLocalDateStr(-1) };
    commitPasses([...passesRef.current, row]); persist();
    if (ctx.localMode || !ctx.supabase) { notify("Free rest pass applied to yesterday."); return; }
    if (!ctx.passesTable) { notify("Rest pass applied — saved on this device."); return; }
    const { data, error } = await ctx.supabase.from("rest_passes")
      .insert({ user_id: ctx.userId, habit_id: habitId, pass_date: row.pass_date }).select().single();
    if (error) {
      commitPasses(passesRef.current.filter((p) => p.id !== row.id)); persist(); setErrorMsg(error.message);
    } else if (data) {
      commitPasses(passesRef.current.map((p) => (p.id === row.id ? (data as RestPassRow) : p))); persist();
      notify("Free rest pass applied to yesterday.");
    }
  }, [commitPasses, notify, passesRef, persist, setErrorMsg]);

  const addHabit = useCallback(async (title: string, plantType: string, onAdded?: (id: string) => void) => {
    const ctx = ctxRef.current;
    if (!ctx.userId || !title.trim()) return;
    if (ctx.localMode || !ctx.supabase) {
      const habit: HabitRow = {
        id: uid("habit"), user_id: ctx.userId, title: title.trim(), plant_type: plantType, created_at: new Date().toISOString(),
      };
      commitHabits([...habitsRef.current, habit]); persist(); onAdded?.(habit.id);
      notify(`“${habit.title}” planted.`); return;
    }
    const { data, error } = await ctx.supabase.from("habits")
      .insert({ user_id: ctx.userId, title: title.trim(), plant_type: plantType }).select().single();
    if (error) { setErrorMsg(error.message); return; }
    if (data) {
      const habit = data as HabitRow;
      commitHabits([...habitsRef.current, habit]); persist(); onAdded?.(habit.id);
      notify(`“${habit.title}” planted.`);
    }
  }, [commitHabits, habitsRef, notify, persist, setErrorMsg]);

  const deleteHabit = useCallback(async (habitId: string, hooks?: MetaHooks) => {
    const ctx = ctxRef.current;
    const habit = habitsRef.current.find((h) => h.id === habitId);
    if (!habit) return;
    const snapshot: Snapshot = {
      habit, logs: logsRef.current.filter((l) => l.habit_id === habitId), passes: passesRef.current.filter((p) => p.habit_id === habitId),
    };
    const dropLocal = () => {
      commitHabits(habitsRef.current.filter((h) => h.id !== habitId));
      commitLogs(logsRef.current.filter((l) => l.habit_id !== habitId));
      commitPasses(passesRef.current.filter((p) => p.habit_id !== habitId)); persist();
    };
    const restoreLocal = () => {
      if (!habitsRef.current.some((h) => h.id === habit.id)) commitHabits([...habitsRef.current, snapshot.habit]);
      const logIds = new Set(logsRef.current.map((l) => l.id));
      commitLogs([...logsRef.current, ...snapshot.logs.filter((l) => !logIds.has(l.id))]);
      const passIds = new Set(passesRef.current.map((p) => p.id));
      commitPasses([...passesRef.current, ...snapshot.passes.filter((p) => !passIds.has(p.id))]); persist();
    };
    const undo = async () => {
      restoreLocal(); hooks?.onRestored();
      if (ctx.localMode || !ctx.supabase) return;
      const client = ctx.supabase;
      const habitRes = await client.from("habits").insert(snapshot.habit);
      if (habitRes.error) { setErrorMsg("Habit restored on this device; cloud sync did not complete."); return; }
      if (snapshot.logs.length > 0) {
        const { error } = await client.from("habit_logs").insert(snapshot.logs.map((l) => ({ habit_id: l.habit_id, user_id: l.user_id, completed_date: l.completed_date })));
        if (error) setErrorMsg(error.message);
      }
      if (snapshot.passes.length > 0 && ctx.passesTable) {
        const { error } = await client.from("rest_passes").insert(snapshot.passes.map((p) => ({ habit_id: p.habit_id, user_id: p.user_id, pass_date: p.pass_date })));
        if (error) setErrorMsg(error.message);
      }
    };
    dropLocal(); hooks?.onDeleted();
    if (!ctx.localMode && ctx.supabase) {
      const { error } = await ctx.supabase.from("habits").delete().eq("id", habitId);
      if (error) { restoreLocal(); hooks?.onRestored(); setErrorMsg(error.message); return; }
    }
    notify(`“${habit.title}” and its history removed.`, "Undo", () => { void undo(); });
  }, [commitHabits, commitLogs, commitPasses, habitsRef, logsRef, notify, passesRef, persist, setErrorMsg]);

  const addEvent = useCallback(async (payload: { event_date: string; title: string; category: EventCategory; is_highlighted: boolean }) => {
    const ctx = ctxRef.current;
    if (!ctx.userId) return;
    if (ctx.localMode || !ctx.supabase || !ctx.eventsTable) {
      const row: PlannerEventRow = {
        id: uid("ev"), user_id: ctx.userId, notes: "", is_completed: false, created_at: new Date().toISOString(), ...payload,
      };
      commitEvents([...eventsRef.current, row]); persist(); return;
    }
    const { data, error } = await ctx.supabase.from("planner_events")
      .insert({ user_id: ctx.userId, notes: "", ...payload }).select().single();
    if (error) { setErrorMsg(error.message); return; }
    if (data) { commitEvents([...eventsRef.current, data as PlannerEventRow]); persist(); }
  }, [commitEvents, eventsRef, persist, setErrorMsg]);

  const updateEvent = useCallback(async (ev: PlannerEventRow, patch: Partial<Pick<PlannerEventRow, "is_completed" | "is_highlighted">>) => {
    const ctx = ctxRef.current;
    commitEvents(eventsRef.current.map((item) => (item.id === ev.id ? { ...item, ...patch } : item))); persist();
    if (ctx.localMode || !ctx.supabase || !ctx.eventsTable) return;
    const { error } = await ctx.supabase.from("planner_events").update(patch).eq("id", ev.id);
    if (error) {
      commitEvents(eventsRef.current.map((item) => (item.id === ev.id ? { ...item, is_completed: ev.is_completed, is_highlighted: ev.is_highlighted } : item)));
      persist(); setErrorMsg(error.message);
    }
  }, [commitEvents, eventsRef, persist, setErrorMsg]);

  const deleteEvent = useCallback(async (id: string) => {
    const ctx = ctxRef.current;
    const existing = eventsRef.current.find((e) => e.id === id);
    if (!existing) return;
    commitEvents(eventsRef.current.filter((e) => e.id !== id)); persist();
    if (ctx.localMode || !ctx.supabase || !ctx.eventsTable) return;
    const { error } = await ctx.supabase.from("planner_events").delete().eq("id", id);
    if (error) { commitEvents([...eventsRef.current, existing]); persist(); setErrorMsg(error.message); }
  }, [commitEvents, eventsRef, persist, setErrorMsg]);

  return {
    habits, logs, restPasses, events, hydrate, toggleHabit, spendPass, addHabit, deleteHabit,
    addEvent, updateEvent, deleteEvent,
  };
}

export type PlotCore = ReturnType<typeof usePlotCore>;
