import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return (
    <div className={cn("animate-pulse rounded-xl bg-surface-elevated", className)} aria-hidden />
  );
}

export function SkeletonCard() {
  return (
    <div className="rounded-2xl border border-border-default bg-surface p-5">
      <Skeleton className="mb-3 h-4 w-24" />
      <Skeleton className="h-8 w-32" />
    </div>
  );
}
