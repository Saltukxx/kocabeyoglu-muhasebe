import { Suspense } from "react";
import { prisma } from "@/lib/db";
import { ContactAdjustmentForm } from "@/components/forms/contact-adjustment-form";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";

export default async function ManualDebtPage({
  searchParams,
}: {
  searchParams: Promise<{ contactId?: string }>;
}) {
  const params = await searchParams;
  const contact = params.contactId
    ? await prisma.contact.findUnique({ where: { id: params.contactId } })
    : null;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title="Manuel Borç / Alacak"
        description="Ürün veya fiş olmadan cari hesaba borç veya alacak ekleyin"
      />
      <Card>
        <Suspense>
          <ContactAdjustmentForm
            contactId={contact?.id}
            contactName={contact?.name}
            contactType={contact?.type}
            balance={contact?.balance.toNumber()}
          />
        </Suspense>
      </Card>
    </div>
  );
}
