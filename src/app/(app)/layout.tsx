import { requireSession } from "@/lib/actions/auth";
import { Sidebar } from "@/components/layout/sidebar";
import { MobileNav } from "@/components/layout/mobile-nav";
import { KeyboardShortcuts } from "@/components/layout/keyboard-shortcuts";
import { ToastProvider } from "@/components/ui/toast";
import { BrandHeader } from "@/components/brand/logo-mark";
import { ThemeToggle } from "@/components/theme/theme-toggle";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession();

  return (
    <ToastProvider>
      <div className="flex min-h-screen bg-background">
        <KeyboardShortcuts />
        <div className="no-print hidden lg:block">
          <Sidebar userName={session.name ?? session.email} role={session.role} />
        </div>
        <main className="flex-1 overflow-auto pb-20 lg:pb-0">
          <div className="no-print flex items-center justify-between border-b border-border-default bg-surface px-4 py-3 pt-safe lg:hidden">
            <BrandHeader subtitle={session.name ?? session.email} />
            <ThemeToggle />
          </div>
          <div className="mx-auto max-w-7xl p-4 md:p-8">{children}</div>
        </main>
        <MobileNav role={session.role} />
      </div>
    </ToastProvider>
  );
}
