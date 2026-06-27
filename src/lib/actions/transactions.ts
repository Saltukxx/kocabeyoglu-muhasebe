"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import {
  adjustStock,
  createCashTransfer,
  createExpense,
  createInvoice,
  createManualContactAdjustment,
  createPayment,
  createReturnInvoice,
  recordFire,
  undoTransaction,
} from "@/lib/services/business";
import {
  expenseSchema,
  fireSchema,
  invoiceSchema,
  manualContactAdjustmentSchema,
  paymentSchema,
  stockAdjustmentSchema,
  transferSchema,
} from "@/lib/validations";
import { serializeCashAccount, serializeContact, serializeOpenInvoice, serializeProduct } from "@/lib/serialize";
import { calculateLine, calculateInvoiceTotals } from "@/lib/services/invoice-utils";
import { requireSession } from "@/lib/actions/auth";

function revalidateAll() {
  revalidatePath("/");
  revalidatePath("/stok");
  revalidatePath("/cariler");
  revalidatePath("/kasa");
  revalidatePath("/raporlar");
}

async function parseInvoiceForm(formData: FormData, type: "SATIS" | "ALIS") {
  const linesRaw = formData.get("lines");
  let lines: { productId: string; quantity: number; unitPrice: number; vatRate: number }[] = [];
  try {
    lines = JSON.parse(linesRaw as string);
  } catch {
    return { error: "Geçersiz fiş satırları" as const };
  }

  const parsed = invoiceSchema.safeParse({
    contactId: formData.get("contactId"),
    date: formData.get("date") || undefined,
    note: formData.get("note") || undefined,
    collectPayment: formData.get("collectPayment") === "on",
    collectPaymentAmount: formData.get("collectPaymentAmount") || undefined,
    cashAccountId: formData.get("cashAccountId") || undefined,
    lines,
  });

  if (!parsed.success) return { error: parsed.error.issues[0]?.message as string };

  const calculated = parsed.data.lines.map((line) => calculateLine(line));
  const invoiceTotals = calculateInvoiceTotals(calculated);

  if (
    parsed.data.collectPayment &&
    parsed.data.collectPaymentAmount &&
    parsed.data.collectPaymentAmount > invoiceTotals.total + 0.001
  ) {
    return { error: "Tahsilat tutarı fiş toplamından fazla olamaz" as const };
  }

  const collectPayment =
    type === "SATIS" && parsed.data.collectPayment && parsed.data.cashAccountId
      ? {
          cashAccountId: parsed.data.cashAccountId,
          amount: parsed.data.collectPaymentAmount,
        }
      : undefined;

  try {
    const invoice = await createInvoice(type, parsed.data.contactId, parsed.data.lines, {
      date: parsed.data.date ? new Date(parsed.data.date) : undefined,
      note: parsed.data.note,
      collectPayment,
    });
    revalidateAll();
    return { success: true as const, id: invoice.id, number: invoice.number };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Fiş kaydedilemedi" };
  }
}

export async function createSaleAction(formData: FormData) {
  await requireSession();
  return parseInvoiceForm(formData, "SATIS");
}

export async function createPurchaseAction(formData: FormData) {
  await requireSession();
  return parseInvoiceForm(formData, "ALIS");
}

export async function createReturnAction(invoiceId: string) {
  await requireSession();
  try {
    const invoice = await createReturnInvoice(invoiceId);
    revalidateAll();
    return { success: true, id: invoice.id, number: invoice.number };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "İade oluşturulamadı" };
  }
}

export async function createCollectionAction(formData: FormData) {
  await requireSession();

  const parsed = paymentSchema.safeParse({
    contactId: formData.get("contactId"),
    cashAccountId: formData.get("cashAccountId"),
    amount: formData.get("amount"),
    invoiceId: formData.get("invoiceId") || undefined,
    description: formData.get("description") || undefined,
    date: formData.get("date") || undefined,
  });

  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  try {
    await createPayment("TAHSILAT", parsed.data.contactId, parsed.data.cashAccountId, parsed.data.amount, {
      description: parsed.data.description,
      date: parsed.data.date ? new Date(parsed.data.date) : undefined,
      invoiceId: parsed.data.invoiceId,
    });
    revalidateAll();
    return { success: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Tahsilat kaydedilemedi" };
  }
}

export async function createPaymentOutAction(formData: FormData) {
  await requireSession();

  const parsed = paymentSchema.safeParse({
    contactId: formData.get("contactId"),
    cashAccountId: formData.get("cashAccountId"),
    amount: formData.get("amount"),
    invoiceId: formData.get("invoiceId") || undefined,
    description: formData.get("description") || undefined,
    date: formData.get("date") || undefined,
  });

  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  try {
    await createPayment("ODEME", parsed.data.contactId, parsed.data.cashAccountId, parsed.data.amount, {
      description: parsed.data.description,
      date: parsed.data.date ? new Date(parsed.data.date) : undefined,
      invoiceId: parsed.data.invoiceId,
    });
    revalidateAll();
    return { success: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Ödeme kaydedilemedi" };
  }
}

export async function createManualContactAdjustmentAction(formData: FormData) {
  await requireSession();

  const parsed = manualContactAdjustmentSchema.safeParse({
    contactId: formData.get("contactId"),
    kind: formData.get("kind"),
    amount: formData.get("amount"),
    description: formData.get("description") || undefined,
    date: formData.get("date") || undefined,
  });

  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  try {
    await createManualContactAdjustment(
      parsed.data.contactId,
      parsed.data.kind,
      parsed.data.amount,
      {
        description: parsed.data.description,
        date: parsed.data.date ? new Date(parsed.data.date) : undefined,
      }
    );
    revalidateAll();
    revalidatePath(`/cariler/${parsed.data.contactId}`);
    return { success: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Kayıt oluşturulamadı" };
  }
}

export async function createExpenseAction(formData: FormData) {
  await requireSession();

  const parsed = expenseSchema.safeParse({
    cashAccountId: formData.get("cashAccountId"),
    amount: formData.get("amount"),
    description: formData.get("description"),
    category: formData.get("category") || undefined,
    date: formData.get("date") || undefined,
  });

  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  try {
    await createExpense(
      parsed.data.cashAccountId,
      parsed.data.amount,
      parsed.data.description,
      {
        date: parsed.data.date ? new Date(parsed.data.date) : undefined,
        category: parsed.data.category,
      }
    );
    revalidateAll();
    return { success: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Masraf kaydedilemedi" };
  }
}

export async function createTransferAction(formData: FormData) {
  await requireSession();

  const parsed = transferSchema.safeParse({
    fromAccountId: formData.get("fromAccountId"),
    toAccountId: formData.get("toAccountId"),
    amount: formData.get("amount"),
    description: formData.get("description") || undefined,
  });

  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  try {
    await createCashTransfer(
      parsed.data.fromAccountId,
      parsed.data.toAccountId,
      parsed.data.amount,
      parsed.data.description
    );
    revalidatePath("/kasa");
    return { success: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Transfer kaydedilemedi" };
  }
}

export async function adjustStockAction(formData: FormData) {
  await requireSession();

  const parsed = stockAdjustmentSchema.safeParse({
    productId: formData.get("productId"),
    quantity: formData.get("quantity"),
    description: formData.get("description") || undefined,
  });

  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  try {
    await adjustStock(parsed.data.productId, parsed.data.quantity, parsed.data.description);
    revalidatePath("/stok");
    revalidatePath("/");
    return { success: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Stok düzeltilemedi" };
  }
}

export async function recordFireAction(formData: FormData) {
  await requireSession();

  const parsed = fireSchema.safeParse({
    productId: formData.get("productId"),
    quantity: formData.get("quantity"),
    description: formData.get("description") || undefined,
  });

  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  try {
    await recordFire(parsed.data.productId, parsed.data.quantity, parsed.data.description);
    revalidatePath("/stok");
    return { success: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Fire kaydedilemedi" };
  }
}

export async function undoTransactionAction(transactionId: string) {
  await requireSession();

  try {
    await undoTransaction(transactionId);
    revalidateAll();
    return { success: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Geri alınamadı" };
  }
}

export async function getCashAccounts() {
  await requireSession();
  const accounts = await prisma.cashAccount.findMany({ orderBy: { name: "asc" } });
  return accounts.map(serializeCashAccount);
}

export async function getOpenInvoicesForContact(contactId: string) {
  await requireSession();
  const { getOpenInvoices } = await import("@/lib/services/business");
  const invoices = await getOpenInvoices(contactId);
  return invoices.map(serializeOpenInvoice);
}

export async function getInvoiceById(id: string) {
  await requireSession();
  return prisma.invoice.findUnique({
    where: { id },
    include: {
      contact: true,
      lines: { include: { product: true } },
      returnOfInvoice: true,
    },
  });
}

export async function getRecentContactsAction() {
  await requireSession();
  const { getRecentContacts } = await import("@/lib/services/business");
  const contacts = await getRecentContacts();
  return contacts.map(serializeContact);
}

export async function getRecentProductsAction() {
  await requireSession();
  const { getRecentProducts } = await import("@/lib/services/business");
  const products = await getRecentProducts();
  return products.map(serializeProduct);
}
