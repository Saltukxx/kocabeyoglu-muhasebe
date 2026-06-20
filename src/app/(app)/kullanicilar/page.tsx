import { listUsers } from "@/lib/actions/crud";
import { requireAdmin } from "@/lib/actions/auth";
import { UsersAdminPanel } from "@/components/admin/users-admin-panel";
import { PageHeader } from "@/components/ui/page-header";

export default async function UsersPage() {
  await requireAdmin();
  const users = await listUsers();
  return (
    <div className="space-y-6">
      <PageHeader title="Kullanıcılar" description="Rol bazlı erişim yönetimi" />
      <UsersAdminPanel users={users} />
    </div>
  );
}
