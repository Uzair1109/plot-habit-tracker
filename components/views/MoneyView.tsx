"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { FinanceHistoryRow, Notify, Transaction, TransactionType } from "@/lib/types";
import { formatCurrency, formatMediumDate, monthKey } from "@/lib/dates";
import { SearchField } from "../interactions";
import { Icon } from "../icons";
import { CardHead, EmptyLine, PageHeading, Panel, cx } from "../ui";
import { BudgetCard, KpiStrip, NetSavingsChart, SpendingBreakdown } from "./money/Insights";

const CATEGORY_MAP: Record<TransactionType, string[]> = {
  income: ["Salary", "Freelance", "Gifts"],
  expense: ["Food", "Transit", "Gear", "Bills", "Other"],
};

export default function MoneyView({
  transactions, monthlyBudget, financeHistory, todayStr, onAddTransaction, onDeleteTransaction, onRestoreTransaction, onSetBudget, notify,
}: {
  transactions: Transaction[]; monthlyBudget: number; financeHistory: FinanceHistoryRow[]; todayStr: string;
  onAddTransaction: (input: { type: TransactionType; amount: number; category: string; note: string; date: string }) => string;
  onDeleteTransaction: (id: string) => void; onRestoreTransaction: (tx: Transaction) => void;
  onSetBudget: (amount: number) => void; notify: Notify;
}) {
  const thisMonth = monthKey(todayStr);
  const monthExpenses = transactions.filter((t) => t.type === "expense" && t.date.startsWith(thisMonth)).reduce((s, t) => s + t.amount, 0);
  const [type, setType] = useState<TransactionType>("expense");
  const [category, setCategory] = useState(CATEGORY_MAP.expense[0]);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [date, setDate] = useState(todayStr);
  const [shake, setShake] = useState(false);
  const [query, setQuery] = useState("");
  const shakeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (shakeTimer.current) clearTimeout(shakeTimer.current); }, []);

  const switchType = (next: TransactionType) => { setType(next); setCategory(CATEGORY_MAP[next][0]); };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(amount);
    if (!amount.trim() || !Number.isFinite(parsed) || parsed <= 0 || !date) {
      setShake(true);
      if (shakeTimer.current) clearTimeout(shakeTimer.current);
      shakeTimer.current = setTimeout(() => setShake(false), 360);
      return;
    }
    const value = Math.round(parsed);
    const id = onAddTransaction({ type, amount: value, category, note: note.trim() || category, date });
    notify(`${type === "income" ? "Income" : "Expense"} of ${formatCurrency(value)} added.`, "Undo", () => onDeleteTransaction(id));
    setAmount(""); setNote("");
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return transactions
      .filter((t) => !q || t.note.toLowerCase().includes(q) || t.category.toLowerCase().includes(q) || String(t.amount).includes(q) || t.date.includes(q))
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  }, [query, transactions]);

  const remove = (tx: Transaction) => {
    onDeleteTransaction(tx.id);
    notify(`${tx.type === "income" ? "Income" : "Expense"} entry removed.`, "Undo", () => onRestoreTransaction(tx));
  };

  return (
    <div className="animate-plot-in">
      <PageHeading kicker="Money & savings" title="Enough, on purpose." description="Income, spending and the margin between them — written plainly, without shame or noise. Every entry can be undone."
        actions={<span className="chip chip-accent"><Icon name="wallet" className="h-3.5 w-3.5" /><span className="nums font-bold text-ink">{transactions.length}</span> entries in your ledger</span>} />

      <KpiStrip transactions={transactions} financeHistory={financeHistory} todayStr={todayStr} />

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-5"><BudgetCard budget={monthlyBudget} spent={monthExpenses} onSetBudget={onSetBudget} notify={(message) => notify(message)} /></div>
        <div className="lg:col-span-7"><NetSavingsChart financeHistory={financeHistory} transactions={transactions} todayStr={todayStr} /></div>

        <Panel className="flex flex-col p-5 sm:p-6 lg:col-span-5">
          <CardHead eyebrow="Quick add" title="Write it down" action={<span className="chip"><Icon name="plus" className="h-3 w-3" />new entry</span>} />
          <div className="mt-4 grid grid-cols-2 gap-1 rounded-full border border-line bg-recessed p-1" role="group" aria-label="Entry type">
            {(["expense", "income"] as const).map((option) => (
              <button key={option} type="button" onClick={() => switchType(option)} aria-pressed={type === option}
                className={cx("flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 py-2 text-[12px] font-semibold capitalize transition-all duration-200", type === option ? "bg-accent text-on-accent shadow-[0_8px_16px_-10px_color-mix(in_srgb,var(--accent)_70%,transparent)]" : "text-muted hover:text-ink")}>
                <Icon name={option === "income" ? "arrowDownRight" : "arrowUpRight"} className="h-3.5 w-3.5" />{option}
              </button>
            ))}
          </div>

          <form onSubmit={submit} className={cx("mt-4 flex flex-1 flex-col", shake && "shake")}>
            <span className="field-label">Category</span>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Category">
              {CATEGORY_MAP[type].map((c) => (
                <button key={c} type="button" onClick={() => setCategory(c)} aria-pressed={category === c} data-active={category === c} className="filter-pill !border-line !bg-surface data-[active=true]:!border-accent data-[active=true]:!bg-accent-soft data-[active=true]:!text-ink data-[active=true]:!shadow-none">
                  {c}
                </button>
              ))}
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block"><span className="field-label">Amount (₹)</span>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-serif text-[1.1rem] text-muted">₹</span>
                  <input type="number" inputMode="numeric" min={1} step={1} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" className="field field-prefix nums font-serif !text-[1.25rem] tracking-[-0.02em]" aria-invalid={!amount.trim() || Number(amount) <= 0} />
                </div>
              </label>
              <label className="block"><span className="field-label">Date</span>
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="field" />
              </label>
            </div>
            <label className="mt-3 block"><span className="field-label">Note</span>
              <input value={note} onChange={(e) => setNote(e.target.value)} placeholder={type === "expense" ? "e.g. Groceries — weekly run" : "e.g. Brand sprint invoice"} maxLength={80} className="field" />
            </label>

            <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-4">
              <p className="text-[11.5px] font-medium text-muted">{type === "expense" ? "Expenses draw from the monthly budget." : "Income lifts net savings for the month."}</p>
              <button type="submit" className="btn btn-primary shrink-0"><Icon name="plus" className="h-4 w-4" />Add {type}</button>
            </div>
          </form>
        </Panel>

        <div className="lg:col-span-7"><SpendingBreakdown transactions={transactions} todayStr={todayStr} /></div>

        <Panel className="p-5 sm:p-6 lg:col-span-12">
          <CardHead eyebrow="Ledger" title="Recent entries"
            action={<SearchField value={query} onChange={setQuery} placeholder="Search notes, categories, amounts…" ariaLabel="Search transactions" className="w-[210px] sm:w-[300px]" />} />
          <p className="mt-1.5 text-[11.5px] font-medium text-muted"><span className="nums font-semibold text-ink">{filtered.length}</span> of <span className="nums">{transactions.length}</span> entries{query ? ` matching “${query}”` : " · newest first"}</p>

          {filtered.length === 0 ? (
            <div className="mt-4"><EmptyLine>{transactions.length === 0 ? "Your ledger is empty. Add your first income or expense with the form above." : "No entries match that search. Clearing the field dissolves it and brings everything back."}</EmptyLine></div>
          ) : (
            <>
              <ul className="divide-line mt-3 sm:hidden">
                {filtered.map((tx) => (
                  <li key={tx.id} className="flex items-start gap-3 py-3">
                    <span className={cx("mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full", tx.type === "income" ? "bg-accent-soft text-accent" : "bg-recessed text-ink")}>
                      <Icon name={tx.type === "income" ? "arrowDownRight" : "arrowUpRight"} className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-semibold text-ink">{tx.note}</p>
                      <p className="mt-0.5 text-[11px] font-medium text-muted"><span className="capitalize">{tx.category}</span> · {formatMediumDate(tx.date)}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className={cx("nums text-[12.5px] font-bold", tx.type === "income" ? "text-accent" : "text-ink")}>{tx.type === "income" ? "+" : "−"}{formatCurrency(tx.amount)}</p>
                      <button type="button" onClick={() => remove(tx)} aria-label={`Delete ${tx.note}`} className="mt-1 inline-flex h-6 w-6 items-center justify-center rounded-full text-muted hover:bg-recessed hover:text-ink"><Icon name="trash" className="h-3.5 w-3.5" /></button>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="no-bar mt-3 hidden max-h-[430px] overflow-auto sm:block">
                <table className="w-full min-w-[620px] border-separate border-spacing-0 text-left">
                  <thead className="sticky top-0 z-10 bg-surface">
                    <tr>
                      {["Entry", "Category", "Date", "Amount", ""].map((head, i) => (
                        <th key={head || "actions"} scope="col" className={cx("border-b border-line pb-2 text-[10.5px] font-semibold uppercase tracking-[0.11em] text-muted", i === 3 ? "text-right" : i === 4 ? "w-12" : "")}>{head}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((tx) => (
                      <tr key={tx.id} className="group transition-colors duration-150 hover:bg-recessed/40">
                        <td className="border-b border-line/70 py-3 pr-3">
                          <div className="flex items-center gap-2.5">
                            <span className={cx("flex h-8 w-8 shrink-0 items-center justify-center rounded-full", tx.type === "income" ? "bg-accent-soft text-accent" : "bg-recessed text-ink")}>
                              <Icon name={tx.type === "income" ? "arrowDownRight" : "arrowUpRight"} className="h-4 w-4" />
                            </span>
                            <span className="truncate text-[12.5px] font-semibold text-ink">{tx.note}</span>
                          </div>
                        </td>
                        <td className="border-b border-line/70 py-3 pr-3"><span className="chip !py-0.5 !text-[10.5px]">{tx.category}</span></td>
                        <td className="nums whitespace-nowrap border-b border-line/70 py-3 pr-3 text-[12px] font-medium text-muted">{formatMediumDate(tx.date)}</td>
                        <td className={cx("nums whitespace-nowrap border-b border-line/70 py-3 pr-3 text-right text-[12.5px] font-bold", tx.type === "income" ? "text-accent" : "text-ink")}>{tx.type === "income" ? "+" : "−"}{formatCurrency(tx.amount)}</td>
                        <td className="border-b border-line/70 py-3 text-right">
                          <button type="button" onClick={() => remove(tx)} aria-label={`Delete ${tx.note}`} className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface hover:text-ink"><Icon name="trash" className="h-3.5 w-3.5" /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </Panel>
      </div>
    </div>
  );
}
