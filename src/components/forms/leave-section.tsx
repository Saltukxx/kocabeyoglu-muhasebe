"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { SerializedLeaveRequest } from "@/lib/serialize";
import {
  createLeaveRequestAction,
  deleteLeaveRequestAction,
  updateLeaveStatusAction,
} from "@/lib/actions/personel";
import { formatDate, leaveStatusLabel, leaveTypeLabel } from "@/lib/money";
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

function leaveBadgeVariant(status: string): "default" | "success" | "warning" | "danger" {
  switch (status) {
    case "ONAYLANDI":
      return "success";
    case "REDDEDILDI":
      return "danger";
    default:
      return "warning";
  }
}

export function LeaveSection({
  employeeId,
  leaves,
  remainingLeaveDays,
}: {
  employeeId: string;
  leaves: SerializedLeaveRequest[];
  remainingLeaveDays: number;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);
  const today = new Date().toISOString().slice(0, 10);

  async function handleCreate(formData: FormData) {
    setLoading(true);
    formData.set("employeeId", employeeId);
    const result = await createLeaveRequestAction(formData);
    setLoading(false);
    if (result?.error) showToast(result.error, "error");
    else {
      showToast("İzin talebi eklendi", "success");
      router.refresh();
    }
  }

  async function handleStatus(id: string, status: "ONAYLANDI" | "REDDEDILDI") {
    setLoading(true);
    const result = await updateLeaveStatusAction(id, status);
    setLoading(false);
    if (result?.error) showToast(result.error, "error");
    else {
      showToast(status === "ONAYLANDI" ? "İzin onaylandı" : "İzin reddedildi", "success");
      router.refresh();
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Bu izin talebini silmek istediğinize emin misiniz?")) return;
    setLoading(true);
    const result = await deleteLeaveRequestAction(id);
    setLoading(false);
    if (result?.error) showToast(result.error, "error");
    else {
      showToast("İzin talebi silindi", "success");
      router.refresh();
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border-default bg-surface-elevated px-4 py-3 text-sm">
        Kalan yıllık izin: <span className="font-semibold text-accent">{remainingLeaveDays} gün</span>
      </div>

      <Card>
        <form action={handleCreate} className="space-y-4">
          <h3 className="font-semibold">Yeni İzin Talebi</h3>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label>İzin Türü</Label>
              <Select name="type" defaultValue="YILLIK">
                <option value="YILLIK">Yıllık İzin</option>
                <option value="MAZERET">Mazeret</option>
                <option value="UCRETSIZ">Ücretsiz İzin</option>
                <option value="HASTALIK">Hastalık</option>
              </Select>
            </div>
            <div><Label>Açıklama</Label><Input name="reason" placeholder="Opsiyonel" /></div>
            <div><Label>Başlangıç *</Label><Input name="startDate" type="date" defaultValue={today} required /></div>
            <div><Label>Bitiş *</Label><Input name="endDate" type="date" defaultValue={today} required /></div>
          </div>
          <Button type="submit" disabled={loading}>Talep Ekle</Button>
        </form>
      </Card>

      {leaves.length === 0 ? (
        <p className="text-sm text-muted">Henüz izin kaydı yok.</p>
      ) : (
        <DataTable minWidth={720}>
          <DataTableHead>
            <DataTableHeaderCell>Tür</DataTableHeaderCell>
            <DataTableHeaderCell>Tarih</DataTableHeaderCell>
            <DataTableHeaderCell>Gün</DataTableHeaderCell>
            <DataTableHeaderCell>Durum</DataTableHeaderCell>
            <DataTableHeaderCell hiddenOnMobile>Açıklama</DataTableHeaderCell>
            <DataTableHeaderCell />
          </DataTableHead>
          <DataTableBody>
            {leaves.map((leave) => (
              <DataTableRow key={leave.id}>
                <DataTableCell>{leaveTypeLabel(leave.type)}</DataTableCell>
                <DataTableCell>{formatDate(leave.startDate)} — {formatDate(leave.endDate)}</DataTableCell>
                <DataTableCell>{leave.days}</DataTableCell>
                <DataTableCell>
                  <Badge variant={leaveBadgeVariant(leave.status)}>{leaveStatusLabel(leave.status)}</Badge>
                </DataTableCell>
                <DataTableCell hiddenOnMobile>{leave.reason ?? "—"}</DataTableCell>
                <DataTableCell>
                  {leave.status === "BEKLEMEDE" ? (
                    <div className="flex flex-wrap gap-2">
                      <Button type="button" size="sm" disabled={loading} onClick={() => handleStatus(leave.id, "ONAYLANDI")}>Onayla</Button>
                      <Button type="button" size="sm" variant="outline" disabled={loading} onClick={() => handleStatus(leave.id, "REDDEDILDI")}>Reddet</Button>
                      <Button type="button" size="sm" variant="danger" disabled={loading} onClick={() => handleDelete(leave.id)}>Sil</Button>
                    </div>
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
