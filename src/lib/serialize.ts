import type { CashAccount, Contact, Employee, Invoice, LeaveRequest, Product, SalaryPayment } from "@prisma/client";
import type { Decimal } from "@prisma/client/runtime/library";

function toNum(value: Decimal): number {
  return value.toNumber();
}

function toNumOrNull(value: Decimal | null): number | null {
  return value == null ? null : value.toNumber();
}

export type SerializedCashAccount = {
  id: string;
  name: string;
  balance: number;
  isDefault: boolean;
  createdAt: Date;
  updatedAt: Date;
};

export function serializeCashAccount(account: CashAccount): SerializedCashAccount {
  return {
    id: account.id,
    name: account.name,
    balance: toNum(account.balance),
    isDefault: account.isDefault,
    createdAt: account.createdAt,
    updatedAt: account.updatedAt,
  };
}

export type SerializedContact = Omit<Contact, "balance" | "openingBalance"> & {
  balance: number;
  openingBalance: number;
};

export function serializeContact(contact: Contact): SerializedContact {
  return {
    ...contact,
    balance: toNum(contact.balance),
    openingBalance: toNum(contact.openingBalance),
  };
}

export type SerializedProduct = Omit<
  Product,
  "quantity" | "minStock" | "unitPrice" | "costPrice" | "width" | "defaultVatRate"
> & {
  quantity: number;
  minStock: number;
  unitPrice: number;
  costPrice: number;
  width: number | null;
  defaultVatRate: number;
};

export function serializeProduct(product: Product): SerializedProduct {
  return {
    ...product,
    quantity: toNum(product.quantity),
    minStock: toNum(product.minStock),
    unitPrice: toNum(product.unitPrice),
    costPrice: toNum(product.costPrice),
    width: toNumOrNull(product.width),
    defaultVatRate: toNum(product.defaultVatRate),
  };
}

export type SerializedOpenInvoice = {
  id: string;
  number: string;
  total: number;
  paid: number;
  status: Invoice["status"];
  date: Date;
  contact: SerializedContact;
};

export function serializeOpenInvoice(invoice: Invoice & { contact: Contact }): SerializedOpenInvoice {
  return {
    id: invoice.id,
    number: invoice.number,
    total: toNum(invoice.total),
    paid: toNum(invoice.paid),
    status: invoice.status,
    date: invoice.date,
    contact: serializeContact(invoice.contact),
  };
}

export type SerializedEmployee = Omit<Employee, "baseSalary"> & {
  baseSalary: number;
};

export function serializeEmployee(employee: Employee): SerializedEmployee {
  return {
    ...employee,
    baseSalary: toNum(employee.baseSalary),
  };
}

export type SerializedSalaryPayment = Omit<SalaryPayment, "amount"> & {
  amount: number;
};

export function serializeSalaryPayment(payment: SalaryPayment): SerializedSalaryPayment {
  return {
    ...payment,
    amount: toNum(payment.amount),
  };
}

export type SerializedLeaveRequest = Omit<LeaveRequest, "days"> & {
  days: number;
};

export function serializeLeaveRequest(leave: LeaveRequest): SerializedLeaveRequest {
  return {
    ...leave,
    days: toNum(leave.days),
  };
}
