/** Local-calendar date helpers. Plot never uses UTC dates for daily state. */
export function toDateStr(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
export function getLocalDateStr(offsetDays = 0, base = new Date()): string {
  const d = new Date(base);
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + offsetDays);
  return toDateStr(d);
}
export function parseDateStr(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}
export function addDays(dateStr: string, amount: number): string {
  const d = parseDateStr(dateStr);
  d.setDate(d.getDate() + amount);
  return toDateStr(d);
}
export function daysBetween(fromStr: string, toStr: string): number {
  return Math.round((parseDateStr(toStr).getTime() - parseDateStr(fromStr).getTime()) / 86400000);
}
export function monthKey(dateStr: string): string { return dateStr.slice(0, 7); }
export function shiftMonthKey(key: string, delta: number): string {
  const [y, m] = key.split("-").map(Number);
  const d = new Date(y, (m || 1) - 1 + delta, 1, 12);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
export function monthLabel(key: string, style: "long" | "short" = "short"): string {
  const [y, m] = key.split("-").map(Number);
  return new Date(y, (m || 1) - 1, 1, 12).toLocaleDateString("en-US", {
    month: style, year: style === "long" ? "numeric" : undefined,
  });
}
export interface WeekDay { date: string; weekdayShort: string; weekdayLong: string; dayNum: number; isToday: boolean; }
/** Monday → Sunday for the week containing `anchorStr`. */
export function getWeekDays(anchorStr: string): WeekDay[] {
  const anchor = parseDateStr(anchorStr);
  const day = anchor.getDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  const today = getLocalDateStr(0);
  return Array.from({ length: 7 }, (_, i) => {
    const d = parseDateStr(anchorStr);
    d.setDate(d.getDate() + mondayOffset + i);
    const date = toDateStr(d);
    return {
      date,
      weekdayShort: d.toLocaleDateString("en-US", { weekday: "short" }),
      weekdayLong: d.toLocaleDateString("en-US", { weekday: "long" }),
      dayNum: d.getDate(),
      isToday: date === today,
    };
  });
}
export function formatLongDate(dateStr: string): string {
  return parseDateStr(dateStr).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
}
export function formatMediumDate(dateStr: string): string {
  return parseDateStr(dateStr).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
export function formatShortDate(dateStr: string): string {
  return parseDateStr(dateStr).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}
export function minutesLabel(mins: number): string {
  const h = Math.floor(mins / 60) % 24;
  const m = Math.round(mins % 60);
  const suffix = h >= 12 ? "pm" : "am";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return m === 0 ? `${hour}${suffix}` : `${hour}:${String(m).padStart(2, "0")}${suffix}`;
}
export function formatCurrency(value: number, compact = false): string {
  const abs = Math.abs(value);
  if (compact && abs >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
  if (compact && abs >= 1000) return `₹${(value / 1000).toFixed(1)}k`;
  return `${value < 0 ? "−" : ""}₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(abs)}`;
}
export function uid(prefix = "id"): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}
export function hashUnit(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 10000) / 10000;
}
