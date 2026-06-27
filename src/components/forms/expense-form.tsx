"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { SerializedCashAccount } from "@/lib/serialize";
import { createExpenseAction } from "@/lib/actions/transactions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

export function ExpenseForm({ cashAccounts }: { cashAccounts: SerializedCashAccount[] }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    const result = await createExpenseAction(formData);
    setLoading(false);
    if (result?.error) showToast(result.error, "error");
    else {
      showToast("Masraf kaydedildi", "success");
      router.refresh();
    }
  }

  return (
    <Card>
      <h2 className="mb-4 text-lg font-semibold">Masraf Girişi</h2>
      <form action={handleSubmit} className="grid gap-4 md:grid-cols-5">
        <div>
          <Label>Kasa</Label>
          <Select name="cashAccountId" defaultValue={cashAccounts[0]?.id} required>
            {cashAccounts.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}
          </Select>
        </div>
        <div>
          <Label>Kategori</Label>
          <Select name="category" defaultValue="DIGER">
            <option value="KIRA">Kira</option>
            <option value="NAKLIYE">Nakliye</option>
            <option value="ELEKTRIK">Elektrik</option>
            <option value="SU">Su</option>
            <option value="DOGALGAZ">Doğal Gaz</option>
            <option value="INTERNET">Internet</option>
            <option value="TELEFON">Telefon</option>
            <option value="MAAS">Maaş</option>
            <option value="DIGER">Diğer</option>
          </Select>
        </div>
        <div><Label>Tutar</Label><Input name="amount" type="number" min="0.01" step="0.01" required /></div>
        <div><Label>Tarih</Label><Input name="date" type="date" defaultValue={new Date().toISOString().slice(0, 10)} /></div>
        <div><Label>Açıklama</Label><Textarea name="description" required className="min-h-11" /></div>
        <div className="md:col-span-5 flex justify-end">
          <Button type="submit" disabled={loading}>{loading ? "Kaydediliyor..." : "Masraf Kaydet"}</Button>
        </div>
      </form>
    </Card>
  );
}
