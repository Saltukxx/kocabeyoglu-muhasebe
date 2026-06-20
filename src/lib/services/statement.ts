import type { Transaction, TransactionType } from "@prisma/client";
import { formatMoney } from "@/lib/money";
import { transactionTypeLabel } from "@/lib/money";

export type StatementRow = {
  date: string;
  type: string;
  description: string;
  debit: string;
  credit: string;
  balance: string;
};

type TxLike = Pick<Transaction, "type" | "amount" | "date" | "description">;

export function buildRunningStatement(
  openingBalance: number,
  transactions: TxLike[]
): StatementRow[] {
  let balance = openingBalance;
  const rows: StatementRow[] = [];

  if (openingBalance !== 0) {
    rows.push({
      date: "-",
      type: "Açılış",
      description: "Devir bakiyesi",
      debit: openingBalance > 0 ? formatMoney(openingBalance) : "-",
      credit: openingBalance < 0 ? formatMoney(Math.abs(openingBalance)) : "-",
      balance: formatMoney(balance),
    });
  }

  for (const tx of transactions) {
    const amount = Number(tx.amount);
    let debit = "-";
    let credit = "-";

    if (tx.type === "SATIS" || tx.type === "ACILIS") {
      if (amount >= 0) debit = formatMoney(amount);
      else credit = formatMoney(Math.abs(amount));
      balance += amount;
    } else if (tx.type === "ALIS") {
      credit = formatMoney(amount);
      balance -= amount;
    } else if (tx.type === "TAHSILAT") {
      credit = formatMoney(amount);
      balance -= amount;
    } else if (tx.type === "ODEME") {
      debit = formatMoney(amount);
      balance += amount;
    }

    rows.push({
      date: new Date(tx.date).toLocaleDateString("tr-TR"),
      type: transactionTypeLabel(tx.type),
      description: tx.description ?? "-",
      debit,
      credit,
      balance: formatMoney(balance),
    });
  }

  return rows;
}
