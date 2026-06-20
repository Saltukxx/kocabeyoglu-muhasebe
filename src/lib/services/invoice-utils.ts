import type { InvoiceStatus, InvoiceType } from "@prisma/client";

export const VAT_RATES = [1, 10, 20] as const;
export type VatRate = (typeof VAT_RATES)[number];

export type InvoiceLineCalc = {
  productId: string;
  quantity: number;
  unitPrice: number;
  vatRate: number;
};

export type CalculatedLine = InvoiceLineCalc & {
  subtotal: number;
  vatAmount: number;
  total: number;
};

export function calculateLine(line: InvoiceLineCalc): CalculatedLine {
  const subtotal = line.quantity * line.unitPrice;
  const vatAmount = subtotal * (line.vatRate / 100);
  return {
    ...line,
    subtotal,
    vatAmount,
    total: subtotal + vatAmount,
  };
}

export function calculateInvoiceTotals(lines: CalculatedLine[]) {
  const subtotal = lines.reduce((s, l) => s + l.subtotal, 0);
  const vatTotal = lines.reduce((s, l) => s + l.vatAmount, 0);
  return { subtotal, vatTotal, total: subtotal + vatTotal };
}

export function mergeInvoiceLines(lines: InvoiceLineCalc[]): InvoiceLineCalc[] {
  const map = new Map<string, InvoiceLineCalc>();
  for (const line of lines) {
    const key = `${line.productId}-${line.vatRate}-${line.unitPrice}`;
    const existing = map.get(key);
    if (existing) {
      existing.quantity += line.quantity;
    } else {
      map.set(key, { ...line });
    }
  }
  return Array.from(map.values());
}

export function aggregateStockNeeds(lines: InvoiceLineCalc[]) {
  const map = new Map<string, number>();
  for (const line of lines) {
    map.set(line.productId, (map.get(line.productId) ?? 0) + line.quantity);
  }
  return map;
}

export function invoiceStatusFromPaid(paid: number, total: number): InvoiceStatus {
  if (paid <= 0) return "ACIK";
  if (paid >= total) return "KAPALI";
  return "KISMI";
}

export function invoiceNumberPrefix(type: InvoiceType): string {
  const map: Record<InvoiceType, string> = {
    SATIS: "S",
    ALIS: "A",
    SATIS_IADE: "I",
    ALIS_IADE: "RI",
  };
  return map[type];
}

export function isReturnInvoice(type: InvoiceType): boolean {
  return type === "SATIS_IADE" || type === "ALIS_IADE";
}

export function isStockOut(type: InvoiceType): boolean {
  return type === "SATIS" || type === "ALIS_IADE";
}

export function balanceDeltaForInvoice(type: InvoiceType, total: number): number {
  switch (type) {
    case "SATIS":
      return total;
    case "ALIS":
      return -total;
    case "SATIS_IADE":
      return -total;
    case "ALIS_IADE":
      return total;
  }
}

export function transactionTypeForInvoice(type: InvoiceType) {
  if (type === "SATIS" || type === "SATIS_IADE") return type === "SATIS" ? "SATIS" : "SATIS";
  return type === "ALIS" ? "ALIS" : "ALIS";
}
