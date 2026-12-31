"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { EventCategory, PlannerEventRow } from "@/lib/types";
import { addDays, daysBetween, formatLongDate, monthKey, monthLabel, parseDateStr, shiftMonthKey, toDateStr } from "@/lib/dates";
import { Icon } from "../icons";
import { CardHead, CheckButton, EmptyLine, PageHeading, Panel, PopNumber } from "../ui";

const CATEGORIES: Array<{ value: EventCategory; label: string; color: string }> = [
  { value: "event", label: "Event", color: "var(--accent)" },
  { value: "todo", label: "To-do", color: "var(--water)" },
  { value: "birthday", label: "Birthday", color: "var(--ink)" },
  { value: "deadline", label: "Deadline", color: "var(--danger)" },
];
const CAT_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.value, c])) as Record<EventCategory, (typeof CATEGORIES)[number]>;

function countdownCopy(date: string, todayStr: string): { big: string; small: string } {
  const diff = daysBetween(todayStr, date);
  if (diff < 0) return { big: String(Math.abs(diff)), small: Math.abs(diff) === 1 ? "day ago" : "days ago" };
  if (diff === 0) return { big: "Today", small: "is the day" };
  if (diff === 1) return { big: "1", small: "day to go" };
  return { big: String(diff), small: "days to go" };
}

function buildMonthCells(viewMonth: string): Array<{ date: string; inMonth: boolean }> {
  const first = parseDateStr(`${viewMonth}-01`);
  const dow = first.getDay();
  const mondayOffset = dow === 0 ? -6 : 1 - dow;
  const start = addDays(toDateStr(first), mondayOffset);
  return Array.from({ length: 42 }, (_, i) => {
    const date = addDays(start, i);
    return { date, inMonth: monthKey(date) === viewMonth };
  });
}

export default function CalendarView({
  events, todayStr, onAddEvent, onToggleComplete, onToggleHighlight, onDeleteEvent,
}: {
  events: PlannerEventRow[]; todayStr: string;
  onAddEvent: (payload: { event_date: string; title: string; category: EventCategory; is_highlighted: boolean }) => void;
  onToggleComplete: (ev: PlannerEventRow) => void; onToggleHighlight: (ev: PlannerEventRow) => void; onDeleteEvent: (id: string) => void;
}) {
  const [viewMonth, setViewMonth] = useState(() => monthKey(todayStr));
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<EventCategory>("event");
  const [highlight, setHighlight] = useState(false);
  const [shake, setShake] = useState(false);
  const shakeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (shakeTimer.current) clearTimeout(shakeTimer.current); }, []);

  const cells = useMemo(() => buildMonthCells(viewMonth), [viewMonth]);
  const byDate = useMemo(() => {
    const map = new Map<string, PlannerEventRow[]>();
    events.forEach((ev) => { const list = map.get(ev.event_date) ?? []; list.push(ev); map.set(ev.event_date, list); });
    return map;
  }, [events]);

  const upcoming = useMemo(
    () => events.filter((ev) => ev.event_date >= todayStr && !ev.is_completed).sort((a, b) => a.event_date.localeCompare(b.event_date)).slice(0, 6),
    [events, todayStr],
  );
  const selectedEvents = (byDate.get(selectedDate) ?? []).slice().sort((a, b) => Number(b.is_highlighted) - Number(a.is_highlighted) || Number(a.is_completed) - Number(b.is_completed));
  const monthEvents = events.filter((ev) => ev.event_date.startsWith(viewMonth));

  const goMonth = (delta: number) => {
    const next = shiftMonthKey(viewMonth, delta);
    setViewMonth(next);
    setSelectedDate(next === monthKey(todayStr) ? todayStr : `${next}-01`);
  };
  const goToday = () => { setViewMonth(monthKey(todayStr)); setSelectedDate(todayStr); };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setShake(true);
      if (shakeTimer.current) clearTimeout(shakeTimer.current);
      shakeTimer.current = setTimeout(() => setShake(false), 360);
      return;
    }
    onAddEvent({ event_date: selectedDate, title: title.trim(), category, is_highlighted: highlight });
    setTitle(""); setHighlight(false);
  };

  return (
    <div className="animate-plot-in">
      <PageHeading kicker="Calendar & countdowns" title="The month, held lightly." description="Birthdays, deadlines, quiet to-dos and the days you are looking forward to. Pin what matters and let the rest stay soft."
        actions={<button type="button" onClick={goToday} className="btn btn-soft"><Icon name="calendar" className="h-4 w-4" />Jump to today</button>} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Panel className="p-4 sm:p-6 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <button type="button" onClick={() => goMonth(-1)} aria-label="Previous month" className="btn btn-soft btn-icon h-9 w-9"><Icon name="chevronLeft" className="h-4 w-4" /></button>
              <h2 className="min-w-[150px] text-center font-serif text-[1.45rem] tracking-[-0.025em] text-ink sm:min-w-[180px] sm:text-[1.65rem]">{monthLabel(viewMonth, "long")}</h2>
              <button type="button" onClick={() => goMonth(1)} aria-label="Next month" className="btn btn-soft btn-icon h-9 w-9"><Icon name="chevronRight" className="h-4 w-4" /></button>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              {CATEGORIES.map((c) => (
                <span key={c.value} className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-muted">
                  <span className="h-2 w-2 rounded-full" style={{ background: c.color }} />{c.label}
                </span>
              ))}
              <span className="chip ml-auto"><span className="nums font-bold text-ink">{monthEvents.length}</span> this month</span>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-7 gap-1 sm:gap-1.5">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
              <span key={d} className="pb-1 text-center text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted">{d}</span>
            ))}
            {cells.map((cell) => {
              const dayEvents = byDate.get(cell.date) ?? [];
              const isToday = cell.date === todayStr, isSelected = cell.date === selectedDate;
              const dayNum = Number(cell.date.slice(8, 10));
              return (
                <button key={cell.date} type="button" onClick={() => setSelectedDate(cell.date)} aria-pressed={isSelected}
                  aria-label={`${cell.date}, ${dayEvents.length} ${dayEvents.length === 1 ? "item" : "items"}`}
                  className={`group relative flex min-h-[72px] flex-col items-stretch gap-1 rounded-[14px] border p-1.5 text-left transition-all duration-200 sm:min-h-[104px] sm:p-2 ${isSelected ? "border-accent bg-accent-soft/70 shadow-[0_10px_22px_-18px_color-mix(in_srgb,var(--accent)_80%,transparent)]" : cell.inMonth ? "border-line bg-surface hover:border-line-strong hover:bg-recessed/45" : "border-transparent bg-recessed/25 hover:bg-recessed/50"}`}>
                  <span className="flex items-center justify-between gap-1">
                    <span className={`nums flex h-6 w-6 items-center justify-center rounded-full text-[11.5px] font-bold ${isToday ? "bg-accent text-on-accent" : isSelected ? "text-ink" : cell.inMonth ? "text-ink" : "text-muted opacity-60"}`}>{dayNum}</span>
                    {dayEvents.length > 0 ? (
                      <span className="flex items-center gap-0.5 sm:hidden">
                        {dayEvents.slice(0, 3).map((ev) => <span key={ev.id} className="h-1.5 w-1.5 rounded-full" style={{ background: CAT_MAP[ev.category].color, opacity: ev.is_completed ? 0.35 : 1 }} />)}
                      </span>
                    ) : null}
                  </span>
                  <span className="hidden min-w-0 flex-1 flex-col gap-1 sm:flex">
                    {dayEvents.slice(0, 2).map((ev) => (
                      <span key={ev.id} className="flex min-w-0 items-center gap-1 truncate rounded-[6px] px-1.5 py-0.5 text-[10.5px] font-semibold leading-tight"
                        style={{ background: `color-mix(in srgb, ${CAT_MAP[ev.category].color} 13%, var(--surface))`, color: "var(--ink)", opacity: ev.is_completed ? 0.48 : 1 }}>
                        {ev.is_highlighted ? <Icon name="flag" className="h-2.5 w-2.5 shrink-0" /> : <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: CAT_MAP[ev.category].color }} />}
                        <span className={`truncate ${ev.is_completed ? "line-through" : ""}`}>{ev.title}</span>
                      </span>
                    ))}
                    {dayEvents.length > 2 ? <span className="nums px-1 text-[10px] font-semibold text-muted">+{dayEvents.length - 2} more</span> : null}
                  </span>
                </button>
              );
            })}
          </div>
        </Panel>

        <Panel className="flex flex-col p-5 sm:p-6 lg:col-span-4">
          <CardHead eyebrow="Looking forward" title="Countdowns" action={<span className="chip"><Icon name="sparkles" className="h-3 w-3" /><span className="nums">{upcoming.length}</span> ahead</span>} />
          {upcoming.length === 0 ? (
            <div className="mt-4"><EmptyLine>Nothing on the horizon yet. Add a birthday, trip or deadline to start a countdown.</EmptyLine></div>
          ) : (
            <ul className="mt-4 flex-1 space-y-2">
              {upcoming.map((ev) => {
                const cat = CAT_MAP[ev.category], cd = countdownCopy(ev.event_date, todayStr), isToday = ev.event_date === todayStr;
                return (
                  <li key={ev.id}>
                    <button type="button" onClick={() => { setViewMonth(monthKey(ev.event_date)); setSelectedDate(ev.event_date); }}
                      className="group flex w-full items-center gap-3 rounded-2xl border border-transparent px-2 py-2.5 text-left transition-all duration-200 hover:border-line hover:bg-recessed/50">
                      <span className={`flex min-w-[56px] flex-col items-center justify-center rounded-[14px] px-2 py-1.5 ${isToday ? "bg-accent text-on-accent" : "bg-recessed text-ink"}`}>
                        <span className={`nums font-serif leading-none tracking-[-0.02em] ${isToday ? "text-[15px] font-semibold" : "text-[1.35rem]"}`}><PopNumber value={cd.big} /></span>
                        <span className={`mt-0.5 whitespace-nowrap text-[9.5px] font-semibold uppercase tracking-[0.05em] ${isToday ? "opacity-85" : "text-muted"}`}>{cd.small}</span>
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5">
                          {ev.is_highlighted ? <Icon name="flag" className="h-3 w-3 shrink-0" style={{ color: cat.color }} /> : null}
                          <span className="truncate text-[12.5px] font-semibold text-ink">{ev.title}</span>
                        </span>
                        <span className="mt-0.5 block truncate text-[11px] font-medium text-muted">{formatLongDate(ev.event_date)} · {cat.label}</span>
                      </span>
                      <Icon name="arrowRight" className="h-3.5 w-3.5 shrink-0 text-muted transition-transform duration-200 group-hover:translate-x-0.5" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <p className="mt-4 border-t border-line pt-3.5 text-[11.5px] font-medium leading-relaxed text-muted">Urgency is spoken plainly: &ldquo;today&rdquo; and &ldquo;tomorrow&rdquo; read louder than a red badge.</p>
        </Panel>
      </div>

      <Panel className="mt-4 p-5 sm:p-6">
        <CardHead eyebrow="Day detail" title={`Schedule on ${selectedDate === todayStr ? "today" : formatLongDate(selectedDate)}`}
          action={<span className="chip"><span className="nums font-bold text-ink">{selectedEvents.length}</span> {selectedEvents.length === 1 ? "entry" : "entries"}</span>} />

        <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-7">
            {selectedEvents.length === 0 ? (
              <EmptyLine>This day is a blank page. Add something small to remember, or leave it spacious.</EmptyLine>
            ) : (
              <ul className="space-y-2">
                {selectedEvents.map((ev) => {
                  const cat = CAT_MAP[ev.category];
                  return (
                    <li key={ev.id} className={`group flex items-start gap-3 rounded-2xl border p-3 transition-all duration-200 ${ev.is_highlighted ? "border-accent/45 bg-accent-soft/40" : "border-line bg-recessed/35"}`}>
                      <span className="pt-0.5"><CheckButton round checked={ev.is_completed} onChange={() => onToggleComplete(ev)} label={`${ev.is_completed ? "Reopen" : "Complete"} ${ev.title}`} /></span>
                      <div className="min-w-0 flex-1">
                        <p className={`text-[13px] font-semibold leading-snug ${ev.is_completed ? "text-muted line-through decoration-line-strong" : "text-ink"}`}>{ev.title}</p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <span className="chip !py-0.5 !text-[10.5px]"><span className="h-1.5 w-1.5 rounded-full" style={{ background: cat.color }} />{cat.label}</span>
                          {ev.notes ? <span className="truncate text-[11.5px] font-medium text-muted">{ev.notes}</span> : null}
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-0.5">
                        <button type="button" onClick={() => onToggleHighlight(ev)} aria-label={ev.is_highlighted ? `Unpin ${ev.title}` : `Pin ${ev.title}`} aria-pressed={ev.is_highlighted}
                          className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors duration-150 hover:bg-surface ${ev.is_highlighted ? "text-accent" : "text-muted hover:text-ink"}`}>
                          <Icon name="flag" className="h-3.5 w-3.5" strokeWidth={ev.is_highlighted ? 2.1 : 1.6} />
                        </button>
                        <button type="button" onClick={() => onDeleteEvent(ev.id)} aria-label={`Delete ${ev.title}`}
                          className="flex h-8 w-8 items-center justify-center rounded-full text-muted transition-colors duration-150 hover:bg-surface hover:text-ink">
                          <Icon name="trash" className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <form onSubmit={submit} className={`rounded-2xl border border-line bg-recessed/45 p-4 lg:col-span-5 ${shake ? "shake" : ""}`}>
            <p className="eyebrow mb-3">Add to {formatLongDate(selectedDate)}</p>
            <label htmlFor="event-title" className="sr-only">Title</label>
            <input id="event-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What is happening?" maxLength={70} className="field" />
            <div className="mt-3 grid grid-cols-2 gap-2">
              <label className="block"><span className="field-label">Kind</span>
                <select value={category} onChange={(e) => setCategory(e.target.value as EventCategory)} className="field">
                  {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
              </label>
              <label className="block"><span className="field-label">Pin it?</span>
                <button type="button" onClick={() => setHighlight((v) => !v)} aria-pressed={highlight}
                  className={`field flex w-full items-center justify-between gap-2 text-left ${highlight ? "!border-accent" : ""}`}>
                  <span className="truncate text-[12.5px] font-semibold">{highlight ? "Highlighted" : "Not pinned"}</span>
                  <span className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${highlight ? "bg-accent" : "bg-line"}`}>
                    <span className={`h-3.5 w-3.5 rounded-full bg-surface transition-transform ${highlight ? "translate-x-[18px]" : "translate-x-[3px]"}`} />
                  </span>
                </button>
              </label>
            </div>
            <button type="submit" className="btn btn-primary mt-3 w-full"><Icon name="plus" className="h-4 w-4" />Add to calendar</button>
          </form>
        </div>
      </Panel>
    </div>
  );
}
