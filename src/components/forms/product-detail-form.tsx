"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { SerializedProduct } from "@/lib/serialize";
import { deleteProductAction, updateProductAction } from "@/lib/actions/crud";
import { adjustStockAction, recordFireAction } from "@/lib/actions/transactions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { unitOptions } from "@/lib/money";
import { useToast } from "@/components/ui/toast";
import { VAT_RATES as VAT_OPTIONS } from "@/lib/services/invoice-utils";

export function ProductDetailForm({ product }: { product: SerializedProduct }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleUpdate(formData: FormData) {
    setLoading(true);
    setError(null);
    const result = await updateProductAction(product.id, formData);
    setLoading(false);
    if (result?.error) {
      setError(result.error);
      showToast(result.error, "error");
    } else {
      showToast("Ürün güncellendi", "success");
      router.refresh();
    }
  }

  async function handleAdjust(formData: FormData) {
    setLoading(true);
    formData.set("productId", product.id);
    const result = await adjustStockAction(formData);
    setLoading(false);
    if (result?.error) showToast(result.error, "error");
    else {
      showToast("Stok düzeltildi", "success");
      router.refresh();
    }
  }

  async function handleFire(formData: FormData) {
    setLoading(true);
    formData.set("productId", product.id);
    const result = await recordFireAction(formData);
    setLoading(false);
    if (result?.error) showToast(result.error, "error");
    else {
      showToast("Fire kaydedildi", "success");
      router.refresh();
    }
  }

  async function handleDelete() {
    if (!confirm(`"${product.name}" ürününü silmek istediğinize emin misiniz?`)) return;
    setLoading(true);
    const result = await deleteProductAction(product.id);
    setLoading(false);
    if (result?.error) {
      showToast(result.error, "error");
      return;
    }
    showToast("Ürün silindi", "success");
    router.push("/stok");
    router.refresh();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <h2 className="mb-4 text-lg font-semibold">Ürün Bilgileri</h2>
        <form action={handleUpdate} className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div><Label>Kod</Label><Input name="code" defaultValue={product.code} required /></div>
            <div><Label>Ad</Label><Input name="name" defaultValue={product.name} required /></div>
            <div><Label>Barkod</Label><Input name="barcode" defaultValue={product.barcode ?? ""} /></div>
            <div><Label>Renk</Label><Input name="color" defaultValue={product.color ?? ""} /></div>
            <div><Label>En (cm)</Label><Input name="width" type="number" step="0.1" defaultValue={product.width ?? ""} /></div>
            <div><Label>Lot / Top No</Label><Input name="lotNumber" defaultValue={product.lotNumber ?? ""} /></div>
            <div><Label>Tedarikçi Kodu</Label><Input name="supplierCode" defaultValue={product.supplierCode ?? ""} /></div>
            <div>
              <Label>Birim</Label>
              <Select name="unit" defaultValue={product.unit}>
                {unitOptions().map((u) => <option key={u} value={u}>{u}</option>)}
              </Select>
            </div>
            <div><Label>Miktar ({product.unit})</Label><Input name="quantity" type="number" step="0.01" defaultValue={product.quantity} required /></div>
            <div><Label>Min Stok</Label><Input name="minStock" type="number" step="0.01" defaultValue={product.minStock} /></div>
            <div><Label>Satış Fiyatı</Label><Input name="unitPrice" type="number" step="0.01" defaultValue={product.unitPrice} /></div>
            <div><Label>Maliyet Fiyatı</Label><Input name="costPrice" type="number" step="0.01" defaultValue={product.costPrice} /></div>
            <div>
              <Label>Varsayılan KDV</Label>
              <Select name="defaultVatRate" defaultValue={String(product.defaultVatRate)}>
                {VAT_OPTIONS.map((r) => <option key={r} value={r}>%{r}</option>)}
              </Select>
            </div>
          </div>
          <div className="flex gap-3">
            <Button type="submit" disabled={loading}>Güncelle</Button>
            <Button type="button" variant="danger" onClick={handleDelete} disabled={loading}>Sil</Button>
          </div>
        </form>
      </Card>

      <div className="space-y-6">
        <Card>
          <h2 className="mb-4 text-lg font-semibold">Stok Düzeltme</h2>
          <form action={handleAdjust} className="space-y-4">
            <div><Label>Yeni Miktar</Label><Input name="quantity" type="number" step="0.01" defaultValue={product.quantity} required /></div>
            <div><Label>Açıklama</Label><Textarea name="description" placeholder="Sayım sonrası..." /></div>
            <Button type="submit" variant="secondary" disabled={loading}>Stok Düzelt</Button>
          </form>
        </Card>
        <Card>
          <h2 className="mb-4 text-lg font-semibold">Fire Kaydı</h2>
          <form action={handleFire} className="space-y-4">
            <div><Label>Fire Miktarı</Label><Input name="quantity" type="number" step="0.01" min="0.01" required /></div>
            <div><Label>Açıklama</Label><Textarea name="description" placeholder="Kesim firesi..." /></div>
            <Button type="submit" variant="outline" disabled={loading}>Fire Kaydet</Button>
          </form>
        </Card>
      </div>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
    </div>
  );
}
