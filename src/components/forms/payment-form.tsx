"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { SerializedCashAccount, SerializedOpenInvoice } from "@/lib/serialize";
import { createCollectionAction, createPaymentOutAction, getOpenInvoicesForContact } from "@/lib/actions/transactions";
import { searchContacts } from "@/lib/actions/crud";
import { Autocomplete, type AutocompleteOption } from "@/components/forms/autocomplete";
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
  const [selectedContact, setSelectedContact] = useState<AutocompleteOption | null>(null);
  const [contactQuery, setContactQuery] = useState("");
  const [balance, setBalance] = useState<number | null>(null);
  const [openInvoices, setOpenInvoices] = useState<OpenInvoice[]>([]);
  const [selectedInvoice, setSelectedInvoice] = useState(params.get("invoiceId") ?? "");
  const [amount, setAmount] = useState("");
  const today = new Date().toISOString().slice(0, 10);

  const selectedInvoiceData = openInvoices.find((inv) => inv.id === selectedInvoice);
  const invoiceRemaining = selectedInvoiceData
    ? Math.max(0, selectedInvoiceData.total - selectedInvoiceData.paid)
    : null;

  useEffect(() => {
    const initialContactId = params.get("contactId");
    if (initialContactId) {
      searchContacts("").then((items) => {
        const c = items.find((x) => x.id === initialContactId);
        if (c) {
          setSelectedContact({ id: c.id, label: c.name });
          setBalance(c.balance);
        }
      });
    }
  }, [params]);

  useEffect(() => {
    if (selectedContact?.id) {
      getOpenInvoicesForContact(selectedContact.id).then(setOpenInvoices);
    } else {
      setOpenInvoices([]);
    }
  }, [selectedContact?.id]);

  useEffect(() => {
    if (invoiceRemaining !== null) {
      setAmount(String(invoiceRemaining));
    }
  }, [selectedInvoice, invoiceRemaining]);

  async function searchContactsClient(query: string) {
    const items = await searchContacts(query);
    return items.map((c) => ({
      id: c.id,
      label: c.name,
      sublabel: `Bakiye: ${formatMoney(c.balance)}`,
    }));
  }

  async function resolveContactId() {
    if (selectedContact?.id) return selectedContact.id;
    const query = contactQuery.trim();
    if (!query) return "";
    const items = await searchContacts(query);
    const exact = items.find((c) => c.name.localeCompare(query, "tr", { sensitivity: "base" }) === 0);
    const match = exact ?? (items.length === 1 ? items[0] : null);
    if (!match) return "";
    setSelectedContact({ id: match.id, label: match.name });
    setBalance(match.balance);
    return match.id;
  }

  async function handleSubmit(formData: FormData) {
    const contactId = await resolveContactId();
    if (!contactId) {
      setError("Cari seçin");
      return;
    }

    if (invoiceRemaining !== null && Number(amount) > invoiceRemaining + 0.001) {
      setError(`Kalan tutardan fazla tahsilat yapılamaz (kalan: ${formatMoney(invoiceRemaining)})`);
      return;
    }

    setLoading(true);
    setError(null);
    formData.set("contactId", contactId);
    formData.set("amount", amount);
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
    router.push(type === "TAHSILAT" ? `/cariler/${contactId}` : "/");
    router.refresh();
  }

  return (
    <form action={handleSubmit} className="mx-auto max-w-2xl space-y-6">
      <Card className="space-y-4">
        <div>
          <Label>Cari *</Label>
          <Autocomplete
            name="contactSearch"
            placeholder="Cari adı..."
            value={selectedContact}
            onChange={(opt) => {
              setSelectedContact(opt);
              setSelectedInvoice("");
              if (!opt) setBalance(null);
            }}
            onQueryChange={setContactQuery}
            onSearch={searchContactsClient}
            onSelect={async (opt) => {
              setSelectedContact(opt);
              const items = await searchContacts(opt.label);
              const c = items.find((x) => x.id === opt.id);
              if (c) setBalance(c.balance);
            }}
          />
          {balance !== null ? (
            <p className="mt-2 text-sm">
              Kalan borç / bakiye:{" "}
              <strong className={balance >= 0 ? "text-emerald-700" : "text-red-700"}>{formatMoney(balance)}</strong>
            </p>
          ) : null}
        </div>

        {openInvoices.length > 0 ? (
          <div>
            <Label>Açık Fiş (isteğe bağlı)</Label>
            <Select
              value={selectedInvoice}
              onChange={(e) => {
                setSelectedInvoice(e.target.value);
                if (!e.target.value) setAmount("");
              }}
            >
              <option value="">Genel tahsilat (fişe bağlı değil)</option>
              {openInvoices.map((inv) => (
                <option key={inv.id} value={inv.id}>
                  {inv.number} — Kalan: {formatMoney(inv.total - inv.paid)} ({invoiceStatusLabel(inv.status)})
                </option>
              ))}
            </Select>
            {selectedInvoice ? (
              <p className="mt-2 text-sm text-muted">
                Kısmi tahsilat yapabilirsiniz. Fiş kalanı: <strong>{formatMoney(invoiceRemaining ?? 0)}</strong>
              </p>
            ) : null}
          </div>
        ) : null}

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="amount">Tutar *</Label>
            <Input
              id="amount"
              name="amount"
              type="number"
              min="0.01"
              step="0.01"
              max={invoiceRemaining ?? undefined}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
            {type === "TAHSILAT" ? (
              <p className="mt-1 text-xs text-muted">Tahsilat sadece kasada görünür; cari borcu düşer.</p>
            ) : null}
          </div>
          <div>
            <Label>Kasa Hesabı *</Label>
            <Select id="cashAccountId" name="cashAccountId" required defaultValue={cashAccounts.find((a) => a.isDefault)?.id ?? cashAccounts[0]?.id}>
              {cashAccounts.map((a) => (
                <option key={a.id} value={a.id}>{a.name} ({formatMoney(a.balance)})</option>
              ))}
            </Select>
          </div>
        </div>
        <div><Label htmlFor="date">Tarih</Label><Input id="date" name="date" type="date" defaultValue={today} /></div>
        <div><Label htmlFor="description">Açıklama</Label><Textarea id="description" name="description" placeholder="Opsiyonel açıklama..." /></div>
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
