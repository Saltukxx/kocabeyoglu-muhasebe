import { requireAdmin } from "@/lib/actions/auth";
import { ImportPanel } from "@/components/admin/import-panel";
import { PageHeader } from "@/components/ui/page-header";

export default async function ImportPage() {
  await requireAdmin();
  return (
    <div className="space-y-6">
      <PageHeader title="İçe Aktar" description="CSV ile toplu ürün ve cari aktarımı" />
      <ImportPanel />
    </div>
  );
}
