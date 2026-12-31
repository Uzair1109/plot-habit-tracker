"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Goal, GoalCategory, Priority } from "@/lib/types";
import { addDays, daysBetween, formatLongDate, formatMediumDate, monthKey } from "@/lib/dates";
import { Dropdown } from "../interactions";
import { Icon } from "../icons";
import { CardHead, CheckButton, EmptyLine, FilterPills, PageHeading, Panel, ProgressBar, Ring, SwapText } from "../ui";

const CATEGORIES: GoalCategory[] = ["Career", "Health", "Learning", "Finance", "Personal"];
const PRIORITIES: Priority[] = ["High", "Medium", "Low"];
const PRIORITY_RANK: Record<Priority, number> = { High: 0, Medium: 1, Low: 2 };
const MONTH_OPTIONS = [
  { value: "all", label: "Any month" }, { value: "this", label: "This month" },
  { value: "soon", label: "Next 3 months" }, { value: "later", label: "Later" },
];

function goalProgress(goal: Goal): number {
  if (goal.completed) return 100;
  if (goal.milestones.length === 0) return 0;
  return Math.round((goal.milestones.filter((m) => m.done).length / goal.milestones.length) * 100);
}

function targetCopy(goal: Goal, todayStr: string): { text: string; urgent: boolean } {
  if (goal.completed) return { text: "Completed — quietly proud", urgent: false };
  const diff = daysBetween(todayStr, goal.targetDate);
  if (diff < 0) return { text: `Past target by ${Math.abs(diff)} ${Math.abs(diff) === 1 ? "day" : "days"}`, urgent: true };
  if (diff === 0) return { text: "Target is today", urgent: true };
  if (diff === 1) return { text: "One day to target", urgent: false };
  return { text: `${diff} days to target · ${formatMediumDate(goal.targetDate)}`, urgent: false };
}

function milestoneDate(category: GoalCategory): string {
  return category === "Finance" ? "var(--water)" : category === "Health" ? "var(--accent)" : "var(--progress)";
}

export default function GoalsView({
  goals, todayStr, onAddGoal, onToggleMilestone, onAddMilestone, onSetGoalCompleted, onToggleFavorite, onDeleteGoal,
}: {
  goals: Goal[]; todayStr: string;
  onAddGoal: (input: { title: string; note: string; category: GoalCategory; priority: Priority; targetDate: string }) => void;
  onToggleMilestone: (goalId: string, milestoneId: string) => void;
  onAddMilestone: (goalId: string, title: string) => void;
  onSetGoalCompleted: (goalId: string, completed: boolean) => void;
  onToggleFavorite: (goalId: string) => void; onDeleteGoal: (goalId: string) => void;
}) {
  const [status, setStatus] = useState<"active" | "done">("active");
  const [category, setCategory] = useState("all");
  const [month, setMonth] = useState("all");
  const [priority, setPriority] = useState("all");
  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [newCategory, setNewCategory] = useState<GoalCategory>("Career");
  const [newPriority, setNewPriority] = useState<Priority>("Medium");
  const [targetDate, setTargetDate] = useState(() => addDays(todayStr, 30));
  const [shake, setShake] = useState(false);
  const shakeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (shakeTimer.current) clearTimeout(shakeTimer.current); }, []);

  const stats = useMemo(() => {
    const active = goals.filter((g) => !g.completed);
    const done = goals.filter((g) => g.completed);
    const avg = active.length > 0 ? Math.round(active.reduce((s, g) => s + goalProgress(g), 0) / active.length) : 0;
    return { total: goals.length, activeCount: active.length, doneCount: done.length, avg, donePct: goals.length > 0 ? Math.round((done.length / goals.length) * 100) : 0, activePct: goals.length > 0 ? Math.round((active.length / goals.length) * 100) : 0 };
  }, [goals]);

  const stack = useMemo(
    () => goals.filter((g) => !g.completed).sort((a, b) => Number(b.favorite) - Number(a.favorite) || PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || a.targetDate.localeCompare(b.targetDate)).slice(0, 3),
    [goals],
  );

  const filtered = useMemo(() => {
    const thisMonth = monthKey(todayStr), inThree = monthKey(addDays(todayStr, 92));
    return goals
      .filter((g) => (status === "done" ? g.completed : !g.completed))
      .filter((g) => category === "all" || g.category === category)
      .filter((g) => priority === "all" || g.priority === priority)
      .filter((g) => {
        if (month === "all") return true;
        const target = monthKey(g.targetDate);
        if (month === "this") return target === thisMonth;
        if (month === "soon") return target > thisMonth && target <= inThree;
        return target > inThree;
      })
      .sort((a, b) => Number(b.favorite) - Number(a.favorite) || PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || a.targetDate.localeCompare(b.targetDate));
  }, [category, goals, month, priority, status, todayStr]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !targetDate) {
      setShake(true);
      if (shakeTimer.current) clearTimeout(shakeTimer.current);
      shakeTimer.current = setTimeout(() => setShake(false), 360);
      return;
    }
    onAddGoal({ title: title.trim(), note: note.trim(), category: newCategory, priority: newPriority, targetDate });
    setTitle(""); setNote(""); setFormOpen(false);
  };

  return (
    <div className="animate-plot-in">
      <PageHeading kicker="Goals & milestones" title="The big picture." description="A handful of directions, broken into steps small enough to take on an ordinary Tuesday. Urgency is said in words, not alarm bells."
        actions={<button type="button" onClick={() => setFormOpen((v) => !v)} aria-expanded={formOpen} className="btn btn-primary"><Icon name={formOpen ? "x" : "plus"} className="h-4 w-4" />{formOpen ? "Close form" : "New goal"}</button>} />

      <Panel className="mb-4 overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="p-5 sm:p-6 lg:col-span-7">
            <CardHead eyebrow="The big picture" title="Three rings, one season" action={<span className="chip"><span className="nums font-bold text-ink">{goals.length}</span> total goals</span>} />
            <div className="mt-5 grid grid-cols-3 gap-3">
              {[
                { label: "Active", value: stats.activePct, big: String(stats.activeCount), note: "in motion", color: "var(--accent)" },
                { label: "Average progress", value: stats.avg, big: `${stats.avg}%`, note: "across active goals", color: "var(--progress)" },
                { label: "Completed", value: stats.donePct, big: String(stats.doneCount), note: "quietly finished", color: "var(--water)" },
              ].map((ring) => (
                <div key={ring.label} className="flex flex-col items-center rounded-[18px] border border-line bg-recessed/35 px-2 py-4 text-center">
                  <Ring value={ring.value} size={86} stroke={8} color={ring.color} ariaLabel={`${ring.label}: ${ring.value} percent`}>
                    <span className="nums font-serif text-[1.45rem] leading-none tracking-[-0.03em] text-ink">{ring.big}</span>
                  </Ring>
                  <p className="mt-2.5 text-[11.5px] font-semibold leading-tight text-ink">{ring.label}</p>
                  <p className="mt-0.5 text-[10.5px] font-medium text-muted">{ring.note}</p>
                </div>
              ))}
            </div>
            <p className="mt-4 flex items-start gap-2 text-[11.5px] font-medium leading-relaxed text-muted">
              <Icon name="sparkles" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
              Rings fill as milestones are ticked. A goal closes on its own when every step is done, or when you decide it is complete.
            </p>
          </div>

          <div className="border-t border-line bg-recessed/25 p-5 sm:p-6 lg:col-span-5 lg:border-l lg:border-t-0">
            <CardHead eyebrow="In focus" title="Your leading goals" action={<span className="hidden text-[11px] font-medium text-muted sm:inline">Hover to fan the stack</span>} />
            {stack.length === 0 ? (
              <div className="mt-5"><EmptyLine>No active goals right now. A clear horizon is its own kind of progress.</EmptyLine></div>
            ) : (
              <div className="stack-group relative mx-auto mt-4 h-[214px] w-full max-w-[340px]" aria-label="Top active goals">
                {stack.map((goal, i) => {
                  const pct = goalProgress(goal);
                  return (
                    <article key={goal.id} className="stack-card absolute inset-x-0 top-0 rounded-[20px] border border-line bg-surface p-4 shadow-[var(--shadow-card)]"
                      style={{ zIndex: 3 - i, transform: i === 0 ? "translate3d(0,0,0)" : i === 1 ? "translate3d(7px, 10px, 0) rotate(1.6deg) scale(.975)" : "translate3d(-7px, 18px, 0) rotate(-1.8deg) scale(.95)", opacity: 1 }}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="chip chip-accent"><span className="h-1.5 w-1.5 rounded-full" style={{ background: milestoneDate(goal.category) }} />{goal.category}</span>
                        <span className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted">{goal.priority} priority</span>
                      </div>
                      <h3 className="mt-3 line-clamp-2 font-serif text-[1.35rem] leading-[1.1] tracking-[-0.025em] text-ink">{goal.title}</h3>
                      <p className="mt-1.5 line-clamp-1 text-[11.5px] font-medium text-muted">{goal.note || "One steady step at a time."}</p>
                      <div className="mt-4">
                        <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold text-muted"><span>{goal.milestones.filter((m) => m.done).length} of {goal.milestones.length} milestones</span><span className="nums text-ink">{pct}%</span></div>
                        <ProgressBar value={pct} color={milestoneDate(goal.category)} label={`${goal.title} progress`} height={7} />
                      </div>
                      <p className="mt-3 text-[11px] font-semibold text-ink">{targetCopy(goal, todayStr).text}</p>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </Panel>

      {formOpen ? (
        <Panel className="animate-plot-pop mb-4 p-5 sm:p-6">
          <CardHead eyebrow="A new direction" title="Name the goal, then break it down" action={<button type="button" onClick={() => setFormOpen(false)} className="btn btn-ghost btn-icon h-8 w-8" aria-label="Close new goal form"><Icon name="x" className="h-4 w-4" /></button>} />
          <form onSubmit={submit} className={`mt-4 grid grid-cols-1 gap-3 md:grid-cols-12 ${shake ? "shake" : ""}`}>
            <label className="block md:col-span-5"><span className="field-label">Goal title</span><input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Run a sub-30 5K" maxLength={70} className="field" autoFocus /></label>
            <label className="block md:col-span-7"><span className="field-label">Why it matters</span><input value={note} onChange={(e) => setNote(e.target.value)} placeholder="A sentence to remember on low-motivation days" maxLength={120} className="field" /></label>
            <label className="block md:col-span-3"><span className="field-label">Category</span><select value={newCategory} onChange={(e) => setNewCategory(e.target.value as GoalCategory)} className="field">{CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}</select></label>
            <label className="block md:col-span-3"><span className="field-label">Priority</span><select value={newPriority} onChange={(e) => setNewPriority(e.target.value as Priority)} className="field">{PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}</select></label>
            <label className="block md:col-span-4"><span className="field-label">Target date</span><input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} className="field" /></label>
            <div className="flex items-end md:col-span-2"><button type="submit" className="btn btn-primary w-full"><Icon name="plus" className="h-4 w-4" />Add goal</button></div>
          </form>
          <p className="mt-3 text-[11.5px] font-medium text-muted">You can add milestones to a goal after it is created — open the goal card and choose &ldquo;Add step&rdquo;.</p>
        </Panel>
      ) : null}

      <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <FilterPills options={[{ value: "active", label: `Active · ${stats.activeCount}` }, { value: "done", label: `Done · ${stats.doneCount}` }]} value={status} onChange={setStatus} className="w-fit" />
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <Dropdown label="Category" value={category} onChange={setCategory} options={[{ value: "all", label: "All categories" }, ...CATEGORIES.map((c) => ({ value: c, label: c }))]} />
          <Dropdown label="Month" value={month} onChange={setMonth} options={MONTH_OPTIONS} />
          <Dropdown label="Priority" value={priority} onChange={setPriority} options={[{ value: "all", label: "All priorities" }, ...PRIORITIES.map((p) => ({ value: p, label: p }))]} />
        </div>
      </div>

      {filtered.length === 0 ? (
        <Panel className="p-8 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-accent"><Icon name="target" className="h-5 w-5" /></span>
          <h2 className="mt-3 font-serif text-[1.5rem] tracking-[-0.02em] text-ink">{goals.length === 0 ? "No goals on the page yet." : "Nothing matches these filters."}</h2>
          <p className="mx-auto mt-1.5 max-w-sm text-[13px] leading-relaxed text-muted">{goals.length === 0 ? "Start with one direction for this season. Press “New goal” above and give it a target date." : "Try a different category, month or priority — or switch between Active and Done."}</p>
        </Panel>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filtered.map((goal) => (
            <GoalCard key={goal.id} goal={goal} todayStr={todayStr} onToggleMilestone={onToggleMilestone} onAddMilestone={onAddMilestone}
              onSetGoalCompleted={onSetGoalCompleted} onToggleFavorite={onToggleFavorite} onDeleteGoal={onDeleteGoal} />
          ))}
        </div>
      )}
    </div>
  );
}

function GoalCard({
  goal, todayStr, onToggleMilestone, onAddMilestone, onSetGoalCompleted, onToggleFavorite, onDeleteGoal,
}: {
  goal: Goal; todayStr: string;
  onToggleMilestone: (goalId: string, milestoneId: string) => void;
  onAddMilestone: (goalId: string, title: string) => void;
  onSetGoalCompleted: (goalId: string, completed: boolean) => void;
  onToggleFavorite: (goalId: string) => void; onDeleteGoal: (goalId: string) => void;
}) {
  const [starKey, setStarKey] = useState(0);
  const pct = goalProgress(goal);
  const doneCount = goal.milestones.filter((m) => m.done).length;
  const target = targetCopy(goal, todayStr);
  const [newStep, setNewStep] = useState("");
  const addStep = (e: React.FormEvent) => {
    e.preventDefault();
    // Milestones are added through the dedicated callback exposed on the card.
    if (!newStep.trim()) return;
    onAddMilestone(goal.id, newStep.trim());
    setNewStep("");
  };

  return (
    <Panel className={`flex flex-col p-5 transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-line-strong sm:p-6 ${goal.completed ? "opacity-90" : ""}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="chip chip-accent"><span className="h-1.5 w-1.5 rounded-full" style={{ background: milestoneDate(goal.category) }} />{goal.category}</span>
          <span className="text-[10.5px] font-bold uppercase tracking-[0.11em] text-muted">{goal.priority} priority</span>
          {goal.completed ? <span className="chip chip-ink"><Icon name="check" className="h-3 w-3" />Done</span> : null}
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <button type="button" onClick={() => { setStarKey((k) => k + 1); onToggleFavorite(goal.id); }} aria-pressed={goal.favorite} aria-label={goal.favorite ? `Remove ${goal.title} from favourites` : `Favourite ${goal.title}`}
            className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-recessed ${goal.favorite ? "text-accent" : "text-muted hover:text-ink"}`}>
            <span key={starKey} className={goal.favorite ? "star-pop inline-flex" : "inline-flex"}><Icon name="star" className="h-4 w-4" strokeWidth={goal.favorite ? 2 : 1.6} style={goal.favorite ? { fill: "currentColor" } : undefined} /></span>
          </button>
          <button type="button" onClick={() => onDeleteGoal(goal.id)} aria-label={`Delete ${goal.title}`} className="flex h-8 w-8 items-center justify-center rounded-full text-muted transition-colors hover:bg-recessed hover:text-ink"><Icon name="trash" className="h-[15px] w-[15px]" /></button>
        </div>
      </div>

      <h3 className="mt-3.5 font-serif text-[1.48rem] leading-[1.1] tracking-[-0.028em] text-ink">{goal.title}</h3>
      {goal.note ? <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">{goal.note}</p> : null}

      <div className="mt-4">
        <div className="mb-1.5 flex items-end justify-between gap-3">
          <span className="text-[11px] font-semibold text-muted"><span className="nums text-ink">{doneCount}</span> of <span className="nums">{goal.milestones.length}</span> milestones</span>
          <span className="font-serif text-[1.55rem] leading-none tracking-[-0.035em] text-ink"><SwapText>{`${pct}%`}</SwapText></span>
        </div>
        <ProgressBar value={pct} color={milestoneDate(goal.category)} label={`${goal.title} progress`} height={8} />
        <p className={`mt-2 text-[11.5px] ${target.urgent ? "font-bold text-ink" : "font-medium text-muted"}`}>{target.text}</p>
      </div>

      <div className="mt-4 flex flex-1 flex-col rounded-2xl border border-line bg-recessed/35 p-2.5">
        {goal.milestones.length === 0 ? (
          <p className="px-1.5 py-2 text-[12px] font-medium leading-relaxed text-muted">No milestones yet. Break this goal into three or four small steps.</p>
        ) : (
          <ul className="space-y-0.5">
            {goal.milestones.map((m) => (
              <li key={m.id} className="flex w-full items-center gap-2.5 rounded-xl px-1.5 py-1.5 transition-colors duration-150 hover:bg-surface">
                <CheckButton size="sm" checked={m.done} onChange={() => onToggleMilestone(goal.id, m.id)} disabled={goal.completed} label={`${m.done ? "Untick" : "Tick"} milestone ${m.title}`} />
                <button type="button" onClick={() => onToggleMilestone(goal.id, m.id)} disabled={goal.completed}
                  className={`min-w-0 flex-1 text-left text-[12.5px] leading-snug disabled:cursor-default ${m.done ? "font-medium text-muted line-through decoration-line-strong" : "font-semibold text-ink"}`}>
                  {m.title}
                </button>
              </li>
            ))}
          </ul>
        )}
        {!goal.completed ? (
          <form onSubmit={addStep} className="mt-2 flex items-center gap-1.5 border-t border-line px-1 pt-2.5">
            <label htmlFor={`step-${goal.id}`} className="sr-only">Add a milestone</label>
            <input id={`step-${goal.id}`} value={newStep} onChange={(e) => setNewStep(e.target.value)} placeholder="Add a step…" maxLength={70} className="field min-w-0 flex-1" style={{ paddingTop: 7, paddingBottom: 7 }} />
            <button type="submit" aria-label={`Add milestone to ${goal.title}`} className="btn btn-soft btn-icon h-8 w-8 shrink-0"><Icon name="plus" className="h-3.5 w-3.5" /></button>
          </form>
        ) : null}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3.5">
        <span className="text-[11px] font-medium text-muted">Target · {formatLongDate(goal.targetDate)}</span>
        {goal.completed ? (
          <button type="button" onClick={() => onSetGoalCompleted(goal.id, false)} className="btn btn-ghost btn-sm"><Icon name="rotate" className="h-3.5 w-3.5" />Reopen goal</button>
        ) : (
          <button type="button" onClick={() => onSetGoalCompleted(goal.id, true)} className="btn btn-soft btn-sm"><Icon name="check" className="h-3.5 w-3.5" />Mark complete</button>
        )}
      </div>
    </Panel>
  );
}
