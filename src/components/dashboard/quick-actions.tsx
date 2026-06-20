"use client";

import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, HandCoins, Wallet } from "lucide-react";
import { cn } from "@/lib/utils";

const actions = [
  { href: "/satis/yeni", label: "Satış", icon: ArrowUpRight, variant: "success" as const },
  { href: "/alis/yeni", label: "Alış", icon: ArrowDownLeft, variant: "default" as const },
  { href: "/tahsilat/yeni", label: "Tahsilat", icon: HandCoins, variant: "info" as const },
  { href: "/odeme/yeni", label: "Ödeme", icon: Wallet, variant: "warning" as const },
];

const styles = {
  success: "bg-accent text-accent-foreground hover:opacity-90",
  default: "bg-foreground text-background hover:opacity-90 dark:bg-surface-elevated dark:text-foreground",
  info: "bg-info text-white hover:opacity-90",
  warning: "bg-warning text-white hover:opacity-90",
};

export function QuickActions() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {actions.map((action, i) => {
        const Icon = action.icon;
        return (
          <Link
            key={action.href}
            href={action.href}
            className={cn(
              "flex min-h-16 items-center justify-center gap-3 rounded-2xl px-5 text-base font-semibold transition-all active:scale-[0.98] animate-fade-in-up",
              styles[action.variant],
              `stagger-${i + 1}`
            )}
          >
            <Icon className="h-5 w-5" />
            {action.label}
          </Link>
        );
      })}
    </div>
  );
}
