"use client";

import { useState } from "react";
import type { UserRole } from "@prisma/client";
import { createUserAction, toggleUserActive } from "@/lib/actions/crud";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { userRoleLabel } from "@/lib/money";
import { useToast } from "@/components/ui/toast";
import { useRouter } from "next/navigation";

type UserRow = { id: string; email: string; name: string | null; role: UserRole; isActive: boolean };

export function UsersAdminPanel({ users }: { users: UserRow[] }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);

  async function handleCreate(formData: FormData) {
    setLoading(true);
    const result = await createUserAction(formData);
    setLoading(false);
    if (result?.error) showToast(result.error, "error");
    else {
      showToast("Kullanıcı oluşturuldu", "success");
      router.refresh();
    }
  }

  async function handleToggle(id: string) {
    const result = await toggleUserActive(id);
    if (result?.error) showToast(result.error, "error");
    else router.refresh();
  }

  return (
    <div className="space-y-6">
      <Card>
        <h2 className="mb-4 text-lg font-semibold">Yeni Kullanıcı</h2>
        <form action={handleCreate} className="grid gap-4 md:grid-cols-4">
          <div><Label>E-posta</Label><Input name="email" type="email" required /></div>
          <div><Label>Şifre</Label><Input name="password" type="password" required minLength={6} /></div>
          <div><Label>Ad</Label><Input name="name" /></div>
          <div>
            <Label>Rol</Label>
            <Select name="role" defaultValue="SATIS">
              <option value="ADMIN">Yönetici</option>
              <option value="SATIS">Satış</option>
              <option value="DEPO">Depo</option>
              <option value="MUHASEBE">Muhasebe</option>
            </Select>
          </div>
          <div className="md:col-span-4"><Button type="submit" disabled={loading}>Ekle</Button></div>
        </form>
      </Card>

      <div className="overflow-x-auto rounded-2xl border bg-white">
        <table className="w-full text-left">
          <thead><tr className="border-b text-sm text-slate-500"><th className="px-4 py-3">E-posta</th><th>Ad</th><th>Rol</th><th>Durum</th><th /></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b">
                <td className="px-4 py-4">{u.email}</td>
                <td className="px-4 py-4">{u.name ?? "—"}</td>
                <td className="px-4 py-4"><Badge variant="accent">{userRoleLabel(u.role)}</Badge></td>
                <td className="px-4 py-4"><Badge variant={u.isActive ? "success" : "default"}>{u.isActive ? "Aktif" : "Pasif"}</Badge></td>
                <td className="px-4 py-4">
                  <Button type="button" variant="outline" size="sm" onClick={() => handleToggle(u.id)}>
                    {u.isActive ? "Pasifleştir" : "Aktifleştir"}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
