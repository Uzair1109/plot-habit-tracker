import { uid } from "./dates";
import type { Transaction, TransactionType, WorkspaceData } from "./types";

export interface TransactionInput { type: TransactionType; amount: number; category: string; note: string; date: string; }

export function addTransaction(workspace: WorkspaceData, input: TransactionInput): { workspace: WorkspaceData; transaction: Transaction } {
  const transaction: Transaction = {
    id: uid("tx"), type: input.type, amount: input.amount, category: input.category, note: input.note,
    date: input.date, createdAt: new Date().toISOString(),
  };
  return { workspace: { ...workspace, transactions: [transaction, ...workspace.transactions] }, transaction };
}

export function removeTransaction(workspace: WorkspaceData, id: string): WorkspaceData {
  return { ...workspace, transactions: workspace.transactions.filter((tx) => tx.id !== id) };
}

export function restoreTransaction(workspace: WorkspaceData, tx: Transaction): WorkspaceData {
  if (workspace.transactions.some((item) => item.id === tx.id)) return workspace;
  return { ...workspace, transactions: [tx, ...workspace.transactions] };
}

export function setMonthlyBudget(workspace: WorkspaceData, amount: number): WorkspaceData {
  return { ...workspace, monthlyBudget: Math.max(1, Math.round(amount)) };
}
