"use client";

import React, { useMemo, useState } from "react";

interface YearHeatmapProps {
  completedDatesCount: Record<string, number>;
  totalHabits: number;
}

interface DayCell {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

function toLocalDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function YearHeatmap({
  completedDatesCount,
  totalHabits,
}: YearHeatmapProps) {
  const [hovered, setHovered] = useState<DayCell | null>(null);

  const cells = useMemo<DayCell[]>(() => {
    const out: DayCell[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = 364; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dateStr = toLocalDateStr(d);
      const count = completedDatesCount[dateStr] ?? 0;

      let level: 0 | 1 | 2 | 3 | 4 = 0;
      if (count > 0) {
        const ratio = totalHabits > 0 ? count / totalHabits : 1;
        if (ratio >= 0.99) level = 4;
        else if (ratio >= 0.66) level = 3;
        else if (ratio >= 0.33) level = 2;
        else level = 1;
      }

      out.push({ date: dateStr, count, level });
    }
    return out;
  }, [completedDatesCount, totalHabits]);

  const weeks = useMemo<DayCell[][]>(() => {
    const cols: DayCell[][] = [];
    for (let i = 0; i < cells.length; i += 7) {
      cols.push(cells.slice(i, i + 7));
    }
    return cols;
  }, [cells]);

  const levelClasses: Record<0 | 1 | 2 | 3 | 4, string> = {
    0: "bg-stone-100 border-stone-200/70",
    1: "bg-[#dce6d8] border-[#c8d8c2]",
    2: "bg-[#b0c8a8] border-[#9ab691]",
    3: "bg-[#6f9468] border-[#5b7d55]",
    4: "bg-[#3f5f3b] border-[#334e30]",
  };

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-5">
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-stone-500">
            Year Overview
          </p>
          <h2 className="mt-0.5 text-base font-medium text-stone-900">
            365-day consistency
          </h2>
        </div>
        <div className="min-h-[18px] text-xs text-stone-500">
          {hovered ? (
            <span>
              {hovered.date} · {hovered.count} / {totalHabits} completed
            </span>
          ) : (
            <span>Hover a day for details</span>
          )}
        </div>
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="flex gap-[3px]">
          {weeks.map((week, wi) => (
            <div key={wi} className="flex flex-col gap-[3px]">
              {week.map((day) => (
                <button
                  key={day.date}
                  type="button"
                  onMouseEnter={() => setHovered(day)}
                  onMouseLeave={() => setHovered(null)}
                  aria-label={`${day.date}: ${day.count} of ${totalHabits} habits completed`}
                  className={`h-[11px] w-[11px] rounded-[2px] border transition-transform hover:scale-125 ${levelClasses[day.level]}`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-3 flex items-center justify-end gap-1.5 text-[11px] text-stone-500">
        <span>Less</span>
        {([0, 1, 2, 3, 4] as const).map((lvl) => (
          <span
            key={lvl}
            className={`inline-block h-[10px] w-[10px] rounded-[2px] border ${levelClasses[lvl]}`}
          />
        ))}
        <span>More</span>
      </div>
    </section>
  );
}