import { z } from "zod";
import type { LeadStatus } from "@/types/lead";

const PRIVATE_HOSTNAME_PATTERNS = [
  /^localhost$/i,
  /^127\.\d+\.\d+\.\d+$/,
  /^10\.\d+\.\d+\.\d+$/,
  /^192\.168\.\d+\.\d+$/,
  /^172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+$/,
  /^169\.254\.\d+\.\d+$/,
  /^0\.0\.0\.0$/,
  /^\[?::1\]?$/,
  /\.local$/i,
  /\.internal$/i,
];

export function isSafeExternalUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return false;
    }
    const hostname = parsed.hostname.toLowerCase();
    if (!hostname || !hostname.includes(".")) {
      return false;
    }
    if (PRIVATE_HOSTNAME_PATTERNS.some((pattern) => pattern.test(hostname))) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function sanitizeText(value: string): string {
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/[<>]/g, "")
    .trim();
}

export const INDUSTRY_OPTIONS = [
  "SaaS",
  "E-commerce",
  "Fintech",
  "Healthcare",
  "Education",
  "Real Estate",
  "Manufacturing",
  "Professional Services",
  "Other",
] as const;

export const BUDGET_RANGE_OPTIONS = [
  "Below ₹50,000",
  "₹50,000 – ₹1,00,000",
  "₹1,00,000 – ₹3,00,000",
  "₹3,00,000 – ₹5,00,000",
  "₹5,00,000 – ₹10,00,000",
  "₹10,00,000+",
  "Not decided yet",
] as const;

export const TIMELINE_OPTIONS = [
  "Immediately",
  "Within 30 days",
  "Within 1–3 months",
  "Within 3–6 months",
  "Exploring options",
] as const;

export const leadSubmissionSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(120, "Full name cannot exceed 120 characters.")
    .transform(sanitizeText),
  companyName: z
    .string()
    .trim()
    .min(2, "Company name must be at least 2 characters.")
    .max(160, "Company name cannot exceed 160 characters.")
    .transform(sanitizeText),
  website: z
    .string()
    .trim()
    .url("Please enter a valid URL starting with https:// or http://.")
    .refine(isSafeExternalUrl, {
      message:
        "Website must be a valid public domain URL (private or local addresses are not permitted).",
    }),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address.")
    .max(180, "Email cannot exceed 180 characters."),
  phone: z
    .string()
    .trim()
    .max(30, "Contact number cannot exceed 30 characters.")
    .transform(sanitizeText)
    .optional(),
  industry: z
    .string()
    .trim()
    .max(80, "Industry cannot exceed 80 characters.")
    .transform(sanitizeText)
    .optional(),
  budget: z
    .string()
    .trim()
    .min(1, "Budget is required.")
    .max(60, "Budget cannot exceed 60 characters.")
    .transform(sanitizeText),
  timeline: z
    .string()
    .trim()
    .max(80, "Timeline cannot exceed 80 characters.")
    .transform(sanitizeText)
    .optional(),
  requirement: z
    .string()
    .trim()
    .min(10, "Please describe the automation requirement (at least 10 characters).")
    .max(2500, "Requirement cannot exceed 2500 characters.")
    .transform(sanitizeText),
  additionalInformation: z
    .string()
    .trim()
    .max(2000, "Additional information cannot exceed 2000 characters.")
    .transform(sanitizeText)
    .optional(),
  website_hp: z.string().max(0, "Spam detected.").optional(),
});

export type LeadSubmissionFormValues = z.infer<typeof leadSubmissionSchema>;

export const LEAD_STATUSES: readonly LeadStatus[] = [
  "New",
  "Contacted",
  "Meeting Scheduled",
  "Proposal Sent",
  "Converted",
  "Lost",
] as const;

export const leadPatchSchema = z.object({
  lead_status: z
    .enum([
      "New",
      "Contacted",
      "Meeting Scheduled",
      "Proposal Sent",
      "Converted",
      "Lost",
    ])
    .optional(),
  additional_information: z
    .string()
    .trim()
    .max(2000)
    .transform(sanitizeText)
    .optional(),
  phone: z.string().trim().max(30).transform(sanitizeText).optional(),
});
