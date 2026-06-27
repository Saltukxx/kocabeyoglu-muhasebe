import type { ContactType, Transaction, TransactionType } from "@prisma/client";
import { formatMoney, transactionTypeLabel } from "@/lib/money";
import { transactionBalanceDelta } from "@/lib/services/contact-balance";

export type StatementRow = {
  date: string;
  type: string;
  description: string;
  debit: string;
  credit: string;
  balance?: string;
};

type TxLike = Pick<Transaction, "type" | "amount" | "date" | "description">;

export function isCashPaymentTransaction(type: TransactionType) {
  return type === "TAHSILAT" || type === "ODEME";
}

export function buildRunningStatement(
  openingBalance: number,
  transactions: TxLike[],
  contactType: ContactType,
  options?: { excludeCashPayments?: boolean; includeBalance?: boolean }
): StatementRow[] {
  const excludeCashPayments = options?.excludeCashPayments ?? false;
  const showBalance = options?.includeBalance ?? !excludeCashPayments;
  let balance = openingBalance;
  const rows: StatementRow[] = [];

  if (openingBalance !== 0) {
    rows.push({
      date: "-",
      type: "Açılış",
      description: "Devir bakiyesi",
      debit: openingBalance > 0 ? formatMoney(openingBalance) : "-",
      credit: openingBalance < 0 ? formatMoney(Math.abs(openingBalance)) : "-",
      ...(showBalance ? { balance: formatMoney(balance) } : {}),
    });
  }

  for (const tx of transactions) {
    const amount = Number(tx.amount);
    const delta = transactionBalanceDelta(tx.type, amount, contactType);
    balance += delta;

    if (excludeCashPayments && isCashPaymentTransaction(tx.type)) {
      continue;
    }

    const debit = delta > 0 ? formatMoney(delta) : "-";
    const credit = delta < 0 ? formatMoney(Math.abs(delta)) : "-";

    rows.push({
      date: new Date(tx.date).toLocaleDateString("tr-TR"),
      type: transactionTypeLabel(tx.type),
      description: tx.description ?? "-",
      debit,
      credit,
      ...(showBalance ? { balance: formatMoney(balance) } : {}),
    });
  }

  return rows;
}
