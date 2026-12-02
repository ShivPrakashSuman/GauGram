import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { AxiosError } from "axios";
import type { ApiResponse } from "@/types";

export function getApiErrorMessage(err: unknown, fallback = "Request failed") {
  const ax = err as AxiosError<ApiResponse<null>>;
  return ax.response?.data?.message || (err instanceof Error ? err.message : fallback);
}

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Reads a stored setting as a boolean.
 *
 * Toggles saved from the Settings screen are real booleans, but the same key set
 * by hand or by an older import can be the string "true" — both have to read the
 * same. An unset key falls back instead of counting as off, so a toggle whose
 * feature ships on stays on until someone actually turns it off.
 */
export function toBool(value: unknown, fallback: boolean) {
  if (value === undefined || value === null || value === "") return fallback;
  if (typeof value === "boolean") return value;
  return ["true", "1", "yes", "on"].includes(String(value).toLowerCase());
}

export function formatPrice(amount: number, currency = "INR") {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * A date in the `YYYY-MM-DD` shape `<input type="date">` wants, read in local
 * time.
 *
 * `toISOString().slice(0, 10)` looks like the same thing and is not: it converts
 * to UTC first, so in IST the 1st of a month comes back as the last day of the
 * previous one, and "today" reads as yesterday until half past five in the
 * morning. Every date default here goes through this instead.
 */
export function toDateInput(date: Date = new Date()) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function formatDate(date: string | Date) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(date));
}

/** Hide internal synthetic phone-login addresses (`@phone.gaugram.local`) in client UIs. */
export function displayEmail(email?: string | null) {
  const trimmed = (email ?? "").trim();
  if (!trimmed || trimmed.toLowerCase().endsWith("@phone.gaugram.local")) return "";
  return trimmed;
}
