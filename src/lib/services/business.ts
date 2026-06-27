import { prisma } from "@/lib/db";
import type {
  CashMovementType,
  ExpenseCategory,
  InvoiceType,
  Prisma,
  StockMovementType,
  TransactionType,
} from "@prisma/client";
import {
  aggregateStockNeeds,
  balanceDeltaForInvoice,
  calculateInvoiceTotals,
  calculateLine,
  invoiceNumberPrefix,
  invoiceStatusFromPaid,
  isReturnInvoice,
  isStockOut,
  mergeInvoiceLines,
  type InvoiceLineCalc,
} from "@/lib/services/invoice-utils";
import { manualEntryType, transactionBalanceDelta } from "@/lib/services/contact-balance";

async function nextInvoiceNumber(
  tx: Prisma.TransactionClient,
  type: InvoiceType,
  date: Date
): Promise<string> {
  const year = date.getFullYear();
  const key = invoiceNumberPrefix(type);
  const seq = await tx.invoiceNumberSequence.upsert({
    where: { type_year: { type: key, year } },
    create: { type: key, year, counter: 1 },
    update: { counter: { increment: 1 } },
  });
  return `${key}${year}-${String(seq.counter).padStart(4, "0")}`;
}

export type CreateInvoiceOptions = {
  date?: Date;
  note?: string;
  returnOfInvoiceId?: string;
  collectPayment?: { cashAccountId: string; amount?: number };
};

export async function createInvoice(
  type: InvoiceType,
  contactId: string,
  lines: InvoiceLineCalc[],
  options?: CreateInvoiceOptions
) {
  const contact = await prisma.contact.findUnique({ where: { id: contactId } });
  if (!contact) throw new Error("Cari bulunamadı");

  const merged = mergeInvoiceLines(lines);
  const calculated = merged.map(calculateLine);
  const totals = calculateInvoiceTotals(calculated);
  const stockNeeds = aggregateStockNeeds(merged);

  const products = await prisma.product.findMany({
    where: { id: { in: [...stockNeeds.keys()] } },
  });
  const productMap = new Map(products.map((p) => [p.id, p]));

  for (const [productId] of stockNeeds) {
    if (!productMap.get(productId)) throw new Error("Ürün bulunamadı");
  }

  const stockType: StockMovementType = isStockOut(type) ? "CIKIS" : "GIRIS";
  const balanceDelta = balanceDeltaForInvoice(type, totals.total);
  const txType: TransactionType = type === "SATIS" || type === "SATIS_IADE" ? "SATIS" : "ALIS";
  const invoiceDate = options?.date ?? new Date();

  return prisma.$transaction(async (tx) => {
    const number = await nextInvoiceNumber(tx, type, invoiceDate);

    const invoice = await tx.invoice.create({
      data: {
        number,
        type,
        contactId,
        date: invoiceDate,
        subtotal: totals.subtotal,
        vatTotal: totals.vatTotal,
        total: totals.total,
        status: "ACIK",
        note: options?.note,
        returnOfInvoiceId: options?.returnOfInvoiceId,
        lines: {
          create: calculated.map((line) => ({
            productId: line.productId,
            quantity: line.quantity,
            unitPrice: line.unitPrice,
            vatRate: line.vatRate,
            subtotal: line.subtotal,
            vatAmount: line.vatAmount,
            total: line.total,
          })),
        },
      },
      include: { lines: { include: { product: true } }, contact: true },
    });

    for (const line of merged) {
      const qtyDelta = isStockOut(type) ? -line.quantity : line.quantity;
      await tx.product.update({
        where: { id: line.productId },
        data: {
          quantity: { increment: qtyDelta },
          ...(type === "ALIS" ? { costPrice: line.unitPrice } : {}),
        },
      });
      await tx.stockMovement.create({
        data: {
          productId: line.productId,
          type: stockType,
          quantity: line.quantity,
          reference: number,
          description: `${type} fişi`,
        },
      });
    }

    await tx.contact.update({
      where: { id: contactId },
      data: { balance: { increment: balanceDelta } },
    });

    await tx.transaction.create({
      data: {
        contactId,
        type: txType,
        amount: totals.total,
        description: `${isReturnInvoice(type) ? "İade" : type} fişi ${number}`,
        invoiceId: invoice.id,
        date: invoiceDate,
      },
    });

    if (options?.collectPayment && (type === "SATIS" || type === "SATIS_IADE")) {
      const payAmount = Math.min(options.collectPayment.amount ?? totals.total, totals.total);
      await createPaymentInTx(tx, "TAHSILAT", contactId, options.collectPayment.cashAccountId, payAmount, {
        invoiceId: invoice.id,
        date: invoiceDate,
        description: `${number} peşin tahsilat`,
      });
    }

    return invoice;
  });
}

async function createPaymentInTx(
  tx: Prisma.TransactionClient,
  type: "TAHSILAT" | "ODEME",
  contactId: string,
  cashAccountId: string,
  amount: number,
  options?: {
    description?: string;
    date?: Date;
    invoiceId?: string;
    skipContactTransaction?: boolean;
  }
) {
  const contact = await tx.contact.findUnique({ where: { id: contactId } });
  if (!contact) throw new Error("Cari bulunamadı");

  const cashType: CashMovementType = type;
  const contactDelta = type === "TAHSILAT" ? -amount : amount;
  const cashDelta = type === "TAHSILAT" ? amount : -amount;

  const movement = await tx.cashMovement.create({
    data: {
      cashAccountId,
      type: cashType,
      amount,
      contactId,
      invoiceId: options?.invoiceId,
      description:
        options?.description ??
        (type === "TAHSILAT" ? `${contact.name} tahsilat` : `${contact.name} ödeme`),
      date: options?.date ?? new Date(),
    },
  });

  await tx.cashAccount.update({
    where: { id: cashAccountId },
    data: { balance: { increment: cashDelta } },
  });

  await tx.contact.update({
    where: { id: contactId },
    data: { balance: { increment: contactDelta } },
  });

  if (options?.invoiceId) {
    const invoice = await tx.invoice.findUnique({ where: { id: options.invoiceId } });
    if (invoice) {
      const remaining = invoice.total.toNumber() - invoice.paid.toNumber();
      if (amount > remaining + 0.001) {
        throw new Error(`Kalan tutardan fazla tahsilat yapılamaz (kalan: ${remaining.toFixed(2)} ₺)`);
      }
      const newPaid = invoice.paid.toNumber() + amount;
      await tx.invoice.update({
        where: { id: options.invoiceId },
        data: {
          paid: newPaid,
          status: invoiceStatusFromPaid(newPaid, invoice.total.toNumber()),
        },
      });
    }
  }

  if (!options?.skipContactTransaction) {
    await tx.transaction.create({
      data: {
        contactId,
        type,
        amount,
        description: movement.description,
        cashMovementId: movement.id,
        invoiceId: options?.invoiceId,
        date: options?.date ?? new Date(),
      },
    });
  }

  return movement;
}

export async function createPayment(
  type: "TAHSILAT" | "ODEME",
  contactId: string,
  cashAccountId: string,
  amount: number,
  options?: { description?: string; date?: Date; invoiceId?: string }
) {
  const cashAccount = await prisma.cashAccount.findUnique({ where: { id: cashAccountId } });
  if (!cashAccount) throw new Error("Kasa hesabı bulunamadı");

  return prisma.$transaction((tx) =>
    createPaymentInTx(tx, type, contactId, cashAccountId, amount, options)
  );
}

export async function createManualContactAdjustment(
  contactId: string,
  kind: "BORC" | "ALACAK",
  amount: number,
  options?: { description?: string; date?: Date }
) {
  const contact = await prisma.contact.findUnique({ where: { id: contactId } });
  if (!contact) throw new Error("Cari bulunamadı");

  const txType = manualEntryType(kind);
  const balanceDelta = transactionBalanceDelta(txType, amount, contact.type);
  const defaultDescription =
    kind === "BORC" ? `${contact.name} — manuel borç` : `${contact.name} — manuel alacak`;

  return prisma.$transaction(async (tx) => {
    await tx.contact.update({
      where: { id: contactId },
      data: { balance: { increment: balanceDelta } },
    });

    await tx.transaction.create({
      data: {
        contactId,
        type: txType,
        amount,
        description: options?.description?.trim() || defaultDescription,
        date: options?.date ?? new Date(),
      },
    });
  });
}

export async function createExpense(
  cashAccountId: string,
  amount: number,
  description: string,
  options?: { date?: Date; category?: ExpenseCategory }
) {
  return prisma.$transaction(async (tx) => {
    const movement = await tx.cashMovement.create({
      data: {
        cashAccountId,
        type: "MASRAF",
        amount,
        description,
        expenseCategory: options?.category ?? "DIGER",
        date: options?.date ?? new Date(),
      },
    });

    await tx.cashAccount.update({
      where: { id: cashAccountId },
      data: { balance: { decrement: amount } },
    });

    return movement;
  });
}

export async function createCashTransfer(
  fromAccountId: string,
  toAccountId: string,
  amount: number,
  description?: string
) {
  if (fromAccountId === toAccountId) throw new Error("Kaynak ve hedef hesap farklı olmalı");

  return prisma.$transaction(async (tx) => {
    const pairId = crypto.randomUUID();
    const desc = description ?? "Kasa transferi";

    await tx.cashMovement.create({
      data: {
        cashAccountId: fromAccountId,
        type: "TRANSFER",
        amount,
        description: `${desc} (çıkış)`,
        transferPairId: pairId,
      },
    });
    await tx.cashMovement.create({
      data: {
        cashAccountId: toAccountId,
        type: "TRANSFER",
        amount,
        description: `${desc} (giriş)`,
        transferPairId: pairId,
      },
    });

    await tx.cashAccount.update({
      where: { id: fromAccountId },
      data: { balance: { decrement: amount } },
    });
    await tx.cashAccount.update({
      where: { id: toAccountId },
      data: { balance: { increment: amount } },
    });
  });
}

export async function recordFire(productId: string, quantity: number, description?: string) {
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) throw new Error("Ürün bulunamadı");
  if (product.quantity.toNumber() < quantity) throw new Error("Yetersiz stok");

  return prisma.$transaction(async (tx) => {
    await tx.product.update({
      where: { id: productId },
      data: { quantity: { decrement: quantity } },
    });
    return tx.stockMovement.create({
      data: {
        productId,
        type: "FIRE",
        quantity,
        description: description ?? "Fire kaydı",
      },
    });
  });
}

export async function adjustStock(productId: string, newQuantity: number, description?: string) {
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) throw new Error("Ürün bulunamadı");

  const diff = newQuantity - product.quantity.toNumber();
  if (diff === 0) return product;

  return prisma.$transaction(async (tx) => {
    const updated = await tx.product.update({
      where: { id: productId },
      data: { quantity: newQuantity },
    });
    await tx.stockMovement.create({
      data: {
        productId,
        type: "DUZELTME",
        quantity: Math.abs(diff),
        description: description ?? `Stok düzeltme: ${diff > 0 ? "+" : ""}${diff}`,
      },
    });
    return updated;
  });
}

export async function createReturnInvoice(originalInvoiceId: string) {
  const original = await prisma.invoice.findUnique({
    where: { id: originalInvoiceId },
    include: { lines: true },
  });
  if (!original) throw new Error("Orijinal fiş bulunamadı");

  const returnType: InvoiceType =
    original.type === "SATIS" ? "SATIS_IADE" : original.type === "ALIS" ? "ALIS_IADE" : original.type;

  if (returnType !== "SATIS_IADE" && returnType !== "ALIS_IADE") {
    throw new Error("Bu fiş iade edilemez");
  }

  const lines: InvoiceLineCalc[] = original.lines.map((l) => ({
    productId: l.productId,
    quantity: l.quantity.toNumber(),
    unitPrice: l.unitPrice.toNumber(),
    vatRate: l.vatRate.toNumber(),
  }));

  return createInvoice(returnType, original.contactId, lines, {
    date: new Date(),
    note: `${original.number} iadesi`,
    returnOfInvoiceId: original.id,
  });
}

export async function undoTransaction(transactionId: string) {
  const transaction = await prisma.transaction.findUnique({
    where: { id: transactionId },
    include: { invoice: { include: { lines: true } }, cashMovement: true },
  });

  if (!transaction) throw new Error("İşlem bulunamadı");
  if (transaction.undoneAt) throw new Error("İşlem zaten geri alınmış");
  if (!transaction.canUndo) throw new Error("Bu işlem geri alınamaz");

  const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
  if (transaction.createdAt < fiveMinutesAgo) {
    throw new Error("Geri alma süresi doldu (5 dakika)");
  }

  const amount = transaction.amount.toNumber();

  return prisma.$transaction(async (tx) => {
    if (transaction.invoice) {
      const invoice = transaction.invoice;
      for (const line of invoice.lines) {
        const qtyDelta = isStockOut(invoice.type)
          ? line.quantity.toNumber()
          : -line.quantity.toNumber();
        await tx.product.update({
          where: { id: line.productId },
          data: { quantity: { increment: qtyDelta } },
        });
      }
      await tx.stockMovement.deleteMany({ where: { reference: invoice.number } });
      const balanceDelta = -balanceDeltaForInvoice(invoice.type, amount);
      await tx.contact.update({
        where: { id: transaction.contactId! },
        data: { balance: { increment: balanceDelta } },
      });
      await tx.invoice.delete({ where: { id: invoice.id } });
    } else if (transaction.type === "TAHSILAT" || transaction.type === "ODEME") {
      const movement = transaction.cashMovement;
      if (movement) {
        const cashDelta = transaction.type === "TAHSILAT" ? -amount : amount;
        await tx.cashAccount.update({
          where: { id: movement.cashAccountId },
          data: { balance: { increment: cashDelta } },
        });
        if (movement.invoiceId) {
          const inv = await tx.invoice.findUnique({ where: { id: movement.invoiceId } });
          if (inv) {
            const newPaid = Math.max(0, inv.paid.toNumber() - amount);
            await tx.invoice.update({
              where: { id: movement.invoiceId },
              data: {
                paid: newPaid,
                status: invoiceStatusFromPaid(newPaid, inv.total.toNumber()),
              },
            });
          }
        }
        await tx.cashMovement.delete({ where: { id: movement.id } });
      }
      const contactDelta = transaction.type === "TAHSILAT" ? amount : -amount;
      await tx.contact.update({
        where: { id: transaction.contactId! },
        data: { balance: { increment: contactDelta } },
      });
    } else if (transaction.type === "MANUEL_BORC" || transaction.type === "MANUEL_ALACAK") {
      const contact = await tx.contact.findUnique({ where: { id: transaction.contactId! } });
      if (!contact) throw new Error("Cari bulunamadı");
      const contactDelta = -transactionBalanceDelta(transaction.type, amount, contact.type);
      await tx.contact.update({
        where: { id: transaction.contactId! },
        data: { balance: { increment: contactDelta } },
      });
    }

    await tx.transaction.update({
      where: { id: transactionId },
      data: { undoneAt: new Date(), canUndo: false },
    });
  });
}

export async function getOpenInvoices(contactId?: string) {
  return prisma.invoice.findMany({
    where: {
      contactId,
      status: { in: ["ACIK", "KISMI"] },
      type: { in: ["SATIS", "ALIS"] },
    },
    include: { contact: true },
    orderBy: { date: "desc" },
  });
}

export async function getRecentContacts(limit = 5) {
  const txs = await prisma.transaction.findMany({
    where: { contactId: { not: null }, undoneAt: null },
    orderBy: { createdAt: "desc" },
    take: 20,
    distinct: ["contactId"],
    include: { contact: true },
  });
  return txs.map((t) => t.contact!).filter(Boolean).slice(0, limit);
}

const WALK_IN_CONTACT_NAME = "Perakende Müşteri";

export async function getWalkInContact() {
  const existing = await prisma.contact.findFirst({ where: { name: WALK_IN_CONTACT_NAME } });
  if (existing) return existing;

  return prisma.contact.create({
    data: { name: WALK_IN_CONTACT_NAME, type: "MUSTERI" },
  });
}

export async function getRecentProducts(limit = 8) {
  const lines = await prisma.invoiceLine.findMany({
    orderBy: { invoice: { createdAt: "desc" } },
    take: limit,
    include: { product: true },
    distinct: ["productId"],
  });
  return lines.map((l) => l.product);
}

export async function getDashboardStats() {
  const [cashAccounts, contacts, recentTransactions, openInvoices] = await Promise.all([
    prisma.cashAccount.findMany(),
    prisma.contact.findMany(),
    prisma.transaction.findMany({
      where: { undoneAt: null },
      orderBy: { createdAt: "desc" },
      take: 10,
      include: { contact: true, invoice: true },
    }),
    prisma.invoice.findMany({
      where: { status: { in: ["ACIK", "KISMI"] }, type: { in: ["SATIS", "ALIS"] } },
    }),
  ]);

  const totalCash = cashAccounts.reduce((sum, a) => sum + a.balance.toNumber(), 0);
  const totalReceivable = contacts
    .filter((c) => c.balance.toNumber() > 0)
    .reduce((sum, c) => sum + c.balance.toNumber(), 0);
  const totalPayable = contacts
    .filter((c) => c.balance.toNumber() < 0)
    .reduce((sum, c) => sum + Math.abs(c.balance.toNumber()), 0);
  const totalOpenInvoices = openInvoices.reduce(
    (sum, inv) => sum + (inv.total.toNumber() - inv.paid.toNumber()),
    0
  );

  const highBalanceContacts = contacts
    .filter((c) => Math.abs(c.balance.toNumber()) > 0)
    .sort((a, b) => Math.abs(b.balance.toNumber()) - Math.abs(a.balance.toNumber()))
    .slice(0, 5);

  const products = await prisma.product.findMany({
    select: { id: true, name: true, quantity: true, minStock: true, unit: true },
    orderBy: { quantity: "asc" },
  });
  const lowStock = products
    .filter((p) => p.quantity.toNumber() <= p.minStock.toNumber())
    .slice(0, 10)
    .map((p) => ({
      id: p.id,
      name: p.name,
      quantity: p.quantity.toNumber(),
      minStock: p.minStock.toNumber(),
      unit: p.unit,
    }));

  return {
    totalCash,
    totalReceivable,
    totalPayable,
    totalOpenInvoices,
    cashAccounts,
    lowStockProducts: lowStock,
    highBalanceContacts,
    recentTransactions,
    openInvoiceCount: openInvoices.length,
  };
}

export async function getTopSellingProducts(from: Date, to: Date, limit = 10) {
  const lines = await prisma.invoiceLine.findMany({
    where: {
      invoice: { type: "SATIS", date: { gte: from, lte: to }, status: { not: "ACIK" } },
    },
    include: { product: true },
  });

  const map = new Map<string, { product: (typeof lines)[0]["product"]; qty: number; revenue: number }>();
  for (const line of lines) {
    const existing = map.get(line.productId);
    const qty = line.quantity.toNumber();
    const rev = line.total.toNumber();
    if (existing) {
      existing.qty += qty;
      existing.revenue += rev;
    } else {
      map.set(line.productId, { product: line.product, qty, revenue: rev });
    }
  }

  return [...map.values()].sort((a, b) => b.revenue - a.revenue).slice(0, limit);
}

export async function getDeadStock(days = 90) {
  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const products = await prisma.product.findMany({
    where: { quantity: { gt: 0 } },
    include: {
      stockMovements: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  });
  return products.filter(
    (p) => !p.stockMovements[0] || p.stockMovements[0].createdAt < cutoff
  );
}

export async function getProfitSummary(from: Date, to: Date) {
  const lines = await prisma.invoiceLine.findMany({
    where: { invoice: { type: "SATIS", date: { gte: from, lte: to } } },
    include: { product: true },
  });
  let revenue = 0;
  let cost = 0;
  for (const line of lines) {
    revenue += line.total.toNumber();
    cost += line.quantity.toNumber() * line.product.costPrice.toNumber();
  }
  return { revenue, cost, profit: revenue - cost };
}

export async function getDailyCashBook(from: Date, to: Date) {
  const movements = await prisma.cashMovement.findMany({
    where: { date: { gte: from, lte: to } },
    orderBy: { date: "asc" },
  });
  const byDay = new Map<string, { in: number; out: number }>();
  for (const m of movements) {
    const day = m.date.toISOString().slice(0, 10);
    const entry = byDay.get(day) ?? { in: 0, out: 0 };
    if (m.type === "TAHSILAT") entry.in += m.amount.toNumber();
    else entry.out += m.amount.toNumber();
    byDay.set(day, entry);
  }
  return [...byDay.entries()].map(([date, v]) => ({ date, in: v.in, out: v.out, net: v.in - v.out }));
}

export async function getAgingReport() {
  const now = new Date();
  const open = await prisma.invoice.findMany({
    where: { status: { in: ["ACIK", "KISMI"] }, type: "SATIS" },
    include: { contact: true },
  });

  const buckets = { d0_30: 0, d31_60: 0, d61_90: 0, d90plus: 0 };
  for (const inv of open) {
    const remaining = inv.total.toNumber() - inv.paid.toNumber();
    const days = Math.floor((now.getTime() - inv.date.getTime()) / (86400000));
    if (days <= 30) buckets.d0_30 += remaining;
    else if (days <= 60) buckets.d31_60 += remaining;
    else if (days <= 90) buckets.d61_90 += remaining;
    else buckets.d90plus += remaining;
  }
  return buckets;
}
