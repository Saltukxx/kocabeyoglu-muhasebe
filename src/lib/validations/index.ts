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
  quantity: z.coerce.number().optional(),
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

export const manualContactAdjustmentSchema = z.object({
  contactId: z.string().min(1, "Cari seçin"),
  kind: z.enum(["BORC", "ALACAK"]),
  amount: z.coerce.number().positive("Tutar 0'dan büyük olmalı"),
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
  collectPaymentAmount: z.coerce.number().positive().optional(),
  cashAccountId: z.string().optional(),
  lines: z.array(invoiceLineSchema).min(1, "En az bir ürün ekleyin"),
});

export const stockAdjustmentSchema = z.object({
  productId: z.string().min(1),
  quantity: z.coerce.number(),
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
  category: z.enum(["KIRA", "NAKLIYE", "ELEKTRIK", "SU", "DOGALGAZ", "INTERNET", "TELEFON", "MAAS", "DIGER"]).optional(),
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

export const employeeSchema = z.object({
  name: z.string().min(1, "Personel adı gerekli"),
  phone: z.string().optional(),
  position: z.string().optional(),
  startDate: z.string().min(1, "İşe giriş tarihi gerekli"),
  endDate: z.string().optional(),
  status: z.enum(["AKTIF", "AYRILDI"]),
  baseSalary: z.coerce.number().min(0, "Maaş 0'dan küçük olamaz"),
  annualLeaveDays: z.coerce.number().int().min(0, "İzin günü 0'dan küçük olamaz"),
  note: z.string().optional(),
});

export const salaryPaymentSchema = z.object({
  employeeId: z.string().min(1),
  periodYear: z.coerce.number().int().min(2000).max(2100),
  periodMonth: z.coerce.number().int().min(1).max(12),
  amount: z.coerce.number().positive("Tutar 0'dan büyük olmalı"),
  note: z.string().optional(),
});

export const paySalarySchema = z.object({
  salaryPaymentId: z.string().min(1),
  cashAccountId: z.string().min(1, "Kasa hesabı seçin"),
  date: z.string().optional(),
});

export const leaveRequestSchema = z.object({
  employeeId: z.string().min(1),
  type: z.enum(["YILLIK", "MAZERET", "UCRETSIZ", "HASTALIK"]),
  startDate: z.string().min(1, "Başlangıç tarihi gerekli"),
  endDate: z.string().min(1, "Bitiş tarihi gerekli"),
  reason: z.string().optional(),
});
