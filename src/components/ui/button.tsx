import * as React from "react";
import { cn } from "@/lib/utils";

export function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "default" | "secondary" | "outline" | "ghost" | "danger" | "success";
  size?: "default" | "sm" | "lg" | "icon";
}) {
  const variants = {
    default: "bg-foreground text-background hover:opacity-90 dark:bg-surface-elevated dark:text-foreground dark:hover:bg-accent dark:hover:text-accent-foreground",
    secondary: "bg-surface-elevated text-foreground hover:opacity-80",
    outline: "border border-border-default bg-surface hover:bg-surface-elevated",
    ghost: "hover:bg-surface-elevated",
    danger: "bg-danger text-white hover:opacity-90",
    success: "bg-accent text-accent-foreground hover:opacity-90",
  };

  const sizes = {
    default: "h-11 px-4 py-2 text-[15px]",
    sm: "h-9 px-3 text-sm",
    lg: "h-14 px-6 text-base",
    icon: "h-11 w-11",
  };

  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  );
}
