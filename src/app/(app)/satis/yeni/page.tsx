import { getCashAccounts } from "@/lib/actions/transactions";
import { getWalkInContact } from "@/lib/services/business";
import { serializeContact } from "@/lib/serialize";
import { InvoiceForm } from "@/components/forms/invoice-form";
import { PageHeader } from "@/components/ui/page-header";

export default async function NewSalePage() {
  const [cashAccounts, walkInContact] = await Promise.all([
    getCashAccounts(),
    getWalkInContact(),
  ]);
  return (
    <div className="space-y-6">
      <PageHeader title="Yeni Satış" description="Cari seçin, ürün ekleyin, kaydedin" />
      <InvoiceForm type="SATIS" cashAccounts={cashAccounts} defaultContact={serializeContact(walkInContact)} />
    </div>
  );
}
