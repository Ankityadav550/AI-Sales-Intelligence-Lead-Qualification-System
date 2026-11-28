import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatRelativeTime(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "Unknown";
  const diffMs = Date.now() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatShortDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Parses an estimated project value string such as "₹2,00,000 - ₹4,00,000" or "$15,000 - $25,000"
 * into numeric min/max/midpoint bounds for analytics aggregation.
 */
export function parseProjectValueRange(valueStr: string | null | undefined): {
  min: number;
  max: number;
  midpoint: number;
} {
  if (!valueStr) return { min: 0, max: 0, midpoint: 0 };
  const matches = valueStr.match(/[\d,]+/g);
  if (!matches || matches.length === 0) return { min: 0, max: 0, midpoint: 0 };
  const nums = matches
    .map((m) => Number(m.replace(/,/g, "")))
    .filter((n) => Number.isFinite(n) && n > 0);
  if (nums.length === 0) return { min: 0, max: 0, midpoint: 0 };
  if (nums.length === 1) {
    return { min: nums[0], max: nums[0], midpoint: nums[0] };
  }
  const min = Math.min(nums[0], nums[1]);
  const max = Math.max(nums[0], nums[1]);
  return { min, max, midpoint: Math.round((min + max) / 2) };
}

export function formatINR(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return "₹0";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatCompactINR(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return "₹0";
  if (amount >= 10000000) {
    return `₹${(amount / 10000000).toFixed(2)}Cr`;
  }
  if (amount >= 100000) {
    return `₹${(amount / 100000).toFixed(1)}L`;
  }
  if (amount >= 1000) {
    return `₹${(amount / 1000).toFixed(0)}K`;
  }
  return `₹${amount}`;
}

export function parseBudgetNumber(budget: string | null | undefined): number {
  if (!budget) return 0;
  const trimmed = budget.trim();
  if (/not\s+decided/i.test(trimmed)) return 0;
  if (/below\s*₹?\s*50,?000/i.test(trimmed)) return 49_000;
  if (/[-–]|to/i.test(trimmed)) {
    return parseProjectValueRange(trimmed).midpoint;
  }
  const cleaned = trimmed.replace(/[^\d.]/g, "");
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : 0;
}

export function formatBudgetDisplay(budget: string | null | undefined): string {
  if (!budget) return "Not provided";
  const trimmed = budget.trim();
  if (/^₹?\s*[\d,]+(\.\d+)?$/.test(trimmed)) {
    const num = Number(trimmed.replace(/[^\d.]/g, ""));
    if (Number.isFinite(num) && num > 0) return formatINR(num);
  }
  return trimmed;
}
