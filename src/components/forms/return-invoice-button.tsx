"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createReturnAction } from "@/lib/actions/transactions";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

export function ReturnInvoiceButton({ invoiceId, canReturn }: { invoiceId: string; canReturn: boolean }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);

  if (!canReturn) return null;

  async function handleReturn() {
    if (!confirm("Bu fiş için iade oluşturulsun mu?")) return;
    setLoading(true);
    const result = await createReturnAction(invoiceId);
    setLoading(false);
    if (result?.error) showToast(result.error, "error");
    else if (result?.id) {
      showToast(`İade fişi: ${result.number}`, "success");
      router.push(`/fis/${result.id}`);
      router.refresh();
    }
  }

  return (
    <Button type="button" variant="outline" onClick={handleReturn} disabled={loading}>
      {loading ? "Oluşturuluyor..." : "İade Oluştur"}
    </Button>
  );
}
