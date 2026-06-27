import { prisma } from "@/lib/db";
import {
  getAgingReport,
  getDailyCashBook,
  getDeadStock,
  getProfitSummary,
  getTopSellingProducts,
} from "@/lib/services/business";
import { buildRunningStatement } from "@/lib/services/statement";
import { ReportSection } from "@/components/reports/report-section";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { formatMoney } from "@/lib/money";
import { startOfMonth, endOfMonth } from "date-fns";

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string; contactId?: string }>;
}) {
  const params = await searchParams;
  const from = params.from ? new Date(params.from) : startOfMonth(new Date());
  const to = params.to ? new Date(params.to) : endOfMonth(new Date());
  const contactId = params.contactId;

  const [
    contacts,
    products,
    cashAccounts,
    sales,
    contactTransactions,
    topSelling,
    profit,
    deadStock,
    aging,
    dailyCash,
  ] = await Promise.all([
    prisma.contact.findMany({ orderBy: { name: "asc" } }),
    prisma.product.findMany({ orderBy: { name: "asc" } }),
    prisma.cashAccount.findMany(),
    prisma.invoice.findMany({
      where: { type: "SATIS", date: { gte: from, lte: to } },
      include: { contact: true },
      orderBy: { date: "desc" },
    }),
    contactId
      ? prisma.transaction.findMany({
          where: { contactId, date: { gte: from, lte: to }, undoneAt: null, type: { not: "ACILIS" } },
          orderBy: { date: "asc" },
        })
      : Promise.resolve([]),
    getTopSellingProducts(from, to),
    getProfitSummary(from, to),
    getDeadStock(90),
    getAgingReport(),
    getDailyCashBook(from, to),
  ]);

  const selectedContact = contacts.find((c) => c.id === contactId);
  const monthlySalesTotal = sales.reduce((sum, s) => sum + s.total.toNumber(), 0);
  const statement = selectedContact
    ? buildRunningStatement(
        selectedContact.openingBalance.toNumber(),
        contactTransactions,
        selectedContact.type,
        { excludeCashPayments: true, includeBalance: true }
      )
    : [];

  return (
    <div className="space-y-8">
      <PageHeader title="Raporlar" description="Cari ekstre, stok, kâr ve kasa özetleri" />

      <Card>
        <form className="grid gap-4 md:grid-cols-4">
          <div><Label>Başlangıç</Label><Input type="date" name="from" defaultValue={from.toISOString().slice(0, 10)} /></div>
          <div><Label>Bitiş</Label><Input type="date" name="to" defaultValue={to.toISOString().slice(0, 10)} /></div>
          <div>
            <Label>Cari (Ekstre)</Label>
            <Select name="contactId" defaultValue={contactId ?? ""}>
              <option value="">Seçiniz</option>
              {contacts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </div>
          <div className="flex items-end"><Button type="submit" className="w-full">Filtrele</Button></div>
        </form>
      </Card>

      <div className="grid gap-4 md:grid-cols-4">
        <StatCard title="Dönem Satış" value={formatMoney(monthlySalesTotal)} />
        <StatCard title="Kâr (tahmini)" value={formatMoney(profit.profit)} subtitle={`Gelir ${formatMoney(profit.revenue)}`} tone="success" />
        <StatCard title="Alacak 0-30 gün" value={formatMoney(aging.d0_30)} tone="warning" />
        <StatCard title="90+ gün açık" value={formatMoney(aging.d90plus)} tone="danger" />
      </div>

      {contactId && selectedContact ? (
        <ReportSection
          title={`Cari Ekstre — ${selectedContact.name}`}
          filename={`ekstre-${selectedContact.name}`}
          headers={["Tarih", "İşlem", "Açıklama", "Borç", "Alacak", "Bakiye"]}
          rows={statement.map((row) => ({
            Tarih: row.date,
            İşlem: row.type,
            Açıklama: row.description,
            Borç: row.debit,
            Alacak: row.credit,
            Bakiye: row.balance ?? "-",
          }))}
        />
      ) : null}

      <ReportSection title="En Çok Satan 10 Ürün" filename="en-cok-satan" headers={["Kod", "Ürün", "Miktar", "Ciro"]} rows={topSelling.map((item) => ({ Kod: item.product.code, Ürün: item.product.name, Miktar: item.qty, Ciro: formatMoney(item.revenue) }))} />
      <ReportSection title="Ölü Stok (90 gün)" filename="olu-stok" headers={["Kod", "Ürün", "Miktar", "Değer"]} rows={deadStock.map((p) => ({ Kod: p.code, Ürün: p.name, Miktar: `${p.quantity} ${p.unit}`, Değer: formatMoney(p.quantity.toNumber() * p.costPrice.toNumber()) }))} />
      <ReportSection title="Günlük Kasa Defteri" filename="gunluk-kasa" headers={["Tarih", "Giriş", "Çıkış", "Net"]} rows={dailyCash.map((d) => ({ Tarih: d.date, Giriş: formatMoney(d.in), Çıkış: formatMoney(d.out), Net: formatMoney(d.net) }))} />
      <ReportSection title="Alacak Yaşlandırma" filename="yaslandirma" headers={["Dönem", "Tutar"]} rows={[{ Dönem: "0-30 gün", Tutar: formatMoney(aging.d0_30) }, { Dönem: "31-60 gün", Tutar: formatMoney(aging.d31_60) }, { Dönem: "61-90 gün", Tutar: formatMoney(aging.d61_90) }, { Dönem: "90+ gün", Tutar: formatMoney(aging.d90plus) }]} />
      <ReportSection title="Stok Durum" filename="stok-durum" headers={["Kod", "Ürün", "Miktar", "Değer"]} rows={products.map((p) => ({ Kod: p.code, Ürün: p.name, Miktar: `${p.quantity} ${p.unit}`, Değer: formatMoney(p.quantity.toNumber() * p.costPrice.toNumber()) }))} />
      <ReportSection title="Kasa Özeti" filename="kasa-ozet" headers={["Hesap", "Bakiye"]} rows={cashAccounts.map((a) => ({ Hesap: a.name, Bakiye: formatMoney(a.balance) }))} />
      <ReportSection title="Satış Özeti" filename="satis-ozet" headers={["Fiş No", "Cari", "Tarih", "Toplam"]} rows={sales.map((s) => ({ "Fiş No": s.number, Cari: s.contact.name, Tarih: s.date.toLocaleDateString("tr-TR"), Toplam: formatMoney(s.total) }))} />

      <Card>
        <h2 className="mb-2 text-lg font-semibold text-foreground">Veritabanı Yedekleme</h2>
        <p className="text-sm text-muted">VPS üzerinde <code className="rounded bg-surface-elevated px-1">scripts/backup.sh</code> ile günlük pg_dump yedek alınabilir.</p>
      </Card>
    </div>
  );
}
