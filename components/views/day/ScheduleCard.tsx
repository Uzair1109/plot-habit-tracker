"use client";

import { useEffect, useRef, useState } from "react";
import type { BlockCategory, WorkspaceData } from "@/lib/types";
import { formatLongDate, minutesLabel } from "@/lib/dates";
import { Icon, type IconName } from "../../icons";
import { CardHead, Panel } from "../../ui";

const START_HOUR = 6;
const END_HOUR = 23;
const HOURS = END_HOUR - START_HOUR;
const ROW = 27;
const CATEGORIES: Array<{ value: BlockCategory; label: string; icon: IconName }> = [
  { value: "work", label: "Work", icon: "briefcase" }, { value: "fitness", label: "Fitness", icon: "dumbbell" },
  { value: "self-care", label: "Self-care", icon: "leaf" }, { value: "learning", label: "Learning", icon: "bookOpen" },
  { value: "personal", label: "Personal", icon: "home" },
];
const BLOCK_STYLE: Record<BlockCategory, { background: string; color: string; border: string }> = {
  work: { background: "var(--accent)", color: "var(--on-accent)", border: "var(--accent)" },
  fitness: { background: "var(--water)", color: "var(--on-accent)", border: "var(--water)" },
  "self-care": { background: "var(--accent-soft)", color: "var(--ink)", border: "color-mix(in srgb, var(--accent) 30%, var(--line))" },
  learning: { background: "var(--recessed)", color: "var(--ink)", border: "var(--line)" },
  personal: { background: "color-mix(in srgb, var(--accent-soft) 48%, var(--surface))", color: "var(--ink)", border: "var(--line)" },
};

function toMinutes(value: string): number {
  const [h, m] = value.split(":").map(Number);
  return (Number.isFinite(h) ? h : 0) * 60 + (Number.isFinite(m) ? m : 0);
}

export function ScheduleCard({
  workspace, selectedDate, todayStr, onAddBlock,
}: {
  workspace: WorkspaceData; selectedDate: string; todayStr: string;
  onAddBlock: (input: { date: string; title: string; start: number; end: number; category: BlockCategory }) => void;
}) {
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [start, setStart] = useState("09:00");
  const [end, setEnd] = useState("10:00");
  const [category, setCategory] = useState<BlockCategory>("work");
  const [shake, setShake] = useState(false);
  const [nowMinutes, setNowMinutes] = useState<number | null>(null);
  const shakeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const update = () => { const d = new Date(); setNowMinutes(d.getHours() * 60 + d.getMinutes()); };
    update();
    const id = setInterval(update, 30000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => () => { if (shakeTimer.current) clearTimeout(shakeTimer.current); }, []);

  const blocks = workspace.blocks.filter((b) => b.date === selectedDate && b.kind === "planned").sort((a, b) => a.start - b.start);
  const gridTop = START_HOUR * 60;
  const gridBottom = END_HOUR * 60;
  const showNow = selectedDate === todayStr && nowMinutes !== null && nowMinutes >= gridTop && nowMinutes <= gridBottom;

  const fail = () => { setShake(true); if (shakeTimer.current) clearTimeout(shakeTimer.current); shakeTimer.current = setTimeout(() => setShake(false), 380); };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const s = toMinutes(start), en = toMinutes(end);
    if (!title.trim() || en <= s) { fail(); return; }
    onAddBlock({ date: selectedDate, title: title.trim(), start: s, end: en, category });
    setTitle(""); setAdding(false);
  };

  return (
    <Panel className="flex flex-col p-5 sm:p-6 lg:col-span-7">
      <CardHead eyebrow="Schedule timeline" title={selectedDate === todayStr ? "Today, hour by hour" : formatLongDate(selectedDate)}
        action={<button type="button" onClick={() => setAdding((v) => !v)} aria-expanded={adding} className="btn btn-soft btn-sm">
          <Icon name={adding ? "x" : "plus"} className="h-3.5 w-3.5" />{adding ? "Close" : "Block"}
        </button>} />

      {adding ? (
        <form onSubmit={submit} className={`mt-4 rounded-2xl border border-line bg-recessed/60 p-3.5 ${shake ? "shake" : ""}`}>
          <label className="sr-only" htmlFor="block-title">Block title</label>
          <input id="block-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What are you protecting time for?" maxLength={60} className="field" autoFocus />
          <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-[1fr_1fr_1.2fr]">
            <label className="block"><span className="field-label">Start</span><input type="time" step={900} value={start} onChange={(e) => setStart(e.target.value)} className="field" /></label>
            <label className="block"><span className="field-label">End</span><input type="time" step={900} value={end} onChange={(e) => setEnd(e.target.value)} className="field" /></label>
            <label className="block max-sm:col-span-2"><span className="field-label">Category</span>
              <select value={category} onChange={(e) => setCategory(e.target.value as BlockCategory)} className="field">
                {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </label>
          </div>
          <div className="mt-3 flex items-center justify-between gap-2">
            <p className="text-[11.5px] font-medium text-muted">Blocks appear as planned time on your orbit clock.</p>
            <button type="submit" className="btn btn-primary btn-sm shrink-0"><Icon name="plus" className="h-3.5 w-3.5" />Add block</button>
          </div>
        </form>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5">
        {CATEGORIES.map((c) => (
          <span key={c.value} className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-muted">
            <span className="h-2 w-2 rounded-full" style={{ background: BLOCK_STYLE[c.value].background, border: `1px solid ${BLOCK_STYLE[c.value].border}` }} />{c.label}
          </span>
        ))}
      </div>

      <div className="no-bar mt-3 max-h-[452px] overflow-y-auto pr-0.5">
        <div className="relative" style={{ height: HOURS * ROW }}>
          {Array.from({ length: HOURS }, (_, i) => {
            const hour = START_HOUR + i;
            return (
              <div key={hour} className="absolute left-0 right-0 flex items-start" style={{ top: i * ROW, height: ROW }}>
                <span className="nums w-11 shrink-0 -translate-y-1.5 text-right text-[11px] font-medium text-muted">{minutesLabel(hour * 60)}</span>
                <span className="ml-2 h-px flex-1 bg-line opacity-70" />
              </div>
            );
          })}
          <span className="nums absolute bottom-0 left-0 w-11 text-right text-[11px] font-medium text-muted">{minutesLabel(END_HOUR * 60)}</span>

          <div className="absolute bottom-0 left-[52px] right-0 top-0">
            {blocks.map((b) => {
              const top = Math.max(0, ((b.start - gridTop) / 60) * ROW);
              const rawHeight = ((Math.min(b.end, gridBottom) - Math.max(b.start, gridTop)) / 60) * ROW;
              const height = Math.max(23, rawHeight - 3);
              const style = BLOCK_STYLE[b.category];
              return (
                <div key={b.id} className="absolute left-0 right-0 flex items-center gap-2 overflow-hidden rounded-[9px] border px-2.5 text-[11.5px] font-semibold shadow-[0_4px_10px_-8px_rgba(38,41,37,0.5)] transition-transform duration-200 hover:-translate-y-px"
                  style={{ top, height, background: style.background, color: style.color, borderColor: style.border }} title={`${b.title} · ${minutesLabel(b.start)}–${minutesLabel(b.end)}`}>
                  <span className="truncate">{b.title}</span>
                  {height >= 36 ? <span className="nums ml-auto hidden shrink-0 whitespace-nowrap text-[10.5px] font-medium opacity-80 sm:inline">{minutesLabel(b.start)} – {minutesLabel(b.end)}</span> : null}
                </div>
              );
            })}
            {showNow && nowMinutes !== null ? (
              <div className="pointer-events-none absolute left-0 right-0 z-20 flex items-center" style={{ top: ((nowMinutes - gridTop) / 60) * ROW }}>
                <span className="h-2 w-2 -translate-x-1 rounded-full" style={{ background: "var(--accent)", boxShadow: "0 0 0 3px var(--accent-soft)" }} />
                <span className="h-px flex-1" style={{ background: "color-mix(in srgb, var(--accent) 55%, transparent)" }} />
              </div>
            ) : null}
            {blocks.length === 0 && !adding ? (
              <div className="pointer-events-none absolute inset-x-0 top-[36%] flex justify-center px-2">
                <p className="rounded-full border border-dashed border-line bg-surface/90 px-3.5 py-1.5 text-center text-[11.5px] font-medium text-muted">Nothing scheduled yet — use “+ Block” to shape the day.</p>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </Panel>
  );
}
