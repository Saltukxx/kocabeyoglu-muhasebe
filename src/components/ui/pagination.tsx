import Link from "next/link";
import { Button } from "@/components/ui/button";

export function Pagination({
  page,
  totalPages,
  buildHref,
}: {
  page: number;
  totalPages: number;
  buildHref: (page: number) => string;
}) {
  if (totalPages <= 1) return null;

  return (
    <div className="flex items-center gap-2">
      {page > 1 ? (
        <Link href={buildHref(page - 1)}>
          <Button variant="outline" size="sm">Önceki</Button>
        </Link>
      ) : null}
      <span className="px-3 py-2 text-sm text-muted">
        Sayfa {page} / {totalPages}
      </span>
      {page < totalPages ? (
        <Link href={buildHref(page + 1)}>
          <Button variant="outline" size="sm">Sonraki</Button>
        </Link>
      ) : null}
    </div>
  );
}
