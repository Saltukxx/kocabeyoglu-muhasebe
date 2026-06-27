"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { UserRole } from "@prisma/client";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  FileText,
  HandCoins,
  HelpCircle,
  LogOut,
  Menu,
  Upload,
  UserCog,
  UserRound,
  Wallet,
  X,
} from "lucide-react";
import { logoutAction } from "@/lib/actions/auth";
import { canAccessRoute } from "@/lib/roles";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { cn } from "@/lib/utils";

const drawerItems = [
  { href: "/alis/yeni", label: "Alış", icon: ArrowDownLeft },
  { href: "/tahsilat/yeni", label: "Tahsilat", icon: HandCoins },
  { href: "/odeme/yeni", label: "Ödeme", icon: Wallet },
  { href: "/kasa", label: "Kasa", icon: Banknote },
  { href: "/personel", label: "Çalışanlar", icon: UserRound },
  { href: "/raporlar", label: "Raporlar", icon: FileText },
  { href: "/yardim", label: "Yardım", icon: HelpCircle },
  { href: "/ice-aktar", label: "İçe Aktar", icon: Upload, adminOnly: true },
  { href: "/kullanicilar", label: "Kullanıcılar", icon: UserCog, adminOnly: true },
];

export function MobileDrawer({ role }: { role: UserRole }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  const filtered = drawerItems.filter(
    (item) => (!item.adminOnly || role === "ADMIN") && canAccessRoute(role, item.href)
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex flex-col items-center rounded-xl px-2 py-1.5 text-[11px] font-medium text-muted"
        aria-expanded={open}
        aria-label="Daha fazla menü"
      >
        <Menu className="h-5 w-5" />
        Daha
      </button>

      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setOpen(false)}
            aria-label="Menüyü kapat"
          />
          <div className="absolute bottom-0 left-0 right-0 max-h-[80vh] animate-slide-in-bottom overflow-auto rounded-t-2xl border-t border-border-default bg-surface pb-safe">
            <div className="flex items-center justify-between border-b border-border-default px-4 py-4">
              <p className="font-semibold text-foreground">Menü</p>
              <div className="flex items-center gap-2">
                <ThemeToggle />
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="flex h-10 w-10 items-center justify-center rounded-xl hover:bg-surface-elevated"
                  aria-label="Kapat"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            <nav className="grid gap-1 p-3">
              {filtered.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href || pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex min-h-12 items-center gap-3 rounded-xl px-4 text-[15px] font-medium transition-colors",
                      active ? "bg-accent text-accent-foreground" : "text-foreground hover:bg-surface-elevated"
                    )}
                  >
                    <Icon className="h-5 w-5" />
                    {item.label}
                  </Link>
                );
              })}
              <form action={logoutAction} className="mt-2 border-t border-border-default pt-2">
                <button
                  type="submit"
                  className="flex min-h-12 w-full items-center gap-3 rounded-xl px-4 text-[15px] font-medium text-danger hover:bg-surface-elevated"
                >
                  <LogOut className="h-5 w-5" />
                  Çıkış
                </button>
              </form>
            </nav>
          </div>
        </div>
      ) : null}
    </>
  );
}
