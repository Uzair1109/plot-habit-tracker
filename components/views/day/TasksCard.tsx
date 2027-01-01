"use client";

import { useEffect, useRef, useState } from "react";
import type { Priority, TaskCategory, TaskItem, WorkspaceData } from "@/lib/types";
import { daysBetween, formatMediumDate, getWeekDays } from "@/lib/dates";
import { Icon } from "../../icons";
import { CardHead, CheckButton, FilterPills, Panel } from "../../ui";

type TaskFilter = "upcoming" | "all" | "personal" | "work";
const FILTERS: Array<{ value: TaskFilter; label: string }> = [
  { value: "upcoming", label: "Upcoming" }, { value: "all", label: "All" }, { value: "personal", label: "Personal" }, { value: "work", label: "Work" },
];

function dueCopy(task: TaskItem, todayStr: string): { text: string; urgent: boolean } {
  if (task.completed) return { text: "Completed", urgent: false };
  const diff = daysBetween(todayStr, task.dueDate);
  if (diff < 0) return { text: `Overdue by ${Math.abs(diff)} ${Math.abs(diff) === 1 ? "day" : "days"}`, urgent: true };
  if (diff === 0) return { text: "Due today", urgent: true };
  if (diff === 1) return { text: "Due tomorrow", urgent: false };
  return { text: formatMediumDate(task.dueDate), urgent: false };
}

export function TasksCard({
  workspace, todayStr, onAddTask, onToggleTask, onDeleteTask,
}: {
  workspace: WorkspaceData; todayStr: string;
  onAddTask: (input: { title: string; dueDate: string; category: TaskCategory; priority: Priority }) => void;
  onToggleTask: (id: string) => void; onDeleteTask: (id: string) => void;
}) {
  const [filter, setFilter] = useState<TaskFilter>("upcoming");
  const [title, setTitle] = useState("");
  const [dissolving, setDissolving] = useState(false);
  const [shake, setShake] = useState(false);
  const dissolveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shakeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (dissolveTimer.current) clearTimeout(dissolveTimer.current); if (shakeTimer.current) clearTimeout(shakeTimer.current); }, []);

  const weekEnd = getWeekDays(todayStr)[6].date;
  const filtered = workspace.tasks
    .filter((t) => {
      if (filter === "upcoming") return !t.completed;
      if (filter === "personal" || filter === "work") return t.category === filter;
      return true;
    })
    .sort((a, b) => Number(a.completed) - Number(b.completed) || a.dueDate.localeCompare(b.dueDate));
  const groups = [
    { label: "This week", items: filtered.filter((t) => t.dueDate <= weekEnd) },
    { label: "Later", items: filtered.filter((t) => t.dueDate > weekEnd) },
  ];

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setShake(true);
      if (shakeTimer.current) clearTimeout(shakeTimer.current);
      shakeTimer.current = setTimeout(() => setShake(false), 360);
      return;
    }
    const category: TaskCategory = filter === "work" ? "work" : "personal";
    onAddTask({ title: title.trim(), dueDate: todayStr, category, priority: "Medium" });
    setDissolving(true);
    dissolveTimer.current = setTimeout(() => { setTitle(""); setDissolving(false); }, 150);
  };

  return (
    <Panel className="flex flex-col p-5 sm:p-6 lg:col-span-5">
      <CardHead eyebrow="Tasks & reminders" title="What needs a nudge"
        action={<span className="chip"><span className="nums">{workspace.tasks.filter((t) => !t.completed).length}</span> open</span>} />
      <FilterPills options={FILTERS} value={filter} onChange={setFilter} className="mt-4 w-full sm:w-fit" />

      <form onSubmit={submit} className={`mt-3 flex items-center gap-2 ${shake ? "shake" : ""}`}>
        <label htmlFor="quick-task" className="sr-only">Add a task for today</label>
        <input id="quick-task" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Add a reminder for today…" maxLength={80}
          className={`field ${dissolving ? "dissolve" : ""}`} />
        <button type="submit" aria-label="Add task" className="btn btn-primary btn-icon shrink-0"><Icon name="plus" className="h-4 w-4" /></button>
      </form>

      <div className="mt-4 flex-1 space-y-4">
        {filtered.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line px-4 py-6 text-center text-[12.5px] font-medium text-muted">{workspace.tasks.length === 0 ? "No tasks yet. Add a reminder above and it will wait for you here." : "Nothing here. A little breathing room is allowed."}</p>
        ) : (
          groups.filter((g) => g.items.length > 0).map((group) => (
            <div key={group.label}>
              <p className="eyebrow mb-1.5">{group.label} <span className="nums ml-1 opacity-70">{group.items.length}</span></p>
              <ul className="-mx-2 space-y-0.5">
                {group.items.map((task) => {
                  const due = dueCopy(task, todayStr);
                  return (
                    <li key={task.id} className="group flex items-start gap-2.5 rounded-xl px-2 py-2 transition-colors duration-150 hover:bg-recessed/65">
                      <span className="pt-0.5"><CheckButton round size="sm" checked={task.completed} onChange={() => onToggleTask(task.id)} label={`${task.completed ? "Reopen" : "Complete"} ${task.title}`} /></span>
                      <div className="min-w-0 flex-1">
                        <p className={`text-[12.5px] leading-snug ${task.completed ? "font-medium text-muted line-through decoration-line-strong" : "font-semibold text-ink"}`}>{task.title}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className={`text-[11px] ${due.urgent ? "font-bold text-ink" : "font-medium text-muted"}`}>{due.text}</span>
                          <span className="rounded-full bg-recessed px-2 py-0.5 text-[10.5px] font-semibold capitalize text-muted">{task.category}</span>
                        </div>
                      </div>
                      <button type="button" onClick={() => onDeleteTask(task.id)} aria-label={`Delete ${task.title}`}
                        className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-muted opacity-100 transition-all duration-150 hover:bg-surface hover:text-ink sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100">
                        <Icon name="x" className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))
        )}
      </div>
    </Panel>
  );
}
