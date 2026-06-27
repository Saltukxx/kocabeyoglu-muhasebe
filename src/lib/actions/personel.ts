"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requirePersonelAccess } from "@/lib/actions/auth";
import {
  employeeSchema,
  leaveRequestSchema,
  paySalarySchema,
  salaryPaymentSchema,
} from "@/lib/validations";
import { calculateLeaveDays, paySalaryPayment } from "@/lib/services/personel";

function parseDate(value: string): Date {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new Error("Geçersiz tarih");
  return date;
}

export async function createEmployeeAction(formData: FormData) {
  await requirePersonelAccess();

  const parsed = employeeSchema.safeParse({
    name: formData.get("name"),
    phone: formData.get("phone") || undefined,
    position: formData.get("position") || undefined,
    startDate: formData.get("startDate"),
    endDate: formData.get("endDate") || undefined,
    status: formData.get("status") ?? "AKTIF",
    baseSalary: formData.get("baseSalary") ?? 0,
    annualLeaveDays: formData.get("annualLeaveDays") ?? 14,
    note: formData.get("note") || undefined,
  });

  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const { endDate, ...data } = parsed.data;

  const employee = await prisma.employee.create({
    data: {
      ...data,
      startDate: parseDate(data.startDate),
      endDate: endDate ? parseDate(endDate) : null,
    },
  });

  revalidatePath("/personel");
  return { success: true, id: employee.id };
}

export async function updateEmployeeAction(id: string, formData: FormData) {
  await requirePersonelAccess();

  const parsed = employeeSchema.safeParse({
    name: formData.get("name"),
    phone: formData.get("phone") || undefined,
    position: formData.get("position") || undefined,
    startDate: formData.get("startDate"),
    endDate: formData.get("endDate") || undefined,
    status: formData.get("status"),
    baseSalary: formData.get("baseSalary"),
    annualLeaveDays: formData.get("annualLeaveDays"),
    note: formData.get("note") || undefined,
  });

  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const { endDate, ...data } = parsed.data;

  await prisma.employee.update({
    where: { id },
    data: {
      ...data,
      startDate: parseDate(data.startDate),
      endDate: endDate ? parseDate(endDate) : null,
    },
  });

  revalidatePath("/personel");
  revalidatePath(`/personel/${id}`);
  return { success: true };
}

export async function deleteEmployeeAction(id: string) {
  await requirePersonelAccess();

  const employee = await prisma.employee.findUnique({ where: { id } });
  if (!employee) return { error: "Çalışan bulunamadı" };

  const paidSalaries = await prisma.salaryPayment.count({
    where: { employeeId: id, status: "ODENDI" },
  });

  if (paidSalaries > 0) {
    return { error: "Ödenmiş maaşı olan çalışan silinemez" };
  }

  await prisma.$transaction(async (tx) => {
    await tx.salaryPayment.deleteMany({ where: { employeeId: id } });
    await tx.leaveRequest.deleteMany({ where: { employeeId: id } });
    await tx.employee.delete({ where: { id } });
  });

  revalidatePath("/personel");
  return { success: true };
}

export async function createSalaryPaymentAction(formData: FormData) {
  await requirePersonelAccess();

  const parsed = salaryPaymentSchema.safeParse({
    employeeId: formData.get("employeeId"),
    periodYear: formData.get("periodYear"),
    periodMonth: formData.get("periodMonth"),
    amount: formData.get("amount"),
    note: formData.get("note") || undefined,
  });

  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const existing = await prisma.salaryPayment.findUnique({
    where: {
      employeeId_periodYear_periodMonth: {
        employeeId: parsed.data.employeeId,
        periodYear: parsed.data.periodYear,
        periodMonth: parsed.data.periodMonth,
      },
    },
  });

  if (existing) return { error: "Bu dönem için maaş kaydı zaten var" };

  const payment = await prisma.salaryPayment.create({ data: parsed.data });

  revalidatePath(`/personel/${parsed.data.employeeId}`);
  revalidatePath("/personel");
  return { success: true, id: payment.id };
}

export async function paySalaryAction(formData: FormData) {
  await requirePersonelAccess();

  const parsed = paySalarySchema.safeParse({
    salaryPaymentId: formData.get("salaryPaymentId"),
    cashAccountId: formData.get("cashAccountId"),
    date: formData.get("date") || undefined,
  });

  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  try {
    const payment = await paySalaryPayment(
      parsed.data.salaryPaymentId,
      parsed.data.cashAccountId,
      { date: parsed.data.date ? parseDate(parsed.data.date) : undefined }
    );

    revalidatePath(`/personel/${payment.employeeId}`);
    revalidatePath("/personel");
    revalidatePath("/kasa");
    return { success: true };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Ödeme yapılamadı" };
  }
}

export async function createLeaveRequestAction(formData: FormData) {
  await requirePersonelAccess();

  const parsed = leaveRequestSchema.safeParse({
    employeeId: formData.get("employeeId"),
    type: formData.get("type"),
    startDate: formData.get("startDate"),
    endDate: formData.get("endDate"),
    reason: formData.get("reason") || undefined,
  });

  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const startDate = parseDate(parsed.data.startDate);
  const endDate = parseDate(parsed.data.endDate);

  if (endDate < startDate) return { error: "Bitiş tarihi başlangıçtan önce olamaz" };

  const days = calculateLeaveDays(startDate, endDate);

  if (parsed.data.type === "YILLIK") {
    const employee = await prisma.employee.findUnique({ where: { id: parsed.data.employeeId } });
    if (!employee) return { error: "Personel bulunamadı" };

    const year = startDate.getFullYear();
    const used = await prisma.leaveRequest.aggregate({
      where: {
        employeeId: parsed.data.employeeId,
        type: "YILLIK",
        status: "ONAYLANDI",
        startDate: { gte: new Date(year, 0, 1) },
        endDate: { lte: new Date(year, 11, 31, 23, 59, 59) },
      },
      _sum: { days: true },
    });

    const usedDays = used._sum.days?.toNumber() ?? 0;
    if (usedDays + days > employee.annualLeaveDays) {
      return { error: `Yıllık izin hakkı aşıldı (kalan: ${employee.annualLeaveDays - usedDays} gün)` };
    }
  }

  const leave = await prisma.leaveRequest.create({
    data: {
      employeeId: parsed.data.employeeId,
      type: parsed.data.type,
      startDate,
      endDate,
      days,
      reason: parsed.data.reason,
    },
  });

  revalidatePath(`/personel/${parsed.data.employeeId}`);
  revalidatePath("/personel");
  return { success: true, id: leave.id };
}

export async function updateLeaveStatusAction(id: string, status: "ONAYLANDI" | "REDDEDILDI") {
  await requirePersonelAccess();

  const leave = await prisma.leaveRequest.findUnique({ where: { id } });
  if (!leave) return { error: "İzin kaydı bulunamadı" };
  if (leave.status !== "BEKLEMEDE") return { error: "Bu izin talebi zaten işlenmiş" };

  if (status === "ONAYLANDI" && leave.type === "YILLIK") {
    const employee = await prisma.employee.findUnique({ where: { id: leave.employeeId } });
    if (!employee) return { error: "Personel bulunamadı" };

    const year = leave.startDate.getFullYear();
    const used = await prisma.leaveRequest.aggregate({
      where: {
        employeeId: leave.employeeId,
        type: "YILLIK",
        status: "ONAYLANDI",
        startDate: { gte: new Date(year, 0, 1) },
        endDate: { lte: new Date(year, 11, 31, 23, 59, 59) },
      },
      _sum: { days: true },
    });

    const usedDays = used._sum.days?.toNumber() ?? 0;
    if (usedDays + leave.days.toNumber() > employee.annualLeaveDays) {
      return { error: `Yıllık izin hakkı aşıldı (kalan: ${employee.annualLeaveDays - usedDays} gün)` };
    }
  }

  await prisma.leaveRequest.update({ where: { id }, data: { status } });

  revalidatePath(`/personel/${leave.employeeId}`);
  revalidatePath("/personel");
  return { success: true };
}

export async function deleteLeaveRequestAction(id: string) {
  await requirePersonelAccess();

  const leave = await prisma.leaveRequest.findUnique({ where: { id } });
  if (!leave) return { error: "İzin kaydı bulunamadı" };
  if (leave.status === "ONAYLANDI") return { error: "Onaylanmış izin silinemez" };

  await prisma.leaveRequest.delete({ where: { id } });

  revalidatePath(`/personel/${leave.employeeId}`);
  revalidatePath("/personel");
  return { success: true };
}
