import Link from "next/link";
import { prisma } from "@/lib/db";
import { deleteContactAction } from "@/lib/actions/crud";
import { contactTypeLabel, formatMoney } from "@/lib/money";
import { Button } from "@/components/ui/button";
import { RowDeleteButton } from "@/components/ui/row-delete-button";
import { PageHeader } from "@/components/ui/page-header";
import { Input } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState } from "@/components/ui/empty-state";
import {
  DataTable,
  DataTableBody,
  DataTableCell,
  DataTableHead,
  DataTableHeaderCell,
  DataTableRow,
} from "@/components/ui/data-table";
import { Users } from "lucide-react";

const PAGE_SIZE = 50;

export default async function ContactsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const params = await searchParams;
  const query = params.q?.trim();
  const page = Math.max(1, Number(params.page) || 1);
  const skip = (page - 1) * PAGE_SIZE;

  const where = query
    ? { OR: [{ name: { contains: query } }, { phone: { contains: query } }] }
    : undefined;

  const [contacts, total] = await Promise.all([
    prisma.contact.findMany({ where, orderBy: { name: "asc" }, skip, take: PAGE_SIZE }),
    prisma.contact.count({ where }),
  ]);

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cariler"
        description={`${total} kayıt`}
        action={
          <div className="flex gap-2">
            <Link href="/borc/yeni"><Button variant="outline">Borç Ekle</Button></Link>
            <Link href="/cariler/yeni"><Button>Yeni Cari</Button></Link>
          </div>
        }
      />

      <form className="flex gap-2 rounded-2xl border border-border-default bg-surface p-4">
        <Input name="q" defaultValue={query} placeholder="Ara..." className="max-w-xl flex-1" />
        <Button type="submit">Ara</Button>
      </form>

      {contacts.length === 0 ? (
        <EmptyState title="Cari bulunamadı" description="Yeni cari ekleyerek başlayın." icon={Users} action={{ label: "Yeni Cari", href: "/cariler/yeni" }} />
      ) : (
        <DataTable minWidth={720}>
          <DataTableHead>
            <DataTableHeaderCell>Ad</DataTableHeaderCell>
            <DataTableHeaderCell hiddenOnMobile>Tür</DataTableHeaderCell>
            <DataTableHeaderCell hiddenOnMobile>Telefon</DataTableHeaderCell>
            <DataTableHeaderCell>Bakiye</DataTableHeaderCell>
            <DataTableHeaderCell />
          </DataTableHead>
          <DataTableBody>
            {contacts.map((c) => (
              <DataTableRow key={c.id}>
                <DataTableCell>
                  <Link href={`/cariler/${c.id}`} className="font-medium text-info hover:underline">{c.name}</Link>
                </DataTableCell>
                <DataTableCell hiddenOnMobile>{contactTypeLabel(c.type)}</DataTableCell>
                <DataTableCell hiddenOnMobile>{c.phone ?? "—"}</DataTableCell>
                <DataTableCell className={`font-semibold ${c.balance.toNumber() >= 0 ? "text-success" : "text-danger"}`}>
                  {formatMoney(c.balance)}
                </DataTableCell>
                <DataTableCell>
                  <RowDeleteButton
                    confirmMessage={`"${c.name}" silinsin mi?`}
                    recordId={c.id}
                    deleteAction={deleteContactAction}
                  />
                </DataTableCell>
              </DataTableRow>
            ))}
          </DataTableBody>
        </DataTable>
      )}

      <Pagination
        page={page}
        totalPages={totalPages}
        buildHref={(p) => `/cariler?page=${p}${query ? `&q=${encodeURIComponent(query)}` : ""}`}
      />
    </div>
  );
}
