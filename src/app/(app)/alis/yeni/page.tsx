import { InvoiceForm } from "@/components/forms/invoice-form";
import { PageHeader } from "@/components/ui/page-header";

export default function NewPurchasePage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Yeni Alış" description="Tedarikçiden alış fişi oluşturun" />
      <InvoiceForm type="ALIS" />
    </div>
  );
}
