"use client";

import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { Button } from "@/components/ui/button";
import { formatDateTime, formatMoney } from "@/lib/money";

type ReportRow = Record<string, string | number>;

export function ReportExport({
  title,
  filename,
  headers,
  rows,
}: {
  title: string;
  filename: string;
  headers: string[];
  rows: ReportRow[];
}) {
  function exportCsv() {
    const csvHeaders = headers.join(";");
    const csvRows = rows
      .map((row) => headers.map((h) => String(row[h] ?? "")).join(";"))
      .join("\n");
    const blob = new Blob([`\uFEFF${csvHeaders}\n${csvRows}`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${filename}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function exportPdf() {
    const doc = new jsPDF();
    doc.setFontSize(14);
    doc.text("Kocabeyoğlu Tekstil", 14, 16);
    doc.setFontSize(11);
    doc.text(title, 14, 24);
    autoTable(doc, {
      startY: 30,
      head: [headers],
      body: rows.map((row) => headers.map((h) => String(row[h] ?? ""))),
    });
    doc.save(`${filename}.pdf`);
  }

  return (
    <div className="flex gap-2">
      <Button type="button" variant="outline" size="sm" onClick={exportCsv}>
        Excel (CSV)
      </Button>
      <Button type="button" size="sm" onClick={exportPdf}>
        PDF
      </Button>
    </div>
  );
}

export function formatReportMoney(value: number) {
  return formatMoney(value);
}

export function formatReportDate(value: Date | string) {
  return formatDateTime(value);
}
