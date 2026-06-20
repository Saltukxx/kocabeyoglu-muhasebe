import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { getOpenInvoices } from "@/lib/services/business";
import { buildRunningStatement } from "@/lib/services/statement";
import { serializeContact } from "@/lib/serialize";
import { ContactDetailForm } from "@/components/forms/contact-detail-form";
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
  const statement = buildRunningStatement(
    contact.openingBalance.toNumber(),
    contact.transactions.filter((t) => t.type !== "ACILIS")
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={contact.name}
        description={`${contactTypeLabel(contact.type)} · ${contact.phone ?? "—"}`}
        action={
          <p className={`text-2xl font-semibold ${contact.balance.toNumber() >= 0 ? "text-success" : "text-danger"}`}>
            {formatMoney(contact.balance)}
          </p>
        }
      />

      <ContactDetailForm contact={serializeContact(contact)} />

      {openInvoices.length > 0 ? (
        <SectionCard title="Açık Fişler">
          <DataTable minWidth={640}>
            <DataTableHead>
              <DataTableHeaderCell>No</DataTableHeaderCell>
              <DataTableHeaderCell>Tarih</DataTableHeaderCell>
              <DataTableHeaderCell>Toplam</DataTableHeaderCell>
              <DataTableHeaderCell>Kalan</DataTableHeaderCell>
              <DataTableHeaderCell />
            </DataTableHead>
            <DataTableBody>
              {openInvoices.map((inv) => (
                <DataTableRow key={inv.id}>
                  <DataTableCell><Link href={`/fis/${inv.id}`} className="text-info hover:underline">{inv.number}</Link></DataTableCell>
                  <DataTableCell>{formatDateTime(inv.date)}</DataTableCell>
                  <DataTableCell>{formatMoney(inv.total)}</DataTableCell>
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

      <SectionCard title="Cari Ekstre">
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
