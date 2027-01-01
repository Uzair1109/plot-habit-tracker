"use client";

import { useEffect, useMemo, useState } from "react";
import type { WorkspaceData } from "@/lib/types";
import { minutesLabel } from "@/lib/dates";
import { Icon } from "../../icons";
import { CardHead, FilterPills, Panel } from "../../ui";
import { BLOCK_COLOR, BLOCK_LABEL, durationLabel } from "./colors";

type OrbitMode = "unified" | "layers";
const CX = 160, CY = 160, R_PLAN = 116, R_ACT = 116, R_ACT_LAYERS = 92, R_NOW = 134;

function polar(r: number, angleDeg: number): [number, number] {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return [CX + r * Math.cos(rad), CY + r * Math.sin(rad)];
}
function arcPath(r: number, startMin: number, endMin: number): string {
  const sweep = Math.min(360, Math.max(0.2, ((endMin - startMin) / 1440) * 360));
  if (sweep >= 359.8) {
    const [sx, sy] = polar(r, 0);
    const [ex, ey] = polar(r, 180);
    return `M ${sx} ${sy} A ${r} ${r} 0 1 1 ${ex} ${ey} A ${r} ${r} 0 1 1 ${sx} ${sy}`;
  }
  const a0 = (startMin / 1440) * 360, a1 = a0 + sweep;
  const [x0, y0] = polar(r, a0), [x1, y1] = polar(r, a1);
  return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 ${sweep > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}
function countdownText(mins: number): string {
  if (mins <= 0) return "Now";
  const h = Math.floor(mins / 60), m = Math.ceil(mins % 60);
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  return h > 0 ? `${h}h` : `${m}m`;
}

export function OrbitClock({ workspace, todayStr }: { workspace: WorkspaceData; todayStr: string }) {
  const [view, setView] = useState<OrbitMode>("unified");
  const [nowMin, setNowMin] = useState<number>(() => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); });

  useEffect(() => {
    const update = () => { const d = new Date(); setNowMin(d.getHours() * 60 + d.getMinutes()); };
    const id = setInterval(update, 30000);
    return () => clearInterval(id);
  }, []);

  const planned = useMemo(() => workspace.blocks.filter((b) => b.date === todayStr && b.kind === "planned").sort((a, b) => a.start - b.start), [workspace.blocks, todayStr]);
  const actual = useMemo(() => workspace.blocks.filter((b) => b.date === todayStr && b.kind === "actual"), [workspace.blocks, todayStr]);
  const plannedMins = planned.reduce((s, b) => s + (b.end - b.start), 0);
  const actualMins = actual.reduce((s, b) => s + (b.end - b.start), 0);

  const live = useMemo(() => {
    const current = planned.find((b) => b.start <= nowMin && nowMin < b.end);
    if (current) return { label: "In session", title: current.title, mins: current.end - nowMin };
    const next = planned.find((b) => b.start > nowMin);
    if (next) return { label: "Next up", title: next.title, mins: next.start - nowMin };
    if (planned.length === 0 && actual.length === 0) return { label: "Today", title: "Nothing on the orbit yet", mins: 0 };
    return { label: "Day complete", title: "Tomorrow is a new page", mins: 0 };
  }, [actual.length, nowMin, planned]);

  return (
    <Panel className="p-5 sm:p-6">
      <CardHead eyebrow="24-hour orbit · planned over actual" title="The shape of today"
        action={<FilterPills options={[{ value: "unified", label: "Unified" }, { value: "layers", label: "Layers" }]} value={view} onChange={setView} />} />

      <div className="mt-4 grid grid-cols-1 items-center gap-5 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)] lg:gap-8">
        <div className="relative mx-auto aspect-square w-full max-w-[340px]">
          {/* Padded viewBox (still square, centre stays at 160,160) so 12a/12p/6a/6p labels never clip. */}
          <svg viewBox="-14 -14 348 348" className="h-full w-full" role="img" aria-label={`Today's 24-hour orbit: ${planned.length} planned blocks and ${actual.length} actual blocks`}>
            <circle cx={CX} cy={CY} r={R_PLAN} fill="none" stroke="var(--recessed)" strokeWidth={view === "layers" ? 13 : 16} />
            {view === "layers" ? <circle cx={CX} cy={CY} r={R_ACT_LAYERS} fill="none" stroke="var(--recessed)" strokeWidth={11} /> : null}
            {[0, 6, 12, 18].map((hour) => {
              const [x1, y1] = polar(R_NOW + 5, (hour / 24) * 360);
              const [x2, y2] = polar(R_NOW + 11, (hour / 24) * 360);
              const [tx, ty] = polar(R_NOW + 19, (hour / 24) * 360);
              const [tx2, ty2] = polar(R_NOW + 23, (hour / 24) * 360);
              void tx; void ty;
              return (
                <g key={hour}>
                  <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--line-strong)" strokeWidth={1.4} strokeLinecap="round" />
                  <text x={tx2} y={ty2 + 3} textAnchor="middle" fontSize={9.5} fontWeight={700} fill="var(--muted)" className="nums">{hour === 0 ? "12a" : hour === 12 ? "12p" : hour === 6 ? "6a" : "6p"}</text>
                </g>
              );
            })}

            {view === "unified" ? (
              <>
                {planned.map((b) => (
                  <path key={`p-${b.id}`} d={arcPath(R_PLAN, b.start, b.end)} fill="none" stroke={BLOCK_COLOR[b.category]} strokeOpacity={0.28} strokeWidth={16} strokeLinecap="round" />
                ))}
                {actual.map((b) => (
                  <path key={`a-${b.id}`} d={arcPath(R_ACT, b.start, b.end)} fill="none" stroke={BLOCK_COLOR[b.category]} strokeWidth={16} strokeLinecap="round" />
                ))}
              </>
            ) : (
              <>
                {planned.map((b) => (
                  <path key={`p-${b.id}`} d={arcPath(R_PLAN, b.start, b.end)} fill="none" stroke={BLOCK_COLOR[b.category]} strokeOpacity={0.85} strokeWidth={12} strokeLinecap="round" />
                ))}
                {actual.map((b) => (
                  <path key={`a-${b.id}`} d={arcPath(R_ACT_LAYERS, b.start, b.end)} fill="none" stroke={BLOCK_COLOR[b.category]} strokeWidth={10} strokeLinecap="round" />
                ))}
              </>
            )}

            {(() => {
              const [nx, ny] = polar(view === "layers" ? R_NOW + 2 : R_NOW, (nowMin / 1440) * 360);
              return (
                <g>
                  <circle cx={nx} cy={ny} r={6.5} fill="var(--surface)" stroke="var(--accent)" strokeWidth={2.4} />
                  <circle cx={nx} cy={ny} r={2.2} fill="var(--accent)" />
                </g>
              );
            })()}
          </svg>

          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-12 text-center">
            <p className="eyebrow !text-[9.5px]">{live.label}</p>
            <p className="nums mt-1 font-serif text-[2.05rem] leading-none tracking-[-0.04em] text-ink">{countdownText(live.mins)}</p>
            <p className="mt-1.5 line-clamp-2 max-w-[150px] text-[11px] font-semibold leading-snug text-muted">{live.title}</p>
            <p className="mt-2 rounded-full bg-recessed px-2 py-0.5 text-[10px] font-semibold text-muted"><span className="nums">{minutesLabel(nowMin)}</span> now</p>
          </div>
        </div>

        <div className="min-w-0">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-line bg-recessed/45 p-3.5">
              <p className="eyebrow !text-[10px]">Planned</p>
              <p className="nums mt-1 font-serif text-[1.7rem] leading-none tracking-[-0.03em] text-ink">{durationLabel(plannedMins)}</p>
              <p className="mt-1.5 text-[11px] font-medium text-muted">{planned.length} {planned.length === 1 ? "block" : "blocks"} set aside</p>
            </div>
            <div className="rounded-2xl border border-line bg-accent-soft/55 p-3.5">
              <p className="eyebrow !text-[10px]">Actual</p>
              <p className="nums mt-1 font-serif text-[1.7rem] leading-none tracking-[-0.03em] text-ink">{durationLabel(actualMins)}</p>
              <p className="mt-1.5 text-[11px] font-medium text-muted">{actual.length} {actual.length === 1 ? "block" : "blocks"} lived</p>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5">
            {(Object.keys(BLOCK_COLOR) as Array<keyof typeof BLOCK_COLOR>).map((key) => (
              <span key={key} className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-muted">
                <span className="h-2 w-2 rounded-full" style={{ background: BLOCK_COLOR[key] }} />{BLOCK_LABEL[key]}
              </span>
            ))}
          </div>

          {planned.length === 0 ? (
            <p className="mt-4 rounded-2xl border border-dashed border-line px-4 py-6 text-center text-[12.5px] font-medium text-muted">No planned blocks today. Add one from the Day timeline and it will appear on the orbit.</p>
          ) : (
            <ul className="divide-line mt-3">
              {planned.map((block) => {
                const match = actual.find((a) => a.title === block.title) ?? actual.find((a) => a.category === block.category);
                return (
                  <li key={block.id} className="flex items-center gap-3 py-2.5">
                    <span className="h-7 w-1.5 shrink-0 rounded-full" style={{ background: BLOCK_COLOR[block.category] }} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-semibold text-ink">{block.title}</p>
                      <p className="nums mt-0.5 text-[11px] font-medium text-muted">{minutesLabel(block.start)} – {minutesLabel(block.end)} · {BLOCK_LABEL[block.category]}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="nums text-[12px] font-bold text-ink">{durationLabel(block.end - block.start)}</p>
                      <p className="nums mt-0.5 text-[10.5px] font-medium text-muted">{match ? `actual ${durationLabel(match.end - match.start)}` : "not logged"}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <p className="mt-3 flex items-start gap-2 text-[11.5px] font-medium leading-relaxed text-muted">
            <Icon name="info" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {view === "unified" ? "Pale arcs are what you planned; solid arcs are what actually happened. Where they overlap, the day went to plan." : "Outer ring: planned. Inner ring: actual. Compare where the two circles drift apart."}
          </p>
        </div>
      </div>
    </Panel>
  );
}

