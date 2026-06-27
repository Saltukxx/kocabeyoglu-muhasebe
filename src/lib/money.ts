export function formatMoney(value: { toNumber?: () => number } | number | string | null | undefined): string {
  const num =
    value && typeof value === "object" && "toNumber" in value && typeof value.toNumber === "function"
      ? value.toNumber()
      : Number(value ?? 0);
  return new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency: "TRY",
    minimumFractionDigits: 2,
  }).format(num);
}

export function formatDate(value: Date | string | null | undefined): string {
  if (!value) return "-";
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

export function formatDateTime(value: Date | string | null | undefined): string {
  if (!value) return "-";
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function parseNumber(value: string | number): number {
  if (typeof value === "number") return value;
  const normalized = value.replace(",", ".").trim();
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function contactTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    MUSTERI: "Müşteri",
    TEDARIKCI: "Tedarikçi",
    HER_IKISI: "Her İkisi",
  };
  return labels[type] ?? type;
}

export function invoiceTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    SATIS: "Satış",
    ALIS: "Alış",
    SATIS_IADE: "Satış İadesi",
    ALIS_IADE: "Alış İadesi",
  };
  return labels[type] ?? type;
}

export function invoiceStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    ACIK: "Açık",
    KAPALI: "Kapalı",
    KISMI: "Kısmi Ödendi",
  };
  return labels[status] ?? status;
}

export function transactionTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    SATIS: "Satış",
    ALIS: "Alış",
    TAHSILAT: "Tahsilat",
    ODEME: "Ödeme",
    ACILIS: "Açılış",
    MANUEL_BORC: "Manuel Borç",
    MANUEL_ALACAK: "Manuel Alacak",
  };
  return labels[type] ?? type;
}

export function expenseCategoryLabel(cat: string): string {
  const labels: Record<string, string> = {
    KIRA: "Kira",
    NAKLIYE: "Nakliye",
    ELEKTRIK: "Elektrik",
    SU: "Su",
    DOGALGAZ: "Doğal Gaz",
    INTERNET: "Internet",
    TELEFON: "Telefon",
    MAAS: "Maaş",
    DIGER: "Diğer",
  };
  return labels[cat] ?? cat;
}

export function userRoleLabel(role: string): string {
  const labels: Record<string, string> = {
    ADMIN: "Yönetici",
    SATIS: "Satış",
    DEPO: "Depo",
    MUHASEBE: "Muhasebe",
  };
  return labels[role] ?? role;
}

export function cashMovementTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    TAHSILAT: "Tahsilat",
    ODEME: "Ödeme",
    MASRAF: "Masraf",
    TRANSFER: "Transfer",
  };
  return labels[type] ?? type;
}

export function unitOptions(): string[] {
  return ["metre", "kg", "adet", "top"];
}

export function employeeStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    AKTIF: "Aktif",
    AYRILDI: "Ayrıldı",
  };
  return labels[status] ?? status;
}

export function leaveTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    YILLIK: "Yıllık İzin",
    MAZERET: "Mazeret",
    UCRETSIZ: "Ücretsiz İzin",
    HASTALIK: "Hastalık",
  };
  return labels[type] ?? type;
}

export function leaveStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    BEKLEMEDE: "Beklemede",
    ONAYLANDI: "Onaylandı",
    REDDEDILDI: "Reddedildi",
  };
  return labels[status] ?? status;
}

export function salaryStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    PLANLANDI: "Planlandı",
    ODENDI: "Ödendi",
  };
  return labels[status] ?? status;
}

export function monthLabel(month: number): string {
  const labels = [
    "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
    "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık",
  ];
  return labels[month - 1] ?? String(month);
}
