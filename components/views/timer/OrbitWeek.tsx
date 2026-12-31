"use client";

import { useMemo } from "react";
import type { WorkspaceData } from "@/lib/types";
import { getWeekDays } from "@/lib/dates";
import { CardHead, Panel } from "../../ui";
import { BLOCK_COLOR, durationLabel } from "./colors";

function miniArc(cx: number, cy: number, r: number, startMin: number, endMin: number): string {
  const sweep = Math.min(360, Math.max(3, ((endMin - startMin) / 1440) * 360));
  const a0 = (startMin / 1440) * 360 - 90, a1 = a0 + sweep;
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const x0 = cx + r * Math.cos(rad(a0)), y0 = cy + r * Math.sin(rad(a0));
  const x1 = cx + r * Math.cos(rad(a1)), y1 = cy + r * Math.sin(rad(a1));
  return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 ${sweep > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

export function OrbitWeek({ workspace, todayStr }: { workspace: WorkspaceData; todayStr: string }) {
  const week = useMemo(() => getWeekDays(todayStr), [todayStr]);

  return (
    <Panel className="p-5 sm:p-6">
      <CardHead eyebrow="This week · planned vs actual" title="Seven days in orbit"
        action={<span className="chip"><span className="h-2 w-2 rounded-full bg-accent" />solid actual <span className="ml-1.5 h-2 w-2 rounded-full bg-accent opacity-30" />pale planned</span>} />
      <p className="mt-1.5 text-[12px] font-medium text-muted">Each day pairs a 24-hour orbit ring with two vertical clocks — planned on the left, actual on the right.</p>

      <div className="no-bar mt-4 overflow-x-auto pb-1">
        <div className="grid min-w-[780px] grid-cols-7 gap-2.5">
          {week.map((day) => {
            const planned = workspace.blocks.filter((b) => b.date === day.date && b.kind === "planned").sort((a, b) => a.start - b.start);
            const actual = workspace.blocks.filter((b) => b.date === day.date && b.kind === "actual").sort((a, b) => a.start - b.start);
            const plannedMins = planned.reduce((s, b) => s + (b.end - b.start), 0);
            const actualMins = actual.reduce((s, b) => s + (b.end - b.start), 0);
            const isToday = day.date === todayStr, future = day.date > todayStr;
            return (
              <div key={day.date} className={`flex flex-col rounded-2xl border p-3 transition-colors duration-200 ${isToday ? "border-accent bg-accent-soft/40" : "border-line bg-recessed/25"}`}>
                <div className="flex items-baseline justify-between">
                  <span className={`text-[10.5px] font-semibold uppercase tracking-[0.07em] ${isToday ? "text-ink" : "text-muted"}`}>{day.weekdayShort}</span>
                  <span className={`nums text-[14px] font-bold ${isToday ? "text-ink" : "text-muted"}`}>{day.dayNum}</span>
                </div>

                <div className="mt-2 flex justify-center">
                  <svg viewBox="0 0 76 76" className="h-[76px] w-[76px]" role="img" aria-label={`${day.weekdayLong}: ${durationLabel(plannedMins)} planned, ${durationLabel(actualMins)} actual`}>
                    <circle cx={38} cy={38} r={28} fill="none" stroke="var(--recessed)" strokeWidth={7} />
                    <circle cx={38} cy={38} r={19} fill="none" stroke="var(--recessed)" strokeWidth={5} opacity={future ? 0.5 : 1} />
                    {planned.map((b) => (
                      <path key={b.id} d={miniArc(38, 38, 28, b.start, b.end)} fill="none" stroke={BLOCK_COLOR[b.category]} strokeOpacity={0.32} strokeWidth={7} strokeLinecap="round" />
                    ))}
                    {actual.map((b) => (
                      <path key={b.id} d={miniArc(38, 38, 19, b.start, b.end)} fill="none" stroke={BLOCK_COLOR[b.category]} strokeWidth={5} strokeLinecap="round" />
                    ))}
                  </svg>
                </div>

                <div className="mt-1 flex items-center justify-between text-[10px] font-semibold text-muted">
                  <span>Plan <span className="nums text-ink">{durationLabel(plannedMins)}</span></span>
                  <span>Actual <span className="nums text-ink">{future ? "—" : durationLabel(actualMins)}</span></span>
                </div>

                <div className="mt-2.5 flex items-stretch justify-center gap-2">
                  <div className="flex flex-col items-center gap-1">
                    <span className="text-[9px] font-bold uppercase tracking-[0.08em] text-muted">Plan</span>
                    <div className="relative h-[168px] w-[15px] overflow-hidden rounded-full border border-line bg-surface/60">
                      {planned.map((b) => (
                        <span key={b.id} title={`${b.title} (planned)`} className="absolute left-[2px] right-[2px] rounded-full"
                          style={{ top: `${(b.start / 1440) * 100}%`, height: `${Math.max(2, ((b.end - b.start) / 1440) * 100)}%`, background: BLOCK_COLOR[b.category], opacity: 0.4 }} />
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-col items-center gap-1">
                    <span className="text-[9px] font-bold uppercase tracking-[0.08em] text-muted">Actual</span>
                    <div className="relative h-[168px] w-[15px] overflow-hidden rounded-full border border-line bg-surface/60">
                      {actual.map((b) => (
                        <span key={b.id} title={`${b.title} (actual)`} className="absolute left-[2px] right-[2px] rounded-full"
                          style={{ top: `${(b.start / 1440) * 100}%`, height: `${Math.max(2, ((b.end - b.start) / 1440) * 100)}%`, background: BLOCK_COLOR[b.category] }} />
                      ))}
                      {future ? <span className="absolute inset-x-0 top-0 h-full" style={{ background: "repeating-linear-gradient(to bottom, transparent 0 10px, color-mix(in srgb, var(--line) 50%, transparent) 10px 11px)" }} /> : null}
                    </div>
                  </div>
                </div>
                <div className="mt-1.5 flex justify-between text-[9px] font-medium text-muted"><span>12a</span><span>12p</span><span>12a</span></div>
              </div>
            );
          })}
        </div>
      </div>
    </Panel>
  );
}
