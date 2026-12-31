"use client";
import { useEffect, useState } from "react";

export default function KpiStrip() {
  const [dateLabel, setDateLabel] = useState("");
  const [dayProgress, setDayProgress] = useState(0);

  useEffect(() => {
    const update = () => {
      const now = new Date();
      setDateLabel(
        now.toLocaleDateString("en-US", {
          weekday: "short",
          month: "short",
          day: "numeric",
        })
      );
      const mins = now.getHours() * 60 + now.getMinutes();
      setDayProgress(Math.round((mins / 1440) * 100));
    };
    update();
    const id = setInterval(update, 60000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="animate-plot-in mx-auto pt-20 pb-2 grid max-w-3xl grid-cols-3 gap-3 px-4">
      <div className="rounded-2xl border border-stone-200 bg-white px-4 py-3 shadow-sm">
        <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-stone-400">
          Today
        </p>
        <p className="mt-1 text-sm font-medium text-stone-900">{dateLabel || "-"}</p>
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white px-4 py-3 shadow-sm">
        <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-stone-400">
          Day Elapsed
        </p>
        <div className="mt-1 flex items-center gap-2">
          <span className="text-sm font-medium tabular-nums text-stone-900">
            {dayProgress}%
          </span>
          <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-stone-200/80">
            <div
              className="plot-progress-fill absolute inset-y-0 left-0 rounded-full bg-stone-900 transition-all duration-500"
              style={{ width: `${dayProgress}%` }}
            />
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white px-4 py-3 shadow-sm">
        <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-stone-400">
          Focus Target
        </p>
        <p className="mt-1 text-sm font-medium text-stone-900">25m / block</p>
      </div>
    </div>
  );
}
