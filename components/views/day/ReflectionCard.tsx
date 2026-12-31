"use client";

import { useEffect, useRef, useState } from "react";
import type { DailyTracker, ReflectionKey, WorkspaceData } from "@/lib/types";
import { emptyDaily } from "@/lib/defaults";
import { formatLongDate } from "@/lib/dates";
import { Icon } from "../../icons";
import { Panel, SwapText } from "../../ui";

const PROMPTS: Array<{ key: ReflectionKey; label: string; hint: string; placeholder: string }> = [
  { key: "wentWell", label: "Went well", hint: "Name it so you can repeat it", placeholder: "What felt steady, kind or quietly good today?" },
  { key: "couldBeBetter", label: "Could be better", hint: "Without the self-criticism", placeholder: "What would you soften or rearrange next time?" },
  { key: "learned", label: "Learned today", hint: "One sentence is enough", placeholder: "What did today teach you about your pace?" },
];

export function ReflectionCard({
  workspace, selectedDate, todayStr, onUpdateDaily,
}: {
  workspace: WorkspaceData; selectedDate: string; todayStr: string;
  onUpdateDaily: (date: string, patch: Partial<DailyTracker>) => void;
}) {
  const tracker = workspace.daily[selectedDate] ?? emptyDaily();
  const [dirty, setDirty] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  useEffect(() => { setDirty(false); }, [selectedDate]);

  const update = (key: ReflectionKey, value: string) => {
    onUpdateDaily(selectedDate, { reflection: { ...tracker.reflection, [key]: value } });
    setDirty(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setDirty(false), 650);
  };

  return (
    <Panel className="p-5 sm:p-6 lg:col-span-12">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="eyebrow mb-1.5">Daily reflection · {selectedDate === todayStr ? "Today" : formatLongDate(selectedDate)}</p>
          <h2 className="quote-hang font-serif text-[1.35rem] leading-snug tracking-[-0.02em] text-ink sm:text-[1.55rem]">
            “A day noticed is a day better lived.”
          </h2>
        </div>
        <span className="chip w-fit shrink-0" aria-live="polite">
          <span key={dirty ? "saving" : "saved"} className="text-swap inline-flex items-center gap-1.5">
            <Icon name={dirty ? "rotate" : "check"} className={`h-3.5 w-3.5 ${dirty ? "spin-slow" : "text-accent"}`} />
            <SwapText>{dirty ? "Saving…" : "Saved"}</SwapText>
          </span>
        </span>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
        {PROMPTS.map((prompt, i) => (
          <label key={prompt.key} className="block">
            <span className="mb-2 flex items-baseline justify-between gap-2">
              <span className="flex items-center gap-2 text-[12.5px] font-semibold text-ink">
                <span className="nums text-[10.5px] font-semibold text-accent">{String(i + 1).padStart(2, "0")}</span>
                {prompt.label}
              </span>
              <span className="hidden text-[10.5px] font-medium text-muted xl:inline">{prompt.hint}</span>
            </span>
            <textarea value={tracker.reflection[prompt.key]} onChange={(e) => update(prompt.key, e.target.value)} placeholder={prompt.placeholder}
              className="field min-h-[98px] w-full leading-relaxed" maxLength={420} />
          </label>
        ))}
      </div>
    </Panel>
  );
}
