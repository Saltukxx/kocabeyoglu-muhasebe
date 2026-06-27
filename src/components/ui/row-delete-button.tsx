"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

export function RowDeleteButton({
  confirmMessage,
  recordId,
  deleteAction,
}: {
  confirmMessage: string;
  recordId: string;
  deleteAction: (id: string) => Promise<{ error?: string; success?: boolean } | void>;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);

  async function handleClick(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!confirm(confirmMessage)) return;

    setLoading(true);
    const result = await deleteAction(recordId);
    setLoading(false);

    if (result?.error) {
      showToast(result.error, "error");
      return;
    }

    showToast("Silindi", "success");
    router.refresh();
  }

  return (
    <Button type="button" size="sm" variant="danger" disabled={loading} onClick={handleClick} aria-label="Sil">
      <Trash2 className="h-4 w-4" />
    </Button>
  );
}
