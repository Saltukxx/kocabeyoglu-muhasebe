import { Suspense } from "react";
import { getCashAccounts } from "@/lib/actions/transactions";
import { PaymentForm } from "@/components/forms/payment-form";
import { PageHeader } from "@/components/ui/page-header";

export default async function NewCollectionPage() {
  const cashAccounts = await getCashAccounts();
  return (
    <div className="space-y-6">
      <PageHeader title="Tahsilat" description="Müşteriden ödeme alın" />
      <Suspense fallback={<p className="text-muted">Yükleniyor...</p>}>
        <PaymentForm type="TAHSILAT" cashAccounts={cashAccounts} />
      </Suspense>
    </div>
  );
}
