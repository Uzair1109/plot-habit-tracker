"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Notify, WorkspaceData } from "@/lib/types";
import { addDays, formatMediumDate, monthKey, parseDateStr } from "@/lib/dates";
import { Icon } from "../icons";
import { CardHead, EmptyLine, FilterPills, PageHeading, Panel, ProgressBar, Ring, cx } from "../ui";
import { RoutineCard } from "./routines/RoutineCard";

type RoutineTab = "self-care" | "supplements" | "fitness";
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default function RoutinesView({
  workspace, todayStr, onToggleRoutineStep, onAddRoutineStep, onRemoveRoutineStep, onToggleRoutineDay, onAddWeight, onAddPR, notify,
}: {
  workspace: WorkspaceData; todayStr: string;
  onToggleRoutineStep: (stepId: string, date: string) => void;
  onAddRoutineStep: (routineId: string, title: string) => void;
  onRemoveRoutineStep: (routineId: string, stepId: string) => void;
  onToggleRoutineDay: (routineId: string, day: number) => void;
  onAddWeight: (kg: number, date: string) => void;
  onAddPR: (lift: string, value: string, date: string) => void;
  notify: Notify;
}) {
  const [tab, setTab] = useState<RoutineTab>("self-care");
  const todayDow = useMemo(() => parseDateStr(todayStr).getDay(), [todayStr]);
  const logToday = useMemo(() => new Set(workspace.routineLog[todayStr] ?? []), [workspace.routineLog, todayStr]);
  const selfCare = workspace.routines.filter((r) => r.area === "self-care");
  const supplements = workspace.routines.filter((r) => r.area === "supplements");

  const todaySteps = selfCare.filter((r) => r.days.includes(todayDow)).flatMap((r) => r.steps);
  const todayDone = todaySteps.filter((s) => logToday.has(s.id)).length;

  return (
    <div className="animate-plot-in">
      <PageHeading kicker="Routines & fitness" title="Rituals that hold you." description="Morning and evening care, supplements that actually get taken, and a calm record of strength. Small repetitions, kept on the days they belong to."
        actions={<span className="chip chip-accent"><Icon name="leaf" className="h-3.5 w-3.5" /><span className="nums font-bold text-ink">{todayDone}</span> of <span className="nums">{todaySteps.length}</span> self-care steps today</span>} />

      <FilterPills options={[{ value: "self-care", label: "Self-care" }, { value: "supplements", label: "Supplements" }, { value: "fitness", label: "Fitness" }]} value={tab} onChange={setTab} className="mb-4 w-full sm:w-fit" />

      {tab === "self-care" ? (
        selfCare.length === 0 ? (
          <Panel className="p-8 text-center"><EmptyLine>No self-care routines yet.</EmptyLine></Panel>
        ) : (
          <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label="Self-care routines">
            {selfCare.map((routine) => (
              <RoutineCard key={routine.id} routine={routine} logToday={logToday} todayDow={todayDow} icon="leaf"
                onToggleStep={(stepId) => onToggleRoutineStep(stepId, todayStr)} onAddStep={(title) => onAddRoutineStep(routine.id, title)}
                onRemoveStep={(stepId) => onRemoveRoutineStep(routine.id, stepId)} onToggleDay={(day) => onToggleRoutineDay(routine.id, day)} />
            ))}
          </section>
        )
      ) : null}

      {tab === "supplements" ? (
        <SupplementsSection routines={supplements} routineLog={workspace.routineLog} todayStr={todayStr} todayDow={todayDow} logToday={logToday}
          onToggleStep={(stepId) => onToggleRoutineStep(stepId, todayStr)} onAddStep={onAddRoutineStep} onRemoveStep={onRemoveRoutineStep} />
      ) : null}

      {tab === "fitness" ? (
        <FitnessSection workspace={workspace} todayStr={todayStr} onAddWeight={onAddWeight} onAddPR={onAddPR} notify={notify} />
      ) : null}
    </div>
  );
}

function SupplementsSection({
  routines, routineLog, todayStr, todayDow, logToday, onToggleStep, onAddStep, onRemoveStep,
}: {
  routines: WorkspaceData["routines"]; routineLog: WorkspaceData["routineLog"]; todayStr: string; todayDow: number; logToday: Set<string>;
  onToggleStep: (stepId: string) => void; onAddStep: (routineId: string, title: string) => void; onRemoveStep: (routineId: string, stepId: string) => void;
}) {
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => {
    const date = addDays(todayStr, i - 6);
    const dow = parseDateStr(date).getDay();
    const steps = routines.filter((r) => r.days.includes(dow)).flatMap((r) => r.steps);
    const logged = new Set(routineLog[date] ?? []);
    const taken = steps.filter((s) => logged.has(s.id)).length;
    const pct = steps.length > 0 ? Math.round((taken / steps.length) * 100) : 0;
    return { date, dow, label: parseDateStr(date).toLocaleDateString("en-US", { weekday: "short" }), taken, possible: steps.length, pct };
  }), [routineLog, routines, todayStr]);

  const totalTaken = days.reduce((s, d) => s + d.taken, 0), totalPossible = days.reduce((s, d) => s + d.possible, 0);
  const adherence = totalPossible > 0 ? Math.round((totalTaken / totalPossible) * 100) : 0;
  let streak = 0;
  for (let i = days.length - 1; i >= 0; i--) { if (days[i].possible > 0 && days[i].pct === 100) streak++; else break; }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <Panel className="p-5 sm:p-6 lg:col-span-5">
        <CardHead eyebrow="Seven-day adherence" title="Kept, not perfect" action={<span className="chip"><Icon name="flame" className="h-3 w-3 text-accent" /><span className="nums font-bold text-ink">{streak}</span> day streak</span>} />
        <div className="mt-5 flex flex-col items-center gap-5 sm:flex-row">
          <Ring value={adherence} size={124} stroke={10} color="var(--water)" ariaLabel={`Supplement adherence ${adherence} percent`}>
            <div className="text-center"><p className="nums font-serif text-[1.8rem] leading-none tracking-[-0.035em] text-ink">{adherence}%</p><p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">kept</p></div>
          </Ring>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold leading-snug text-ink"><span className="nums">{totalTaken}</span> of <span className="nums">{totalPossible}</span> scheduled doses taken in the last seven days.</p>
            <p className="mt-1.5 text-[11.5px] font-medium leading-relaxed text-muted">Each bar is one day. A full bar means every supplement scheduled for that weekday was ticked — on the Day page or here.</p>
            <div className="mt-4 grid grid-cols-7 gap-1.5">
              {days.map((day) => (
                <div key={day.date} className="flex flex-col items-center gap-1" title={`${formatMediumDate(day.date)}: ${day.taken} of ${day.possible}`}>
                  <div className="relative flex h-16 w-full items-end overflow-hidden rounded-[9px] border border-line bg-recessed/55">
                    <span className="w-full rounded-[7px] transition-all duration-500" style={{ height: `${Math.max(day.possible === 0 ? 0 : 8, day.pct)}%`, background: day.pct === 100 ? "var(--water)" : "color-mix(in srgb, var(--water) 52%, var(--recessed))" }} />
                  </div>
                  <span className={`text-[9.5px] font-semibold uppercase tracking-[0.04em] ${day.date === todayStr ? "text-ink" : "text-muted"}`}>{day.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Panel>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:col-span-7">
        {routines.length === 0 ? (
          <Panel className="p-6 md:col-span-2"><EmptyLine>No supplement routines yet.</EmptyLine></Panel>
        ) : routines.map((routine) => (
          <RoutineCard key={routine.id} routine={routine} logToday={logToday} todayDow={todayDow} showDays={false} icon="droplet"
            onToggleStep={onToggleStep} onAddStep={(title) => onAddStep(routine.id, title)} onRemoveStep={(stepId) => onRemoveStep(routine.id, stepId)} onToggleDay={() => undefined} />
        ))}
      </div>
    </div>
  );
}

function FitnessSection({ workspace, todayStr, onAddWeight, onAddPR, notify }: {
  workspace: WorkspaceData; todayStr: string; onAddWeight: (kg: number, date: string) => void; onAddPR: (lift: string, value: string, date: string) => void; notify: Notify;
}) {
  const [kg, setKg] = useState("");
  const [weightDate, setWeightDate] = useState(todayStr);
  const [lift, setLift] = useState("");
  const [prValue, setPrValue] = useState("");
  const [prDate, setPrDate] = useState(todayStr);
  const [weightShake, setWeightShake] = useState(false);
  const [prShake, setPrShake] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  useEffect(() => () => { timers.current.forEach(clearTimeout); }, []);
  const shake = (setter: (v: boolean) => void) => { setter(true); const t = setTimeout(() => setter(false), 360); timers.current.push(t); };

  const weights = useMemo(() => [...workspace.weights].sort((a, b) => a.date.localeCompare(b.date)), [workspace.weights]);
  const prs = useMemo(() => [...workspace.prs].sort((a, b) => b.date.localeCompare(a.date)), [workspace.prs]);
  const latest = weights[weights.length - 1];
  const change = weights.length > 1 ? latest.kg - weights[0].kg : 0;
  const workouts = workspace.monthStats[monthKey(todayStr)]?.workouts ?? 0;

  const W = 520, H = 214, PAD = { l: 40, r: 18, t: 20, b: 30 };
  const values = weights.map((w) => w.kg);
  const lo = Math.min(...values, latest?.kg ?? 70) - 0.7, hi = Math.max(...values, latest?.kg ?? 70) + 0.7;
  const span = Math.max(0.1, hi - lo);
  const points = weights.map((w, i) => ({
    x: PAD.l + (weights.length === 1 ? 0.5 : i / (weights.length - 1)) * (W - PAD.l - PAD.r),
    y: PAD.t + (1 - (w.kg - lo) / span) * (H - PAD.t - PAD.b), ...w,
  }));
  const linePath = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
  const areaPath = points.length > 1 ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${H - PAD.b} L ${points[0].x.toFixed(1)} ${H - PAD.b} Z` : "";

  const submitWeight = (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number(kg);
    if (!kg.trim() || !Number.isFinite(n) || n < 30 || n > 300 || !weightDate) { shake(setWeightShake); return; }
    onAddWeight(Math.round(n * 10) / 10, weightDate);
    notify(`Weight logged at ${(Math.round(n * 10) / 10).toFixed(1)} kg.`);
    setKg(""); setWeightDate(todayStr);
  };
  const submitPR = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lift.trim() || !prValue.trim() || !prDate) { shake(setPrShake); return; }
    onAddPR(lift.trim(), prValue.trim(), prDate);
    notify(`${lift.trim()} personal record saved: ${prValue.trim()}.`);
    setLift(""); setPrValue(""); setPrDate(todayStr);
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <div className="lg:col-span-7">
        <Panel className="flex flex-col p-5 sm:p-6">
          <CardHead eyebrow="Weight trend" title="A slow line, not a verdict"
            action={<span className="chip"><Icon name="dumbbell" className="h-3 w-3" /><span className="nums font-bold text-ink">{workouts}</span> workouts this month</span>} />
          <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="nums font-serif text-[clamp(2rem,4vw,2.6rem)] leading-none tracking-[-0.04em] text-ink">{latest ? `${latest.kg.toFixed(1)} kg` : "—"}</p>
              <p className="mt-1.5 text-[11.5px] font-medium text-muted">{latest ? `Latest entry · ${formatMediumDate(latest.date)}` : "No weight entries yet"}</p>
            </div>
            {weights.length > 1 ? (
              <span className="chip chip-accent"><Icon name={change <= 0 ? "trendDown" : "trendUp"} className="h-3.5 w-3.5" /><span className="nums font-bold text-ink">{change > 0 ? "+" : change < 0 ? "−" : ""}{Math.abs(change).toFixed(1)} kg</span> across {weights.length} entries</span>
            ) : null}
          </div>

          <div className="mt-4 rounded-2xl border border-line bg-recessed/30 p-2 sm:p-3">
            {points.length === 0 ? (
              <div className="flex h-[190px] items-center justify-center px-4 text-center text-[12.5px] font-medium text-muted">Log your first weight below and the trend line will begin here.</div>
            ) : (
              <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`Weight trend from ${weights[0].kg.toFixed(1)} to ${latest.kg.toFixed(1)} kilograms across ${weights.length} entries`}>
                <defs>
                  <linearGradient id="weightAreaFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.26" />
                    <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
                  </linearGradient>
                </defs>
                {[0, 0.5, 1].map((t) => {
                  const y = PAD.t + t * (H - PAD.t - PAD.b);
                  const val = hi - t * span;
                  return (
                    <g key={t}>
                      <line x1={PAD.l} y1={y} x2={W - PAD.r} y2={y} stroke="var(--line)" strokeWidth="1" strokeDasharray={t === 0.5 ? "3 5" : undefined} />
                      <text x={PAD.l - 7} y={y + 3.5} textAnchor="end" fontSize="9.5" fontWeight="600" fill="var(--muted)">{val.toFixed(1)}</text>
                    </g>
                  );
                })}
                {areaPath ? <path d={areaPath} fill="url(#weightAreaFill)" /> : null}
                {linePath ? <path d={linePath} fill="none" stroke="var(--progress)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /> : null}
                {points.map((p, i) => (
                  <g key={p.id}>
                    <circle cx={p.x} cy={p.y} r={i === points.length - 1 ? 5 : 3.6} fill="var(--surface)" stroke="var(--progress)" strokeWidth={i === points.length - 1 ? 2.6 : 2} />
                    {i === points.length - 1 ? <circle cx={p.x} cy={p.y} r="2" fill="var(--progress)" /> : null}
                    <title>{`${p.date}: ${p.kg.toFixed(1)} kg`}</title>
                  </g>
                ))}
                <text x={points[0].x} y={H - 9} textAnchor="start" fontSize="9.5" fontWeight="600" fill="var(--muted)">{formatMediumDate(points[0].date)}</text>
                {points.length > 1 ? <text x={points[points.length - 1].x} y={H - 9} textAnchor="end" fontSize="9.5" fontWeight="600" fill="var(--muted)">{formatMediumDate(points[points.length - 1].date)}</text> : null}
              </svg>
            )}
          </div>

          <form onSubmit={submitWeight} className={cx("mt-4 grid grid-cols-1 items-end gap-2.5 border-t border-line pt-4 sm:grid-cols-[1fr_1fr_auto]", weightShake && "shake")}>
            <label className="block"><span className="field-label">Weight (kg)</span><input type="number" inputMode="decimal" min={30} max={300} step={0.1} value={kg} onChange={(e) => setKg(e.target.value)} placeholder="72.1" className="field nums" aria-invalid={kg !== "" && (Number(kg) < 30 || Number(kg) > 300)} /></label>
            <label className="block"><span className="field-label">Date</span><input type="date" value={weightDate} onChange={(e) => setWeightDate(e.target.value)} className="field" /></label>
            <button type="submit" className="btn btn-primary"><Icon name="plus" className="h-4 w-4" />Log weight</button>
          </form>
          <p className="mt-2.5 text-[11.5px] font-medium text-muted">Weigh-ins are a data point, not a score. One entry a week is plenty.</p>
        </Panel>
      </div>

      <div className="flex flex-col gap-4 lg:col-span-5">
        <Panel className="flex flex-col p-5 sm:p-6">
          <CardHead eyebrow="Personal records" title="Stronger, written down" action={<span className="chip"><Icon name="flame" className="h-3 w-3 text-accent" /><span className="nums font-bold text-ink">{prs.length}</span> PRs</span>} />
          {prs.length === 0 ? (
            <div className="mt-4"><EmptyLine>No personal records yet. Add your first lift or run below.</EmptyLine></div>
          ) : (
            <ul className="divide-line mt-3">
              {prs.map((pr) => (
                <li key={pr.id} className="flex items-center gap-3 py-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent"><Icon name={/run|5k|10k/i.test(pr.lift) ? "timer" : "dumbbell"} className="h-4 w-4" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12.5px] font-semibold text-ink">{pr.lift}</p>
                    <p className="mt-0.5 text-[11px] font-medium text-muted">{formatMediumDate(pr.date)}</p>
                  </div>
                  <span className="nums shrink-0 whitespace-nowrap font-serif text-[1.25rem] font-semibold tracking-[-0.02em] text-ink">{pr.value}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel className="p-5 sm:p-6">
          <CardHead eyebrow="New record" title="Log a PR" />
          <form onSubmit={submitPR} className={cx("mt-4 grid grid-cols-2 gap-2.5", prShake && "shake")}>
            <label className="col-span-2 block sm:col-span-1"><span className="field-label">Lift or distance</span><input value={lift} onChange={(e) => setLift(e.target.value)} placeholder="Bench press" maxLength={40} className="field" /></label>
            <label className="col-span-2 block sm:col-span-1"><span className="field-label">Result</span><input value={prValue} onChange={(e) => setPrValue(e.target.value)} placeholder="62.5 kg" maxLength={20} className="field" /></label>
            <label className="col-span-2 block sm:col-span-1"><span className="field-label">Date</span><input type="date" value={prDate} onChange={(e) => setPrDate(e.target.value)} className="field" /></label>
            <div className="col-span-2 flex items-end sm:col-span-1"><button type="submit" className="btn btn-primary w-full"><Icon name="plus" className="h-4 w-4" />Save PR</button></div>
          </form>
          <p className="mt-3 text-[11.5px] font-medium leading-relaxed text-muted">Records sit here quietly. No leaderboard, no comparison — just evidence of work done.</p>
        </Panel>
      </div>
    </div>
  );
}
