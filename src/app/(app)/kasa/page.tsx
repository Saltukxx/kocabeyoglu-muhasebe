import { prisma } from "@/lib/db";
import { serializeCashAccount } from "@/lib/serialize";
import { ExpenseForm } from "@/components/forms/expense-form";
import { TransferForm } from "@/components/forms/transfer-form";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/card";
import { SectionCard } from "@/components/ui/section-card";
import { Badge } from "@/components/ui/badge";
import { cashMovementTypeLabel, expenseCategoryLabel, formatDateTime, formatMoney } from "@/lib/money";
import {
  DataTable,
  DataTableBody,
  DataTableCell,
  DataTableHead,
  DataTableHeaderCell,
  DataTableRow,
} from "@/components/ui/data-table";

export default async function CashPage() {
  const [accounts, movements] = await Promise.all([
    prisma.cashAccount.findMany({ orderBy: { name: "asc" } }),
    prisma.cashMovement.findMany({
      include: { cashAccount: true, contact: true },
      orderBy: { date: "desc" },
      take: 50,
    }),
  ]);

  const serializedAccounts = accounts.map(serializeCashAccount);
  const totalBalance = accounts.reduce((sum, a) => sum + a.balance.toNumber(), 0);

  return (
    <div className="space-y-6">
      <PageHeader title="Kasa" description="Nakit ve banka hareketleri" />

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard title="Toplam Kasa" value={formatMoney(totalBalance)} tone="info" className="md:col-span-1" />
        {serializedAccounts.map((account) => (
          <StatCard key={account.id} title={account.name} value={formatMoney(account.balance)} />
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ExpenseForm cashAccounts={serializedAccounts} />
        <TransferForm accounts={serializedAccounts} />
      </div>

      <SectionCard title="Son Hareketler">
        <DataTable minWidth={900}>
          <DataTableHead>
            <DataTableHeaderCell>Tarih</DataTableHeaderCell>
            <DataTableHeaderCell>Hesap</DataTableHeaderCell>
            <DataTableHeaderCell>Tür</DataTableHeaderCell>
            <DataTableHeaderCell hiddenOnMobile>Kategori</DataTableHeaderCell>
            <DataTableHeaderCell hiddenOnMobile>Cari</DataTableHeaderCell>
            <DataTableHeaderCell>Tutar</DataTableHeaderCell>
          </DataTableHead>
          <DataTableBody>
            {movements.map((move) => (
              <DataTableRow key={move.id}>
                <DataTableCell>{formatDateTime(move.date)}</DataTableCell>
                <DataTableCell>{move.cashAccount.name}</DataTableCell>
                <DataTableCell><Badge variant="default">{cashMovementTypeLabel(move.type)}</Badge></DataTableCell>
                <DataTableCell hiddenOnMobile>{move.expenseCategory ? expenseCategoryLabel(move.expenseCategory) : "—"}</DataTableCell>
                <DataTableCell hiddenOnMobile>{move.contact?.name ?? "—"}</DataTableCell>
                <DataTableCell className={`font-semibold ${move.type === "TAHSILAT" ? "text-success" : "text-danger"}`}>
                  {move.type === "TAHSILAT" ? "+" : "-"}{formatMoney(move.amount)}
                </DataTableCell>
              </DataTableRow>
            ))}
          </DataTableBody>
        </DataTable>
      </SectionCard>
    </div>
  );
}
