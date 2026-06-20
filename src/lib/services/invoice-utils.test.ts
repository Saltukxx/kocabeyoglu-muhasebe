import { describe, expect, it } from "vitest";
import {
  aggregateStockNeeds,
  calculateInvoiceTotals,
  calculateLine,
  invoiceStatusFromPaid,
  mergeInvoiceLines,
} from "@/lib/services/invoice-utils";

describe("calculateLine", () => {
  it("calculates VAT correctly at 10%", () => {
    const line = calculateLine({ productId: "p1", quantity: 10, unitPrice: 100, vatRate: 10 });
    expect(line.subtotal).toBe(1000);
    expect(line.vatAmount).toBe(100);
    expect(line.total).toBe(1100);
  });

  it("calculates VAT at 1%", () => {
    const line = calculateLine({ productId: "p1", quantity: 5, unitPrice: 200, vatRate: 1 });
    expect(line.vatAmount).toBe(10);
    expect(line.total).toBe(1010);
  });
});

describe("calculateInvoiceTotals", () => {
  it("sums multiple lines", () => {
    const lines = [
      calculateLine({ productId: "a", quantity: 1, unitPrice: 100, vatRate: 10 }),
      calculateLine({ productId: "b", quantity: 2, unitPrice: 50, vatRate: 20 }),
    ];
    const totals = calculateInvoiceTotals(lines);
    expect(totals.subtotal).toBe(200);
    expect(totals.vatTotal).toBe(30);
    expect(totals.total).toBe(230);
  });
});

describe("mergeInvoiceLines", () => {
  it("merges same product with same vat and price", () => {
    const merged = mergeInvoiceLines([
      { productId: "p1", quantity: 2, unitPrice: 10, vatRate: 10 },
      { productId: "p1", quantity: 3, unitPrice: 10, vatRate: 10 },
    ]);
    expect(merged).toHaveLength(1);
    expect(merged[0].quantity).toBe(5);
  });
});

describe("aggregateStockNeeds", () => {
  it("sums quantities per product", () => {
    const map = aggregateStockNeeds([
      { productId: "p1", quantity: 2, unitPrice: 10, vatRate: 10 },
      { productId: "p1", quantity: 3, unitPrice: 10, vatRate: 10 },
      { productId: "p2", quantity: 1, unitPrice: 5, vatRate: 10 },
    ]);
    expect(map.get("p1")).toBe(5);
    expect(map.get("p2")).toBe(1);
  });
});

describe("invoiceStatusFromPaid", () => {
  it("returns correct status", () => {
    expect(invoiceStatusFromPaid(0, 100)).toBe("ACIK");
    expect(invoiceStatusFromPaid(50, 100)).toBe("KISMI");
    expect(invoiceStatusFromPaid(100, 100)).toBe("KAPALI");
    expect(invoiceStatusFromPaid(150, 100)).toBe("KAPALI");
  });
});
