"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import type { SerializedCashAccount, SerializedContact, SerializedProduct } from "@/lib/serialize";
import {
  createPurchaseAction,
  createSaleAction,
  getRecentContactsAction,
  getRecentProductsAction,
} from "@/lib/actions/transactions";
import { searchContacts, searchProducts, findProductByBarcode } from "@/lib/actions/crud";
import { Autocomplete } from "@/components/forms/autocomplete";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label, Textarea, Select, FormError } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/components/ui/toast";
import { VAT_RATES, calculateLine, calculateInvoiceTotals } from "@/lib/services/invoice-utils";
import { formatMoney } from "@/lib/money";

type Line = {
  productId: string;
  productLabel: string;
  quantity: number;
  unitPrice: number;
  vatRate: number;
  unit: string;
  stock: number;
};

export function InvoiceForm({
  type,
  cashAccounts = [],
}: {
  type: "SATIS" | "ALIS";
  cashAccounts?: SerializedCashAccount[];
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [lines, setLines] = useState<Line[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [contactId, setContactId] = useState("");
  const [contactBalance, setContactBalance] = useState<number | null>(null);
  const [collectPayment, setCollectPayment] = useState(false);
  const [recentContacts, setRecentContacts] = useState<SerializedContact[]>([]);
  const [recentProducts, setRecentProducts] = useState<SerializedProduct[]>([]);
  const [barcode, setBarcode] = useState("");
  const [draft, setDraft] = useState({
    productId: "",
    productLabel: "",
    quantity: 1,
    unitPrice: 0,
    vatRate: 10,
    unit: "adet",
    stock: 0,
  });

  useEffect(() => {
    getRecentContactsAction().then(setRecentContacts);
    getRecentProductsAction().then(setRecentProducts);
  }, []);

  const totals = useMemo(() => {
    const calc = lines.map((l) =>
      calculateLine({
        productId: l.productId,
        quantity: l.quantity,
        unitPrice: l.unitPrice,
        vatRate: l.vatRate,
      })
    );
    return calculateInvoiceTotals(calc);
  }, [lines]);

  async function searchContactsClient(query: string) {
    const items = await searchContacts(query);
    return items.map((c) => ({
      id: c.id,
      label: c.name,
      sublabel: `Bakiye: ${formatMoney(c.balance)}`,
    }));
  }

  async function searchProductsClient(query: string) {
    const items = await searchProducts(query);
    return items.map((p) => ({
      id: p.id,
      label: `${p.code} - ${p.name}`,
      sublabel: `Stok: ${p.quantity} ${p.unit} | ${formatMoney(p.unitPrice)}`,
    }));
  }

  function addLineFromProduct(p: SerializedProduct) {
    if (type === "SATIS" && p.quantity < 1) {
      setError(`Yetersiz stok: ${p.name}`);
      return;
    }
    setLines((prev) => [
      ...prev,
      {
        productId: p.id,
        productLabel: `${p.code} - ${p.name}`,
        quantity: 1,
        unitPrice: p.unitPrice,
        vatRate: p.defaultVatRate,
        unit: p.unit,
        stock: p.quantity,
      },
    ]);
    setError(null);
  }

  function addLine() {
    if (!draft.productId) {
      setError("Ürün seçin");
      return;
    }
    if (type === "SATIS" && draft.quantity > draft.stock) {
      setError(`Yetersiz stok: ${draft.stock} ${draft.unit}`);
      return;
    }
    setLines((prev) => [...prev, { ...draft, productLabel: draft.productLabel }]);
    setDraft({
      productId: "",
      productLabel: "",
      quantity: 1,
      unitPrice: 0,
      vatRate: 10,
      unit: "adet",
      stock: 0,
    });
    setError(null);
  }

  async function handleBarcodeSubmit() {
    if (!barcode.trim()) return;
    const p = await findProductByBarcode(barcode.trim());
    if (!p) {
      showToast("Ürün bulunamadı", "error");
      return;
    }
    addLineFromProduct(p);
    setBarcode("");
    showToast(`${p.name} eklendi`, "success");
  }

  async function handleSubmit(formData: FormData) {
    if (!contactId) {
      setError("Cari seçin (listeden tıklayın veya Enter)");
      return;
    }
    setLoading(true);
    setError(null);
    formData.set("contactId", contactId);
    formData.set(
      "lines",
      JSON.stringify(
        lines.map((l) => ({
          productId: l.productId,
          quantity: l.quantity,
          unitPrice: l.unitPrice,
          vatRate: l.vatRate,
        }))
      )
    );
    if (collectPayment) formData.set("collectPayment", "on");

    const action = type === "SATIS" ? createSaleAction : createPurchaseAction;
    const result = await action(formData);
    setLoading(false);

    if (result?.error) {
      setError(result.error);
      showToast(result.error, "error");
      return;
    }

    showToast(`Fiş kaydedildi: ${result?.number}`, "success");
    if (result?.id) {
      router.push(`/fis/${result.id}`);
      router.refresh();
    }
  }

  return (
    <form action={handleSubmit} className="space-y-6 lg:grid lg:grid-cols-3 lg:gap-6 lg:space-y-0">
      <div className="space-y-6 lg:col-span-2">
      <Card>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label>Cari *</Label>
            <Autocomplete
              name="contactId"
              placeholder="Cari adı yazın..."
              onSearch={searchContactsClient}
              onSelect={async (opt) => {
                setContactId(opt.id);
                const items = await searchContacts(opt.label.split(" ")[0] ?? opt.label);
                const c = items.find((x) => x.id === opt.id);
                if (c) setContactBalance(c.balance);
              }}
            />
            {recentContacts.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-2">
                {recentContacts.map((c) => (
                  <Button
                    key={c.id}
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setContactId(c.id);
                      setContactBalance(c.balance);
                    }}
                  >
                    {c.name}
                  </Button>
                ))}
              </div>
            ) : null}
          </div>
          <div>
            <Label htmlFor="date">Tarih</Label>
            <Input id="date" name="date" type="date" defaultValue={new Date().toISOString().slice(0, 10)} />
          </div>
        </div>
        {contactBalance !== null ? (
          <p className="mt-3 rounded-xl bg-surface-elevated px-4 py-3 text-sm text-muted">
            Mevcut bakiye: <strong className="text-foreground">{formatMoney(contactBalance)}</strong>
            {" → "}
            Tahmini yeni: <strong className="text-accent">{formatMoney(contactBalance + (type === "SATIS" ? totals.total : -totals.total))}</strong>
          </p>
        ) : null}
        <div className="mt-4">
          <Label htmlFor="note">Not</Label>
          <Textarea id="note" name="note" placeholder="İsteğe bağlı not..." />
        </div>
        {type === "SATIS" && cashAccounts.length > 0 ? (
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <Checkbox
              checked={collectPayment}
              onChange={(e) => setCollectPayment(e.target.checked)}
              label="Tahsilat da al (peşin satış)"
            />
            {collectPayment ? (
              <Select name="cashAccountId" defaultValue={cashAccounts.find((a) => a.isDefault)?.id ?? cashAccounts[0]?.id} className="max-w-xs">
                {cashAccounts.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </Select>
            ) : null}
          </div>
        ) : null}
      </Card>

      <Card>
        <h2 className="mb-4 text-lg font-semibold">Ürün Satırları</h2>
        <div className="mb-4 rounded-xl border border-border-default bg-surface-elevated/50 p-4">
          <p className="mb-3 text-sm font-medium text-muted">Hızlı ekleme</p>
          <div className="flex flex-wrap gap-2">
            <Input
              placeholder="Barkod okut / yaz..."
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleBarcodeSubmit())}
              className="max-w-xs"
            />
            <Button type="button" variant="outline" onClick={handleBarcodeSubmit}>Ekle</Button>
          </div>
          {recentProducts.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {recentProducts.map((p) => (
                <Button key={p.id} type="button" size="sm" variant="outline" onClick={() => addLineFromProduct(p)}>
                  + {p.code}
                </Button>
              ))}
            </div>
          ) : null}
        </div>
        <div className="grid gap-3 md:grid-cols-5">
          <div className="md:col-span-2">
            <Label>Ürün</Label>
            <Autocomplete
              name="productSearch"
              placeholder="Ürün kodu veya adı..."
              onSearch={async (query) => {
                const items = await searchProductsClient(query);
                if (items[0]) {
                  const meta = (await searchProducts(query))[0];
                  if (meta) {
                    setDraft({
                      productId: meta.id,
                      productLabel: `${meta.code} - ${meta.name}`,
                      quantity: 1,
                      unitPrice: meta.unitPrice,
                      vatRate: meta.defaultVatRate,
                      unit: meta.unit,
                      stock: meta.quantity,
                    });
                  }
                }
                return items;
              }}
            />
          </div>
          <div>
            <Label>Miktar</Label>
            <Input type="number" min="0.01" step="0.01" value={draft.quantity} onChange={(e) => setDraft((p) => ({ ...p, quantity: Number(e.target.value) }))} />
          </div>
          <div>
            <Label>Birim Fiyat</Label>
            <Input type="number" min="0" step="0.01" value={draft.unitPrice} onChange={(e) => setDraft((p) => ({ ...p, unitPrice: Number(e.target.value) }))} />
          </div>
          <div>
            <Label>KDV %</Label>
            <Select value={draft.vatRate} onChange={(e) => setDraft((p) => ({ ...p, vatRate: Number(e.target.value) }))}>
              {VAT_RATES.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </Select>
          </div>
        </div>
        <Button type="button" className="mt-4" onClick={addLine}><Plus className="h-4 w-4" />Satır Ekle</Button>

        {lines.length > 0 ? (
          <div className="mt-6 overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-[15px]">
              <thead>
                <tr className="border-b text-sm text-slate-500">
                  <th className="px-3 py-3">Ürün</th>
                  <th className="px-3 py-3">Miktar</th>
                  <th className="px-3 py-3">Fiyat</th>
                  <th className="px-3 py-3">KDV</th>
                  <th className="px-3 py-3">Toplam</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {lines.map((line, i) => {
                  const t = calculateLine(line);
                  return (
                    <tr key={i} className="border-b">
                      <td className="px-3 py-4">{line.productLabel}</td>
                      <td className="px-3 py-4">{line.quantity} {line.unit}</td>
                      <td className="px-3 py-4">{formatMoney(line.unitPrice)}</td>
                      <td className="px-3 py-4">%{line.vatRate}</td>
                      <td className="px-3 py-4 font-medium">{formatMoney(t.total)}</td>
                      <td className="px-3 py-4">
                        <button type="button" onClick={() => setLines((p) => p.filter((_, j) => j !== i))} className="text-red-600"><Trash2 className="h-4 w-4" /></button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-4 text-sm text-muted">Henüz ürün eklenmedi.</p>
        )}
      </Card>
      </div>

      <div className="lg:col-span-1">
      <Card className="sticky top-4 flex flex-col gap-4">
        <div>
          <p className="text-sm text-muted">Ara toplam</p>
          <p className="text-lg font-medium text-foreground">{formatMoney(totals.subtotal)}</p>
          <p className="mt-2 text-sm text-muted">KDV</p>
          <p className="text-lg font-medium text-foreground">{formatMoney(totals.vatTotal)}</p>
          <p className="mt-4 text-sm text-muted">Genel Toplam</p>
          <p className="text-3xl font-semibold text-foreground">{formatMoney(totals.total)}</p>
        </div>
        <div className="flex flex-col gap-3">
          <Button type="submit" variant="success" disabled={loading || lines.length === 0} className="w-full">
            {loading ? "Kaydediliyor..." : "Kaydet"}
          </Button>
          <Button type="button" variant="outline" onClick={() => router.back()} className="w-full">İptal</Button>
        </div>
      </Card>
      <FormError message={error} />
      </div>
    </form>
  );
}
