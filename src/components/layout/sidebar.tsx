"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { UserRole } from "@prisma/client";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  FileText,
  HelpCircle,
  Home,
  LogOut,
  Package,
  Upload,
  UserRound,
  Users,
  UserCog,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { logoutAction } from "@/lib/actions/auth";
import { canAccessRoute } from "@/lib/roles";
import { BrandHeader } from "@/components/brand/logo-mark";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { userRoleLabel } from "@/lib/money";

const navItems = [
  { href: "/", label: "Ana Sayfa", icon: Home },
  { href: "/stok", label: "Stok", icon: Package },
  { href: "/cariler", label: "Cariler", icon: Users },
  { href: "/personel", label: "Çalışanlar", icon: UserRound },
  { href: "/kasa", label: "Kasa", icon: Banknote },
  { href: "/raporlar", label: "Raporlar", icon: FileText },
  { href: "/ice-aktar", label: "İçe Aktar", icon: Upload, adminOnly: true },
  { href: "/kullanicilar", label: "Kullanıcılar", icon: UserCog, adminOnly: true },
  { href: "/yardim", label: "Yardım", icon: HelpCircle },
];

export function Sidebar({ userName, role }: { userName?: string | null; role: UserRole }) {
  const pathname = usePathname();

  return (
    <aside className="flex h-full w-64 flex-col border-r border-border-default bg-surface">
      <div className="border-b border-border-default px-5 py-5">
        <BrandHeader subtitle="Muhasebe" />
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {userName ? <p className="text-sm text-muted">{userName}</p> : null}
          <Badge variant="accent">{userRoleLabel(role)}</Badge>
        </div>
      </div>

      <nav className="flex-1 space-y-1 p-4">
        {navItems
          .filter((item) => !item.adminOnly || role === "ADMIN")
          .filter((item) => canAccessRoute(role, item.href))
          .map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex min-h-12 items-center gap-3 rounded-xl border-l-4 px-4 text-[15px] font-medium transition-all active:scale-[0.98]",
                  active
                    ? "border-l-accent bg-accent text-accent-foreground shadow-sm"
                    : "border-l-transparent text-foreground hover:bg-surface-elevated"
                )}
              >
                <Icon className="h-5 w-5" />
                {item.label}
              </Link>
            );
          })}
      </nav>

      <div className="space-y-2 border-t border-border-default p-4">
        <Link
          href="/satis/yeni"
          className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-accent px-4 text-[15px] font-medium text-accent-foreground transition-all hover:opacity-90 active:scale-[0.98]"
        >
          <ArrowUpRight className="h-5 w-5" /> Satış
        </Link>
        <Link
          href="/alis/yeni"
          className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-border-default bg-surface px-4 text-[15px] font-medium text-foreground transition-all hover:bg-surface-elevated active:scale-[0.98]"
        >
          <ArrowDownLeft className="h-5 w-5" /> Alış
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle className="flex-1" />
          <form action={logoutAction} className="flex-1">
            <button
              type="submit"
              className="flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-border-default px-3 text-sm text-muted transition-colors hover:bg-surface-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <LogOut className="h-4 w-4" /> Çıkış
            </button>
          </form>
        </div>
      </div>
    </aside>
  );
}
