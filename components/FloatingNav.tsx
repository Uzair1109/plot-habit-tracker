"use client";

import React from "react";

export type PlotTab = "today" | "garden" | "planner" | "insights";

interface FloatingNavProps {
  activeTab: PlotTab;
  onChangeTab: (tab: PlotTab) => void;
  completedTodayCount: number;
  totalHabits: number;
  availablePasses: number;
  onSignOut: () => void;
}

const TABS: { id: PlotTab; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "garden", label: "Garden" },
  { id: "planner", label: "Planner" },
  { id: "insights", label: "Insights" },
];

export default function FloatingNav({
  activeTab,
  onChangeTab,
  completedTodayCount,
  totalHabits,
  availablePasses,
  onSignOut,
}: FloatingNavProps) {
  return (
    <header className="sticky top-4 z-40 mx-auto w-full max-w-5xl px-4">
      <div className="flex items-center justify-between gap-3 rounded-full border border-stone-200/90 bg-[#faf9f6]/88 px-3 py-2 shadow-[0_6px_24px_rgba(28,25,23,0.06)] backdrop-blur-md">
        <button
          type="button"
          onClick={() => onChangeTab("today")}
          className="pl-2 text-sm font-semibold tracking-tight text-stone-900"
        >
          plot.
        </button>

        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-1 rounded-full bg-stone-200/55 p-1"
        >
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeTab(tab.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-200 ${
                  active
                    ? "bg-stone-900 text-[#faf9f6] shadow-sm"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        <div className="hidden sm:flex items-center gap-3 pr-1 text-[11px] text-stone-500">
          <span>
            <strong className="font-medium text-stone-900">
              {completedTodayCount}
            </strong>
            /{totalHabits}
          </span>
          <span className="h-3 w-px bg-stone-200" />
          <span>
            <strong className="font-medium text-stone-900">
              {availablePasses}
            </strong>{" "}
            {availablePasses === 1 ? "pass" : "passes"}
          </span>
          <button
            type="button"
            onClick={onSignOut}
            className="ml-1 rounded-full border border-stone-200 bg-white px-2.5 py-1 text-[11px] text-stone-600 transition-colors hover:border-stone-400 hover:text-stone-900"
          >
            Sign out
          </button>
        </div>
      </div>
    </header>
  );
}