import type { ContactType, TransactionType } from "@prisma/client";

export function manualEntryType(kind: "BORC" | "ALACAK"): TransactionType {
  return kind === "BORC" ? "MANUEL_BORC" : "MANUEL_ALACAK";
}

export function transactionBalanceDelta(
  type: TransactionType,
  amount: number,
  contactType: ContactType
): number {
  const isSupplier = contactType === "TEDARIKCI";

  switch (type) {
    case "SATIS":
    case "ACILIS":
      return amount;
    case "ALIS":
      return -amount;
    case "TAHSILAT":
      return -amount;
    case "ODEME":
      return amount;
    case "MANUEL_BORC":
      return isSupplier ? -amount : amount;
    case "MANUEL_ALACAK":
      return isSupplier ? amount : -amount;
    default: {
      const _exhaustive: never = type;
      return _exhaustive;
    }
  }
}
