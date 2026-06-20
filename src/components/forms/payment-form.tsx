"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { SerializedCashAccount, SerializedOpenInvoice } from "@/lib/serialize";
import { createCollectionAction, createPaymentOutAction, getOpenInvoicesForContact } from "@/lib/actions/transactions";
import { searchContacts } from "@/lib/actions/crud";
import { Autocomplete } from "@/components/forms/autocomplete";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label, Textarea, Select, FormError } from "@/components/ui/input";
import { formatMoney, invoiceStatusLabel } from "@/lib/money";
import { useToast } from "@/components/ui/toast";

type OpenInvoice = SerializedOpenInvoice;

export function PaymentForm({
  type,
  cashAccounts,
}: {
  type: "TAHSILAT" | "ODEME";
  cashAccounts: SerializedCashAccount[];
}) {
  const router = useRouter();
  const params = useSearchParams();
  const { showToast } = useToast();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [contactId, setContactId] = useState(params.get("contactId") ?? "");
  const [balance, setBalance] = useState<number | null>(null);
  const [openInvoices, setOpenInvoices] = useState<OpenInvoice[]>([]);
  const [selectedInvoice, setSelectedInvoice] = useState(params.get("invoiceId") ?? "");

  useEffect(() => {
    if (contactId) {
      getOpenInvoicesForContact(contactId).then(setOpenInvoices);
    }
  }, [contactId]);

  async function searchContactsClient(query: string) {
    const items = await searchContacts(query);
    return items.map((c) => ({
      id: c.id,
      label: c.name,
      sublabel: `Bakiye: ${formatMoney(c.balance)}`,
    }));
  }

  async function handleSubmit(formData: FormData) {
    if (!contactId) {
      setError("Cari seçin");
      return;
    }
    setLoading(true);
    formData.set("contactId", contactId);
    if (selectedInvoice) formData.set("invoiceId", selectedInvoice);

    const action = type === "TAHSILAT" ? createCollectionAction : createPaymentOutAction;
    const result = await action(formData);
    setLoading(false);

    if (result?.error) {
      setError(result.error);
      showToast(result.error, "error");
      return;
    }
    showToast(type === "TAHSILAT" ? "Tahsilat kaydedildi" : "Ödeme kaydedildi", "success");
    router.push("/");
    router.refresh();
  }

  return (
    <form action={handleSubmit} className="mx-auto max-w-2xl space-y-6">
      <Card className="space-y-4">
        <div>
          <Label>Cari *</Label>
          <Autocomplete
            name="contactId"
            placeholder="Cari adı..."
            onSearch={searchContactsClient}
            onSelect={async (opt) => {
              setContactId(opt.id);
              const items = await searchContacts(opt.label);
              const c = items.find((x) => x.id === opt.id);
              if (c) setBalance(c.balance);
            }}
          />
          {balance !== null ? (
            <p className="mt-2 text-sm">Mevcut bakiye: <strong className={balance >= 0 ? "text-emerald-700" : "text-red-700"}>{formatMoney(balance)}</strong></p>
          ) : null}
        </div>

        {openInvoices.length > 0 ? (
          <div>
            <Label>Açık Fiş (isteğe bağlı)</Label>
            <Select value={selectedInvoice} onChange={(e) => setSelectedInvoice(e.target.value)}>
              <option value="">Genel tahsilat / ödeme</option>
              {openInvoices.map((inv) => (
                <option key={inv.id} value={inv.id}>
                  {inv.number} — Kalan: {formatMoney(inv.total - inv.paid)} ({invoiceStatusLabel(inv.status)})
                </option>
              ))}
            </Select>
          </div>
        ) : null}

        <div className="grid gap-4 md:grid-cols-2">
          <div><Label htmlFor="amount">Tutar *</Label><Input id="amount" name="amount" type="number" min="0.01" step="0.01" required /></div>
          <div>
            <Label>Kasa Hesabı *</Label>
            <Select id="cashAccountId" name="cashAccountId" required defaultValue={cashAccounts.find((a) => a.isDefault)?.id ?? cashAccounts[0]?.id}>
              {cashAccounts.map((a) => <option key={a.id} value={a.id}>{a.name} ({formatMoney(a.balance)})</option>)}
            </Select>
          </div>
        </div>
        <div><Label htmlFor="date">Tarih</Label><Input id="date" name="date" type="date" defaultValue={new Date().toISOString().slice(0, 10)} /></div>
        <div><Label htmlFor="description">Açıklama</Label><Textarea id="description" name="description" /></div>
      </Card>
      <div className="flex justify-end gap-3">
        <Button type="button" variant="outline" onClick={() => router.back()}>İptal</Button>
        <Button type="submit" variant={type === "TAHSILAT" ? "success" : "default"} disabled={loading}>
          {loading ? "Kaydediliyor..." : type === "TAHSILAT" ? "Tahsilat Kaydet" : "Ödeme Kaydet"}
        </Button>
      </div>
      <FormError message={error} />
    </form>
  );
}
