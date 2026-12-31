"use client";
import { useEffect, useState } from "react";

type TxType = "expense" | "income";
type Tx = {
  id: number;
  label: string;
  amount: number;
  type: TxType;
  category: string;
  date: string;
};

const CATEGORIES = ["Food", "Transit", "Gear", "Bills", "Other"];

export default function MoneyTracker() {
  const [txs, setTxs] = useState<Tx[]>([]);
  const [budget, setBudget] = useState(10000);
  const [label, setLabel] = useState("");
  const [amount, setAmount] = useState("");
  const [type, setType] = useState<TxType>("expense");
  const [category, setCategory] = useState("Food");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("plot-money-state");
      if (saved) {
        const p = JSON.parse(saved);
        if (Array.isArray(p.txs)) setTxs(p.txs);
        if (typeof p.budget === "number") setBudget(p.budget);
      }
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("plot-money-state", JSON.stringify({ txs, budget }));
    } catch {}
  }, [txs, budget]);

  const addTx = () => {
    const val = parseFloat(amount);
    if (!label.trim() || isNaN(val) || val <= 0) return;
    const entry: Tx = {
      id: Date.now(),
      label: label.trim(),
      amount: val,
      type,
      category,
      date: new Date().toLocaleDateString("en-IN", { month: "short", day: "numeric" }),
    };
    setTxs((prev) => [entry, ...prev]);
    setLabel("");
    setAmount("");
  };

  const removeTx = (id: number) => {
    setTxs((prev) => prev.filter((x) => x.id !== id));
  };

  const income = txs.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const expense = txs.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  const net = income - expense;
  const budgetPct = budget > 0 ? Math.min(100, Math.round((expense / budget) * 100)) : 0;

  const byCategory = CATEGORIES.map((cat) => ({
    cat,
    total: txs
      .filter((t) => t.type === "expense" && t.category === cat)
      .reduce((s, t) => s + t.amount, 0),
  })).filter((x) => x.total > 0);

  return (
    <section className="animate-plot-in mx-auto mb-24 max-w-3xl px-4">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-stone-400">
          Money
        </p>
        <div className="flex items-center gap-1.5 text-[11px] text-stone-500">
          <span>Budget:</span>
          <input
            type="number"
            value={budget}
            onChange={(e) => setBudget(Math.max(0, Number(e.target.value) || 0))}
            className="w-20 rounded-lg border border-stone-200 bg-white px-2 py-0.5 text-right text-xs tabular-nums outline-none"
          />
        </div>
      </div>

      <div className="mb-3 grid grid-cols-3 gap-3">
        <div className="rounded-2xl border border-stone-200 bg-white px-4 py-3 shadow-sm">
          <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-stone-400">Income</p>
          <p className="mt-1 text-sm font-medium tabular-nums text-stone-900">Rs. {income.toLocaleString("en-IN")}</p>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white px-4 py-3 shadow-sm">
          <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-stone-400">Spent</p>
          <p className="mt-1 text-sm font-medium tabular-nums text-stone-900">Rs. {expense.toLocaleString("en-IN")}</p>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white px-4 py-3 shadow-sm">
          <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-stone-400">Net Saved</p>
          <p className="mt-1 text-sm font-medium tabular-nums text-stone-900">Rs. {net.toLocaleString("en-IN")}</p>
        </div>
      </div>

      <div className="mb-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
        <div className="mb-1.5 flex items-center justify-between text-xs text-stone-600">
          <span>Monthly Budget Used</span>
          <span className="tabular-nums font-medium">{budgetPct}%</span>
        </div>
        <div className="relative h-1.5 overflow-hidden rounded-full bg-stone-200/80">
          <div
            className="plot-progress-fill absolute inset-y-0 left-0 rounded-full bg-stone-900 transition-all duration-500"
            style={{ width: `${budgetPct}%` }}
          />
        </div>
      </div>

      <div className="mb-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
        <div className="mb-2.5 flex gap-1.5">
          {(["expense", "income"] as TxType[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setType(t)}
              className={`rounded-full px-3 py-1 text-[11px] font-medium capitalize transition-colors ${
                type === t
                  ? "bg-stone-900 text-white"
                  : "border border-stone-200 text-stone-500 hover:border-stone-400"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Coffee, bus, allowance..."
            className="flex-1 min-w-[140px] rounded-xl border border-stone-200 px-3 py-1.5 text-xs outline-none focus:border-stone-400"
          />
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Amount"
            className="w-24 rounded-xl border border-stone-200 px-3 py-1.5 text-xs tabular-nums outline-none focus:border-stone-400"
          />
          {type === "expense" && (
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs outline-none"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={addTx}
            className="rounded-xl bg-stone-900 px-4 py-1.5 text-xs font-medium text-white"
          >
            Add
          </button>
        </div>
      </div>

      {byCategory.length > 0 && (
        <div className="mb-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
          <p className="mb-2.5 text-[10px] font-medium uppercase tracking-[0.14em] text-stone-400">
            Spending by Category
          </p>
          <div className="space-y-2">
            {byCategory.map((item) => {
              const pct = expense > 0 ? Math.round((item.total / expense) * 100) : 0;
              return (
                <div key={item.cat} className="text-xs">
                  <div className="mb-1 flex justify-between text-stone-700">
                    <span>{item.cat}</span>
                    <span className="tabular-nums text-stone-500">
                      Rs. {item.total.toLocaleString("en-IN")} ({pct}%)
                    </span>
                  </div>
                  <div className="relative h-1 overflow-hidden rounded-full bg-stone-200/80">
                    <div
                      className="plot-progress-fill absolute inset-y-0 left-0 rounded-full bg-stone-900"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {txs.length > 0 && (
        <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
          <p className="mb-2 text-[10px] font-medium uppercase tracking-[0.14em] text-stone-400">
            Recent Entries
          </p>
          <div className="divide-y divide-stone-100">
            {txs.slice(0, 8).map((t) => (
              <div key={t.id} className="flex items-center justify-between py-2 text-xs">
                <div>
                  <p className="font-medium text-stone-800">{t.label}</p>
                  <p className="text-[10px] text-stone-400">
                    {t.type === "income" ? "Income" : t.category} / {t.date}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="tabular-nums font-medium text-stone-900">
                    {t.type === "income" ? "+" : "-"}Rs. {t.amount.toLocaleString("en-IN")}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeTx(t.id)}
                    className="text-[10px] text-stone-400 hover:text-stone-700"
                  >
                    Del
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}