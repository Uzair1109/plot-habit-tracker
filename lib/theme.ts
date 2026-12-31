"use client";

import { useCallback, useEffect, useState } from "react";

export type PaletteId = "linen" | "moss" | "clay" | "mist" | "matcha";
export type CustomThemeKey = "canvas" | "surface" | "accent" | "progress" | "water" | "pond";

export interface ThemeState {
  palette: PaletteId;
  dark: boolean;
  custom: Partial<Record<CustomThemeKey, string>>;
}
export interface PalettePreset {
  id: PaletteId; label: string; note: string; dark: boolean; swatches: [string, string, string, string];
}

export const THEME_STORAGE_KEY = "plot-theme-v2";
export const PALETTES: PalettePreset[] = [
  { id: "linen", label: "Warm Linen & Sage", note: "Oatmeal paper, botanical ink", dark: false, swatches: ["#EAE7DF", "#F4F1EA", "#4F6354", "#DDE3DD"] },
  { id: "moss", label: "Deep Moss & Espresso", note: "Low light, warm parchment", dark: true, swatches: ["#181A17", "#20231F", "#8CA391", "#323630"] },
  { id: "clay", label: "Clay & Sand", note: "Terracotta on soft sand", dark: false, swatches: ["#EBE4DC", "#F5F0EA", "#B07D62", "#E4D6CA"] },
  { id: "mist", label: "Mist & Slate", note: "Cool paper, quiet steel", dark: false, swatches: ["#E4E9EC", "#F1F4F5", "#526775", "#D6DEE2"] },
  { id: "matcha", label: "Matcha Paper", note: "Tea-leaf green, rice paper", dark: false, swatches: ["#E5EAE3", "#F2F4F0", "#5B7356", "#D8E0D5"] },
];

export const CUSTOM_FIELDS: Array<{ key: CustomThemeKey; label: string; hint: string; cssVar: string; lightDefault: string; darkDefault: string }> = [
  { key: "canvas", label: "Background", hint: "The room around every panel", cssVar: "--canvas", lightDefault: "#EAE7DF", darkDefault: "#181A17" },
  { key: "surface", label: "Cards", hint: "Paper panels and sheets", cssVar: "--surface", lightDefault: "#F4F1EA", darkDefault: "#20231F" },
  { key: "accent", label: "Buttons", hint: "Primary actions and focus", cssVar: "--accent", lightDefault: "#4F6354", darkDefault: "#8CA391" },
  { key: "progress", label: "Progress bars", hint: "Rings, bars and charts", cssVar: "--progress", lightDefault: "#4F6354", darkDefault: "#8CA391" },
  { key: "water", label: "Water glasses", hint: "Daily hydration counter", cssVar: "--water", lightDefault: "#5F7F7A", darkDefault: "#82A6A0" },
  { key: "pond", label: "Pond water", hint: "The koi pond canvas", cssVar: "--pond-water", lightDefault: "#47625C", darkDefault: "#2B423D" },
];

const PONDS: Record<PaletteId, { light: string; dark: string }> = {
  linen: { light: "#47625C", dark: "#2B423D" }, moss: { light: "#47625C", dark: "#2B423D" },
  clay: { light: "#58635A", dark: "#303B35" }, mist: { light: "#4B5F69", dark: "#29383F" },
  matcha: { light: "#4E634D", dark: "#2C3D2D" },
};

function luminance(hex: string): number {
  const clean = hex.replace("#", "");
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  const n = parseInt(full.slice(0, 6), 16);
  if (Number.isNaN(n)) return 0;
  return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
}

export function applyTheme(state: ThemeState): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.dataset.palette = state.palette;
  root.classList.toggle("dark", state.dark || state.palette === "moss");
  CUSTOM_FIELDS.forEach((field) => {
    const value = state.custom[field.key];
    if (value) root.style.setProperty(field.cssVar, value);
    else root.style.removeProperty(field.cssVar);
  });
  if (state.palette === "moss") root.style.removeProperty("--pond-water");
  if (state.custom.accent) {
    root.style.setProperty("--accent-soft", `color-mix(in srgb, ${state.custom.accent} 16%, var(--surface))`);
    root.style.setProperty("--on-accent", luminance(state.custom.accent) > 0.62 ? "#20231F" : "#F4F1EA");
  } else {
    root.style.removeProperty("--accent-soft");
    root.style.removeProperty("--on-accent");
  }
}

export function readStoredTheme(): ThemeState {
  if (typeof window === "undefined") return { palette: "linen", dark: false, custom: {} };
  try {
    const raw = JSON.parse(localStorage.getItem(THEME_STORAGE_KEY) || "null") as Partial<ThemeState> | null;
    const palette = PALETTES.some((p) => p.id === raw?.palette) ? (raw?.palette as PaletteId) : "linen";
    const dark = Boolean(raw?.dark) || palette === "moss";
    return { palette, dark, custom: raw?.custom && typeof raw.custom === "object" ? raw.custom : {} };
  } catch {
    return { palette: "linen", dark: false, custom: {} };
  }
}

export function useTheme() {
  const [theme, setTheme] = useState<ThemeState>({ palette: "linen", dark: false, custom: {} });

  useEffect(() => {
    const stored = readStoredTheme();
    setTheme(stored);
    applyTheme(stored);
  }, []);

  const commit = useCallback((next: ThemeState) => {
    setTheme(next);
    applyTheme(next);
    try { localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(next)); } catch { /* storage unavailable */ }
  }, []);

  const selectPalette = useCallback((id: PaletteId) => {
    const preset = PALETTES.find((p) => p.id === id) ?? PALETTES[0];
    commit({ ...theme, palette: preset.id, dark: preset.dark, custom: {} });
  }, [commit, theme]);

  const toggleDark = useCallback(() => {
    const dark = !(theme.dark || theme.palette === "moss");
    let palette = theme.palette;
    if (dark && palette === "linen") palette = "moss";
    if (!dark && palette === "moss") palette = "linen";
    commit({ ...theme, dark, palette });
  }, [commit, theme]);

  const setCustom = useCallback((key: CustomThemeKey, value: string | null) => {
    const custom = { ...theme.custom };
    if (value) custom[key] = value; else delete custom[key];
    commit({ ...theme, custom });
  }, [commit, theme]);

  const resetCustom = useCallback(() => commit({ ...theme, custom: {} }), [commit, theme]);

  const pondColor = theme.custom.pond || PONDS[theme.palette][theme.dark || theme.palette === "moss" ? "dark" : "light"];
  return { theme, selectPalette, toggleDark, setCustom, resetCustom, pondColor };
}
