import type { BlockCategory } from "@/lib/types";

export const BLOCK_COLOR: Record<BlockCategory, string> = {
  work: "var(--accent)",
  fitness: "var(--water)",
  "self-care": "color-mix(in srgb, var(--progress) 66%, var(--surface))",
  learning: "var(--ink)",
  personal: "color-mix(in srgb, var(--accent) 52%, var(--water))",
};

export const BLOCK_LABEL: Record<BlockCategory, string> = {
  work: "Work", fitness: "Fitness", "self-care": "Self-care", learning: "Learning", personal: "Personal",
};

export function durationLabel(mins: number): string {
  const safe = Math.max(0, Math.round(mins));
  const h = Math.floor(safe / 60), m = safe % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}
