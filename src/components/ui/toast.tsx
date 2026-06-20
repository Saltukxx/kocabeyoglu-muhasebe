"use client";

import { createContext, useCallback, useContext, useState } from "react";
import { cn } from "@/lib/utils";

type Toast = { id: number; message: string; type: "success" | "error" | "info" };

const ToastContext = createContext<{
  toasts: Toast[];
  showToast: (message: string, type?: Toast["type"]) => void;
} | null>(null);

const toastStyles = {
  success: "bg-accent text-accent-foreground",
  error: "bg-danger text-white",
  info: "bg-foreground text-background dark:bg-surface-elevated dark:text-foreground",
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback((message: string, type: Toast["type"] = "info") => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3500);
  }, []);

  return (
    <ToastContext.Provider value={{ toasts, showToast }}>
      {children}
      <div className="fixed bottom-4 right-4 top-auto z-50 flex flex-col gap-2 pb-safe md:bottom-auto md:right-4 md:top-4">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={cn(
              "animate-slide-in-top rounded-xl px-4 py-3 text-sm font-medium shadow-lg",
              toastStyles[t.type]
            )}
            role="status"
          >
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}
