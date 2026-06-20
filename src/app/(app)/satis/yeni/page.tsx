import { getCashAccounts } from "@/lib/actions/transactions";
import { InvoiceForm } from "@/components/forms/invoice-form";
import { PageHeader } from "@/components/ui/page-header";

export default async function NewSalePage() {
  const cashAccounts = await getCashAccounts();
  return (
    <div className="space-y-6">
      <PageHeader title="Yeni Satış" description="Cari seçin, ürün ekleyin, kaydedin" />
      <InvoiceForm type="SATIS" cashAccounts={cashAccounts} />
    </div>
  );
}
