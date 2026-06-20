"use server";

import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { contactSchema, productSchema, userSchema } from "@/lib/validations";
import { serializeContact, serializeProduct } from "@/lib/serialize";
import { requireAdmin, requireSession } from "@/lib/actions/auth";

export async function createContactAction(formData: FormData) {
  await requireSession();

  const parsed = contactSchema.safeParse({
    name: formData.get("name"),
    type: formData.get("type"),
    phone: formData.get("phone") || undefined,
    note: formData.get("note") || undefined,
    openingBalance: formData.get("openingBalance") || 0,
    taxNumber: formData.get("taxNumber") || undefined,
    taxOffice: formData.get("taxOffice") || undefined,
    address: formData.get("address") || undefined,
  });

  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const { openingBalance = 0, ...data } = parsed.data;

  const contact = await prisma.$transaction(async (tx) => {
    const created = await tx.contact.create({
      data: {
        ...data,
        openingBalance,
        balance: openingBalance,
      },
    });

    if (openingBalance !== 0) {
      await tx.transaction.create({
        data: {
          contactId: created.id,
          type: "ACILIS",
          amount: Math.abs(openingBalance),
          description: "Devir bakiyesi",
          date: new Date(),
        },
      });
    }

    return created;
  });

  revalidatePath("/cariler");
  revalidatePath("/");
  return { success: true, id: contact.id };
}

export async function updateContactAction(id: string, formData: FormData) {
  await requireSession();

  const parsed = contactSchema.safeParse({
    name: formData.get("name"),
    type: formData.get("type"),
    phone: formData.get("phone") || undefined,
    note: formData.get("note") || undefined,
    taxNumber: formData.get("taxNumber") || undefined,
    taxOffice: formData.get("taxOffice") || undefined,
    address: formData.get("address") || undefined,
  });

  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const { openingBalance: _, ...data } = parsed.data;
  await prisma.contact.update({ where: { id }, data });
  revalidatePath("/cariler");
  revalidatePath(`/cariler/${id}`);
  return { success: true };
}

export async function deleteContactAction(id: string) {
  await requireSession();

  const contact = await prisma.contact.findUnique({
    where: { id },
    include: { _count: { select: { invoices: true, transactions: true } } },
  });

  if (!contact) return { error: "Cari bulunamadı" };
  if (contact._count.invoices > 0 || contact._count.transactions > 0) {
    return { error: "Hareketli cari silinemez" };
  }

  await prisma.contact.delete({ where: { id } });
  revalidatePath("/cariler");
  return { success: true };
}

export async function searchContacts(query: string) {
  await requireSession();
  const contacts = await prisma.contact.findMany({
    where: {
      OR: [{ name: { contains: query } }, { phone: { contains: query } }],
    },
    orderBy: { name: "asc" },
    take: 20,
  });
  return contacts.map(serializeContact);
}

export async function createProductAction(formData: FormData) {
  await requireSession();

  const parsed = productSchema.safeParse({
    code: formData.get("code"),
    name: formData.get("name"),
    unit: formData.get("unit"),
    color: formData.get("color") || undefined,
    barcode: formData.get("barcode") || undefined,
    width: formData.get("width") || undefined,
    lotNumber: formData.get("lotNumber") || undefined,
    supplierCode: formData.get("supplierCode") || undefined,
    quantity: formData.get("quantity") ?? 0,
    minStock: formData.get("minStock"),
    unitPrice: formData.get("unitPrice"),
    costPrice: formData.get("costPrice") || 0,
    defaultVatRate: formData.get("defaultVatRate") || 10,
  });

  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  try {
    const product = await prisma.product.create({ data: parsed.data });
    revalidatePath("/stok");
    return { success: true, id: product.id };
  } catch {
    return { error: "Bu ürün kodu zaten kullanılıyor" };
  }
}

export async function updateProductAction(id: string, formData: FormData) {
  await requireSession();

  const parsed = productSchema.safeParse({
    code: formData.get("code"),
    name: formData.get("name"),
    unit: formData.get("unit"),
    color: formData.get("color") || undefined,
    barcode: formData.get("barcode") || undefined,
    width: formData.get("width") || undefined,
    lotNumber: formData.get("lotNumber") || undefined,
    supplierCode: formData.get("supplierCode") || undefined,
    minStock: formData.get("minStock"),
    unitPrice: formData.get("unitPrice"),
    costPrice: formData.get("costPrice") || 0,
    defaultVatRate: formData.get("defaultVatRate") || 10,
  });

  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const { quantity: _, ...data } = parsed.data as typeof parsed.data & { quantity?: number };

  try {
    await prisma.product.update({ where: { id }, data });
    revalidatePath("/stok");
    revalidatePath(`/stok/${id}`);
    return { success: true };
  } catch {
    return { error: "Bu ürün kodu zaten kullanılıyor" };
  }
}

export async function searchProducts(query: string) {
  await requireSession();
  const products = await prisma.product.findMany({
    where: {
      OR: [
        { name: { contains: query } },
        { code: { contains: query } },
        { color: { contains: query } },
        { barcode: { contains: query } },
      ],
    },
    orderBy: { name: "asc" },
    take: 20,
  });
  return products.map(serializeProduct);
}

export async function findProductByBarcode(barcode: string) {
  await requireSession();
  const product = await prisma.product.findFirst({
    where: { OR: [{ barcode }, { code: barcode }] },
  });
  return product ? serializeProduct(product) : null;
}

export async function importProductsCsv(csvText: string) {
  await requireAdmin();

  const lines = csvText.trim().split("\n").slice(1);
  let count = 0;

  for (const line of lines) {
    const [code, name, unit, unitPrice, quantity] = line.split(";").map((s) => s.trim());
    if (!code || !name) continue;
    await prisma.product.upsert({
      where: { code },
      create: {
        code,
        name,
        unit: unit || "adet",
        unitPrice: Number(unitPrice) || 0,
        quantity: Number(quantity) || 0,
      },
      update: { name, unit: unit || "adet", unitPrice: Number(unitPrice) || 0 },
    });
    count++;
  }

  revalidatePath("/stok");
  return { success: true, count };
}

export async function importContactsCsv(csvText: string) {
  await requireAdmin();

  const lines = csvText.trim().split("\n").slice(1);
  let count = 0;

  for (const line of lines) {
    const [name, type, phone] = line.split(";").map((s) => s.trim());
    if (!name) continue;
    const contactType =
      type === "TEDARIKCI" || type === "HER_IKISI" ? type : "MUSTERI";
    await prisma.contact.create({
      data: { name, type: contactType, phone: phone || undefined },
    });
    count++;
  }

  revalidatePath("/cariler");
  return { success: true, count };
}

export async function listUsers() {
  await requireAdmin();
  return prisma.user.findMany({ orderBy: { email: "asc" }, select: { id: true, email: true, name: true, role: true, isActive: true } });
}

export async function createUserAction(formData: FormData) {
  await requireAdmin();

  const parsed = userSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    name: formData.get("name") || undefined,
    role: formData.get("role"),
  });

  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const hashed = await bcrypt.hash(parsed.data.password, 10);
  try {
    await prisma.user.create({
      data: { ...parsed.data, password: hashed },
    });
    revalidatePath("/kullanicilar");
    return { success: true };
  } catch {
    return { error: "Bu e-posta zaten kayıtlı" };
  }
}

export async function toggleUserActive(userId: string) {
  await requireAdmin();
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return { error: "Kullanıcı bulunamadı" };
  await prisma.user.update({
    where: { id: userId },
    data: { isActive: !user.isActive },
  });
  revalidatePath("/kullanicilar");
  return { success: true };
}
