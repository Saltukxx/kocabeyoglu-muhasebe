import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { getOpenInvoices } from "@/lib/services/business";
import { buildRunningStatement } from "@/lib/services/statement";
import { serializeContact } from "@/lib/serialize";
import { ContactDetailForm } from "@/components/forms/contact-detail-form";
import { ContactAdjustmentForm } from "@/components/forms/contact-adjustment-form";
import { PageHeader } from "@/components/ui/page-header";
import { SectionCard } from "@/components/ui/section-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { contactTypeLabel, formatDateTime, formatMoney, invoiceStatusLabel, invoiceTypeLabel } from "@/lib/money";
import {
  DataTable,
  DataTableBody,
  DataTableCell,
  DataTableHead,
  DataTableHeaderCell,
  DataTableRow,
} from "@/components/ui/data-table";

export default async function ContactDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const contact = await prisma.contact.findUnique({
    where: { id },
    include: {
      transactions: { where: { undoneAt: null }, orderBy: { date: "asc" } },
      invoices: { orderBy: { date: "desc" }, take: 20 },
    },
  });

  if (!contact) notFound();

  const openInvoices = await getOpenInvoices(id);
  const cashCollections = await prisma.cashMovement.findMany({
    where: { contactId: id, type: { in: ["TAHSILAT", "ODEME"] } },
    orderBy: { date: "desc" },
    take: 30,
    include: { cashAccount: true, invoice: true },
  });
  const statement = buildRunningStatement(
    contact.openingBalance.toNumber(),
    contact.transactions.filter((t) => t.type !== "ACILIS"),
    contact.type,
    { excludeCashPayments: true, includeBalance: true }
  );
  const balanceLabel = contact.type === "MUSTERI" ? "Kalan Borç" : "Kalan Alacak";

  return (
    <div className="space-y-6">
      <PageHeader
        title={contact.name}
        description={`${contactTypeLabel(contact.type)} · ${contact.phone ?? "—"}`}
        action={
          <div className="flex flex-wrap items-center gap-3">
            <Link href={`/borc/yeni?contactId=${contact.id}`}>
              <Button variant="outline">Borç Ekle</Button>
            </Link>
            <Link href={`/tahsilat/yeni?contactId=${contact.id}`}>
              <Button variant="outline">Tahsilat</Button>
            </Link>
            <div className="text-right">
              <p className="text-xs text-muted">{balanceLabel}</p>
              <p className={`text-2xl font-semibold ${contact.balance.toNumber() >= 0 ? "text-success" : "text-danger"}`}>
                {formatMoney(Math.abs(contact.balance.toNumber()))}
              </p>
            </div>
          </div>
        }
      />

      <ContactDetailForm contact={serializeContact(contact)} />

      <SectionCard title="Manuel Borç / Alacak">
        <ContactAdjustmentForm
          contactId={contact.id}
          contactName={contact.name}
          contactType={contact.type}
          balance={contact.balance.toNumber()}
        />
      </SectionCard>

      {openInvoices.length > 0 ? (
        <SectionCard title="Açık Fişler">
          <DataTable minWidth={640}>
            <DataTableHead>
              <DataTableHeaderCell>No</DataTableHeaderCell>
              <DataTableHeaderCell>Tarih</DataTableHeaderCell>
              <DataTableHeaderCell>Toplam</DataTableHeaderCell>
              <DataTableHeaderCell>Ödenen</DataTableHeaderCell>
              <DataTableHeaderCell>Kalan</DataTableHeaderCell>
              <DataTableHeaderCell />
            </DataTableHead>
            <DataTableBody>
              {openInvoices.map((inv) => (
                <DataTableRow key={inv.id}>
                  <DataTableCell><Link href={`/fis/${inv.id}`} className="text-info hover:underline">{inv.number}</Link></DataTableCell>
                  <DataTableCell>{formatDateTime(inv.date)}</DataTableCell>
                  <DataTableCell>{formatMoney(inv.total)}</DataTableCell>
                  <DataTableCell>{formatMoney(inv.paid)}</DataTableCell>
                  <DataTableCell>{formatMoney(inv.total.toNumber() - inv.paid.toNumber())}</DataTableCell>
                  <DataTableCell>
                    <Link href={`/tahsilat/yeni?contactId=${contact.id}&invoiceId=${inv.id}`}>
                      <Button size="sm" variant="outline">Tahsilat</Button>
                    </Link>
                  </DataTableCell>
                </DataTableRow>
              ))}
            </DataTableBody>
          </DataTable>
        </SectionCard>
      ) : null}

      {cashCollections.length > 0 ? (
        <SectionCard title="Tahsilatlar / Ödemeler (Kasa)">
          <p className="mb-4 text-sm text-muted">
            Tahsilat ve ödemeler cari ekstrede görünmez; yalnızca kasa hareketlerinde yer alır.
          </p>
          <DataTable minWidth={720}>
            <DataTableHead>
              <DataTableHeaderCell>Tarih</DataTableHeaderCell>
              <DataTableHeaderCell>Tür</DataTableHeaderCell>
              <DataTableHeaderCell>Tutar</DataTableHeaderCell>
              <DataTableHeaderCell>Kasa</DataTableHeaderCell>
              <DataTableHeaderCell>Fiş</DataTableHeaderCell>
              <DataTableHeaderCell>Açıklama</DataTableHeaderCell>
            </DataTableHead>
            <DataTableBody>
              {cashCollections.map((m) => (
                <DataTableRow key={m.id}>
                  <DataTableCell>{formatDateTime(m.date)}</DataTableCell>
                  <DataTableCell>{m.type === "TAHSILAT" ? "Tahsilat" : "Ödeme"}</DataTableCell>
                  <DataTableCell className="font-medium">{formatMoney(m.amount)}</DataTableCell>
                  <DataTableCell>{m.cashAccount.name}</DataTableCell>
                  <DataTableCell>
                    {m.invoice ? (
                      <Link href={`/fis/${m.invoice.id}`} className="text-info hover:underline">
                        {m.invoice.number}
                      </Link>
                    ) : (
                      "—"
                    )}
                  </DataTableCell>
                  <DataTableCell>{m.description ?? "—"}</DataTableCell>
                </DataTableRow>
              ))}
            </DataTableBody>
          </DataTable>
        </SectionCard>
      ) : null}

      <SectionCard title="Cari Ekstre">
        <p className="mb-4 text-sm text-muted">
          Satış, alış ve manuel borç/alacak kayıtları. Tahsilatlar yalnızca yukarıdaki kasa listesinde görünür.
        </p>
        <DataTable minWidth={720}>
          <DataTableHead>
            <DataTableHeaderCell>Tarih</DataTableHeaderCell>
            <DataTableHeaderCell>İşlem</DataTableHeaderCell>
            <DataTableHeaderCell>Açıklama</DataTableHeaderCell>
            <DataTableHeaderCell>Borç</DataTableHeaderCell>
            <DataTableHeaderCell>Alacak</DataTableHeaderCell>
            <DataTableHeaderCell>Bakiye</DataTableHeaderCell>
          </DataTableHead>
          <DataTableBody>
            {statement.map((row, i) => (
              <DataTableRow key={i}>
                <DataTableCell>{row.date}</DataTableCell>
                <DataTableCell>{row.type}</DataTableCell>
                <DataTableCell>{row.description}</DataTableCell>
                <DataTableCell>{row.debit}</DataTableCell>
                <DataTableCell>{row.credit}</DataTableCell>
                <DataTableCell className="font-medium">{row.balance}</DataTableCell>
              </DataTableRow>
            ))}
          </DataTableBody>
        </DataTable>
      </SectionCard>

      <SectionCard title="Fişler">
        <DataTable minWidth={640}>
          <DataTableHead>
            <DataTableHeaderCell>No</DataTableHeaderCell>
            <DataTableHeaderCell>Tür</DataTableHeaderCell>
            <DataTableHeaderCell>Tarih</DataTableHeaderCell>
            <DataTableHeaderCell>Toplam</DataTableHeaderCell>
            <DataTableHeaderCell>Durum</DataTableHeaderCell>
          </DataTableHead>
          <DataTableBody>
            {contact.invoices.map((inv) => (
              <DataTableRow key={inv.id}>
                <DataTableCell><Link href={`/fis/${inv.id}`} className="text-info hover:underline">{inv.number}</Link></DataTableCell>
                <DataTableCell>{invoiceTypeLabel(inv.type)}</DataTableCell>
                <DataTableCell>{formatDateTime(inv.date)}</DataTableCell>
                <DataTableCell>{formatMoney(inv.total)}</DataTableCell>
                <DataTableCell><Badge variant="default">{invoiceStatusLabel(inv.status)}</Badge></DataTableCell>
              </DataTableRow>
            ))}
          </DataTableBody>
        </DataTable>
      </SectionCard>
    </div>
  );
}
