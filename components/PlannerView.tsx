"use client";

import React, { useMemo, useState } from "react";

export type EventCategory = "todo" | "event" | "birthday" | "deadline";

export interface PlannerEventRow {
  id: string;
  user_id: string;
  event_date: string;
  title: string;
  notes: string;
  category: EventCategory;
  is_highlighted: boolean;
  is_completed: boolean;
  created_at: string;
}

interface PlannerViewProps {
  events: PlannerEventRow[];
  todayStr: string;
  onAddEvent: (payload: {
    event_date: string;
    title: string;
    category: EventCategory;
    is_highlighted: boolean;
  }) => Promise<void>;
  onToggleComplete: (event: PlannerEventRow) => Promise<void>;
  onToggleHighlight: (event: PlannerEventRow) => Promise<void>;
  onDeleteEvent: (id: string) => Promise<void>;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const CATEGORY_LABEL: Record<EventCategory, string> = {
  todo: "To-do",
  event: "Event",
  birthday: "Birthday",
  deadline: "Deadline",
};

function toDateStr(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${year}-${m}-${d}`;
}

function daysBetween(fromStr: string, toStr: string): number {
  const a = new Date(`${fromStr}T00:00:00`).getTime();
  const b = new Date(`${toStr}T00:00:00`).getTime();
  return Math.round((b - a) / 86400000);
}

export default function PlannerView({
  events,
  todayStr,
  onAddEvent,
  onToggleComplete,
  onToggleHighlight,
  onDeleteEvent,
}: PlannerViewProps) {
  const initialDate = new Date(`${todayStr}T00:00:00`);
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());
  const [selectedDate, setSelectedDate] = useState(todayStr);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<EventCategory>("todo");
  const [isHighlighted, setIsHighlighted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const monthLabel = useMemo(() => {
    return new Date(viewYear, viewMonth, 1).toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
    });
  }, [viewYear, viewMonth]);

  const calendarCells = useMemo(() => {
    const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{ dateStr: string; day: number } | null> = [];

    for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
    for (let day = 1; day <= daysInMonth; day++) {
      cells.push({ dateStr: toDateStr(viewYear, viewMonth, day), day });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const eventsByDate = useMemo(() => {
    const map: Record<string, PlannerEventRow[]> = {};
    for (const ev of events) {
      if (!map[ev.event_date]) map[ev.event_date] = [];
      map[ev.event_date].push(ev);
    }
    return map;
  }, [events]);

  const selectedEvents = eventsByDate[selectedDate] ?? [];

  const countdowns = useMemo(() => {
    return events
      .filter(
        (ev) =>
          (ev.is_highlighted ||
            ev.category === "birthday" ||
            ev.category === "deadline") &&
          daysBetween(todayStr, ev.event_date) >= 0
      )
      .sort((a, b) => a.event_date.localeCompare(b.event_date));
  }, [events, todayStr]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || submitting) return;
    setSubmitting(true);
    await onAddEvent({
      event_date: selectedDate,
      title: title.trim(),
      category,
      is_highlighted: isHighlighted || category === "birthday",
    });
    setTitle("");
    setIsHighlighted(false);
    setSubmitting(false);
  };

  const selectedDateReadable = new Date(
    `${selectedDate}T00:00:00`
  ).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="animate-plot-in space-y-5">
      <section className="rounded-2xl border border-stone-200 bg-white p-5">
        <div className="flex items-baseline justify-between gap-4">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-stone-500">
              Countdowns
            </p>
            <h2 className="mt-0.5 text-base font-medium text-stone-900">
              Upcoming highlighted dates
            </h2>
          </div>
          <span className="text-xs text-stone-400">
            {countdowns.length} tracked
          </span>
        </div>

        {countdowns.length === 0 ? (
          <p className="mt-3 text-xs text-stone-500">
            Highlight any event or mark a date as a Birthday or Deadline to pin
            its countdown here.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {countdowns.map((ev) => {
              const diff = daysBetween(todayStr, ev.event_date);
              return (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => {
                    const d = new Date(`${ev.event_date}T00:00:00`);
                    setViewYear(d.getFullYear());
                    setViewMonth(d.getMonth());
                    setSelectedDate(ev.event_date);
                  }}
                  className="group flex items-center justify-between rounded-xl border border-stone-200 bg-[#faf9f6] px-4 py-3 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-stone-400"
                >
                  <div className="min-w-0 pr-3">
                    <p className="truncate text-sm font-medium text-stone-900">
                      {ev.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-stone-500">
                      {CATEGORY_LABEL[ev.category]} · {ev.event_date}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-lg font-semibold leading-none text-[#8a4f38]">
                      {diff === 0 ? "Today" : `${diff}d`}
                    </p>
                    {diff > 0 && (
                      <p className="mt-1 text-[10px] uppercase tracking-wider text-stone-400">
                        left
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="rounded-2xl border border-stone-200 bg-white p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-medium text-stone-900">
              {monthLabel}
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={goPrevMonth}
                className="rounded-lg border border-stone-200 px-2.5 py-1 text-xs text-stone-600 transition-colors hover:border-stone-400 hover:text-stone-900"
              >
                Prev
              </button>
              <button
                type="button"
                onClick={() => {
                  const now = new Date(`${todayStr}T00:00:00`);
                  setViewYear(now.getFullYear());
                  setViewMonth(now.getMonth());
                  setSelectedDate(todayStr);
                }}
                className="rounded-lg border border-stone-200 px-2.5 py-1 text-xs text-stone-600 transition-colors hover:border-stone-400 hover:text-stone-900"
              >
                Today
              </button>
              <button
                type="button"
                onClick={goNextMonth}
                className="rounded-lg border border-stone-200 px-2.5 py-1 text-xs text-stone-600 transition-colors hover:border-stone-400 hover:text-stone-900"
              >
                Next
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {WEEKDAYS.map((wd) => (
              <div
                key={wd}
                className="pb-2 text-[10px] font-medium uppercase tracking-wider text-stone-400"
              >
                {wd}
              </div>
            ))}

            {calendarCells.map((cell, idx) => {
              if (!cell) return <div key={`empty-${idx}`} className="h-12" />;
              const dayEvents = eventsByDate[cell.dateStr] ?? [];
              const hasHighlight = dayEvents.some(
                (e) => e.is_highlighted || e.category === "birthday"
              );
              const isSelected = cell.dateStr === selectedDate;
              const isToday = cell.dateStr === todayStr;

              return (
                <button
                  key={cell.dateStr}
                  type="button"
                  onClick={() => setSelectedDate(cell.dateStr)}
                  className={`relative flex h-12 flex-col items-center justify-center rounded-xl border text-xs transition-all duration-150 ${
                    isSelected
                      ? "border-stone-900 bg-stone-900 text-[#faf9f6]"
                      : hasHighlight
                      ? "border-[#d8b4a6] bg-[#faf3f0] text-stone-900 hover:border-[#b9836e]"
                      : isToday
                      ? "border-stone-400 bg-stone-50 text-stone-900"
                      : "border-transparent text-stone-700 hover:border-stone-200 hover:bg-stone-50"
                  }`}
                >
                  <span className={isToday && !isSelected ? "font-semibold" : ""}>
                    {cell.day}
                  </span>
                  {dayEvents.length > 0 && (
                    <div className="mt-1 flex items-center gap-0.5">
                      {dayEvents.slice(0, 3).map((ev) => (
                        <span
                          key={ev.id}
                          className={`h-1 w-1 rounded-full ${
                            isSelected
                              ? "bg-[#faf9f6]"
                              : ev.is_highlighted || ev.category === "birthday"
                              ? "bg-[#9e583f]"
                              : "bg-stone-400"
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        <section
          key={selectedDate}
          className="animate-plot-pop flex flex-col rounded-2xl border border-stone-200 bg-white p-5 lg:col-span-5"
        >
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-stone-500">
            Selected Date
          </p>
          <h3 className="mt-0.5 text-base font-medium text-stone-900">
            {selectedDateReadable}
          </h3>

          <div className="mt-4 flex-1 space-y-2">
            {selectedEvents.length === 0 ? (
              <p className="py-6 text-center text-xs text-stone-400">
                Nothing planned for this day yet.
              </p>
            ) : (
              selectedEvents.map((ev) => (
                <div
                  key={ev.id}
                  className={`flex items-start justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition-colors ${
                    ev.is_highlighted
                      ? "border-[#d8b4a6] bg-[#faf3f0]"
                      : "border-stone-200 bg-[#faf9f6]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onToggleComplete(ev)}
                    className={`mt-0.5 h-4 w-4 shrink-0 rounded-full border transition-colors ${
                      ev.is_completed
                        ? "border-[#3f5f3b] bg-[#3f5f3b]"
                        : "border-stone-300 bg-white hover:border-stone-500"
                    }`}
                    aria-label={`Toggle ${ev.title}`}
                  />
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-sm font-medium ${
                        ev.is_completed
                          ? "text-stone-400 line-through"
                          : "text-stone-900"
                      }`}
                    >
                      {ev.title}
                    </p>
                    <p className="text-[11px] text-stone-500">
                      {CATEGORY_LABEL[ev.category]}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-[11px]">
                    <button
                      type="button"
                      onClick={() => onToggleHighlight(ev)}
                      className={`transition-colors ${
                        ev.is_highlighted
                          ? "font-medium text-[#8a4f38]"
                          : "text-stone-400 hover:text-stone-700"
                      }`}
                    >
                      {ev.is_highlighted ? "Pinned" : "Pin"}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteEvent(ev.id)}
                      className="text-stone-400 hover:text-red-600"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={handleSubmit}
            className="mt-4 space-y-2.5 border-t border-stone-100 pt-4"
          >
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Friend's birthday, submit lab..."
              className="w-full rounded-lg border border-stone-200 bg-[#faf9f6] px-3 py-2 text-xs text-stone-900 placeholder:text-stone-400 focus:border-stone-500 focus:outline-none"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {(
                  ["todo", "event", "birthday", "deadline"] as EventCategory[]
                ).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setCategory(cat);
                      if (cat === "birthday" || cat === "deadline") {
                        setIsHighlighted(true);
                      }
                    }}
                    className={`rounded-full border px-2.5 py-1 text-[11px] transition-colors ${
                      category === cat
                        ? "border-stone-900 bg-stone-900 text-[#faf9f6]"
                        : "border-stone-200 text-stone-600 hover:border-stone-400"
                    }`}
                  >
                    {CATEGORY_LABEL[cat]}
                  </button>
                ))}
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-stone-900 px-3.5 py-1.5 text-xs font-medium text-[#faf9f6] transition-colors hover:bg-stone-800 disabled:opacity-50"
              >
                Add
              </button>
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-[11px] text-stone-500">
              <input
                type="checkbox"
                checked={isHighlighted}
                onChange={(e) => setIsHighlighted(e.target.checked)}
                className="accent-stone-900"
              />
              Highlight & add to Countdowns
            </label>
          </form>
        </section>
      </div>
    </div>
  );
}