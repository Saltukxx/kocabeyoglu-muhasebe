"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { SerializedCashAccount, SerializedSalaryPayment } from "@/lib/serialize";
import { createSalaryPaymentAction, paySalaryAction } from "@/lib/actions/personel";
import { formatDateTime, formatMoney, monthLabel, salaryStatusLabel } from "@/lib/money";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import {
  DataTable,
  DataTableBody,
  DataTableCell,
  DataTableHead,
  DataTableHeaderCell,
  DataTableRow,
} from "@/components/ui/data-table";

export function SalarySection({
  employeeId,
  baseSalary,
  salaries,
  cashAccounts,
}: {
  employeeId: string;
  baseSalary: number;
  salaries: SerializedSalaryPayment[];
  cashAccounts: SerializedCashAccount[];
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);
  const now = new Date();

  async function handleCreate(formData: FormData) {
    setLoading(true);
    formData.set("employeeId", employeeId);
    const result = await createSalaryPaymentAction(formData);
    setLoading(false);
    if (result?.error) showToast(result.error, "error");
    else {
      showToast("Maaş kaydı eklendi", "success");
      router.refresh();
    }
  }

  async function handlePay(formData: FormData) {
    setLoading(true);
    const result = await paySalaryAction(formData);
    setLoading(false);
    if (result?.error) showToast(result.error, "error");
    else {
      showToast("Maaş ödendi", "success");
      router.refresh();
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <form action={handleCreate} className="space-y-4">
          <h3 className="font-semibold">Yeni Maaş Kaydı</h3>
          <div className="grid gap-4 md:grid-cols-4">
            <div>
              <Label>Yıl</Label>
              <Input name="periodYear" type="number" defaultValue={now.getFullYear()} required />
            </div>
            <div>
              <Label>Ay</Label>
              <Select name="periodMonth" defaultValue={String(now.getMonth() + 1)}>
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i + 1} value={i + 1}>{monthLabel(i + 1)}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Tutar (₺)</Label>
              <Input name="amount" type="number" step="0.01" min="0.01" defaultValue={baseSalary || ""} required />
            </div>
            <div className="flex items-end">
              <Button type="submit" disabled={loading} className="w-full">Ekle</Button>
            </div>
          </div>
          <div><Label>Not</Label><Input name="note" placeholder="Opsiyonel" /></div>
        </form>
      </Card>

      {salaries.length === 0 ? (
        <p className="text-sm text-muted">Henüz maaş kaydı yok.</p>
      ) : (
        <DataTable minWidth={720}>
          <DataTableHead>
            <DataTableHeaderCell>Dönem</DataTableHeaderCell>
            <DataTableHeaderCell>Tutar</DataTableHeaderCell>
            <DataTableHeaderCell>Durum</DataTableHeaderCell>
            <DataTableHeaderCell hiddenOnMobile>Ödeme Tarihi</DataTableHeaderCell>
            <DataTableHeaderCell />
          </DataTableHead>
          <DataTableBody>
            {salaries.map((salary) => (
              <DataTableRow key={salary.id}>
                <DataTableCell>{monthLabel(salary.periodMonth)} {salary.periodYear}</DataTableCell>
                <DataTableCell className="font-semibold">{formatMoney(salary.amount)}</DataTableCell>
                <DataTableCell>
                  <Badge variant={salary.status === "ODENDI" ? "success" : "warning"}>
                    {salaryStatusLabel(salary.status)}
                  </Badge>
                </DataTableCell>
                <DataTableCell hiddenOnMobile>{salary.paidAt ? formatDateTime(salary.paidAt) : "—"}</DataTableCell>
                <DataTableCell>
                  {salary.status === "PLANLANDI" && cashAccounts.length > 0 ? (
                    <form action={handlePay} className="flex flex-wrap items-center gap-2">
                      <input type="hidden" name="salaryPaymentId" value={salary.id} />
                      <Select name="cashAccountId" defaultValue={cashAccounts.find((a) => a.isDefault)?.id ?? cashAccounts[0]?.id} className="min-w-32">
                        {cashAccounts.map((account) => (
                          <option key={account.id} value={account.id}>{account.name}</option>
                        ))}
                      </Select>
                      <Button type="submit" size="sm" disabled={loading}>Öde</Button>
                    </form>
                  ) : null}
                </DataTableCell>
              </DataTableRow>
            ))}
          </DataTableBody>
        </DataTable>
      )}
    </div>
  );
}
