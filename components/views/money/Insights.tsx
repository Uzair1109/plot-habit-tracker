"use client";

import { useEffect, useRef, useState } from "react";
import type { FinanceHistoryRow, Transaction } from "@/lib/types";
import { formatCurrency, monthKey, monthLabel, shiftMonthKey } from "@/lib/dates";
import { Icon, type IconName } from "../../icons";
import { CardHead, Panel, ProgressBar } from "../../ui";

function pctDelta(current: number, previous: number): { text: string; up: boolean } {
  if (previous === 0) return { text: current === 0 ? "0%" : current > 0 ? "+100%" : "−100%", up: current >= 0 };
  const d = Math.round(((current - previous) / Math.abs(previous)) * 100);
  return { text: `${d >= 0 ? "+" : "−"}${Math.abs(d)}%`, up: d >= 0 };
}

export function KpiStrip({ transactions, financeHistory, todayStr }: { transactions: Transaction[]; financeHistory: FinanceHistoryRow[]; todayStr: string }) {
  const thisMonth = monthKey(todayStr), prevMonth = shiftMonthKey(thisMonth, -1);
  const monthTx = transactions.filter((t) => t.date.startsWith(thisMonth));
  const income = monthTx.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const spent = monthTx.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  const net = income - spent;
  const prevRow = financeHistory.find((r) => r.month === prevMonth);
  const prevIncome = prevRow?.income ?? 0, prevSpent = prevRow?.spent ?? 0, prevNet = prevIncome - prevSpent;
  // No previous month on record means there is nothing honest to compare against yet.
  const items: Array<{ label: string; value: number; delta: { text: string; up: boolean } | null; favorable: boolean; icon: IconName; note: string }> = [
    { label: "Income", value: income, delta: prevRow ? pctDelta(income, prevIncome) : null, favorable: income >= prevIncome, icon: "trendUp", note: `${monthTx.filter((t) => t.type === "income").length} entries this month` },
    { label: "Spent", value: spent, delta: prevRow ? pctDelta(spent, prevSpent) : null, favorable: spent <= prevSpent, icon: "wallet", note: `${monthTx.filter((t) => t.type === "expense").length} expenses this month` },
    { label: "Net saved", value: net, delta: prevRow ? pctDelta(net, prevNet) : null, favorable: net >= prevNet, icon: "sparkles", note: net >= 0 ? "kept for future you" : "spending outpaced income" },
  ];
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {items.map((item, i) => (
        <Panel key={item.label} className={`relative overflow-hidden p-5 ${i === 2 ? "bg-accent-soft/45" : ""}`}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="eyebrow">{item.label} <span className="font-medium normal-case tracking-normal opacity-70">· {monthLabel(thisMonth, "long")}</span></p>
              <p className="mt-2 font-serif text-[clamp(1.8rem,4vw,2.35rem)] leading-none tracking-[-0.04em] text-ink">{formatCurrency(item.value)}</p>
            </div>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-recessed text-ink"><Icon name={item.icon} className="h-4 w-4" /></span>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1">
            {item.delta ? (
              <>
                <span className={`inline-flex items-center gap-1 whitespace-nowrap text-[11.5px] font-semibold ${item.favorable ? "text-accent" : "text-muted"}`}>
                  <Icon name={item.delta.up ? "trendUp" : "trendDown"} className="h-3.5 w-3.5" /><span className="nums">{item.delta.text}</span>
                </span>
                <span className="text-[11px] font-medium text-muted">vs last month</span>
              </>
            ) : (
              <span className="text-[11px] font-medium text-muted">No earlier month to compare yet</span>
            )}
            <span className="ml-auto hidden text-[11px] font-medium text-muted xl:inline">{item.note}</span>
          </div>
        </Panel>
      ))}
    </div>
  );
}

export function BudgetCard({ budget, spent, onSetBudget, notify }: { budget: number; spent: number; onSetBudget: (amount: number) => void; notify: (message: string) => void }) {
  // Zero means "no budget set yet", shown as an empty field with a placeholder rather than a bare 0.
  const shown = (amount: number) => (amount > 0 ? String(amount) : "");
  const [value, setValue] = useState(shown(budget));
  const [shake, setShake] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => { setValue(shown(budget)); }, [budget]);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const pct = budget > 0 ? Math.min(100, Math.round((spent / budget) * 100)) : 0;
  const left = budget - spent;
  const over = left < 0;

  const commit = () => {
    const parsed = Number(value);
    if (!value.trim() || !Number.isFinite(parsed) || parsed <= 0) {
      setShake(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setShake(false), 360);
      setValue(shown(budget));
      return;
    }
    const rounded = Math.round(parsed);
    if (rounded !== budget) { onSetBudget(rounded); notify(`Monthly budget set to ${formatCurrency(rounded)}.`); }
    setValue(shown(rounded));
  };

  return (
    <Panel className="flex flex-col p-5 sm:p-6">
      <CardHead eyebrow="Monthly budget" title="A gentle ceiling" action={<span className="chip"><span className="nums font-bold text-ink">{pct}%</span> used</span>} />
      <div className={`mt-4 flex items-center gap-2 ${shake ? "shake" : ""}`}>
        <label htmlFor="monthly-budget" className="sr-only">Monthly budget in rupees</label>
        <div className="relative min-w-0 flex-1">
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-serif text-[1.2rem] text-muted">₹</span>
          <input id="monthly-budget" type="number" inputMode="numeric" min={1} step={500} value={value} placeholder="Set a ceiling" onChange={(e) => setValue(e.target.value)}
            onBlur={commit} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); commit(); } }}
            className="field field-prefix nums !py-2.5 font-serif !text-[1.4rem] tracking-[-0.02em] placeholder:!font-sans placeholder:!text-[13px] placeholder:!tracking-normal" aria-invalid={!value.trim() || Number(value) <= 0} />
        </div>
        <button type="button" onClick={commit} className="btn btn-soft shrink-0">Save</button>
      </div>
      <div className="mt-4">
        <ProgressBar value={pct} height={8} color={over ? "var(--ink)" : "var(--progress)"} label="Budget used" />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
          <span className="font-medium text-muted"><span className="nums font-semibold text-ink">{formatCurrency(spent)}</span> spent of <span className="nums font-semibold text-ink">{formatCurrency(budget)}</span></span>
          {budget > 0 ? (
            <span className={`nums whitespace-nowrap ${over ? "font-bold text-ink" : "font-semibold text-accent"}`}>{over ? `${formatCurrency(-left)} over budget` : `${formatCurrency(left)} left`}</span>
          ) : (
            <span className="font-medium text-muted">No budget set yet</span>
          )}
        </div>
      </div>
      <p className="mt-3 text-[11.5px] font-medium leading-relaxed text-muted">Edit the number and press Enter. Blank or negative budgets are gently refused.</p>
    </Panel>
  );
}

export function NetSavingsChart({ financeHistory, transactions, todayStr }: { financeHistory: FinanceHistoryRow[]; transactions: Transaction[]; todayStr: string }) {
  const thisMonth = monthKey(todayStr);
  const monthTx = transactions.filter((t) => t.date.startsWith(thisMonth));
  const income = monthTx.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const spent = monthTx.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  const rows = [...financeHistory.filter((r) => r.month !== thisMonth), { month: thisMonth, income, spent }]
    .sort((a, b) => a.month.localeCompare(b.month)).slice(-6)
    .map((r) => ({ ...r, net: r.income - r.spent }));
  const maxAbs = Math.max(1, ...rows.map((r) => Math.abs(r.net)));
  const best = rows.reduce((m, r) => Math.max(m, r.net), 0);
  const hasData = financeHistory.length > 0 || income > 0 || spent > 0;

  if (!hasData) {
    return (
      <Panel className="flex flex-col p-5 sm:p-6">
        <CardHead eyebrow="Net savings by month" title="What stayed" action={<span className="chip">no entries yet</span>} />
        <div className="mt-5 flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-line px-4 py-10 text-center">
          <p className="font-serif text-[1.35rem] leading-tight tracking-[-0.02em] text-ink">Your first month starts with one entry.</p>
          <p className="mt-2 max-w-[320px] text-[12px] font-medium leading-relaxed text-muted">Log income or an expense and this chart will trace your margin across up to six months.</p>
        </div>
        <p className="mt-3 border-t border-line pt-3.5 text-[11.5px] font-medium text-muted">Six months of income minus spending. The darkest bar is this month, still being written.</p>
      </Panel>
    );
  }

  return (
    <Panel className="flex flex-col p-5 sm:p-6">
      <CardHead eyebrow="Net savings by month" title="What stayed" action={<span className="chip"><Icon name="trendUp" className="h-3 w-3" />best <span className="nums font-bold text-ink">{formatCurrency(best, true)}</span></span>} />
      <div className="mt-6 flex flex-1 items-end gap-2 sm:gap-3" role="img" aria-label="Net savings for the last six months">
        {rows.map((row) => {
          const current = row.month === thisMonth;
          const heightPct = Math.max(row.net < 0 ? 4 : 7, Math.round((Math.abs(row.net) / maxAbs) * 100));
          return (
            <div key={row.month} className="group flex min-w-0 flex-1 flex-col items-center justify-end gap-2" title={`${monthLabel(row.month, "long")}: income ${formatCurrency(row.income)}, spent ${formatCurrency(row.spent)}, net ${formatCurrency(row.net)}`}>
              <span className={`nums text-[10.5px] font-bold ${current ? "text-ink" : "text-muted"}`}>{formatCurrency(row.net, true)}</span>
              <div className="relative flex h-[168px] w-full max-w-[46px] items-end justify-center rounded-t-[10px] bg-recessed/45 px-1 pt-2">
                <span className="absolute inset-x-0 bottom-0 h-px bg-line" />
                <span className="w-full rounded-t-[7px] transition-all duration-500 ease-[cubic-bezier(.22,1,.36,1)] group-hover:opacity-90"
                  style={{ height: `${heightPct}%`, background: current ? "var(--accent)" : "color-mix(in srgb, var(--accent) 40%, var(--recessed))", opacity: row.net < 0 ? 0.55 : 1 }} />
              </div>
              <span className={`whitespace-nowrap text-[10.5px] font-semibold ${current ? "text-ink" : "text-muted"}`}>{monthLabel(row.month, "short")}</span>
            </div>
          );
        })}
      </div>
      <p className="mt-3 border-t border-line pt-3.5 text-[11.5px] font-medium text-muted">Six months of income minus spending. The darkest bar is this month, still being written.</p>
    </Panel>
  );
}

export function SpendingBreakdown({ transactions, todayStr }: { transactions: Transaction[]; todayStr: string }) {
  const thisMonth = monthKey(todayStr);
  const expenses = transactions.filter((t) => t.type === "expense" && t.date.startsWith(thisMonth));
  const total = expenses.reduce((s, t) => s + t.amount, 0);
  const map = new Map<string, number>();
  expenses.forEach((t) => map.set(t.category, (map.get(t.category) ?? 0) + t.amount));
  const rows = Array.from(map.entries()).map(([category, amount]) => ({ category, amount, pct: total > 0 ? Math.round((amount / total) * 100) : 0 })).sort((a, b) => b.amount - a.amount);
  const top = rows[0];

  return (
    <Panel className="flex flex-col p-5 sm:p-6">
      <CardHead eyebrow="Where it went" title="Spending by category" action={<span className="chip"><span className="nums font-bold text-ink">{formatCurrency(total)}</span> total</span>} />
      {rows.length === 0 ? (
        <p className="mt-5 rounded-2xl border border-dashed border-line px-4 py-8 text-center text-[12.5px] font-medium text-muted">No expenses logged this month yet. A quiet ledger is not a bad place to start.</p>
      ) : (
        <>
          <div className="mt-5 space-y-4">
            {rows.map((row) => (
              <div key={row.category}>
                <div className="mb-1.5 flex items-center justify-between gap-3">
                  <span className="flex min-w-0 items-center gap-2 text-[12.5px] font-semibold text-ink"><span className="h-2 w-2 shrink-0 rounded-full" style={{ background: "var(--progress)" }} />{row.category}</span>
                  <span className="shrink-0 whitespace-nowrap text-[11.5px] font-medium text-muted"><span className="nums font-semibold text-ink">{formatCurrency(row.amount)}</span> · <span className="nums">{row.pct}%</span></span>
                </div>
                <ProgressBar value={row.pct} height={7} label={`${row.category} share of spending`} />
              </div>
            ))}
          </div>
          <p className="mt-5 border-t border-line pt-3.5 text-[11.5px] font-medium leading-relaxed text-muted">
            {top ? <><span className="font-semibold text-ink">{top.category}</span> takes the largest share at <span className="nums font-semibold text-ink">{top.pct}%</span>. One category at a time is easier to steer than the whole ledger.</> : null}
          </p>
        </>
      )}
    </Panel>
  );
}
