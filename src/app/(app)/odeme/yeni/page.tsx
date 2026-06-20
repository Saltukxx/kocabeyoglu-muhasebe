import { Suspense } from "react";
import { getCashAccounts } from "@/lib/actions/transactions";
import { PaymentForm } from "@/components/forms/payment-form";
import { PageHeader } from "@/components/ui/page-header";

export default async function NewPaymentPage() {
  const cashAccounts = await getCashAccounts();
  return (
    <div className="space-y-6">
      <PageHeader title="Ödeme" description="Tedarikçiye veya cariye ödeme yapın" />
      <Suspense fallback={<p className="text-muted">Yükleniyor...</p>}>
        <PaymentForm type="ODEME" cashAccounts={cashAccounts} />
      </Suspense>
    </div>
  );
}
