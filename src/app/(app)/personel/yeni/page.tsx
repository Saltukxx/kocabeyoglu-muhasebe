"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createEmployeeAction } from "@/lib/actions/personel";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

export default function NewEmployeePage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);
  const today = new Date().toISOString().slice(0, 10);

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    const result = await createEmployeeAction(formData);
    setLoading(false);
    if (result?.error) showToast(result.error, "error");
    else {
      showToast("Personel kaydedildi", "success");
      router.push(result.id ? `/personel/${result.id}` : "/personel");
      router.refresh();
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold">Yeni Personel</h1>
      <Card>
        <form action={handleSubmit} className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="md:col-span-2"><Label>Ad Soyad *</Label><Input name="name" required /></div>
            <div><Label>Telefon</Label><Input name="phone" /></div>
            <div><Label>Görev / Unvan</Label><Input name="position" /></div>
            <div><Label>İşe Giriş *</Label><Input name="startDate" type="date" defaultValue={today} required /></div>
            <div>
              <Label>Durum</Label>
              <Select name="status" defaultValue="AKTIF">
                <option value="AKTIF">Aktif</option>
                <option value="AYRILDI">Ayrıldı</option>
              </Select>
            </div>
            <div><Label>Aylık Maaş (₺)</Label><Input name="baseSalary" type="number" step="0.01" min="0" defaultValue="0" /></div>
            <div><Label>Yıllık İzin Hakkı (gün)</Label><Input name="annualLeaveDays" type="number" min="0" defaultValue="14" /></div>
          </div>
          <div><Label>Not</Label><Textarea name="note" /></div>
          <Button type="submit" disabled={loading}>{loading ? "Kaydediliyor..." : "Kaydet"}</Button>
        </form>
      </Card>
    </div>
  );
}
