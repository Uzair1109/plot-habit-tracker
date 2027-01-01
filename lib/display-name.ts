export const DISPLAY_NAME_MAX = 40;

/** Trims and collapses spaces but keeps the exact casing the user typed. */
export function cleanDisplayName(value: string): string {
  return value.trim().replace(/\s+/g, " ").slice(0, DISPLAY_NAME_MAX);
}

export interface DisplayNameProfile { name?: string; nameIsCustom?: boolean; }

/**
 * Precedence: custom saved display name → account fallback (auth metadata `display_name` / `full_name`,
 * then email prefix, resolved at boot) → no name. Once the user has explicitly saved a name, an empty
 * value stays empty so clearing the field really gives a bare greeting.
 */
export function resolveDisplayName(profile: DisplayNameProfile | undefined, accountFallback = ""): string {
  const saved = cleanDisplayName(profile?.name ?? "");
  if (profile?.nameIsCustom) return saved;
  // Without the flag, older builds may have autosaved the auth-derived name into the workspace,
  // so the live account fallback wins there; preview/local have no account fallback and keep `saved`.
  return cleanDisplayName(accountFallback) || saved;
}
