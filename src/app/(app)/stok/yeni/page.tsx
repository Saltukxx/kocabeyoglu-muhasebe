"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createProductAction } from "@/lib/actions/crud";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label, Select } from "@/components/ui/input";
import { unitOptions } from "@/lib/money";
import { useToast } from "@/components/ui/toast";

export default function NewProductPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    const result = await createProductAction(formData);
    setLoading(false);
    if (result?.error) showToast(result.error, "error");
    else {
      showToast("Ürün kaydedildi", "success");
      router.push("/stok");
      router.refresh();
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Yeni Ürün</h1>
        <p className="text-slate-500">Stoka yeni ürün ekleyin</p>
      </div>
      <Card>
        <form action={handleSubmit} className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div><Label>Ürün Kodu *</Label><Input name="code" required /></div>
            <div><Label>Ürün Adı *</Label><Input name="name" required /></div>
            <div><Label>Barkod</Label><Input name="barcode" /></div>
            <div><Label>Tedarikçi Kodu</Label><Input name="supplierCode" /></div>
            <div><Label>Renk</Label><Input name="color" /></div>
            <div><Label>En (cm)</Label><Input name="width" type="number" min="0" step="0.01" /></div>
            <div><Label>Lot / Top No</Label><Input name="lotNumber" /></div>
            <div>
              <Label>Birim *</Label>
              <Select name="unit" defaultValue="metre">
                {unitOptions().map((unit) => <option key={unit} value={unit}>{unit}</option>)}
              </Select>
            </div>
            <div><Label>Başlangıç Miktarı</Label><Input name="quantity" type="number" min="0" step="0.01" defaultValue="0" /></div>
            <div><Label>Min Stok</Label><Input name="minStock" type="number" min="0" step="0.01" defaultValue="0" /></div>
            <div><Label>Maliyet Fiyatı</Label><Input name="costPrice" type="number" min="0" step="0.01" defaultValue="0" /></div>
            <div><Label>Satış Fiyatı</Label><Input name="unitPrice" type="number" min="0" step="0.01" defaultValue="0" /></div>
            <div>
              <Label>Varsayılan KDV</Label>
              <Select name="defaultVatRate" defaultValue="10">
                <option value="1">%1</option>
                <option value="10">%10</option>
                <option value="20">%20</option>
              </Select>
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => router.back()}>İptal</Button>
            <Button type="submit" disabled={loading}>{loading ? "Kaydediliyor..." : "Kaydet"}</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
