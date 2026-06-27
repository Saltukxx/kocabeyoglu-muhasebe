import Link from "next/link";
import { prisma } from "@/lib/db";
import { deleteProductAction } from "@/lib/actions/crud";
import { formatMoney } from "@/lib/money";
import { Button } from "@/components/ui/button";
import { RowDeleteButton } from "@/components/ui/row-delete-button";
import { PageHeader } from "@/components/ui/page-header";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Pagination } from "@/components/ui/pagination";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import {
  DataTable,
  DataTableBody,
  DataTableCell,
  DataTableHead,
  DataTableHeaderCell,
  DataTableRow,
} from "@/components/ui/data-table";
import { Package } from "lucide-react";

const PAGE_SIZE = 50;

export default async function StockPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; low?: string; page?: string }>;
}) {
  const params = await searchParams;
  const query = params.q?.trim();
  const lowOnly = params.low === "1";
  const page = Math.max(1, Number(params.page) || 1);

  const where = query
    ? { OR: [{ name: { contains: query } }, { code: { contains: query } }, { color: { contains: query } }, { barcode: { contains: query } }] }
    : undefined;

  const allProducts = await prisma.product.findMany({ where, orderBy: { name: "asc" } });
  const filtered = lowOnly
    ? allProducts.filter((p) => p.quantity.toNumber() <= p.minStock.toNumber())
    : allProducts;

  const total = filtered.length;
  const skip = (page - 1) * PAGE_SIZE;
  const products = filtered.slice(skip, skip + PAGE_SIZE);
  const totalPages = Math.ceil(total / PAGE_SIZE);

  const qs = (p: number) => {
    const parts = [`page=${p}`];
    if (query) parts.push(`q=${encodeURIComponent(query)}`);
    if (lowOnly) parts.push("low=1");
    return parts.join("&");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Stok"
        description={`${total} ürün`}
        action={<Link href="/stok/yeni"><Button>Yeni Ürün</Button></Link>}
      />

      <form className="flex flex-col gap-3 rounded-2xl border border-border-default bg-surface p-4 md:flex-row md:items-center">
        <Input name="q" defaultValue={query} placeholder="Ürün kodu, barkod, ad veya renk ara..." className="flex-1" />
        <Checkbox name="low" value="1" defaultChecked={lowOnly} label="Sadece düşük stok" />
        <Button type="submit">Ara</Button>
      </form>

      {products.length === 0 ? (
        <EmptyState title="Ürün bulunamadı" description="Arama kriterlerinizi değiştirin veya yeni ürün ekleyin." icon={Package} action={{ label: "Yeni Ürün", href: "/stok/yeni" }} />
      ) : (
        <DataTable minWidth={900}>
          <DataTableHead>
            <DataTableHeaderCell>Kod</DataTableHeaderCell>
            <DataTableHeaderCell>Ürün</DataTableHeaderCell>
            <DataTableHeaderCell hiddenOnMobile>En</DataTableHeaderCell>
            <DataTableHeaderCell hiddenOnMobile>Renk</DataTableHeaderCell>
            <DataTableHeaderCell>Miktar</DataTableHeaderCell>
            <DataTableHeaderCell hiddenOnMobile>Maliyet</DataTableHeaderCell>
            <DataTableHeaderCell>Satış Fiyatı</DataTableHeaderCell>
            <DataTableHeaderCell />
          </DataTableHead>
          <DataTableBody>
            {products.map((product) => {
              const isLow = product.quantity.toNumber() <= product.minStock.toNumber();
              return (
                <DataTableRow key={product.id}>
                  <DataTableCell>
                    <Link href={`/stok/${product.id}`} className="font-medium text-info hover:underline">{product.code}</Link>
                  </DataTableCell>
                  <DataTableCell className="font-medium text-foreground">{product.name}</DataTableCell>
                  <DataTableCell hiddenOnMobile>{product.width ? `${product.width} cm` : "—"}</DataTableCell>
                  <DataTableCell hiddenOnMobile>{product.color ?? "—"}</DataTableCell>
                  <DataTableCell>
                    <div className="flex items-center gap-2">
                      <span className={isLow ? "font-medium text-warning" : "font-medium"}>
                        {product.quantity.toString()} {product.unit}
                      </span>
                      {isLow ? <Badge variant="warning">Düşük</Badge> : null}
                    </div>
                  </DataTableCell>
                  <DataTableCell hiddenOnMobile>{formatMoney(product.costPrice)}</DataTableCell>
                  <DataTableCell>{formatMoney(product.unitPrice)}</DataTableCell>
                  <DataTableCell>
                    <RowDeleteButton
                      confirmMessage={`"${product.name}" silinsin mi?`}
                      recordId={product.id}
                      deleteAction={deleteProductAction}
                    />
                  </DataTableCell>
                </DataTableRow>
              );
            })}
          </DataTableBody>
        </DataTable>
      )}

      <Pagination page={page} totalPages={totalPages} buildHref={(p) => `/stok?${qs(p)}`} />
    </div>
  );
}
