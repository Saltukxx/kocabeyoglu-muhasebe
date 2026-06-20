import * as React from "react";
import { cn } from "@/lib/utils";

export function Checkbox({
  className,
  label,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label?: string }) {
  const input = (
    <input
      type="checkbox"
      className={cn(
        "h-4 w-4 rounded border-border-default text-accent focus:ring-2 focus:ring-accent focus:ring-offset-0",
        className
      )}
      {...props}
    />
  );

  if (!label) return input;

  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm text-foreground">
      {input}
      <span>{label}</span>
    </label>
  );
}
