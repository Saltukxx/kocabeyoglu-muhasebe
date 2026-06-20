import type { UserRole } from "@prisma/client";

export function canAccessRoute(role: UserRole, path: string): boolean {
  if (role === "ADMIN" || role === "MUHASEBE") return true;
  if (role === "SATIS") {
    return !path.startsWith("/kullanicilar") && !path.startsWith("/stok") && !path.startsWith("/ice-aktar") && !path.startsWith("/personel");
  }
  if (role === "DEPO") {
    return path.startsWith("/stok") || path === "/" || path.startsWith("/yardim");
  }
  return true;
}
