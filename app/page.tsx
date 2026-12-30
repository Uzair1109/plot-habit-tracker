"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import FloatingNav, { PlotTab } from "@/components/FloatingNav";
import KoiPondScene from "@/components/KoiPondScene";
import YearHeatmap from "@/components/YearHeatmap";
import DailyCheckIn, { MoodOption } from "@/components/DailyCheckIn";
import PlannerView, {
  EventCategory,
  PlannerEventRow,
} from "@/components/PlannerView";

interface HabitRow {
  id: string;
  user_id: string;
  title: string;
  plant_type?: string;
  created_at: string;
}

interface HabitLogRow {
  id: string;
  habit_id: string;
  user_id: string;
  completed_date: string;
}

interface RestPassRow {
  id: string;
  habit_id: string;
  user_id: string;
  pass_date: string;
}

function getLocalDateStr(offsetDays = 0): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function computeStreak(activeDates: Set<string>): {
  current: number;
  best: number;
} {
  const today = getLocalDateStr(0);
  const yesterday = getLocalDateStr(-1);

  let current = 0;
  let cursor = activeDates.has(today)
    ? 0
    : activeDates.has(yesterday)
    ? -1
    : null;
  if (cursor !== null) {
    while (activeDates.has(getLocalDateStr(cursor))) {
      current++;
      cursor--;
    }
  }

  const sorted = Array.from(activeDates).sort();
  let best = 0;
  let run = 0;
  let prevMs: number | null = null;
  for (const dateStr of sorted) {
    const ms = new Date(`${dateStr}T00:00:00`).getTime();
    if (prevMs !== null && Math.round((ms - prevMs) / 86400000) === 1) {
      run++;
    } else {
      run = 1;
    }
    if (run > best) best = run;
    prevMs = ms;
  }

  return { current, best };
}

export default function DashboardPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [activeTab, setActiveTab] = useState<PlotTab>("today");
  const [userId, setUserId] = useState<string | null>(null);
  const [habits, setHabits] = useState<HabitRow[]>([]);
  const [logs, setLogs] = useState<HabitLogRow[]>([]);
  const [restPasses, setRestPasses] = useState<RestPassRow[]>([]);
  const [events, setEvents] = useState<PlannerEventRow[]>([]);
  const [newTitle, setNewTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [waterGlasses, setWaterGlasses] = useState(0);
  const [mood, setMood] = useState<MoodOption | null>(null);
  const [reflectionNote, setReflectionNote] = useState("");
  const [savingCheckIn, setSavingCheckIn] = useState(false);

  const todayStr = getLocalDateStr(0);
  const yesterdayStr = getLocalDateStr(-1);

  const loadAll = useCallback(async () => {
    setErrorMsg(null);
    const {
      data: { user },
      error: authErr,
    } = await supabase.auth.getUser();

    if (authErr || !user) {
      router.replace("/login");
      return;
    }
    setUserId(user.id);

    const [habitsRes, logsRes, passesRes, checkinRes, eventsRes] =
      await Promise.all([
        supabase
          .from("habits")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: true }),
        supabase.from("habit_logs").select("*").eq("user_id", user.id),
        supabase.from("rest_passes").select("*").eq("user_id", user.id),
        supabase
          .from("daily_checkins")
          .select("*")
          .eq("user_id", user.id)
          .eq("checkin_date", todayStr)
          .maybeSingle(),
        supabase
          .from("planner_events")
          .select("*")
          .eq("user_id", user.id)
          .order("event_date", { ascending: true }),
      ]);

    if (habitsRes.error) setErrorMsg(habitsRes.error.message);
    if (habitsRes.data) setHabits(habitsRes.data as HabitRow[]);
    if (logsRes.data) setLogs(logsRes.data as HabitLogRow[]);
    if (passesRes.data) setRestPasses(passesRes.data as RestPassRow[]);
    if (eventsRes.data) setEvents(eventsRes.data as PlannerEventRow[]);

    if (checkinRes.data) {
      setWaterGlasses((checkinRes.data.water_glasses as number) ?? 0);
      setMood((checkinRes.data.mood as MoodOption | null) ?? null);
      setReflectionNote((checkinRes.data.reflection_note as string) ?? "");
    }

    setLoading(false);
  }, [router, supabase, todayStr]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const habitStats = useMemo(() => {
    return habits.map((h) => {
      const dateSet = new Set<string>();
      logs
        .filter((l) => l.habit_id === h.id)
        .forEach((l) => dateSet.add(l.completed_date));
      restPasses
        .filter((p) => p.habit_id === h.id)
        .forEach((p) => dateSet.add(p.pass_date));

      const completedToday = logs.some(
        (l) => l.habit_id === h.id && l.completed_date === todayStr
      );
      const missedYesterday = !dateSet.has(yesterdayStr);
      const { current, best } = computeStreak(dateSet);

      return {
        ...h,
        completedToday,
        missedYesterday,
        currentStreak: current,
        bestStreak: best,
      };
    });
  }, [habits, logs, restPasses, todayStr, yesterdayStr]);

  const earnedPasses = useMemo(
    () => habitStats.reduce((sum, h) => sum + Math.floor(h.bestStreak / 7), 0),
    [habitStats]
  );
  const availablePasses = Math.max(0, earnedPasses - restPasses.length);

  const completedDatesCount = useMemo(() => {
    const map: Record<string, number> = {};
    for (const l of logs) {
      map[l.completed_date] = (map[l.completed_date] ?? 0) + 1;
    }
    return map;
  }, [logs]);

  const weeklyRate = useMemo(() => {
    if (habits.length === 0) return 0;
    let done = 0;
    for (let i = 0; i < 7; i++) {
      done += completedDatesCount[getLocalDateStr(-i)] ?? 0;
    }
    const rate = Math.round((done / (habits.length * 7)) * 100);
    return Number.isFinite(rate) ? Math.min(100, rate) : 0;
  }, [completedDatesCount, habits.length]);

  const longestStreak = useMemo(
    () => habitStats.reduce((m, h) => Math.max(m, h.bestStreak), 0),
    [habitStats]
  );

  const bestHabitTitle = useMemo(() => {
    if (habitStats.length === 0) return "";
    return [...habitStats].sort((a, b) => b.currentStreak - a.currentStreak)[0]
      .title;
  }, [habitStats]);

  const handleToggleHabit = async (habitId: string) => {
    if (!userId) return;
    const existing = logs.find(
      (l) => l.habit_id === habitId && l.completed_date === todayStr
    );

    if (existing) {
      setLogs((prev) => prev.filter((l) => l.id !== existing.id));
      await supabase.from("habit_logs").delete().eq("id", existing.id);
    } else {
      const tempId = `temp-${Date.now()}`;
      setLogs((prev) => [
        ...prev,
        {
          id: tempId,
          habit_id: habitId,
          user_id: userId,
          completed_date: todayStr,
        },
      ]);
      const { data, error } = await supabase
        .from("habit_logs")
        .insert({ user_id: userId, habit_id: habitId, completed_date: todayStr })
        .select()
        .single();
      if (error) {
        setLogs((prev) => prev.filter((l) => l.id !== tempId));
        setErrorMsg(error.message);
      } else if (data) {
        setLogs((prev) =>
          prev.map((l) => (l.id === tempId ? (data as HabitLogRow) : l))
        );
      }
    }
  };

  const handleSpendRestPass = async (habitId: string) => {
    if (!userId || availablePasses <= 0) return;
    const { data, error } = await supabase
      .from("rest_passes")
      .insert({ user_id: userId, habit_id: habitId, pass_date: yesterdayStr })
      .select()
      .single();
    if (error) {
      setErrorMsg(error.message);
    } else if (data) {
      setRestPasses((prev) => [...prev, data as RestPassRow]);
    }
  };

  const handleAddHabit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !newTitle.trim()) return;
    const { data, error } = await supabase
      .from("habits")
      .insert({ user_id: userId, title: newTitle.trim() })
      .select()
      .single();
    if (error) {
      setErrorMsg(error.message);
    } else if (data) {
      setHabits((prev) => [...prev, data as HabitRow]);
      setNewTitle("");
    }
  };

  const handleDeleteHabit = async (habitId: string) => {
    setHabits((prev) => prev.filter((h) => h.id !== habitId));
    setLogs((prev) => prev.filter((l) => l.habit_id !== habitId));
    setRestPasses((prev) => prev.filter((p) => p.habit_id !== habitId));
    await supabase.from("habits").delete().eq("id", habitId);
  };

  const upsertCheckIn = async (patch: {
    water_glasses?: number;
    mood?: MoodOption | null;
    reflection_note?: string;
  }) => {
    if (!userId) return;
    setSavingCheckIn(true);
    const { error } = await supabase.from("daily_checkins").upsert(
      {
        user_id: userId,
        checkin_date: todayStr,
        water_glasses: patch.water_glasses ?? waterGlasses,
        mood: patch.mood !== undefined ? patch.mood : mood,
        reflection_note: patch.reflection_note ?? reflectionNote,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,checkin_date" }
    );
    if (error) setErrorMsg(error.message);
    setSavingCheckIn(false);
  };

  const handleAddEvent = async (payload: {
    event_date: string;
    title: string;
    category: EventCategory;
    is_highlighted: boolean;
  }) => {
    if (!userId) return;
    const { data, error } = await supabase
      .from("planner_events")
      .insert({ user_id: userId, ...payload })
      .select()
      .single();
    if (error) {
      setErrorMsg(error.message);
    } else if (data) {
      setEvents((prev) => [...prev, data as PlannerEventRow]);
    }
  };

  const handleToggleEventComplete = async (ev: PlannerEventRow) => {
    const next = !ev.is_completed;
    setEvents((prev) =>
      prev.map((item) =>
        item.id === ev.id ? { ...item, is_completed: next } : item
      )
    );
    await supabase
      .from("planner_events")
      .update({ is_completed: next })
      .eq("id", ev.id);
  };

  const handleToggleEventHighlight = async (ev: PlannerEventRow) => {
    const next = !ev.is_highlighted;
    setEvents((prev) =>
      prev.map((item) =>
        item.id === ev.id ? { ...item, is_highlighted: next } : item
      )
    );
    await supabase
      .from("planner_events")
      .update({ is_highlighted: next })
      .eq("id", ev.id);
  };

  const handleDeleteEvent = async (id: string) => {
    setEvents((prev) => prev.filter((item) => item.id !== id));
    await supabase.from("planner_events").delete().eq("id", id);
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.replace("/login");
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f7f6f2]">
        <p className="text-sm text-stone-500">Loading your workspace...</p>
      </main>
    );
  }

  const completedTodayCount = habitStats.filter((h) => h.completedToday).length;

  return (
    <main className="min-h-screen bg-[#f7f6f2] pb-16 pt-4 text-stone-900">
      <FloatingNav
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        completedTodayCount={completedTodayCount}
        totalHabits={habits.length}
        availablePasses={availablePasses}
        onSignOut={handleSignOut}
      />

      <div className="mx-auto mt-8 max-w-5xl space-y-6 px-5">
        {errorMsg && (
          <div className="animate-plot-pop rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
            {errorMsg}
          </div>
        )}

        {activeTab === "today" && (
          <div className="animate-plot-in space-y-6">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-stone-500">
                Daily Practice
              </p>
              <h1 className="mt-1 text-2xl font-medium tracking-tight">
                Make room to grow.
              </h1>
            </div>

            <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
              <div className="flex items-center justify-between border-b border-stone-100 px-5 py-3">
                <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-stone-500">
                  Habits
                </span>
                <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-stone-500">
                  {completedTodayCount} / {habits.length} done
                </span>
              </div>

              {habitStats.length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-stone-500">
                  No habits yet. Add one below to start your garden.
                </p>
              ) : (
                <ul className="divide-y divide-stone-100">
                  {habitStats.map((h) => (
                    <li
                      key={h.id}
                      className="flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-[#faf9f6]"
                    >
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-medium transition-colors ${
                            h.completedToday
                              ? "text-stone-400 line-through"
                              : "text-stone-900"
                          }`}
                        >
                          {h.title}
                        </p>
                        <p className="text-xs text-stone-500">
                          {h.currentStreak} day streak · best {h.bestStreak}d
                        </p>
                      </div>

                      <div className="flex items-center gap-2.5">
                        {h.missedYesterday && availablePasses > 0 && (
                          <button
                            type="button"
                            onClick={() => handleSpendRestPass(h.id)}
                            className="rounded-md border border-stone-300 px-2.5 py-1 text-[11px] text-stone-700 hover:bg-stone-100"
                          >
                            Freeze yesterday
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteHabit(h.id)}
                          className="text-[11px] text-stone-400 hover:text-red-600"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleHabit(h.id)}
                          aria-label={`Toggle ${h.title}`}
                          className={`h-6 w-6 rounded-full border transition-all duration-200 ${
                            h.completedToday
                              ? "scale-95 border-[#3f5f3b] bg-[#3f5f3b]"
                              : "border-stone-300 bg-white hover:border-stone-500"
                          }`}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              <form
                onSubmit={handleAddHabit}
                className="flex gap-2 border-t border-stone-100 bg-[#faf9f6] px-5 py-3.5"
              >
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Plant a new habit..."
                  className="flex-1 rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-stone-500 focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-stone-900 px-4 py-2 text-xs font-medium text-[#faf9f6] transition-colors hover:bg-stone-800"
                >
                  Add habit
                </button>
              </form>
            </section>
          </div>
        )}

        {activeTab === "garden" && (
          <div className="animate-plot-in space-y-4">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-stone-500">
                Living Canvas
              </p>
              <h1 className="mt-1 text-2xl font-medium tracking-tight">
                Your koi pond.
              </h1>
            </div>
            <KoiPondScene
              habits={habitStats.map((h) => ({
                id: h.id,
                title: h.title,
                completedToday: h.completedToday,
                currentStreak: h.currentStreak,
                plantType: h.plant_type,
              }))}
              onToggleHabit={handleToggleHabit}
              pending={{}}
            />
          </div>
        )}

        {activeTab === "planner" && (
          <PlannerView
            events={events}
            todayStr={todayStr}
            onAddEvent={handleAddEvent}
            onToggleComplete={handleToggleEventComplete}
            onToggleHighlight={handleToggleEventHighlight}
            onDeleteEvent={handleDeleteEvent}
          />
        )}

        {activeTab === "insights" && (
          <div className="animate-plot-in space-y-6">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-stone-500">
                Review & Patterns
              </p>
              <h1 className="mt-1 text-2xl font-medium tracking-tight">
                Consistency over time.
              </h1>
            </div>

            <DailyCheckIn
              waterGlasses={waterGlasses}
              mood={mood}
              reflectionNote={reflectionNote}
              weeklyRate={weeklyRate}
              longestStreak={longestStreak}
              bestHabitTitle={bestHabitTitle}
              saving={savingCheckIn}
              onUpdateWater={(next) => {
                setWaterGlasses(next);
                upsertCheckIn({ water_glasses: next });
              }}
              onUpdateMood={(next) => {
                setMood(next);
                upsertCheckIn({ mood: next });
              }}
              onChangeReflection={setReflectionNote}
              onSaveReflection={() =>
                upsertCheckIn({ reflection_note: reflectionNote })
              }
            />

            <YearHeatmap
              completedDatesCount={completedDatesCount}
              totalHabits={habits.length}
            />
          </div>
        )}
      </div>
    </main>
  );
}
