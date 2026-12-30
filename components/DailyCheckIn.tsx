"use client";

import React from "react";

export type MoodOption = "calm" | "focused" | "steady" | "low" | "drained";

interface DailyCheckInProps {
  waterGlasses: number;
  mood: MoodOption | null;
  reflectionNote: string;
  weeklyRate: number;
  longestStreak: number;
  bestHabitTitle: string;
  saving: boolean;
  onUpdateWater: (next: number) => void;
  onUpdateMood: (next: MoodOption) => void;
  onChangeReflection: (value: string) => void;
  onSaveReflection: () => void;
}

const MOOD_OPTIONS: { value: MoodOption; label: string; dot: string }[] = [
  { value: "calm", label: "Calm", dot: "bg-[#6f9468]" },
  { value: "focused", label: "Focused", dot: "bg-[#3f5f3b]" },
  { value: "steady", label: "Steady", dot: "bg-[#9e9b8f]" },
  { value: "low", label: "Low", dot: "bg-[#c89d7c]" },
  { value: "drained", label: "Drained", dot: "bg-[#9a635b]" },
];

export default function DailyCheckIn({
  waterGlasses,
  mood,
  reflectionNote,
  weeklyRate,
  longestStreak,
  bestHabitTitle,
  saving,
  onUpdateWater,
  onUpdateMood,
  onChangeReflection,
  onSaveReflection,
}: DailyCheckInProps) {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* Water + Mood Card */}
      <section className="rounded-2xl border border-stone-200 bg-white p-5">
        <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-stone-500">
          Daily Check-In
        </p>

        <div className="mt-4">
          <div className="flex items-baseline justify-between">
            <span className="text-sm font-medium text-stone-900">Water</span>
            <span className="text-xs text-stone-500">{waterGlasses} / 8 glasses</span>
          </div>
          <div className="mt-2.5 grid grid-cols-8 gap-2">
            {Array.from({ length: 8 }, (_, idx) => {
              const filled = idx < waterGlasses;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onUpdateWater(filled && idx === waterGlasses - 1 ? idx : idx + 1)}
                  aria-label={`Set water intake to ${idx + 1} glasses`}
                  className={`h-9 rounded-md border transition-colors ${
                    filled
                      ? "border-[#4b6f6a] bg-[#5e8a84]"
                      : "border-stone-200 bg-stone-50 hover:border-stone-300"
                  }`}
                />
              );
            })}
          </div>
        </div>

        <div className="mt-6">
          <span className="text-sm font-medium text-stone-900">Mood</span>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {MOOD_OPTIONS.map((opt) => {
              const active = mood === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onUpdateMood(opt.value)}
                  className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition-colors ${
                    active
                      ? "border-stone-900 bg-stone-900 text-[#faf9f6]"
                      : "border-stone-200 bg-[#faf9f6] text-stone-700 hover:border-stone-400"
                  }`}
                >
                  <span className={`h-2 w-2 rounded-full ${opt.dot}`} />
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Weekly Review Card */}
      <section className="rounded-2xl border border-stone-200 bg-white p-5">
        <div className="flex items-baseline justify-between">
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-stone-500">
            Weekly Review
          </p>
          <span className="text-[11px] text-stone-400">
            {saving ? "Saving..." : "Synced"}
          </span>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-3 border-b border-stone-100 pb-4">
          <div>
            <p className="text-xl font-medium text-stone-900">{weeklyRate}%</p>
            <p className="text-[11px] text-stone-500">7-day rate</p>
          </div>
          <div>
            <p className="text-xl font-medium text-stone-900">{longestStreak}d</p>
            <p className="text-[11px] text-stone-500">Best streak</p>
          </div>
          <div>
            <p className="truncate text-sm font-medium text-stone-900 mt-1.5">
              {bestHabitTitle || "—"}
            </p>
            <p className="text-[11px] text-stone-500">Top habit</p>
          </div>
        </div>

        <div className="mt-4">
          <label
            htmlFor="reflection-note"
            className="block text-xs font-medium text-stone-700"
          >
            Reflection note
          </label>
          <div className="mt-1.5 flex gap-2">
            <input
              id="reflection-note"
              type="text"
              value={reflectionNote}
              onChange={(e) => onChangeReflection(e.target.value)}
              placeholder="One line on how this week felt..."
              className="flex-1 rounded-lg border border-stone-200 bg-[#faf9f6] px-3 py-2 text-xs text-stone-900 placeholder:text-stone-400 focus:border-stone-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={onSaveReflection}
              className="rounded-lg border border-stone-900 bg-stone-900 px-3.5 py-2 text-xs font-medium text-[#faf9f6] hover:bg-stone-800"
            >
              Save
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}