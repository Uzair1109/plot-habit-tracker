"use client";
import { useEffect, useState } from "react";

type HubTab = "day" | "routines" | "matrix" | "journal" | "orbit" | "goals";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MOODS = ["Calm", "Focused", "Tired", "Energized", "Low"];

export default function PlotHub() {
  const [tab, setTab] = useState<HubTab>("day");
  const [water, setWater] = useState(4);
  const [mood, setMood] = useState("Focused");
  const [tasks, setTasks] = useState<{ id: number; text: string; done: boolean }[]>([
    { id: 1, text: "Deep work block", done: false },
    { id: 2, text: "30m walk or workout", done: false },
  ]);
  const [newTask, setNewTask] = useState("");
  const [amRoutine, setAmRoutine] = useState([
    { id: 1, text: "Water + sunlight", done: true },
    { id: 2, text: "Skincare", done: false },
    { id: 3, text: "Plan top 3 tasks", done: false },
  ]);
  const [pmRoutine, setPmRoutine] = useState([
    { id: 1, text: "Evening skincare", done: false },
    { id: 2, text: "Read 15 pages", done: false },
    { id: 3, text: "Prep tomorrow", done: false },
  ]);
  const [journal, setJournal] = useState({ well: "", better: "", learned: "" });
  const [matrix, setMatrix] = useState<Record<string, boolean[]>>({
    "Deep Work": [true, true, false, true, false, false, false],
    "Workout": [true, false, true, true, false, false, false],
    "Reading": [true, true, true, false, false, false, false],
  });
  const [goals, setGoals] = useState([
    { id: 1, title: "Build consistent routine", pct: 45 },
    { id: 2, title: "Read 12 books", pct: 25 },
  ]);
  const [nowAngle, setNowAngle] = useState(180);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("plot-hub-state");
      if (saved) {
        const p = JSON.parse(saved);
        if (typeof p.water === "number") setWater(p.water);
        if (p.mood) setMood(p.mood);
        if (Array.isArray(p.tasks)) setTasks(p.tasks);
        if (Array.isArray(p.amRoutine)) setAmRoutine(p.amRoutine);
        if (Array.isArray(p.pmRoutine)) setPmRoutine(p.pmRoutine);
        if (p.journal) setJournal(p.journal);
        if (p.matrix) setMatrix(p.matrix);
        if (Array.isArray(p.goals)) setGoals(p.goals);
      }
    } catch {}
    const tick = () => {
      const d = new Date();
      setNowAngle(((d.getHours() * 60 + d.getMinutes()) / 1440) * 360);
    };
    tick();
    const id = setInterval(tick, 60000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        "plot-hub-state",
        JSON.stringify({ water, mood, tasks, amRoutine, pmRoutine, journal, matrix, goals })
      );
    } catch {}
  }, [water, mood, tasks, amRoutine, pmRoutine, journal, matrix, goals]);

  const addTask = () => {
    const t = newTask.trim();
    if (!t) return;
    setTasks((prev) => [...prev, { id: Date.now(), text: t, done: false }]);
    setNewTask("");
  };

  const toggleMatrix = (habit: string, dayIdx: number) => {
    setMatrix((prev) => ({
      ...prev,
      [habit]: prev[habit].map((v, i) => (i === dayIdx ? !v : v)),
    }));
  };

  const tabs: { id: HubTab; label: string }[] = [
    { id: "day", label: "Day Bento" },
    { id: "routines", label: "Routines" },
    { id: "matrix", label: "7-Day Matrix" },
    { id: "orbit", label: "Orbit 24h" },
    { id: "journal", label: "Reflection" },
    { id: "goals", label: "Goals" },
  ];

  return (
    <section className="animate-plot-in mx-auto mt-6 mb-10 max-w-3xl px-4">
      <div className="mb-4 flex flex-wrap gap-1.5 rounded-full border border-stone-200 bg-white p-1 shadow-sm">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
              tab === t.id
                ? "bg-stone-900 text-white"
                : "text-stone-500 hover:text-stone-900"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "day" && (
        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
            <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-stone-400">
              Hydration & Mood
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {Array.from({ length: 8 }).map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setWater(i + 1)}
                  className={`h-7 w-7 rounded-full border text-[11px] font-medium transition-colors ${
                    i < water
                      ? "border-stone-900 bg-stone-900 text-white"
                      : "border-stone-200 text-stone-400 hover:border-stone-400"
                  }`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {MOODS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMood(m)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    mood === m
                      ? "bg-stone-900 text-white"
                      : "border border-stone-200 text-stone-500 hover:border-stone-400"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
            <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-stone-400">
              Tasks & Reminders
            </p>
            <div className="mt-2 space-y-1.5">
              {tasks.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() =>
                    setTasks((prev) =>
                      prev.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x))
                    )
                  }
                  className="flex w-full items-center gap-2 rounded-lg px-1 py-1 text-left text-xs text-stone-800 hover:bg-stone-50"
                >
                  <span
                    className={`h-3.5 w-3.5 rounded-full border ${
                      t.done ? "border-stone-900 bg-stone-900" : "border-stone-300"
                    }`}
                  />
                  <span className={t.done ? "line-through text-stone-400" : ""}>{t.text}</span>
                </button>
              ))}
            </div>
            <div className="mt-3 flex gap-1.5">
              <input
                value={newTask}
                onChange={(e) => setNewTask(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addTask()}
                placeholder="Add task..."
                className="flex-1 rounded-xl border border-stone-200 px-3 py-1.5 text-xs outline-none focus:border-stone-400"
              />
              <button
                type="button"
                onClick={addTask}
                className="rounded-xl bg-stone-900 px-3 py-1.5 text-xs font-medium text-white"
              >
                Add
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === "routines" && (
        <div className="grid gap-3 md:grid-cols-2">
          {[
            { title: "Morning Routine", items: amRoutine, setter: setAmRoutine },
            { title: "Evening Routine", items: pmRoutine, setter: setPmRoutine },
          ].map((block) => (
            <div key={block.title} className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
              <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-stone-400">
                {block.title}
              </p>
              <div className="mt-2.5 space-y-2">
                {block.items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      block.setter((prev) =>
                        prev.map((x) => (x.id === item.id ? { ...x, done: !x.done } : x))
                      )
                    }
                    className="flex w-full items-center gap-2 text-left text-xs text-stone-800"
                  >
                    <span
                      className={`h-3.5 w-3.5 rounded-full border ${
                        item.done ? "border-stone-900 bg-stone-900" : "border-stone-300"
                      }`}
                    />
                    <span className={item.done ? "line-through text-stone-400" : ""}>
                      {item.text}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "matrix" && (
        <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
          <div className="grid grid-cols-[1.5fr_repeat(7,1fr)_auto] items-center gap-2 pb-2 text-[10px] font-medium uppercase tracking-wider text-stone-400">
            <span>Habit</span>
            {DAYS.map((d) => (
              <span key={d} className="text-center">
                {d}
              </span>
            ))}
            <span className="text-right">Score</span>
          </div>
          <div className="divide-y divide-stone-100">
            {Object.entries(matrix).map(([habit, days]) => {
              const score = days.filter(Boolean).length;
              return (
                <div
                  key={habit}
                  className="grid grid-cols-[1.5fr_repeat(7,1fr)_auto] items-center gap-2 py-2.5 text-xs"
                >
                  <span className="font-medium text-stone-800">{habit}</span>
                  {days.map((done, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => toggleMatrix(habit, idx)}
                      className={`mx-auto h-5 w-5 rounded-md border transition-colors ${
                        done
                          ? "border-stone-900 bg-stone-900"
                          : "border-stone-200 hover:border-stone-400"
                      }`}
                    />
                  ))}
                  <span className="text-right tabular-nums text-stone-500">{score}/7</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === "orbit" && (
        <div className="flex flex-col items-center rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
          <p className="mb-3 text-[10px] font-medium uppercase tracking-[0.14em] text-stone-400">
            24-Hour Orbit Ring
          </p>
          <div className="relative h-56 w-56">
            <svg viewBox="0 0 200 200" className="h-full w-full -rotate-90">
              <circle cx="100" cy="100" r="82" fill="none" stroke="currentColor" strokeWidth="10" className="text-stone-100" />
              <circle
                cx="100"
                cy="100"
                r="82"
                fill="none"
                stroke="currentColor"
                strokeWidth="10"
                strokeDasharray="120 400"
                strokeDashoffset="-90"
                strokeLinecap="round"
                className="text-stone-900"
              />
              <circle
                cx="100"
                cy="100"
                r="64"
                fill="none"
                stroke="currentColor"
                strokeWidth="6"
                strokeDasharray="90 320"
                strokeDashoffset="-140"
                strokeLinecap="round"
                className="text-stone-400"
              />
              <line
                x1="100"
                y1="100"
                x2={100 + Math.cos((nowAngle * Math.PI) / 180) * 86}
                y2={100 + Math.sin((nowAngle * Math.PI) / 180) * 86}
                stroke="currentColor"
                strokeWidth="2"
                className="text-emerald-500"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-xs uppercase tracking-widest text-stone-400">Planned</span>
              <span className="text-lg font-medium text-stone-900">24h</span>
            </div>
          </div>
        </div>
      )}

      {tab === "journal" && (
        <div className="space-y-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
          {[
            { key: "well", label: "Went well" },
            { key: "better", label: "Could be better" },
            { key: "learned", label: "Learned today" },
          ].map((f) => (
            <div key={f.key}>
              <label className="text-[10px] font-medium uppercase tracking-[0.14em] text-stone-400">
                {f.label}
              </label>
              <textarea
                rows={2}
                value={journal[f.key as keyof typeof journal]}
                onChange={(e) =>
                  setJournal((prev) => ({ ...prev, [f.key]: e.target.value }))
                }
                placeholder="Write a quick note..."
                className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 text-xs outline-none focus:border-stone-400"
              />
            </div>
          ))}
        </div>
      )}

      {tab === "goals" && (
        <div className="grid gap-3 md:grid-cols-2">
          {goals.map((g) => (
            <div key={g.id} className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between text-xs font-medium text-stone-900">
                <span>{g.title}</span>
                <span className="tabular-nums text-stone-500">{g.pct}%</span>
              </div>
              <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-stone-100">
                <div
                  className="plot-progress-fill h-full rounded-full bg-stone-900 transition-all"
                  style={{ width: `${g.pct}%` }}
                />
              </div>
              <div className="mt-3 flex gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setGoals((prev) =>
                      prev.map((x) =>
                        x.id === g.id ? { ...x, pct: Math.min(100, x.pct + 10) } : x
                      )
                    )
                  }
                  className="rounded-lg border border-stone-200 px-2.5 py-1 text-[11px] text-stone-600 hover:border-stone-400"
                >
                  +10%
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}