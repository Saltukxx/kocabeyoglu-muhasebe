"use client";

import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { Invoice, Contact, InvoiceLine, Product } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { formatDateTime, formatMoney, invoiceTypeLabel } from "@/lib/money";

type InvoiceWithRelations = Invoice & {
  contact: Contact;
  lines: (InvoiceLine & { product: Product })[];
};

export function InvoicePrint({ invoice }: { invoice: InvoiceWithRelations }) {
  function handlePdf() {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text("Kocabeyoğlu Tekstil", 14, 18);
    doc.setFontSize(12);
    doc.text(`${invoiceTypeLabel(invoice.type)}: ${invoice.number}`, 14, 28);
    doc.text(`Cari: ${invoice.contact.name}`, 14, 36);
    doc.text(`Tarih: ${formatDateTime(invoice.date)}`, 14, 44);
    autoTable(doc, {
      startY: 52,
      head: [["Ürün", "Miktar", "KDV", "Toplam"]],
      body: invoice.lines.map((l) => [
        `${l.product.code} - ${l.product.name}`,
        `${l.quantity} ${l.product.unit}`,
        `%${l.vatRate}`,
        formatMoney(l.total),
      ]),
    });
    const finalY = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 80;
    doc.text(`Ara toplam: ${formatMoney(invoice.subtotal)}`, 14, finalY + 10);
    doc.text(`KDV: ${formatMoney(invoice.vatTotal)}`, 14, finalY + 18);
    doc.text(`Genel Toplam: ${formatMoney(invoice.total)}`, 14, finalY + 26);
    doc.save(`${invoice.number}.pdf`);
  }

  return (
    <div className="flex gap-3">
      <Button type="button" variant="outline" onClick={() => window.print()}>Yazdır</Button>
      <Button type="button" onClick={handlePdf}>PDF</Button>
    </div>
  );
}
