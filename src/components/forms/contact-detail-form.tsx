"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { SerializedContact } from "@/lib/serialize";
import { deleteContactAction, updateContactAction } from "@/lib/actions/crud";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

export function ContactDetailForm({ contact }: { contact: SerializedContact }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);

  async function handleUpdate(formData: FormData) {
    setLoading(true);
    const result = await updateContactAction(contact.id, formData);
    setLoading(false);
    if (result?.error) showToast(result.error, "error");
    else {
      showToast("Cari güncellendi", "success");
      router.refresh();
    }
  }

  async function handleDelete() {
    if (!confirm("Bu cariyi silmek istediğinize emin misiniz?")) return;
    setLoading(true);
    const result = await deleteContactAction(contact.id);
    setLoading(false);
    if (result?.error) {
      showToast(result.error, "error");
      return;
    }
    showToast("Cari silindi", "success");
    router.push("/cariler");
    router.refresh();
  }

  return (
    <Card>
      <form action={handleUpdate} className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <div><Label>Ad</Label><Input name="name" defaultValue={contact.name} required /></div>
          <div><Label>Telefon</Label><Input name="phone" defaultValue={contact.phone ?? ""} /></div>
          <div>
            <Label>Tür</Label>
            <Select name="type" defaultValue={contact.type}>
              <option value="MUSTERI">Müşteri</option>
              <option value="TEDARIKCI">Tedarikçi</option>
              <option value="HER_IKISI">Her İkisi</option>
            </Select>
          </div>
          <div><Label>Vergi No</Label><Input name="taxNumber" defaultValue={contact.taxNumber ?? ""} /></div>
          <div><Label>Vergi Dairesi</Label><Input name="taxOffice" defaultValue={contact.taxOffice ?? ""} /></div>
          <div className="md:col-span-2"><Label>Adres</Label><Textarea name="address" defaultValue={contact.address ?? ""} /></div>
        </div>
        <div><Label>Not</Label><Textarea name="note" defaultValue={contact.note ?? ""} /></div>
        <div className="flex gap-3">
          <Button type="submit" disabled={loading}>Güncelle</Button>
          <Button type="button" variant="danger" onClick={handleDelete} disabled={loading}>Sil</Button>
        </div>
      </form>
    </Card>
  );
}
