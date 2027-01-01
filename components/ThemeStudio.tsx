"use client";

import { useEffect, useState } from "react";
import {
  CUSTOM_FIELDS, PALETTES, type CustomThemeKey, type PaletteId, type ThemeState,
} from "@/lib/theme";
import { DISPLAY_NAME_MAX } from "@/lib/display-name";
import { Icon } from "./icons";
import { IconButton, Toggle, cx } from "./ui";

interface ThemeStudioProps {
  open: boolean;
  onClose: () => void;
  theme: ThemeState;
  selectPalette: (id: PaletteId) => void;
  toggleDark: () => void;
  setCustom: (key: CustomThemeKey, value: string | null) => void;
  resetCustom: () => void;
  /** Current effective display name shown in the Day greeting. */
  displayName: string;
  onSaveDisplayName: (name: string) => void;
}

export default function ThemeStudio({ open, onClose, theme, selectPalette, toggleDark, setCustom, resetCustom, displayName, onSaveDisplayName }: ThemeStudioProps) {
  const [nameDraft, setNameDraft] = useState(displayName);
  useEffect(() => { if (open) setNameDraft(displayName); }, [displayName, open]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = previous; };
  }, [open, onClose]);

  const saveName = (e: React.FormEvent) => { e.preventDefault(); onSaveDisplayName(nameDraft); };

  const isDark = theme.dark || theme.palette === "moss";
  const customCount = Object.keys(theme.custom).length;

  return (
    <div className={cx("overlay-group fixed inset-0 z-[170] flex items-center justify-center p-3 sm:p-6", open ? "pointer-events-auto" : "pointer-events-none")} data-open={open} aria-hidden={!open}>
      <button type="button" tabIndex={open ? 0 : -1} onClick={onClose} aria-label="Close Theme Studio" className="absolute inset-0 h-full w-full cursor-default" style={{ background: "color-mix(in srgb, var(--ink) 36%, transparent)", backdropFilter: "blur(5px)" }} />

      <section role="dialog" aria-modal="true" aria-label="Theme Studio" aria-hidden={!open}
        className={cx("relative flex max-h-[92svh] w-full max-w-[980px] flex-col overflow-hidden rounded-[26px] border border-line bg-surface shadow-[var(--shadow-float)] transition-transform duration-300 ease-[cubic-bezier(.22,1,.36,1)]", open ? "translate-y-0 scale-100" : "translate-y-3 scale-[.97]")}>
        <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-7 sm:py-5">
          <div className="min-w-0">
            <p className="eyebrow mb-1.5 flex items-center gap-2"><span className="inline-block h-1.5 w-1.5 rounded-full bg-accent" />Theme Studio</p>
            <h2 className="font-serif text-[clamp(1.5rem,3vw,2rem)] leading-[1.05] tracking-[-0.03em] text-ink">Set the room to your mood.</h2>
            <p className="mt-1.5 max-w-xl text-[12.5px] leading-relaxed text-muted">Five paper-and-ink palettes, a dark room for late evenings, and six colors you can tune yourself. Everything saves on this device.</p>
          </div>
          <IconButton label="Close Theme Studio" onClick={onClose} variant="soft" className="shrink-0"><Icon name="x" className="h-4 w-4" /></IconButton>
        </header>

        <div className="no-bar flex-1 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
          <form onSubmit={saveName} className="mb-5 rounded-[18px] border border-line bg-recessed/35 p-4 sm:mb-6 sm:p-5" aria-label="Profile">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <label htmlFor="profile-display-name" className="min-w-0 flex-1">
                <span className="eyebrow mb-1.5 block">Profile · Display name</span>
                <input id="profile-display-name" value={nameDraft} onChange={(e) => setNameDraft(e.target.value)}
                  placeholder="Your name" maxLength={DISPLAY_NAME_MAX} autoComplete="nickname" spellCheck={false}
                  className="field font-serif !text-[1.25rem] tracking-[-0.015em]" />
              </label>
              <button type="submit" className="btn btn-soft shrink-0"><Icon name="check" className="h-3.5 w-3.5" />Save name</button>
            </div>
            <p className="mt-2 text-[11px] font-medium leading-relaxed text-muted">
              Greets you as “{displayName ? `Good morning, ${displayName}.` : "Good morning."}” on the Day page. Leave it blank to drop the name. Saves with your workspace and, when signed in, your account.
            </p>
          </form>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="mb-3 flex items-center justify-between gap-3">
                <p className="eyebrow">Palettes</p>
                <span className="text-[11px] font-medium text-muted">Choosing a palette clears custom overrides</span>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {PALETTES.map((preset) => {
                  const active = theme.palette === preset.id;
                  return (
                    <button key={preset.id} type="button" onClick={() => selectPalette(preset.id)} aria-pressed={active}
                      className={cx("group flex flex-col rounded-[18px] border p-3.5 text-left transition-all duration-200 hover:-translate-y-0.5", active ? "border-accent bg-accent-soft/55 shadow-[0_12px_24px_-20px_color-mix(in_srgb,var(--accent)_80%,transparent)]" : "border-line bg-recessed/30 hover:border-line-strong hover:bg-recessed/55")}>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          {preset.swatches.map((swatch, i) => (
                            <span key={swatch + i} className="h-7 w-7 rounded-full border border-[#262925]/10 shadow-sm transition-transform duration-200 group-hover:scale-105" style={{ background: swatch }} />
                          ))}
                        </div>
                        <span className={cx("flex h-6 w-6 items-center justify-center rounded-full border transition-colors", active ? "border-accent bg-accent text-on-accent" : "border-line-strong text-transparent")}>
                          <Icon name="check" className="h-3.5 w-3.5" strokeWidth={2.4} />
                        </span>
                      </div>
                      <p className="mt-3 font-serif text-[1.08rem] leading-tight tracking-[-0.015em] text-ink">{preset.label}</p>
                      <p className="mt-0.5 text-[11.5px] font-medium text-muted">{preset.note}</p>
                    </button>
                  );
                })}
                <div className="flex flex-col justify-between rounded-[18px] border border-dashed border-line bg-recessed/20 p-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <div><p className="text-[12.5px] font-semibold text-ink">Dark room</p><p className="mt-0.5 text-[11.5px] font-medium text-muted">Deep Moss & Espresso tones</p></div>
                    <Toggle checked={isDark} onChange={toggleDark} label="Dark mode" />
                  </div>
                  <div className="mt-3 flex items-center gap-1.5">
                    {["#181A17", "#20231F", "#292D27", "#8CA391", "#E6E3DA"].map((c) => <span key={c} className="h-4 flex-1 rounded-full border border-[#E6E3DA]/10" style={{ background: c }} />)}
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <p className="eyebrow mb-3">Live preview</p>
              <div className="rounded-[22px] border border-line p-4 transition-colors duration-300" style={{ background: "var(--canvas)" }}>
                <div className="rounded-[18px] border border-line p-4 shadow-[var(--shadow-card)]" style={{ background: "var(--surface)" }}>
                  <div className="flex items-center justify-between">
                    <span className="font-serif text-[1.15rem] font-semibold tracking-[-0.04em] text-ink">plot<span className="text-accent">.</span></span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-6 w-6 rounded-full bg-recessed" /><span className="h-6 w-6 rounded-full bg-accent-soft" />
                    </span>
                  </div>
                  <p className="mt-5 text-[10px] font-semibold uppercase tracking-[0.15em] text-muted">Today&apos;s focus</p>
                  <p className="mt-1.5 font-serif text-[1.45rem] leading-[1.08] tracking-[-0.025em] text-ink">Make room for what matters.</p>
                  <div className="mt-4 space-y-2.5">
                    {[{ label: "Habits", value: 78, color: "var(--progress)" }, { label: "Water", value: 62, color: "var(--water)" }, { label: "Budget", value: 44, color: "var(--accent)" }].map((row) => (
                      <div key={row.label}>
                        <div className="mb-1 flex items-center justify-between text-[10.5px] font-semibold text-muted"><span>{row.label}</span><span className="nums text-ink">{row.value}%</span></div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-recessed"><div className="h-full rounded-full transition-all duration-500" style={{ width: `${row.value}%`, background: row.color }} /></div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 flex items-center gap-2">
                    <span className="btn btn-primary btn-sm !py-1.5 !text-[11px]">Start focus</span>
                    <span className="btn btn-soft btn-sm !py-1.5 !text-[11px]">View day</span>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {["var(--surface)", "var(--recessed)", "var(--accent-soft)"].map((bg) => <div key={bg} className="h-10 rounded-xl border border-line" style={{ background: bg }} />)}
                </div>
              </div>
              <p className="mt-2.5 text-[11px] font-medium leading-relaxed text-muted">Preview uses the real tokens, so cards, buttons and charts update the moment you choose.</p>
            </div>
          </div>

          <div className="mt-6 border-t border-line pt-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="eyebrow">Custom colors</p>
                <p className="mt-1 text-[11.5px] font-medium text-muted">Tune individual surfaces. Defaults follow the active palette{customCount > 0 ? ` · ${customCount} custom ${customCount === 1 ? "color" : "colors"} active` : ""}.</p>
              </div>
              <button type="button" onClick={resetCustom} disabled={customCount === 0} className="btn btn-ghost btn-sm"><Icon name="rotate" className="h-3.5 w-3.5" />Reset custom colors</button>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-6">
              {CUSTOM_FIELDS.map((field) => {
                const fallback = isDark ? field.darkDefault : field.lightDefault;
                const value = theme.custom[field.key] ?? fallback;
                const custom = Boolean(theme.custom[field.key]);
                return (
                  <label key={field.key} className={cx("group relative flex flex-col rounded-[16px] border p-3 transition-all duration-200 hover:-translate-y-0.5", custom ? "border-accent bg-accent-soft/40" : "border-line bg-recessed/30 hover:border-line-strong")}>
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-[12px] font-semibold text-ink">{field.label}</span>
                      {custom ? <span className="h-1.5 w-1.5 rounded-full bg-accent" title="Customized" /> : null}
                    </span>
                    <span className="mt-0.5 text-[10.5px] font-medium leading-snug text-muted">{field.hint}</span>
                    <span className="mt-3 flex items-center gap-2">
                      <span className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full border border-line-strong shadow-sm" style={{ background: value }}>
                        <input type="color" value={value} onChange={(e) => setCustom(field.key, e.target.value)} aria-label={`Custom ${field.label} color`} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
                      </span>
                      <span className="nums text-[11px] font-semibold uppercase tracking-[0.04em] text-muted">{value}</span>
                    </span>
                    {custom ? (
                      <button type="button" onClick={(e) => { e.preventDefault(); setCustom(field.key, null); }} className="absolute right-2 top-2 rounded-full px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.08em] text-accent transition-colors hover:bg-surface">Reset</button>
                    ) : null}
                  </label>
                );
              })}
            </div>
          </div>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-recessed/30 px-5 py-3.5 sm:px-7">
          <p className="text-[11.5px] font-medium text-muted">Stored locally as <span className="font-mono text-[10.5px]">plot-theme-v2</span>. No account needed.</p>
          <button type="button" onClick={onClose} className="btn btn-primary btn-sm"><Icon name="check" className="h-3.5 w-3.5" />Looks right</button>
        </footer>
      </section>
    </div>
  );
}
