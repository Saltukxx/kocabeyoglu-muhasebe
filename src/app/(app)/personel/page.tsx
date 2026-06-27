import Link from "next/link";
import type { EmployeeStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { deleteEmployeeAction } from "@/lib/actions/personel";
import { getUsedAnnualLeaveDays } from "@/lib/services/personel";
import { employeeStatusLabel, formatDateTime, formatMoney, monthLabel, salaryStatusLabel } from "@/lib/money";
import { SectionCard } from "@/components/ui/section-card";
import { Button } from "@/components/ui/button";
import { RowDeleteButton } from "@/components/ui/row-delete-button";
import { PageHeader } from "@/components/ui/page-header";
import { Input } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import {
  DataTable,
  DataTableBody,
  DataTableCell,
  DataTableHead,
  DataTableHeaderCell,
  DataTableRow,
} from "@/components/ui/data-table";
import { UserRound } from "lucide-react";

const PAGE_SIZE = 50;

export default async function PersonelPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string; status?: string }>;
}) {
  const params = await searchParams;
  const query = params.q?.trim();
  const status = params.status?.trim();
  const page = Math.max(1, Number(params.page) || 1);
  const skip = (page - 1) * PAGE_SIZE;
  const year = new Date().getFullYear();

  const statusFilter: EmployeeStatus | undefined =
    status === "AKTIF" || status === "AYRILDI" ? status : undefined;

  const where = {
    ...(query ? { OR: [{ name: { contains: query } }, { phone: { contains: query } }, { position: { contains: query } }] } : {}),
    ...(statusFilter ? { status: statusFilter } : {}),
  };

  const [employees, total, recentPaidSalaries, pendingSalaryCount] = await Promise.all([
    prisma.employee.findMany({ where, orderBy: { name: "asc" }, skip, take: PAGE_SIZE }),
    prisma.employee.count({ where }),
    prisma.salaryPayment.findMany({
      where: { status: "ODENDI" },
      orderBy: { paidAt: "desc" },
      take: 8,
      include: { employee: { select: { id: true, name: true } } },
    }),
    prisma.salaryPayment.count({ where: { status: "PLANLANDI" } }),
  ]);

  const leaveUsage = await Promise.all(
    employees.map(async (employee) => ({
      id: employee.id,
      used: await getUsedAnnualLeaveDays(employee.id, year),
    }))
  );

  const leaveMap = Object.fromEntries(leaveUsage.map((item) => [item.id, item.used]));
  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Çalışanlar"
        description={`${total} kayıt · maaş ve izin takibi${pendingSalaryCount > 0 ? ` · ${pendingSalaryCount} ödenmemiş maaş` : ""}`}
        action={<Link href="/personel/yeni"><Button>Yeni Çalışan</Button></Link>}
      />

      <form className="flex flex-wrap gap-2 rounded-2xl border border-border-default bg-surface p-4">
        <Input name="q" defaultValue={query} placeholder="Ara..." className="max-w-xl flex-1" />
        <select
          name="status"
          defaultValue={status ?? ""}
          className="rounded-xl border border-border-default bg-surface px-3 py-2 text-sm"
        >
          <option value="">Tüm durumlar</option>
          <option value="AKTIF">Aktif</option>
          <option value="AYRILDI">Ayrıldı</option>
        </select>
        <Button type="submit">Ara</Button>
      </form>

      {employees.length === 0 ? (
        <EmptyState
          title="Çalışan bulunamadı"
          description="Yeni çalışan ekleyerek başlayın."
          icon={UserRound}
          action={{ label: "Yeni Çalışan", href: "/personel/yeni" }}
        />
      ) : (
        <DataTable minWidth={860}>
          <DataTableHead>
            <DataTableHeaderCell>Ad</DataTableHeaderCell>
            <DataTableHeaderCell hiddenOnMobile>Görev</DataTableHeaderCell>
            <DataTableHeaderCell hiddenOnMobile>Telefon</DataTableHeaderCell>
            <DataTableHeaderCell>Maaş</DataTableHeaderCell>
            <DataTableHeaderCell>İzin ({year})</DataTableHeaderCell>
            <DataTableHeaderCell>Durum</DataTableHeaderCell>
            <DataTableHeaderCell />
          </DataTableHead>
          <DataTableBody>
            {employees.map((employee) => {
              const used = leaveMap[employee.id] ?? 0;
              const remaining = employee.annualLeaveDays - used;
              return (
                <DataTableRow key={employee.id}>
                  <DataTableCell>
                    <Link href={`/personel/${employee.id}`} className="font-medium text-info hover:underline">
                      {employee.name}
                    </Link>
                  </DataTableCell>
                  <DataTableCell hiddenOnMobile>{employee.position ?? "—"}</DataTableCell>
                  <DataTableCell hiddenOnMobile>{employee.phone ?? "—"}</DataTableCell>
                  <DataTableCell>{formatMoney(employee.baseSalary)}</DataTableCell>
                  <DataTableCell>
                    <span className={remaining <= 0 ? "text-danger" : "text-foreground"}>
                      {used}/{employee.annualLeaveDays} ({remaining} kalan)
                    </span>
                  </DataTableCell>
                  <DataTableCell>
                    <Badge variant={employee.status === "AKTIF" ? "success" : "default"}>
                      {employeeStatusLabel(employee.status)}
                    </Badge>
                  </DataTableCell>
                  <DataTableCell>
                    <RowDeleteButton
                      confirmMessage={`"${employee.name}" silinsin mi?`}
                      recordId={employee.id}
                      deleteAction={deleteEmployeeAction}
                    />
                  </DataTableCell>
                </DataTableRow>
              );
            })}
          </DataTableBody>
        </DataTable>
      )}

      {recentPaidSalaries.length > 0 ? (
        <SectionCard title="Son Maaş Ödemeleri">
          <DataTable minWidth={640}>
            <DataTableHead>
              <DataTableHeaderCell>Çalışan</DataTableHeaderCell>
              <DataTableHeaderCell>Dönem</DataTableHeaderCell>
              <DataTableHeaderCell>Tutar</DataTableHeaderCell>
              <DataTableHeaderCell>Ödeme Tarihi</DataTableHeaderCell>
              <DataTableHeaderCell>Durum</DataTableHeaderCell>
            </DataTableHead>
            <DataTableBody>
              {recentPaidSalaries.map((salary) => (
                <DataTableRow key={salary.id}>
                  <DataTableCell>
                    <Link href={`/personel/${salary.employee.id}`} className="font-medium text-info hover:underline">
                      {salary.employee.name}
                    </Link>
                  </DataTableCell>
                  <DataTableCell>{monthLabel(salary.periodMonth)} {salary.periodYear}</DataTableCell>
                  <DataTableCell className="font-semibold">{formatMoney(salary.amount)}</DataTableCell>
                  <DataTableCell>{salary.paidAt ? formatDateTime(salary.paidAt) : "—"}</DataTableCell>
                  <DataTableCell>
                    <Badge variant="success">{salaryStatusLabel(salary.status)}</Badge>
                  </DataTableCell>
                </DataTableRow>
              ))}
            </DataTableBody>
          </DataTable>
        </SectionCard>
      ) : null}

      <Pagination
        page={page}
        totalPages={totalPages}
        buildHref={(p) => {
          const parts = [`page=${p}`];
          if (query) parts.push(`q=${encodeURIComponent(query)}`);
          if (status) parts.push(`status=${status}`);
          return `/personel?${parts.join("&")}`;
        }}
      />
    </div>
  );
}
