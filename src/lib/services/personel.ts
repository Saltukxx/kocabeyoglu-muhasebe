import { prisma } from "@/lib/db";

export function calculateLeaveDays(startDate: Date, endDate: Date): number {
  if (endDate < startDate) return 0;
  const msPerDay = 1000 * 60 * 60 * 24;
  return Math.floor((endDate.getTime() - startDate.getTime()) / msPerDay) + 1;
}

export async function getUsedAnnualLeaveDays(employeeId: string, year: number): Promise<number> {
  const start = new Date(year, 0, 1);
  const end = new Date(year, 11, 31, 23, 59, 59);

  const leaves = await prisma.leaveRequest.findMany({
    where: {
      employeeId,
      type: "YILLIK",
      status: "ONAYLANDI",
      startDate: { lte: end },
      endDate: { gte: start },
    },
  });

  return leaves.reduce((sum, leave) => sum + leave.days.toNumber(), 0);
}

export async function paySalaryPayment(
  salaryPaymentId: string,
  cashAccountId: string,
  options?: { date?: Date }
) {
  return prisma.$transaction(async (tx) => {
    const payment = await tx.salaryPayment.findUnique({
      where: { id: salaryPaymentId },
      include: { employee: true },
    });

    if (!payment) throw new Error("Maaş kaydı bulunamadı");
    if (payment.status === "ODENDI") throw new Error("Bu maaş zaten ödenmiş");

    const cashAccount = await tx.cashAccount.findUnique({ where: { id: cashAccountId } });
    if (!cashAccount) throw new Error("Kasa hesabı bulunamadı");

    const amount = payment.amount.toNumber();
    const paidAt = options?.date ?? new Date();
    const description = `${payment.employee.name} — ${payment.periodMonth}/${payment.periodYear} maaşı`;

    const movement = await tx.cashMovement.create({
      data: {
        cashAccountId,
        type: "MASRAF",
        amount,
        description,
        expenseCategory: "MAAS",
        date: paidAt,
      },
    });

    await tx.cashAccount.update({
      where: { id: cashAccountId },
      data: { balance: { decrement: amount } },
    });

    return tx.salaryPayment.update({
      where: { id: salaryPaymentId },
      data: {
        status: "ODENDI",
        paidAt,
        cashMovementId: movement.id,
      },
    });
  });
}
