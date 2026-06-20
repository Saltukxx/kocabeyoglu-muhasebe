import { notFound } from "next/navigation";
import { getInvoiceById } from "@/lib/actions/transactions";
import { InvoicePrint } from "@/components/forms/invoice-print";
import { ReturnInvoiceButton } from "@/components/forms/return-invoice-button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { formatDateTime, formatMoney, invoiceStatusLabel, invoiceTypeLabel } from "@/lib/money";
import {
  DataTable,
  DataTableBody,
  DataTableCell,
  DataTableHead,
  DataTableHeaderCell,
  DataTableRow,
} from "@/components/ui/data-table";

function statusVariant(status: string): "success" | "warning" | "default" {
  if (status === "KAPALI") return "success";
  if (status === "KISMI") return "warning";
  return "default";
}

export default async function InvoiceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const invoice = await getInvoiceById(id);
  if (!invoice) notFound();

  const canReturn = invoice.type === "SATIS" || invoice.type === "ALIS";
  const remaining = invoice.total.toNumber() - invoice.paid.toNumber();

  return (
    <div className="space-y-6">
      <Card className="border-l-4 border-l-accent">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold text-foreground">{invoiceTypeLabel(invoice.type)}</h1>
              <Badge variant="accent">{invoice.number}</Badge>
              <Badge variant={statusVariant(invoice.status)}>{invoiceStatusLabel(invoice.status)}</Badge>
            </div>
            <p className="mt-2 text-muted">{invoice.contact.name} · {formatDateTime(invoice.date)}</p>
            {remaining > 0 && invoice.type === "SATIS" ? (
              <p className="mt-1 text-sm text-warning">Kalan: {formatMoney(remaining)}</p>
            ) : null}
          </div>
          <div className="flex gap-3 no-print">
            <ReturnInvoiceButton invoiceId={invoice.id} canReturn={canReturn} />
            <InvoicePrint invoice={invoice} />
          </div>
        </div>
      </Card>

      <DataTable minWidth={640}>
        <DataTableHead>
          <DataTableHeaderCell>Ürün</DataTableHeaderCell>
          <DataTableHeaderCell>Miktar</DataTableHeaderCell>
          <DataTableHeaderCell>Birim Fiyat</DataTableHeaderCell>
          <DataTableHeaderCell>KDV</DataTableHeaderCell>
          <DataTableHeaderCell>Toplam</DataTableHeaderCell>
        </DataTableHead>
        <DataTableBody>
          {invoice.lines.map((line) => (
            <DataTableRow key={line.id}>
              <DataTableCell>{line.product.code} — {line.product.name}</DataTableCell>
              <DataTableCell>{line.quantity.toString()} {line.product.unit}</DataTableCell>
              <DataTableCell>{formatMoney(line.unitPrice)}</DataTableCell>
              <DataTableCell>%{line.vatRate.toString()}</DataTableCell>
              <DataTableCell className="font-medium">{formatMoney(line.total)}</DataTableCell>
            </DataTableRow>
          ))}
        </DataTableBody>
      </DataTable>

      <Card className="text-right">
        <p className="text-sm text-muted">Ara toplam: {formatMoney(invoice.subtotal)}</p>
        <p className="text-sm text-muted">KDV: {formatMoney(invoice.vatTotal)}</p>
        <p className="mt-2 text-3xl font-semibold text-foreground">{formatMoney(invoice.total)}</p>
        {invoice.paid.toNumber() > 0 ? <p className="mt-1 text-sm text-success">Ödenen: {formatMoney(invoice.paid)}</p> : null}
      </Card>
    </div>
  );
}
