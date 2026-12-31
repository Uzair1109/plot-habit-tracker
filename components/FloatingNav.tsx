"use client";

import { useCallback, useLayoutEffect, useRef, useState } from "react";
import type { PlotTab } from "@/lib/types";
import { Icon, MorphIcon } from "./icons";
import { IconButton } from "./ui";

export type { PlotTab };

const TABS: Array<{ id: PlotTab; label: string }> = [
  { id: "day", label: "Day" }, { id: "habits", label: "Habits" }, { id: "calendar", label: "Calendar" },
  { id: "timer", label: "Timer" }, { id: "goals", label: "Goals" }, { id: "money", label: "Money" },
  { id: "vision", label: "Vision" }, { id: "routines", label: "Routines" },
];

interface FloatingNavProps {
  activeTab: PlotTab;
  onChangeTab: (tab: PlotTab) => void;
  completedTodayCount: number;
  totalHabits: number;
  availablePasses: number;
  dark: boolean;
  onToggleDark: () => void;
  onOpenTheme: () => void;
  onSignOut: () => void;
}

export default function FloatingNav({
  activeTab, onChangeTab, completedTodayCount, totalHabits, availablePasses, dark, onToggleDark, onOpenTheme, onSignOut,
}: FloatingNavProps) {
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const navRef = useRef<HTMLElement>(null);
  const [indicator, setIndicator] = useState({ left: 0, width: 0, ready: false });

  const measure = useCallback(() => {
    const el = tabRefs.current[activeTab];
    if (!el) return;
    setIndicator({ left: el.offsetLeft, width: el.offsetWidth, ready: true });
  }, [activeTab]);

  useLayoutEffect(() => {
    measure();
    const nav = navRef.current;
    const el = tabRefs.current[activeTab];
    if (nav && el && nav.scrollWidth > nav.clientWidth + 2) {
      nav.scrollTo({ left: Math.max(0, el.offsetLeft - (nav.clientWidth - el.offsetWidth) / 2), behavior: "smooth" });
    }
    const onResize = () => measure();
    window.addEventListener("resize", onResize);
    const ro = nav ? new ResizeObserver(measure) : null;
    if (nav && ro) ro.observe(nav);
    return () => { window.removeEventListener("resize", onResize); ro?.disconnect(); };
  }, [activeTab, measure]);

  return (
    <header className="sticky top-3 z-50 px-3 sm:px-5">
      <div className="mx-auto flex max-w-[1320px] flex-wrap items-center gap-x-1.5 gap-y-1.5 rounded-[22px] border border-line px-2 py-1.5 shadow-[var(--shadow-float)] backdrop-blur-xl sm:flex-nowrap sm:gap-2.5 sm:rounded-full"
        style={{ background: "color-mix(in srgb, var(--surface) 88%, transparent)" }}>
        <button type="button" onClick={() => onChangeTab("day")} aria-label="Plot — go to Day"
          className="order-1 flex shrink-0 items-center gap-0.5 rounded-full py-1 pl-2.5 pr-1.5 font-serif text-[1.22rem] font-semibold tracking-[-0.045em] text-ink">
          plot<span className="text-accent">.</span>
        </button>

        <nav ref={navRef} aria-label="Primary navigation"
          className="no-bar relative order-3 flex w-full min-w-0 basis-full items-center justify-start overflow-x-auto rounded-full bg-recessed p-1 sm:order-2 sm:w-auto sm:flex-1 sm:basis-auto sm:justify-center">
          <span aria-hidden="true"
            className="pointer-events-none absolute bottom-1 left-0 top-1 z-0 rounded-full bg-accent shadow-[0_8px_18px_-10px_color-mix(in_srgb,var(--accent)_70%,transparent)] transition-[transform,width,opacity] duration-300 ease-[cubic-bezier(.22,1,.36,1)]"
            style={{ width: indicator.width, transform: `translate3d(${indicator.left}px,0,0)`, opacity: indicator.ready ? 1 : 0 }} />
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button key={tab.id} type="button" ref={(el) => { tabRefs.current[tab.id] = el; }}
                onClick={() => onChangeTab(tab.id)} aria-current={active ? "page" : undefined}
                className={`relative z-10 shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-[12px] font-semibold leading-none tracking-[-0.005em] transition-colors duration-200 sm:px-3.5 ${active ? "text-on-accent" : "text-muted hover:text-ink"}`}>
                {tab.label}
              </button>
            );
          })}
        </nav>

        <div className="order-2 ml-auto flex shrink-0 items-center gap-0.5 sm:order-3 sm:ml-0">
          <div className="mr-1 hidden items-center gap-2.5 pr-2 text-[11.5px] font-semibold text-muted xl:flex" aria-label={`${completedTodayCount} of ${totalHabits} habits complete, ${availablePasses} rest passes available`}>
            <span><strong className="nums font-bold text-ink">{completedTodayCount}</strong>/{totalHabits}</span>
            <span className="h-3 w-px bg-line" />
            <span><strong className="nums font-bold text-ink">{availablePasses}</strong> {availablePasses === 1 ? "pass" : "passes"}</span>
          </div>
          <IconButton label="Open Theme Studio" onClick={onOpenTheme} variant="ghost" className="h-8 w-8"><Icon name="palette" className="h-[17px] w-[17px]" /></IconButton>
          <IconButton label={dark ? "Switch to light mode" : "Switch to dark mode"} onClick={onToggleDark} variant="ghost" className="h-8 w-8">
            <MorphIcon on={dark} a="sun" b="moon" />
          </IconButton>
          <IconButton label="Sign out" onClick={onSignOut} variant="ghost" className="h-8 w-8"><Icon name="logout" className="h-[17px] w-[17px]" /></IconButton>
        </div>
      </div>
    </header>
  );
}
