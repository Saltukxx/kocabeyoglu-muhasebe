"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { UserRole } from "@prisma/client";
import { ArrowUpRight, Home, Package, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { canAccessRoute } from "@/lib/roles";
import { MobileDrawer } from "@/components/layout/mobile-drawer";

const tabs = [
  { href: "/", label: "Ana", icon: Home },
  { href: "/satis/yeni", label: "Satış", icon: ArrowUpRight, highlight: true },
  { href: "/stok", label: "Stok", icon: Package },
  { href: "/cariler", label: "Cari", icon: Users },
];

export function MobileNav({ role }: { role: UserRole }) {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-30 border-t border-border-default bg-surface px-2 py-2 pb-safe lg:hidden no-print">
      <div className="grid grid-cols-5 gap-1">
        {tabs
          .filter((item) => canAccessRoute(role, item.href))
          .map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href ||
              (item.href !== "/" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-col items-center rounded-xl px-1 py-1.5 text-[11px] font-medium transition-all active:scale-[0.98]",
                  active
                    ? "bg-accent/10 text-accent"
                    : item.highlight
                      ? "text-accent"
                      : "text-muted"
                )}
              >
                <Icon className={cn("h-5 w-5", active && "stroke-[2.5]")} />
                {item.label}
              </Link>
            );
          })}
        <MobileDrawer role={role} />
      </div>
    </nav>
  );
}
