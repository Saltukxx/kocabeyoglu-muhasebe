import { cn } from "@/lib/utils";

export function LogoMark({ className, size = 40 }: { className?: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("shrink-0", className)}
      aria-hidden
    >
      <rect width="40" height="40" rx="10" className="fill-accent" />
      <path d="M8 12h24M8 20h24M8 28h24" stroke="white" strokeWidth="2" strokeLinecap="round" opacity="0.9" />
      <path d="M12 8v24M20 8v24M28 8v24" stroke="white" strokeWidth="1" strokeLinecap="round" opacity="0.4" />
    </svg>
  );
}

export function BrandHeader({ subtitle }: { subtitle?: string }) {
  return (
    <div className="flex items-center gap-3">
      <LogoMark size={36} />
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-muted">Kocabeyoğlu Tekstil</p>
        {subtitle ? <p className="text-sm font-medium text-foreground">{subtitle}</p> : null}
      </div>
    </div>
  );
}
