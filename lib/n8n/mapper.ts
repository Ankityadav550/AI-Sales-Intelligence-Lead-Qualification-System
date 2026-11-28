import type {
  LeadCategory,
  NodeExecutionStatus,
  ProcessingStatus,
} from "@/types/lead";
import type { WorkflowStageId } from "@/types/workflow";
import type { NormalizedN8nAnalysis } from "./types";

function stripMarkdownCodeFence(str: string): string {
  const trimmed = str.trim();
  const fenceMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenceMatch ? fenceMatch[1].trim() : trimmed;
}

function tryParseJson(value: unknown): Record<string, unknown> | null {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  if (typeof value === "string") {
    const cleaned = stripMarkdownCodeFence(value);
    if (cleaned.startsWith("{") || cleaned.startsWith("[")) {
      try {
        const parsed = JSON.parse(cleaned);
        if (
          Array.isArray(parsed) &&
          parsed[0] &&
          typeof parsed[0] === "object"
        ) {
          return parsed[0] as Record<string, unknown>;
        }
        if (parsed && typeof parsed === "object") {
          return parsed as Record<string, unknown>;
        }
      } catch {
        return null;
      }
    }
  }
  return null;
}

function collectNestedObjects(
  input: Record<string, unknown>,
  depth = 0
): Record<string, unknown> {
  if (depth > 4) return input;
  let merged: Record<string, unknown> = { ...input };

  for (const key of [
    "json",
    "body",
    "data",
    "result",
    "aiResult",
    "extraction",
    "evaluation",
    "analysis",
    "output",
  ]) {
    const parsed = tryParseJson(input[key]);
    if (parsed) {
      merged = { ...merged, ...collectNestedObjects(parsed, depth + 1) };
    }
  }

  return merged;
}

function toStringArray(val: unknown): string[] {
  if (Array.isArray(val)) {
    return val.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof val === "string") {
    const trimmed = val.trim();
    if (trimmed.startsWith("[")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed.map((i) => String(i).trim()).filter(Boolean);
        }
      } catch {
        // fallback to line/comma split
      }
    }
    return trimmed
      .split(/[\n;]/)
      .map((s) => s.replace(/^[-•*]\s*/, "").trim())
      .filter(Boolean);
  }
  return [];
}

function toNullableString(val: unknown): string | null {
  if (val === null || val === undefined) return null;
  if (typeof val === "boolean") {
    return val
      ? "Yes — Suitable for AI Automation"
      : "No — Low Business Fit";
  }
  if (typeof val === "number") {
    return String(val);
  }
  if (typeof val === "string") {
    const trimmed = val.trim();
    if (!trimmed || trimmed === "undefined" || trimmed === "null") return null;
    return trimmed;
  }
  return null;
}

function normalizeScore(val: unknown): number | null {
  if (val === null || val === undefined || val === "") return null;
  const num = typeof val === "number" ? val : Number(val);
  if (!Number.isFinite(num)) return null;
  return Math.max(0, Math.min(10, Number(num.toFixed(1))));
}

function normalizeConfidence(val: unknown): number | null {
  if (val === null || val === undefined || val === "") return null;
  const num = typeof val === "number" ? val : Number(val);
  if (!Number.isFinite(num)) return null;
  if (num > 1 && num <= 100) return Number((num / 100).toFixed(3));
  return Math.max(0, Math.min(1, Number(num.toFixed(3))));
}

function normalizeDurationMs(val: unknown): number | undefined {
  if (val === null || val === undefined || val === "") return undefined;
  const num = typeof val === "number" ? val : Number(val);
  if (!Number.isFinite(num) || num < 0) return undefined;
  return Math.round(num);
}

/**
 * Strictly maps the category returned by n8n (`category`, `lead_category`, `leadCategory`, `lead_type`).
 * Does NOT invent or independently recalculate a category if n8n omitted it.
 */
function normalizeCategory(rawType: unknown): LeadCategory | null {
  if (typeof rawType !== "string") return null;
  const upper = rawType.trim().toUpperCase();
  if (
    upper === "HOT" ||
    upper === "WARM" ||
    upper === "COLD" ||
    upper === "INVALID"
  ) {
    return upper;
  }
  return null;
}

function normalizeStage(rawStage: unknown): WorkflowStageId {
  const validStages: WorkflowStageId[] = [
    "lead_submitted",
    "validation",
    "invalid_storage",
    "invalid_email",
    "company_research",
    "website_analysis",
    "information_extraction",
    "ai_lead_evaluation",
    "lead_scoring",
    "lead_routing",
    "storage",
    "email_communication",
    "notification",
    "completed",
  ];
  if (
    typeof rawStage === "string" &&
    validStages.includes(rawStage as WorkflowStageId)
  ) {
    return rawStage as WorkflowStageId;
  }
  return "completed";
}

/**
 * Maps real n8n workflow output (supporting both camelCase and snake_case fields,
 * nested wrappers, and stringified AI JSON) into the application's Lead Analysis model.
 */
export function normalizeN8nResponse(rawInput: unknown): NormalizedN8nAnalysis {
  const topLevel = Array.isArray(rawInput) ? rawInput[0] : rawInput;
  const rawObj = tryParseJson(topLevel);

  if (!rawObj) {
    throw new Error("Malformed n8n response: expected a JSON object.");
  }

  const merged = collectNestedObjects(rawObj);

  const score = normalizeScore(
    merged.score ?? merged.lead_score ?? merged.leadScore
  );
  const category = normalizeCategory(
    merged.category ??
      merged.lead_category ??
      merged.leadCategory ??
      merged.lead_type ??
      merged.leadType
  );

  const rawError =
    toNullableString(merged.error_message) ??
    toNullableString(merged.errorMessage) ??
    toNullableString(merged.error) ??
    toNullableString(merged.errors);
  const errorMsg = rawError ?? undefined;

  const rawMessage =
    typeof merged.message === "string" ? merged.message.toLowerCase() : "";
  const rawStatus = String(
    merged.processingStatus ??
      merged.processing_status ??
      merged.workflow_status ??
      merged.workflowStatus ??
      merged.status ??
      ""
  )
    .trim()
    .toLowerCase();

  const companySummary =
    toNullableString(merged.companySummary) ??
    toNullableString(merged.company_summary);
  const recommendedSolution =
    toNullableString(merged.recommendedSolution) ??
    toNullableString(merged.recommended_solution);
  const reasonForScore =
    toNullableString(merged.reasonForScore) ??
    toNullableString(merged.reason_for_score);

  const hasAnyAnalysis =
    score !== null ||
    category !== null ||
    Boolean(companySummary) ||
    Boolean(recommendedSolution) ||
    Boolean(reasonForScore);

  const isAsyncAccepted =
    !errorMsg &&
    !hasAnyAnalysis &&
    (rawStatus === "processing" ||
      rawStatus === "running" ||
      rawStatus === "accepted" ||
      rawStatus === "queued" ||
      rawStatus === "waiting" ||
      rawStatus === "pending" ||
      merged.success === true ||
      rawMessage.includes("accepted") ||
      rawMessage.includes("received") ||
      rawMessage.includes("workflow was started") ||
      rawMessage.includes("started"));

  let processingStatus: ProcessingStatus = "Completed";
  let workflowStatus: NodeExecutionStatus = "Completed";

  if (errorMsg || rawStatus === "failed" || rawStatus === "error") {
    processingStatus = "Failed";
    workflowStatus = "Failed";
  } else if (isAsyncAccepted) {
    processingStatus = "Processing";
    workflowStatus = "Running";
  } else if (!hasAnyAnalysis) {
    throw new Error(
      "Invalid n8n response: workflow returned neither processing acknowledgement nor AI analysis fields."
    );
  }

  const rawDelivery = toNullableString(
    merged.email_delivery_status ?? merged.emailDeliveryStatus
  );
  const emailSent = Boolean(merged.email_sent ?? merged.emailSent);
  const emailDeliveryStatus: NormalizedN8nAnalysis["emailDeliveryStatus"] =
    rawDelivery === "Delivered"
      ? "Delivered"
      : rawDelivery === "Failed"
      ? "Failed"
      : emailSent
      ? "Triggered in n8n"
      : "Delivery Unconfirmed";

  return {
    isAsyncAccepted,
    n8nExecutionId:
      toNullableString(merged.n8n_execution_id) ??
      toNullableString(merged.n8nExecutionId) ??
      toNullableString(merged.executionId) ??
      toNullableString(merged.execution_id) ??
      undefined,
    processingStatus,
    workflowStatus,
    currentStage: isAsyncAccepted
      ? normalizeStage(
          merged.currentStage ?? merged.current_stage ?? "company_research"
        )
      : normalizeStage(
          merged.currentStage ?? merged.current_stage ?? "completed"
        ),
    errorMessage: errorMsg,
    durationMs: normalizeDurationMs(
      merged.execution_duration ??
        merged.executionDuration ??
        merged.duration_ms ??
        merged.duration
    ),

    score,
    category,
    company_summary: companySummary,
    industry: toNullableString(merged.industry),
    products_services: toStringArray(
      merged.productsServices ?? merged.products_services
    ),
    target_customers:
      toNullableString(merged.targetCustomers) ??
      toNullableString(merged.target_customers),
    company_size:
      toNullableString(merged.companySize) ??
      toNullableString(merged.company_size),
    ai_automation_opportunities: toStringArray(
      merged.automationOpportunities ??
        merged.aiAutomationOpportunities ??
        merged.ai_automation_opportunities ??
        merged.automation_opportunities
    ),
    business_fit:
      toNullableString(merged.businessFit) ??
      toNullableString(merged.business_fit),
    budget_assessment:
      toNullableString(merged.budgetAssessment) ??
      toNullableString(merged.budget_assessment),
    requirement_analysis:
      toNullableString(merged.requirementAnalysis) ??
      toNullableString(merged.requirement_analysis),
    website_analysis:
      toNullableString(merged.websiteAnalysis) ??
      toNullableString(merged.website_analysis),
    recommended_solution: recommendedSolution,
    estimated_project_value:
      toNullableString(merged.estimatedProjectValue) ??
      toNullableString(merged.estimated_project_value),
    confidence: normalizeConfidence(
      merged.confidenceScore ?? merged.confidence_score ?? merged.confidence
    ),
    recommendation: toNullableString(merged.recommendation),
    reason_for_score: reasonForScore,

    emailSent,
    emailSubject:
      toNullableString(merged.email_subject ?? merged.emailSubject) ??
      undefined,
    emailBody:
      toNullableString(merged.email_body ?? merged.emailBody) ?? undefined,
    emailDeliveryStatus,
    telegramNotified: Boolean(
      merged.telegram_notified ?? merged.telegramNotified
    ),
    rawResponse: rawObj,
  };
}
