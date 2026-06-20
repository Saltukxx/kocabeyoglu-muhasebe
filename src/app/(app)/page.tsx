import { getDashboardStats } from "@/lib/services/business";
import { QuickActions } from "@/components/dashboard/quick-actions";
import { UndoButton } from "@/components/dashboard/undo-button";
import { StatCard } from "@/components/ui/card";
import { SectionCard } from "@/components/ui/section-card";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { formatDateTime, formatMoney, transactionTypeLabel } from "@/lib/money";
import Link from "next/link";
import { Activity, Package } from "lucide-react";

export default async function DashboardPage() {
  const stats = await getDashboardStats();

  return (
    <div className="space-y-8">
      <PageHeader title="Ana Sayfa" description="Günlük özet ve hızlı işlemler" />

      <div className="grid gap-4 md:grid-cols-4">
        <StatCard title="Kasa Bakiyesi" value={formatMoney(stats.totalCash)} tone="info" className="stagger-1" />
        <StatCard title="Toplam Alacak" value={formatMoney(stats.totalReceivable)} tone="success" className="stagger-2" />
        <StatCard title="Toplam Borç" value={formatMoney(stats.totalPayable)} tone="danger" className="stagger-3" />
        <StatCard title="Açık Fişler" value={formatMoney(stats.totalOpenInvoices)} subtitle={`${stats.openInvoiceCount} fiş`} className="stagger-4" />
      </div>

      <QuickActions />

      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard title="Son İşlemler">
          {stats.recentTransactions.length === 0 ? (
            <EmptyState title="Henüz işlem yok" description="Satış veya tahsilat yaptığınızda burada görünür." icon={Activity} />
          ) : (
            <div className="space-y-2">
              {stats.recentTransactions.map((tx) => (
                <div key={tx.id} className="flex min-h-12 items-center justify-between rounded-xl border border-border-default px-4 py-3 transition-colors hover:bg-surface-elevated/30">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-foreground">{tx.contact?.name ?? "-"}</p>
                      <Badge variant="default">{transactionTypeLabel(tx.type)}</Badge>
                    </div>
                    <p className="text-sm text-muted">{formatDateTime(tx.createdAt)}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <p className="font-semibold text-foreground">{formatMoney(tx.amount)}</p>
                    {tx.invoice ? (
                      <Link href={`/fis/${tx.invoice.id}`} className="text-sm text-info hover:underline">Fişi Gör</Link>
                    ) : null}
                    <UndoButton transactionId={tx.id} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard title="Düşük Stok">
          {stats.lowStockProducts.length === 0 ? (
            <EmptyState title="Tüm stoklar yeterli" description="Minimum stok altına düşen ürün yok." icon={Package} />
          ) : (
            <div className="space-y-2">
              {stats.lowStockProducts.map((p) => (
                <Link
                  key={p.id}
                  href={`/stok/${p.id}`}
                  className="flex min-h-12 items-center justify-between rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 transition-colors hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/30 dark:hover:bg-amber-950/50"
                >
                  <span className="font-medium text-foreground">{p.name}</span>
                  <Badge variant="warning">{p.quantity} / {p.minStock} {p.unit}</Badge>
                </Link>
              ))}
            </div>
          )}
        </SectionCard>
      </div>
    </div>
  );
}
