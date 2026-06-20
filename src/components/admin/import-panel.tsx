"use client";

import { useState } from "react";
import { importContactsCsv, importProductsCsv } from "@/lib/actions/crud";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label, Textarea } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

export function ImportPanel() {
  const { showToast } = useToast();
  const [productsCsv, setProductsCsv] = useState("code;name;unit;unitPrice;quantity\nK001;Kumaş A;metre;120;10");
  const [contactsCsv, setContactsCsv] = useState("name;type;phone\nÖrnek Müşteri;MUSTERI;05551234567");
  const [loading, setLoading] = useState<"products" | "contacts" | null>(null);

  async function importProducts() {
    setLoading("products");
    const result = await importProductsCsv(productsCsv);
    setLoading(null);
    if ("count" in result) showToast(`${result.count} ürün aktarıldı`, "success");
  }

  async function importContacts() {
    setLoading("contacts");
    const result = await importContactsCsv(contactsCsv);
    setLoading(null);
    if ("count" in result) showToast(`${result.count} cari aktarıldı`, "success");
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <h2 className="mb-2 text-lg font-semibold">Ürün CSV</h2>
        <p className="mb-4 text-sm text-slate-500">Sütunlar: code;name;unit;unitPrice;quantity</p>
        <Label>CSV İçeriği</Label>
        <Textarea value={productsCsv} onChange={(e) => setProductsCsv(e.target.value)} className="min-h-40 font-mono text-sm border-dashed" />
        <Button type="button" className="mt-4" onClick={importProducts} disabled={loading === "products"}>
          {loading === "products" ? "Aktarılıyor..." : "Ürünleri Aktar"}
        </Button>
      </Card>
      <Card>
        <h2 className="mb-2 text-lg font-semibold">Cari CSV</h2>
        <p className="mb-4 text-sm text-slate-500">Sütunlar: name;type;phone (type: MUSTERI, TEDARIKCI, HER_IKISI)</p>
        <Label>CSV İçeriği</Label>
        <Textarea value={contactsCsv} onChange={(e) => setContactsCsv(e.target.value)} className="min-h-40 font-mono text-sm border-dashed" />
        <Button type="button" className="mt-4" onClick={importContacts} disabled={loading === "contacts"}>
          {loading === "contacts" ? "Aktarılıyor..." : "Carileri Aktar"}
        </Button>
      </Card>
    </div>
  );
}
