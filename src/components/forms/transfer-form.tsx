"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { SerializedCashAccount } from "@/lib/serialize";
import { createTransferAction } from "@/lib/actions/transactions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label, Select } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

export function TransferForm({ accounts }: { accounts: SerializedCashAccount[] }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    const result = await createTransferAction(formData);
    setLoading(false);
    if (result?.error) showToast(result.error, "error");
    else {
      showToast("Transfer kaydedildi", "success");
      router.refresh();
    }
  }

  return (
    <Card>
      <h2 className="mb-4 text-lg font-semibold">Kasa Transferi</h2>
      <form action={handleSubmit} className="grid gap-4 md:grid-cols-4">
        <div>
          <Label>Kaynak</Label>
          <Select name="fromAccountId" required>
            {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </Select>
        </div>
        <div>
          <Label>Hedef</Label>
          <Select name="toAccountId" required>
            {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </Select>
        </div>
        <div><Label>Tutar</Label><Input name="amount" type="number" min="0.01" step="0.01" required /></div>
        <div className="flex items-end"><Button type="submit" disabled={loading}>Transfer</Button></div>
      </form>
    </Card>
  );
}
