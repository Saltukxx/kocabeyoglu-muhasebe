"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { ContactType } from "@prisma/client";
import { createManualContactAdjustmentAction } from "@/lib/actions/transactions";
import { searchContacts } from "@/lib/actions/crud";
import { Autocomplete, type AutocompleteOption } from "@/components/forms/autocomplete";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea, FormError } from "@/components/ui/input";
import { contactTypeLabel, formatMoney } from "@/lib/money";
import { useToast } from "@/components/ui/toast";

export function ContactAdjustmentForm({
  contactId: initialContactId,
  contactName: initialContactName,
  contactType: initialContactType,
  balance: initialBalance,
}: {
  contactId?: string;
  contactName?: string;
  contactType?: ContactType;
  balance?: number;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedContact, setSelectedContact] = useState<AutocompleteOption | null>(
    initialContactId && initialContactName
      ? { id: initialContactId, label: initialContactName }
      : null
  );
  const [contactQuery, setContactQuery] = useState(initialContactName ?? "");
  const [contactType, setContactType] = useState<ContactType | null>(initialContactType ?? null);
  const [balance, setBalance] = useState<number | null>(initialBalance ?? null);
  const today = new Date().toISOString().slice(0, 10);

  async function searchContactsClient(query: string) {
    const items = await searchContacts(query);
    return items.map((c) => ({
      id: c.id,
      label: c.name,
      sublabel: `${contactTypeLabel(c.type)} · Bakiye: ${formatMoney(c.balance)}`,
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
    setContactType(match.type);
    setBalance(match.balance);
    return match.id;
  }

  async function handleContactSelect(opt: AutocompleteOption) {
    setSelectedContact(opt);
    const items = await searchContacts(opt.label);
    const c = items.find((x) => x.id === opt.id);
    if (c) {
      setContactType(c.type);
      setBalance(c.balance);
    }
  }

  async function handleSubmit(formData: FormData) {
    const id = await resolveContactId();
    if (!id) {
      setError("Cari seçin (listeden tıklayın veya tam adını yazın)");
      return;
    }

    setLoading(true);
    setError(null);
    formData.set("contactId", id);
    const result = await createManualContactAdjustmentAction(formData);
    setLoading(false);

    if (result?.error) {
      setError(result.error);
      showToast(result.error, "error");
      return;
    }

    showToast(formData.get("kind") === "ALACAK" ? "Manuel alacak kaydedildi" : "Manuel borç kaydedildi", "success");
    if (initialContactId) {
      router.refresh();
      return;
    }
    router.push(`/cariler/${id}`);
    router.refresh();
  }

  const isSupplier = contactType === "TEDARIKCI";

  return (
    <form action={handleSubmit} className="space-y-4">
      {!initialContactId ? (
        <div>
          <Label>Cari *</Label>
          <Autocomplete
            name="contactSearch"
            placeholder="Cari adı..."
            value={selectedContact}
            onChange={(opt) => {
              setSelectedContact(opt);
              if (!opt) {
                setContactType(null);
                setBalance(null);
              }
            }}
            onQueryChange={setContactQuery}
            onSearch={searchContactsClient}
            onSelect={handleContactSelect}
          />
        </div>
      ) : (
        <p className="text-sm text-muted">
          Cari: <strong className="text-foreground">{initialContactName}</strong>
          {contactType ? ` · ${contactTypeLabel(contactType)}` : null}
        </p>
      )}

      {balance !== null ? (
        <p className="rounded-xl bg-surface-elevated px-4 py-3 text-sm">
          Mevcut bakiye:{" "}
          <strong className={balance >= 0 ? "text-success" : "text-danger"}>{formatMoney(balance)}</strong>
        </p>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <Label>İşlem Türü *</Label>
          <Select name="kind" defaultValue="BORC">
            <option value="BORC">
              {isSupplier ? "Borç Ekle (tedarikçiye borcumuz artar)" : "Borç Ekle (müşteri borcu artar)"}
            </option>
            <option value="ALACAK">
              {isSupplier ? "Alacak Ekle (tedarikçiye borcumuz azalır)" : "Alacak Ekle (müşteri borcu azalır)"}
            </option>
          </Select>
        </div>
        <div>
          <Label htmlFor="amount">Tutar (₺) *</Label>
          <Input id="amount" name="amount" type="number" min="0.01" step="0.01" required />
        </div>
        <div>
          <Label htmlFor="date">Tarih</Label>
          <Input id="date" name="date" type="date" defaultValue={today} />
        </div>
      </div>

      <div>
        <Label htmlFor="description">Açıklama</Label>
        <Textarea id="description" name="description" placeholder="Örn: Eski dönem borcu, hizmet bedeli..." />
      </div>

      <p className="text-sm text-muted">
        Ürün veya fiş oluşturmadan cari bakiyesine manuel borç/alacak ekler. Kasa hareketi oluşturmaz.
      </p>

      <div className="flex gap-3">
        {!initialContactId ? (
          <Button type="button" variant="outline" onClick={() => router.back()}>
            İptal
          </Button>
        ) : null}
        <Button type="submit" disabled={loading}>
          {loading ? "Kaydediliyor..." : "Kaydet"}
        </Button>
      </div>

      <FormError message={error} />
    </form>
  );
}
