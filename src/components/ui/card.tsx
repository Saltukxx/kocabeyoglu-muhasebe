import { cn } from "@/lib/utils";

export function Card({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("rounded-2xl border border-border-default bg-surface p-5 shadow-sm transition-shadow hover:shadow-md", className)}>
      {children}
    </div>
  );
}

export function StatCard({
  title,
  value,
  subtitle,
  tone = "default",
  className,
}: {
  title: string;
  value: string;
  subtitle?: string;
  tone?: "default" | "success" | "danger" | "info" | "warning";
  className?: string;
}) {
  const tones = {
    default: "border-border-default",
    success: "border-emerald-200 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/30",
    danger: "border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950/30",
    info: "border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-950/30",
    warning: "border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30",
  };

  const valueColors = {
    default: "text-foreground",
    success: "text-emerald-800 dark:text-emerald-300",
    danger: "text-red-800 dark:text-red-300",
    info: "text-blue-800 dark:text-blue-300",
    warning: "text-amber-800 dark:text-amber-300",
  };

  return (
    <Card className={cn("min-h-[120px] animate-fade-in-up", tones[tone], className)}>
      <p className="text-sm font-medium text-muted">{title}</p>
      <p className={cn("mt-2 text-3xl font-semibold tracking-tight", valueColors[tone])}>{value}</p>
      {subtitle ? <p className="mt-1 text-sm text-muted">{subtitle}</p> : null}
    </Card>
  );
}
