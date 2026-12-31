"use client";
import { useEffect, useState } from "react";

const PRESETS = [
  { label: "25m", seconds: 25 * 60 },
  { label: "30m", seconds: 30 * 60 },
  { label: "50m", seconds: 50 * 60 },
];

export default function FocusTimer() {
  const [open, setOpen] = useState(false);
  const [duration, setDuration] = useState(25 * 60);
  const [remaining, setRemaining] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  const mins = String(Math.floor(remaining / 60)).padStart(2, "0");
  const secs = String(remaining % 60).padStart(2, "0");
  const progress = duration > 0 ? remaining / duration : 0;
  const r = 68;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - progress);

  const selectPreset = (sec: number) => {
    setRunning(false);
    setDuration(sec);
    setRemaining(sec);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Open focus timer"
        className="fixed bottom-5 left-5 z-50 flex h-10 items-center gap-2 rounded-full border border-stone-200 bg-white px-4 text-xs font-medium tracking-wide text-stone-700 shadow-sm transition-colors hover:border-stone-400"
      >
        <span className={`h-2 w-2 rounded-full ${running ? "bg-emerald-500 animate-pulse" : "bg-stone-400"}`} />
        {running ? `${mins}:${secs}` : "Focus"}
      </button>

      {open && (
        <div className="animate-plot-in fixed bottom-18 left-5 z-50 w-72 rounded-2xl border border-stone-200 bg-white p-5 shadow-lg">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-stone-500">
              Focus Timer
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-xs text-stone-400 hover:text-stone-700"
            >
              Close
            </button>
          </div>

          <div className="relative mx-auto my-2 flex h-40 w-40 items-center justify-center">
            <svg className="h-full w-full -rotate-90" viewBox="0 0 160 160">
              <circle cx="80" cy="80" r={r} fill="none" stroke="currentColor" strokeWidth="4" className="text-stone-100" />
              <circle
                cx="80"
                cy="80"
                r={r}
                fill="none"
                stroke="currentColor"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={c}
                strokeDashoffset={offset}
                className="text-stone-900 transition-all duration-1000 ease-linear"
              />
            </svg>
            <span className="absolute text-3xl font-medium tabular-nums tracking-tight text-stone-900">
              {mins}:{secs}
            </span>
          </div>

          <div className="mb-4 flex justify-center gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => selectPreset(p.seconds)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  duration === p.seconds
                    ? "bg-stone-900 text-white"
                    : "border border-stone-200 text-stone-600 hover:border-stone-400"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                if (remaining === 0) setRemaining(duration);
                setRunning((v) => !v);
              }}
              className="flex-1 rounded-xl bg-stone-900 py-2 text-xs font-medium text-white hover:opacity-90"
            >
              {running ? "Pause" : remaining === 0 ? "Restart" : "Start"}
            </button>
            <button
              type="button"
              onClick={() => {
                setRunning(false);
                setRemaining(duration);
              }}
              className="rounded-xl border border-stone-200 px-3 py-2 text-xs font-medium text-stone-600 hover:border-stone-400"
            >
              Reset
            </button>
          </div>
        </div>
      )}
    </>
  );
}
