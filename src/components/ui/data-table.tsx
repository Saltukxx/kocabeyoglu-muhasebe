import { cn } from "@/lib/utils";

export function DataTable({
  children,
  minWidth = 720,
  className,
}: {
  children: React.ReactNode;
  minWidth?: number;
  className?: string;
}) {
  return (
    <div className={cn("overflow-x-auto rounded-2xl border border-border-default bg-surface shadow-sm", className)}>
      <table className="w-full text-left" style={{ minWidth }}>
        {children}
      </table>
    </div>
  );
}

export function DataTableHead({ children }: { children: React.ReactNode }) {
  return (
    <thead>
      <tr className="border-b border-border-default bg-surface-elevated/50 text-sm text-muted">
        {children}
      </tr>
    </thead>
  );
}

export function DataTableHeaderCell({
  children,
  className,
  hiddenOnMobile,
}: {
  children?: React.ReactNode;
  className?: string;
  hiddenOnMobile?: boolean;
}) {
  return (
    <th
      scope="col"
      className={cn(
        "px-4 py-3 font-medium",
        hiddenOnMobile && "hidden md:table-cell",
        className
      )}
    >
      {children}
    </th>
  );
}

export function DataTableBody({ children }: { children: React.ReactNode }) {
  return <tbody>{children}</tbody>;
}

export function DataTableRow({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <tr
      className={cn(
        "border-b border-border-default transition-colors even:bg-background/50 hover:bg-surface-elevated/30",
        className
      )}
    >
      {children}
    </tr>
  );
}

export function DataTableCell({
  children,
  className,
  hiddenOnMobile,
}: {
  children?: React.ReactNode;
  className?: string;
  hiddenOnMobile?: boolean;
}) {
  return (
    <td className={cn("px-4 py-4", hiddenOnMobile && "hidden md:table-cell", className)}>
      {children}
    </td>
  );
}
