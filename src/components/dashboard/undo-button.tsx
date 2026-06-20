"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { undoTransactionAction } from "@/lib/actions/transactions";
import { Button } from "@/components/ui/button";

export function UndoButton({ transactionId }: { transactionId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleUndo() {
    if (!confirm("Bu işlemi geri almak istediğinize emin misiniz?")) return;
    setLoading(true);
    const result = await undoTransactionAction(transactionId);
    setLoading(false);
    if (result?.error) {
      setError(result.error);
      return;
    }
    router.refresh();
  }

  return (
    <div>
      <Button type="button" variant="outline" size="sm" onClick={handleUndo} disabled={loading}>
        {loading ? "Geri alınıyor..." : "Geri Al"}
      </Button>
      {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}
    </div>
  );
}
