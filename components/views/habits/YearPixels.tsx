"use client";

import { useMemo, useState } from "react";
import type { HabitLogRow, HabitStat, WorkspaceData } from "@/lib/types";
import { addDays, formatMediumDate, formatCurrency } from "@/lib/dates";
import { PIXEL_CATEGORIES, pixelLevel, pixelValue, type PixelCategory } from "@/lib/insights";
import { CardHead, FilterPills, Panel, SwapText } from "../../ui";

interface Cell { date: string; level: 0 | 1 | 2 | 3 | 4; value: number; detail: string; }
const LEVELS = [0, 1, 2, 3, 4] as const;

function levelColor(level: 0 | 1 | 2 | 3 | 4): string {
  if (level === 0) return "var(--recessed)";
  if (level === 1) return "color-mix(in srgb, var(--accent) 24%, var(--recessed))";
  if (level === 2) return "color-mix(in srgb, var(--accent) 46%, var(--recessed))";
  if (level === 3) return "color-mix(in srgb, var(--accent) 70%, var(--recessed))";
  return "var(--accent)";
}

export function YearPixels({
  workspace, habitStats, logs, todayStr,
}: { workspace: WorkspaceData; habitStats: HabitStat[]; logs: HabitLogRow[]; todayStr: string }) {
  const [category, setCategory] = useState<PixelCategory>("all");
  const [hovered, setHovered] = useState<Cell | null>(null);

  const cells = useMemo<Cell[]>(() => {
    const out: Cell[] = [];
    const ctx = { habitsCount: habitStats.length, logs, blocks: workspace.blocks, transactions: workspace.transactions, daily: workspace.daily };
    for (let i = 364; i >= 0; i--) {
      const date = addDays(todayStr, -i);
      const value = pixelValue(category, date, ctx);
      const level = pixelLevel(value);
      let detail = value > 0 ? `${Math.round(value * 100)}% ${category === "all" ? "overall activity" : category}` : "Nothing logged";
      if (category === "habits") {
        detail = habitStats.length === 0 ? "No habits yet"
          : value > 0 ? `${logs.filter((l) => l.completed_date === date).length} of ${habitStats.length} habits completed`
          : "No habits completed";
      }
      if (category === "spending") {
        const spent = workspace.transactions.filter((t) => t.type === "expense" && t.date === date).reduce((s, t) => s + t.amount, 0);
        detail = spent > 0 ? `${formatCurrency(spent)} spent` : "A no-spend day";
      }
      if (category === "mood") detail = workspace.daily[date]?.mood ? `Mood: ${workspace.daily[date].mood}` : "No mood logged";
      out.push({ date, level, value, detail });
    }
    return out;
  }, [category, habitStats.length, logs, todayStr, workspace.blocks, workspace.daily, workspace.transactions]);

  const weeks = useMemo<Cell[][]>(() => {
    const out: Cell[][] = [];
    for (let i = 0; i < cells.length; i += 7) out.push(cells.slice(i, i + 7));
    return out;
  }, [cells]);

  const activeDays = cells.filter((c) => c.level > 0).length;
  const average = Math.round((cells.reduce((sum, c) => sum + c.value, 0) / cells.length) * 100);

  return (
    <Panel className="mt-4 p-5 sm:p-6">
      <CardHead eyebrow="Year overview" title="A year in pixels"
        action={<span className="chip"><span className="nums font-bold text-ink">{activeDays}</span> active days · <span className="nums font-bold text-ink">{average}%</span> avg</span>} />
      <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <FilterPills options={PIXEL_CATEGORIES.map((c) => ({ value: c.id, label: c.label }))} value={category} onChange={setCategory} className="w-full sm:w-fit" />
        <p className="min-h-[18px] text-[11.5px] font-semibold text-muted" aria-live="polite">
          {hovered ? <SwapText>{formatMediumDate(hovered.date)} · {hovered.detail}</SwapText> : <span>Hover or focus a pixel for the day&apos;s story</span>}
        </p>
      </div>

      <div className="mt-4 w-full" role="group" aria-label={`${PIXEL_CATEGORIES.find((c) => c.id === category)?.label} heatmap for the last 365 days`}>
        <div className="grid gap-[3px]" style={{ gridTemplateColumns: "repeat(53, minmax(0, 1fr))" }}>
          {weeks.map((week, wi) => (
            <div key={wi} className="flex flex-col gap-[3px]">
              {week.map((day) => (
                <button key={day.date} type="button" aria-label={`${day.date}: ${day.detail}`}
                  onMouseEnter={() => setHovered(day)} onMouseLeave={() => setHovered(null)} onFocus={() => setHovered(day)} onBlur={() => setHovered(null)}
                  className="w-full rounded-[3px] transition-transform duration-150 hover:scale-[1.18] focus-visible:scale-[1.18]"
                  style={{ aspectRatio: "1 / 1", background: levelColor(day.level), boxShadow: day.date === todayStr ? "inset 0 0 0 1.5px var(--ink)" : undefined }} />
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] font-medium text-muted">One square per day, oldest at the top-left. Colors use the accent mix from your current palette.</p>
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-muted">
          <span>Less</span>
          {LEVELS.map((lvl) => <span key={lvl} className="inline-block h-3 w-3 rounded-[3px]" style={{ background: levelColor(lvl) }} />)}
          <span>More</span>
        </div>
      </div>
    </Panel>
  );
}
