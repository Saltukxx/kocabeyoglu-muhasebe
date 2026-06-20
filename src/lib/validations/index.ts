import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Geçerli bir e-posta girin"),
  password: z.string().min(1, "Şifre gerekli"),
});

export const contactSchema = z.object({
  name: z.string().min(1, "Cari adı gerekli"),
  type: z.enum(["MUSTERI", "TEDARIKCI", "HER_IKISI"]),
  phone: z.string().optional(),
  note: z.string().optional(),
  openingBalance: z.coerce.number().optional(),
  taxNumber: z.string().optional(),
  taxOffice: z.string().optional(),
  address: z.string().optional(),
});

export const productSchema = z.object({
  code: z.string().min(1, "Ürün kodu gerekli"),
  name: z.string().min(1, "Ürün adı gerekli"),
  unit: z.string().min(1, "Birim gerekli"),
  color: z.string().optional(),
  barcode: z.string().optional(),
  width: z.coerce.number().optional(),
  lotNumber: z.string().optional(),
  supplierCode: z.string().optional(),
  quantity: z.coerce.number().min(0).optional(),
  minStock: z.coerce.number().min(0),
  unitPrice: z.coerce.number().min(0),
  costPrice: z.coerce.number().min(0).optional(),
  defaultVatRate: z.coerce.number().refine((v) => [1, 10, 20].includes(v)).optional(),
});

export const paymentSchema = z.object({
  contactId: z.string().min(1, "Cari seçin"),
  cashAccountId: z.string().min(1, "Kasa hesabı seçin"),
  amount: z.coerce.number().positive("Tutar 0'dan büyük olmalı"),
  invoiceId: z.string().optional(),
  description: z.string().optional(),
  date: z.string().optional(),
});

export const invoiceLineSchema = z.object({
  productId: z.string().min(1),
  quantity: z.coerce.number().positive("Miktar 0'dan büyük olmalı"),
  unitPrice: z.coerce.number().min(0),
  vatRate: z.coerce.number().refine((v) => [1, 10, 20].includes(v)),
});

export const invoiceSchema = z.object({
  contactId: z.string().min(1, "Cari seçin"),
  date: z.string().optional(),
  note: z.string().optional(),
  collectPayment: z.boolean().optional(),
  cashAccountId: z.string().optional(),
  lines: z.array(invoiceLineSchema).min(1, "En az bir ürün ekleyin"),
});

export const stockAdjustmentSchema = z.object({
  productId: z.string().min(1),
  quantity: z.coerce.number().min(0),
  description: z.string().optional(),
});

export const fireSchema = z.object({
  productId: z.string().min(1),
  quantity: z.coerce.number().positive(),
  description: z.string().optional(),
});

export const expenseSchema = z.object({
  cashAccountId: z.string().min(1),
  amount: z.coerce.number().positive(),
  description: z.string().min(1, "Açıklama gerekli"),
  category: z.enum(["KIRA", "NAKLIYE", "ELEKTRIK", "DIGER"]).optional(),
  date: z.string().optional(),
});

export const transferSchema = z.object({
  fromAccountId: z.string().min(1),
  toAccountId: z.string().min(1),
  amount: z.coerce.number().positive(),
  description: z.string().optional(),
});

export const userSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().optional(),
  role: z.enum(["ADMIN", "SATIS", "DEPO", "MUHASEBE"]),
});
