"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createContactAction } from "@/lib/actions/crud";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

export default function NewContactPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    const result = await createContactAction(formData);
    setLoading(false);
    if (result?.error) showToast(result.error, "error");
    else {
      showToast("Cari kaydedildi", "success");
      router.push("/cariler");
      router.refresh();
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold">Yeni Cari</h1>
      <Card>
        <form action={handleSubmit} className="space-y-4">
          <div><Label>Ad *</Label><Input name="name" required /></div>
          <div><Label>Telefon</Label><Input name="phone" /></div>
          <div>
            <Label>Tür</Label>
            <Select name="type" defaultValue="MUSTERI">
              <option value="MUSTERI">Müşteri</option>
              <option value="TEDARIKCI">Tedarikçi</option>
              <option value="HER_IKISI">Her İkisi</option>
            </Select>
          </div>
          <div><Label>Devir Bakiyesi (₺)</Label><Input name="openingBalance" type="number" step="0.01" defaultValue="0" placeholder="Pozitif=alacak, negatif=borç" /></div>
          <div><Label>Vergi No</Label><Input name="taxNumber" /></div>
          <div><Label>Vergi Dairesi</Label><Input name="taxOffice" /></div>
          <div><Label>Adres</Label><Textarea name="address" /></div>
          <div><Label>Not</Label><Textarea name="note" /></div>
          <Button type="submit" disabled={loading}>{loading ? "Kaydediliyor..." : "Kaydet"}</Button>
        </form>
      </Card>
    </div>
  );
}
