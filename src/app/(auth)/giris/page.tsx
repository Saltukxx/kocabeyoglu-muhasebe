import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { LoginForm } from "@/components/forms/login-form";
import { LogoMark } from "@/components/brand/logo-mark";
import { ThemeToggle } from "@/components/theme/theme-toggle";

export default async function LoginPage() {
  const session = await getSession();
  if (session) redirect("/");

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-gradient-to-br from-background via-background to-emerald-50/30 px-4 dark:to-emerald-950/20">
      <div className="absolute right-4 top-4 pt-safe">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-md animate-fade-in-up rounded-3xl border border-border-default bg-surface p-8 shadow-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <LogoMark size={48} className="mb-4" />
          <p className="text-sm font-semibold uppercase tracking-wider text-muted">Kocabeyoğlu Tekstil</p>
          <h1 className="mt-2 text-2xl font-semibold text-foreground">Muhasebe Girişi</h1>
          <p className="mt-2 text-sm text-muted">Günlük işlemlerinize devam edin</p>
        </div>
        <LoginForm />
      </div>
    </div>
  );
}
