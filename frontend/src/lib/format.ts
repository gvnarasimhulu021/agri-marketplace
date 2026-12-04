import type { OrderStatus } from "../types/api";

export function cn(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(" ");
}

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

export function formatCurrency(value: number | string | null | undefined): string {
  const amount = typeof value === "string" ? Number(value) : value;
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return "—";
  }
  return currency.format(amount);
}

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  return new Intl.NumberFormat("en-IN").format(value);
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(date);
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function formatRelative(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  const diff = date.getTime() - Date.now();
  const minutes = Math.round(diff / 60000);
  const formatter = new Intl.RelativeTimeFormat("en-IN", { numeric: "auto" });
  if (Math.abs(minutes) < 60) return formatter.format(minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return formatter.format(hours, "hour");
  const days = Math.round(hours / 24);
  if (Math.abs(days) < 30) return formatter.format(days, "day");
  return formatDate(value);
}

export function initials(name: string | null | undefined): string {
  if (!name) return "?";
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function capitalise(value: string): string {
  return value.charAt(0) + value.slice(1).toLowerCase();
}

const TERMINAL: OrderStatus[] = ["DELIVERED", "CANCELLED", "REJECTED"];

export function isTerminalStatus(status: OrderStatus): boolean {
  return TERMINAL.includes(status);
}

export interface SellerAction {
  status: OrderStatus;
  label: string;
  tone: "primary" | "danger" | "neutral";
  requiresNote: boolean;
}

export function sellerActions(status: OrderStatus): SellerAction[] {
  switch (status) {
    case "PENDING":
      return [
        { status: "CONFIRMED", label: "Confirm order", tone: "primary", requiresNote: false },
        { status: "REJECTED", label: "Reject", tone: "danger", requiresNote: true },
        { status: "CANCELLED", label: "Cancel", tone: "neutral", requiresNote: true },
      ];
    case "CONFIRMED":
      return [
        { status: "OUT_FOR_DELIVERY", label: "Send out for delivery", tone: "primary", requiresNote: false },
        { status: "REJECTED", label: "Reject", tone: "danger", requiresNote: true },
        { status: "CANCELLED", label: "Cancel", tone: "neutral", requiresNote: true },
      ];
    case "OUT_FOR_DELIVERY":
      return [
        { status: "DELIVERED", label: "Mark delivered", tone: "primary", requiresNote: false },
        { status: "CANCELLED", label: "Cancel", tone: "neutral", requiresNote: true },
      ];
    default:
      return [];
  }
}
