"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "../../icons";

const PLANTS = [
  { value: "bonsai", label: "Bonsai" }, { value: "fern", label: "Fern" },
  { value: "monstera", label: "Monstera" }, { value: "cactus", label: "Cactus" },
];

export function QuickAddHabit({ onAdd }: { onAdd: (title: string, plantType: string) => void }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [plant, setPlant] = useState("bonsai");
  const [shake, setShake] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const shakeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => { if (open) inputRef.current?.focus(); }, [open]);
  useEffect(() => () => { if (shakeTimer.current) clearTimeout(shakeTimer.current); }, []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setShake(true);
      if (shakeTimer.current) clearTimeout(shakeTimer.current);
      shakeTimer.current = setTimeout(() => setShake(false), 360);
      return;
    }
    onAdd(title.trim(), plant);
    setTitle(""); setOpen(false);
  };

  return (
    <div data-open={open} className={`gooey-add flex h-[48px] shrink-0 items-center gap-1.5 overflow-hidden border border-line bg-surface p-1.5 shadow-[var(--shadow-card)] ${open ? "w-full sm:w-[478px]" : "w-[48px]"}`}>
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label={open ? "Close add habit form" : "Add a habit"}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-on-accent transition-transform duration-300 ease-[cubic-bezier(.22,1.2,.36,1)]"
        style={{ transform: open ? "rotate(45deg)" : "rotate(0deg)" }}>
        <Icon name="plus" className="h-4 w-4" strokeWidth={2} />
      </button>
      <form onSubmit={submit} className={`gooey-body flex min-w-[400px] flex-1 items-center gap-1.5 ${shake ? "shake" : ""}`}>
        <label htmlFor="new-habit-title" className="sr-only">Habit title</label>
        <input id="new-habit-title" ref={inputRef} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Plant a new habit…" maxLength={60}
          tabIndex={open ? 0 : -1} className="field min-w-0 flex-1" style={{ paddingTop: 7, paddingBottom: 7 }} />
        <label htmlFor="new-habit-plant" className="sr-only">Plant type</label>
        <select id="new-habit-plant" value={plant} onChange={(e) => setPlant(e.target.value)} tabIndex={open ? 0 : -1}
          className="field w-[92px] shrink-0" style={{ paddingTop: 7, paddingBottom: 7 }}>
          {PLANTS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
        </select>
        <button type="submit" tabIndex={open ? 0 : -1} className="btn btn-primary btn-sm shrink-0">Plant</button>
      </form>
    </div>
  );
}
