'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { calculateStreaks, getLocalDate, type GrowthStage } from '@/lib/streaks';
import { type PlantType } from '@/components/PlantSvg';
import KoiPondScene from '@/components/KoiPondScene';

type Habit = { id: string; user_id: string; title: string; plant_type: PlantType; current_streak: number; longest_streak: number; growth_stage: GrowthStage; created_at: string };
type HabitLog = { id: number; habit_id: string; user_id: string; completed_date: string; created_at: string };
type View = 'today' | 'garden';
const plantNames: PlantType[] = ['bonsai', 'cactus', 'monstera', 'fern'];
const stageNames = ['Seed', 'Sprout', 'Growing', 'Full bloom'];

function nextStageProgress(streak: number) {
  if (streak === 0) return 0;
  if (streak >= 7) return 100;
  if (streak <= 3) return Math.round((streak / 3) * 100);
  return Math.round(((streak - 3) / 3) * 100);
}

export default function DashboardPage() {
  const supabase = useMemo(() => createClient(), []);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [logs, setLogs] = useState<HabitLog[]>([]);
  const [userId, setUserId] = useState('');
  const [view, setView] = useState<View>('today');
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [plantType, setPlantType] = useState<PlantType>('bonsai');
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');
  const [rowErrors, setRowErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState<Record<string, boolean>>({});
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const today = getLocalDate();

  const load = useCallback(async () => {
    setLoading(true); setError('');
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) { window.location.assign('/login'); return; }
    setUserId(user.id);
    const [{ data: habitRows, error: habitError }, { data: logRows, error: logError }] = await Promise.all([
      supabase.from('habits').select('*').order('created_at', { ascending: true }),
      supabase.from('habit_logs').select('*'),
    ]);
    if (habitError || logError) setError(habitError?.message ?? logError?.message ?? 'Unable to load your garden.');
    else { setHabits((habitRows ?? []) as Habit[]); setLogs((logRows ?? []) as HabitLog[]); }
    setLoading(false);
  }, [supabase]);

  useEffect(() => { void load(); }, [load]);

  async function addHabit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const cleanTitle = title.trim();
    if (!cleanTitle || cleanTitle.length > 60 || !userId) return;
    setAdding(true); setError('');
    const { data, error: insertError } = await supabase.from('habits').insert({ user_id: userId, title: cleanTitle, plant_type: plantType }).select('*').single();
    if (insertError) setError(insertError.message);
    else if (data) { setHabits(current => [...current, data as Habit]); setTitle(''); setPlantType('bonsai'); setView('today'); }
    setAdding(false);
  }

  async function toggleHabit(habit: Habit) {
    if (pending[habit.id]) return;
    const done = logs.some(log => log.habit_id === habit.id && log.completed_date === today);
    const previousLogs = logs;
    const previousHabits = habits;
    const optimisticLogs = done
      ? logs.filter(log => !(log.habit_id === habit.id && log.completed_date === today))
      : [...logs, { id: -Date.now(), habit_id: habit.id, user_id: userId, completed_date: today, created_at: new Date().toISOString() }];
    const dates = optimisticLogs.filter(log => log.habit_id === habit.id).map(log => log.completed_date);
    const stats = calculateStreaks(dates, today);
    setLogs(optimisticLogs);
    setHabits(current => current.map(item => item.id === habit.id ? { ...item, ...stats } : item));
    setPending(current => ({ ...current, [habit.id]: true }));
    setRowErrors(current => ({ ...current, [habit.id]: '' }));

    const mutation = done
      ? await supabase.from('habit_logs').delete().eq('habit_id', habit.id).eq('completed_date', today).eq('user_id', userId)
      : await supabase.from('habit_logs').insert({ habit_id: habit.id, user_id: userId, completed_date: today });
    if (mutation.error) {
      setLogs(previousLogs); setHabits(previousHabits);
      setRowErrors(current => ({ ...current, [habit.id]: 'Could not save. Try again.' }));
      setPending(current => ({ ...current, [habit.id]: false })); return;
    }
    // Re-read persisted dates to reconcile stats and avoid trusting optimistic values.
    const { data: savedLogs, error: readError } = await supabase.from('habit_logs').select('completed_date').eq('habit_id', habit.id).eq('user_id', userId);
    if (readError) {
      setRowErrors(current => ({ ...current, [habit.id]: 'Saved, but stats could not refresh. Reload to sync.' }));
    } else {
      const freshStats = calculateStreaks((savedLogs ?? []).map(row => row.completed_date), today);
      setHabits(current => current.map(item => item.id === habit.id ? { ...item, ...freshStats } : item));
      const { error: updateError } = await supabase.from('habits').update(freshStats).eq('id', habit.id).eq('user_id', userId);
      if (updateError) setRowErrors(current => ({ ...current, [habit.id]: 'Check-in saved; stats will sync on reload.' }));
    }
    setPending(current => ({ ...current, [habit.id]: false }));
  }

  async function deleteHabit(habitId: string) {
    const { error: deleteError } = await supabase.from('habits').delete().eq('id', habitId).eq('user_id', userId);
    if (deleteError) setError(deleteError.message);
    else { setHabits(current => current.filter(h => h.id !== habitId)); setLogs(current => current.filter(l => l.habit_id !== habitId)); }
    setConfirmDelete(null);
  }

  async function signOut() { await supabase.auth.signOut(); window.location.assign('/login'); }
  const completedCount = habits.filter(h => logs.some(l => l.habit_id === h.id && l.completed_date === today)).length;

  return <main className="min-h-screen">
    <header className="border-b border-[#E5E5E0] bg-[#F9F9F7]">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 md:px-8">
        <a href="/" className="text-[22px] font-semibold tracking-[-0.06em]">plot<span className="text-[#4A6741]">.</span></a>
        <div className="flex items-center gap-5"><span className="hidden text-xs text-[#6B6B66] sm:inline">A little progress, every day.</span><button onClick={signOut} className="text-xs text-[#6B6B66] underline underline-offset-4 hover:text-[#1A1A1A]">Sign out</button></div>
      </div>
    </header>

    <div className="mx-auto max-w-6xl px-5 pb-20 pt-10 md:px-8 md:pt-14">
      <div className="flex flex-col justify-between gap-6 border-b border-[#E5E5E0] pb-7 sm:flex-row sm:items-end">
        <div><p className="text-[11px] uppercase tracking-[.16em] text-[#6B6B66]">Your personal garden</p><h1 className="mt-2 text-[34px] font-medium tracking-[-.055em]">Make room to grow.</h1><p className="mt-2 text-sm text-[#6B6B66]">{new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date(`${today}T12:00:00`))}</p></div>
        <div className="flex items-center gap-5 text-xs text-[#6B6B66]"><span><strong className="tabular-nums text-[#1A1A1A]">{habits.length}</strong> habits</span><span><strong className="tabular-nums text-[#1A1A1A]">{completedCount}</strong> completed today</span></div>
      </div>

      <div className="mt-7 flex items-center justify-between gap-4">
        <div className="inline-flex border border-[#E5E5E0] bg-white p-1" aria-label="Dashboard view">
          <button onClick={() => setView('today')} className={`px-4 py-2 text-xs transition-colors ${view === 'today' ? 'bg-[#1A1A1A] text-white' : 'text-[#6B6B66] hover:text-[#1A1A1A]'}`}>Today</button>
          <button onClick={() => setView('garden')} className={`px-4 py-2 text-xs transition-colors ${view === 'garden' ? 'bg-[#1A1A1A] text-white' : 'text-[#6B6B66] hover:text-[#1A1A1A]'}`}>Garden</button>
        </div>
        <span className="hidden text-[11px] uppercase tracking-[.12em] text-[#6B6B66] sm:inline">{view === 'today' ? 'Daily practice' : 'Growth over time'}</span>
      </div>

      {error && <p className="mt-5 border border-[#EBC9C6] bg-white px-4 py-3 text-sm text-[#D94F4F]" role="alert">{error}</p>}

      {loading ? <div className="mt-7 space-y-3" aria-label="Loading habits"><div className="skeleton h-[76px]"/><div className="skeleton h-[76px]"/><div className="skeleton h-[76px]"/></div> : <>
        <KoiPondScene habits={habits.map(habit => ({ id: habit.id, title: habit.title, current_streak: habit.current_streak, growth_stage: habit.growth_stage, completed: logs.some(log => log.habit_id === habit.id && log.completed_date === today) }))} onToggleHabit={id => { const habit = habits.find(item => item.id === id); if (habit) void toggleHabit(habit); }} pending={pending} />
        {view === 'today' ? <section className="mt-7">
          <div className="mb-3 grid grid-cols-[1fr_auto] items-center px-4 text-[10px] uppercase tracking-[.14em] text-[#6B6B66]"><span>Habit</span><span>Today</span></div>
          {habits.length === 0 ? <div className="panel px-6 py-14 text-center"><h2 className="mt-4 text-lg font-medium tracking-[-.02em]">Your garden starts here.</h2><p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-[#6B6B66]">Add a habit below. Every completed day helps it grow.</p></div> : <div className="panel divide-y divide-[#E5E5E0]">
            {habits.map(habit => { const done = logs.some(log => log.habit_id === habit.id && log.completed_date === today); return <div key={habit.id} className="grid grid-cols-[1fr_auto] items-center gap-3 px-4 py-4 sm:px-5">
              <div className="flex min-w-0 items-center gap-3"><span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#4A6741]"/><div className="min-w-0"><p className="truncate text-sm font-medium">{habit.title}</p><p className="mt-1 text-xs text-[#6B6B66]"><span className="tabular-nums">{habit.current_streak}</span> day streak <span className="px-1.5">·</span> {stageNames[habit.growth_stage]}</p>{rowErrors[habit.id] && <p className="mt-1 text-[11px] text-[#D94F4F]" role="status">{rowErrors[habit.id]}</p>}</div></div>
              <div className="flex items-center gap-2"><button onClick={() => setConfirmDelete(habit.id)} className="btn-danger hidden text-xs sm:inline">Delete</button><button onClick={() => void toggleHabit(habit)} disabled={!!pending[habit.id]} aria-label={`${done ? 'Mark incomplete' : 'Mark complete'}: ${habit.title}`} aria-pressed={done} className={`flex h-9 min-w-24 items-center justify-center gap-2 border px-3 text-xs transition-colors ${done ? 'border-[#4A6741] bg-[#4A6741] text-white' : 'border-[#E5E5E0] bg-white text-[#1A1A1A] hover:border-[#4A6741]'}`}><span className={`h-2 w-2 rounded-full border ${done ? 'border-white bg-white' : 'border-[#A5A59D]'}`}/>{pending[habit.id] ? 'Saving' : done ? 'Done' : 'Complete'}</button></div>
              {confirmDelete === habit.id && <div className="col-span-2 flex items-center justify-end gap-3 border-t border-[#E5E5E0] pt-3 text-xs"><span className="mr-auto text-[#6B6B66]">Delete this habit and its history?</span><button onClick={() => setConfirmDelete(null)} className="btn-secondary">Cancel</button><button onClick={() => void deleteHabit(habit.id)} className="btn-danger">Delete habit</button></div>}
            </div>; })}
          </div>}
        </section> : <section className="mt-7">
          {habits.length === 0 ? <div className="panel px-6 py-14 text-center"><h2 className="mt-4 text-lg font-medium">Nothing planted yet.</h2><p className="mt-2 text-sm text-[#6B6B66]">Add your first habit to start your garden.</p></div> : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {habits.map(habit => <article key={habit.id} className="panel flex min-h-[260px] flex-col p-5">
              <div className="flex items-start justify-between"><div><p className="text-[10px] uppercase tracking-[.14em] text-[#6B6B66]">{habit.plant_type}</p><h2 className="mt-1 text-base font-medium">{habit.title}</h2></div><button onClick={() => setConfirmDelete(habit.id)} className="btn-danger text-xs">Delete</button></div>
              <div className="my-5 border-y border-[#E5E5E0] py-4"><p className="text-xs leading-5 text-[#6B6B66]">Pond flower · {stageNames[habit.growth_stage]}</p></div>
              <div className="flex items-end justify-between"><div><p className="text-[10px] uppercase tracking-[.12em] text-[#6B6B66]">Current streak</p><p className="mt-1 text-2xl font-medium tabular-nums">{habit.current_streak}<span className="ml-1 text-xs font-normal text-[#6B6B66]">days</span></p></div><div className="text-right"><p className="text-[10px] uppercase tracking-[.12em] text-[#6B6B66]">Best</p><p className="mt-1 text-sm tabular-nums">{habit.longest_streak} days</p></div></div>
              <div className="mt-4"><div className="mb-2 flex justify-between text-[10px] text-[#6B6B66]"><span>{stageNames[habit.growth_stage]}</span><span>{habit.growth_stage === 3 ? 'Fully grown' : `${nextStageProgress(habit.current_streak)}% to next stage`}</span></div><div className="h-[3px] w-full bg-[#EEEEEA]"><div className="h-full bg-[#4A6741] transition-[width] duration-150" style={{ width: `${nextStageProgress(habit.current_streak)}%` }}/></div></div>
              {confirmDelete === habit.id && <div className="mt-4 flex items-center justify-between border-t border-[#E5E5E0] pt-3 text-xs"><span className="text-[#6B6B66]">Delete habit?</span><div className="flex gap-2"><button onClick={() => setConfirmDelete(null)} className="btn-secondary">Cancel</button><button onClick={() => void deleteHabit(habit.id)} className="btn-danger">Confirm</button></div></div>}
            </article>)}
          </div>}
        </section>}
      </>}

      <section className="mt-10 border-t border-[#E5E5E0] pt-7">
        <div className="mb-4"><p className="text-[10px] uppercase tracking-[.15em] text-[#6B6B66]">Add to your garden</p><h2 className="mt-1 text-lg font-medium tracking-[-.02em]">Plant a new habit</h2></div>
        <form onSubmit={addHabit} className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_180px_auto]">
          <label className="sr-only" htmlFor="habit-title">Habit title</label><input id="habit-title" className="field" placeholder="e.g. Read for 20 minutes" maxLength={60} required value={title} onChange={e=>setTitle(e.target.value)}/>
          <label className="sr-only" htmlFor="plant-type">Plant type</label><select id="plant-type" className="field" value={plantType} onChange={e=>setPlantType(e.target.value as PlantType)}>{plantNames.map(name=><option key={name} value={name}>{name[0].toUpperCase()+name.slice(1)}</option>)}</select>
          <button className="btn-primary" disabled={adding || !title.trim()}>{adding ? 'Adding…' : 'Add habit'}</button>
        </form>
        <p className="mt-3 text-[11px] text-[#6B6B66]">Keep it small. Consistency is what makes it grow.</p>
      </section>
      <footer className="mt-16 flex justify-between border-t border-[#E5E5E0] pt-4 text-[10px] uppercase tracking-[.12em] text-[#8A8A84]"><span>Plot / Daily practice</span><span className="tabular-nums">{today}</span></footer>
    </div>
  </main>;
}
