import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getUsedAnnualLeaveDays } from "@/lib/services/personel";
import {
  serializeCashAccount,
  serializeEmployee,
  serializeLeaveRequest,
  serializeSalaryPayment,
} from "@/lib/serialize";
import { EmployeeDetailForm } from "@/components/forms/employee-detail-form";
import { SalarySection } from "@/components/forms/salary-section";
import { LeaveSection } from "@/components/forms/leave-section";
import { PageHeader } from "@/components/ui/page-header";
import { SectionCard } from "@/components/ui/section-card";
import { Badge } from "@/components/ui/badge";
import { employeeStatusLabel, formatMoney } from "@/lib/money";

export default async function EmployeeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const year = new Date().getFullYear();

  const [employee, salaries, leaves, cashAccounts] = await Promise.all([
    prisma.employee.findUnique({ where: { id } }),
    prisma.salaryPayment.findMany({ where: { employeeId: id }, orderBy: [{ periodYear: "desc" }, { periodMonth: "desc" }] }),
    prisma.leaveRequest.findMany({ where: { employeeId: id }, orderBy: { startDate: "desc" } }),
    prisma.cashAccount.findMany({ orderBy: { name: "asc" } }),
  ]);

  if (!employee) notFound();

  const usedLeaveDays = await getUsedAnnualLeaveDays(id, year);
  const remainingLeaveDays = employee.annualLeaveDays - usedLeaveDays;

  return (
    <div className="space-y-6">
      <PageHeader
        title={employee.name}
        description={[employee.position, employee.phone].filter(Boolean).join(" · ") || "Personel detayı"}
        action={
          <div className="text-right">
            <p className="text-2xl font-semibold">{formatMoney(employee.baseSalary)}</p>
            <Badge variant={employee.status === "AKTIF" ? "success" : "default"} className="mt-1">
              {employeeStatusLabel(employee.status)}
            </Badge>
          </div>
        }
      />

      <EmployeeDetailForm employee={serializeEmployee(employee)} />

      <SectionCard title="Maaş Takibi">
        <SalarySection
          employeeId={employee.id}
          baseSalary={employee.baseSalary.toNumber()}
          salaries={salaries.map(serializeSalaryPayment)}
          cashAccounts={cashAccounts.map(serializeCashAccount)}
        />
      </SectionCard>

      <SectionCard title="İzin Takibi">
        <LeaveSection
          employeeId={employee.id}
          leaves={leaves.map(serializeLeaveRequest)}
          remainingLeaveDays={remainingLeaveDays}
        />
      </SectionCard>
    </div>
  );
}
