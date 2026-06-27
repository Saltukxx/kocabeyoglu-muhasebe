"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { SerializedEmployee } from "@/lib/serialize";
import { deleteEmployeeAction, updateEmployeeAction } from "@/lib/actions/personel";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

function toDateInput(value: Date | string | null | undefined): string {
  if (!value) return "";
  const date = typeof value === "string" ? new Date(value) : value;
  return date.toISOString().slice(0, 10);
}

export function EmployeeDetailForm({ employee }: { employee: SerializedEmployee }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);

  async function handleUpdate(formData: FormData) {
    setLoading(true);
    const result = await updateEmployeeAction(employee.id, formData);
    setLoading(false);
    if (result?.error) showToast(result.error, "error");
    else {
      showToast("Personel güncellendi", "success");
      router.refresh();
    }
  }

  async function handleDelete() {
    if (!confirm("Bu çalışanı silmek istediğinize emin misiniz?")) return;
    setLoading(true);
    const result = await deleteEmployeeAction(employee.id);
    setLoading(false);
    if (result?.error) {
      showToast(result.error, "error");
      return;
    }
    showToast("Çalışan silindi", "success");
    router.push("/personel");
    router.refresh();
  }

  return (
    <Card>
      <form action={handleUpdate} className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <div><Label>Ad Soyad *</Label><Input name="name" defaultValue={employee.name} required /></div>
          <div><Label>Telefon</Label><Input name="phone" defaultValue={employee.phone ?? ""} /></div>
          <div><Label>Görev / Unvan</Label><Input name="position" defaultValue={employee.position ?? ""} /></div>
          <div>
            <Label>Durum</Label>
            <Select name="status" defaultValue={employee.status}>
              <option value="AKTIF">Aktif</option>
              <option value="AYRILDI">Ayrıldı</option>
            </Select>
          </div>
          <div><Label>İşe Giriş *</Label><Input name="startDate" type="date" defaultValue={toDateInput(employee.startDate)} required /></div>
          <div><Label>İşten Çıkış</Label><Input name="endDate" type="date" defaultValue={toDateInput(employee.endDate)} /></div>
          <div><Label>Aylık Maaş (₺)</Label><Input name="baseSalary" type="number" step="0.01" min="0" defaultValue={employee.baseSalary} /></div>
          <div><Label>Yıllık İzin Hakkı (gün)</Label><Input name="annualLeaveDays" type="number" min="0" defaultValue={employee.annualLeaveDays} /></div>
        </div>
        <div><Label>Not</Label><Textarea name="note" defaultValue={employee.note ?? ""} /></div>
        <div className="flex gap-3">
          <Button type="submit" disabled={loading}>Güncelle</Button>
          <Button type="button" variant="danger" onClick={handleDelete} disabled={loading}>Sil</Button>
        </div>
      </form>
    </Card>
  );
}
