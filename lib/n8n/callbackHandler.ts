import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { dbRepository } from "@/lib/database/repository";
import { getEnvConnectionConfig } from "@/lib/n8n/client";
import { normalizeN8nResponse } from "@/lib/n8n/mapper";
import {
  n8nCompletedCallbackSchema,
  n8nFailedCallbackSchema,
} from "@/lib/validation/callback";
import type { EmailLog } from "@/types/lead";
import type { WorkflowLog } from "@/types/workflow";

const DB_CALLBACK_TIMEOUT_MS = 8000;
const inFlightCallbacks = new Map<string, Promise<void>>();

/**
 * Escapes raw unescaped control characters inside JSON string literals so
 * n8n HTTP Request string-interpolated LLM fields do not break strict JSON parsing.
 */
function sanitizeJsonControlChars(rawText: string): string {
  let out = "";
  let inString = false;
  let escaped = false;
  for (let i = 0; i < rawText.length; i += 1) {
    const ch = rawText[i];
    if (escaped) {
      out += ch;
      escaped = false;
      continue;
    }
    if (ch === "\\") {
      out += ch;
      escaped = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      out += ch;
      continue;
    }
    if (inString) {
      if (ch === "\n") {
        out += "\\n";
        continue;
      }
      if (ch === "\r") {
        out += "\\r";
        continue;
      }
      if (ch === "\t") {
        out += "\\t";
        continue;
      }
    }
    out += ch;
  }
  return out;
}

async function parseWebhookJsonBody(request: NextRequest): Promise<unknown> {
  const rawText = await request.text();
  if (!rawText || !rawText.trim()) return null;
  try {
    return JSON.parse(rawText);
  } catch {
    try {
      return JSON.parse(sanitizeJsonControlChars(rawText));
    } catch {
      return null;
    }
  }
}

async function withTimeoutAndRetry<T>(
  operation: () => Promise<T>,
  label: string,
  timeoutMs = DB_CALLBACK_TIMEOUT_MS,
  maxAttempts = 2
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await Promise.race([
        operation(),
        new Promise<never>((_, reject) =>
          setTimeout(
            () => reject(new Error(`${label} timed out after ${timeoutMs}ms`)),
            timeoutMs
          )
        ),
      ]);
    } catch (error) {
      lastError = error;
      if (attempt < maxAttempts) {
        console.warn(`[callback] ${label} attempt ${attempt} failed, retrying:`, error);
        await new Promise((r) => setTimeout(r, 100 * attempt));
      }
    }
  }
  throw lastError;
}

export function verifyCallbackSecret(request: NextRequest): boolean {
  const expected = getEnvConnectionConfig().callbackSecret;
  if (!expected) return true;

  const authHeader = request.headers.get("authorization");
  const bearerToken =
    authHeader && authHeader.toLowerCase().startsWith("bearer ")
      ? authHeader.slice(7).trim()
      : null;

  const provided =
    request.headers.get("x-callback-secret") ||
    request.headers.get("x-webhook-secret") ||
    bearerToken;

  if (!provided) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function extractIdentifiers(raw: Record<string, unknown>) {
  const executionId =
    (typeof raw.executionId === "string" && raw.executionId.trim()) ||
    (typeof raw.execution_id === "string" && raw.execution_id.trim()) ||
    (typeof raw.n8n_execution_id === "string" && raw.n8n_execution_id.trim()) ||
    (typeof raw.n8nExecutionId === "string" && raw.n8nExecutionId.trim()) ||
    undefined;

  const leadId =
    (typeof raw.leadId === "string" && raw.leadId.trim()) ||
    (typeof raw.lead_id === "string" && raw.lead_id.trim()) ||
    undefined;

  const email =
    (typeof raw.email === "string" && raw.email.trim().toLowerCase()) ||
    undefined;

  return { leadId, executionId, email };
}

async function resolveTargetLeadId(
  leadIdFromBody: string | undefined,
  executionId: string | undefined,
  email: string | undefined
): Promise<{ leadId: string | undefined; targetExecution: Awaited<ReturnType<typeof dbRepository.getExecutionById>> }> {
  const targetExecution = executionId
    ? await dbRepository.getExecutionById(executionId)
    : null;
  if (leadIdFromBody) {
    return { leadId: leadIdFromBody, targetExecution };
  }
  if (targetExecution?.lead_id) {
    return { leadId: targetExecution.lead_id, targetExecution };
  }
  if (email) {
    const leads = await dbRepository.listLeads();
    const match =
      leads.find(
        (l) =>
          l.email.toLowerCase() === email &&
          (l.processing_status === "Processing" ||
            l.processing_status === "Submitted")
      ) ?? leads.find((l) => l.email.toLowerCase() === email);
    if (match) {
      return { leadId: match.id, targetExecution };
    }
  }
  return { leadId: undefined, targetExecution };
}

export async function handleCompletedCallback(
  request: NextRequest,
  sourceRoute: string
): Promise<NextResponse> {
  const startedMs = Date.now();
  const expectedSecret = getEnvConnectionConfig().callbackSecret;
  const authOk = verifyCallbackSecret(request);
  console.info(
    `[${sourceRoute}] Callback received: method=${request.method} host=${request.headers.get("host") ?? "unknown"} secretConfigured=${Boolean(expectedSecret)} auth=${authOk ? "PASSED" : "FAILED"}`
  );

  if (!authOk) {
    console.warn(`[${sourceRoute}] Authentication failed: invalid or missing x-callback-secret`);
    return NextResponse.json(
      { success: false, error: "Invalid or missing x-callback-secret header." },
      { status: 401 }
    );
  }

  const body = await parseWebhookJsonBody(request);
  if (!body || typeof body !== "object") {
    console.warn(`[${sourceRoute}] Invalid JSON callback body`);
    return NextResponse.json(
      { success: false, error: "Invalid JSON callback payload." },
      { status: 400 }
    );
  }

  const zodCheck = n8nCompletedCallbackSchema.safeParse(body);
  if (!zodCheck.success) {
    console.warn(`[${sourceRoute}] Payload schema validation failed:`, zodCheck.error.flatten());
    return NextResponse.json(
      {
        success: false,
        error: "Callback payload validation failed.",
        issues: zodCheck.error.flatten(),
      },
      { status: 400 }
    );
  }

  const raw = body as Record<string, unknown>;
  const { leadId: leadIdFromBody, executionId, email } = extractIdentifiers(raw);

  console.info(
    `[${sourceRoute}] Lead lookup start: leadId=${leadIdFromBody ?? "missing"} executionId=${executionId ?? "missing"}`
  );

  const { leadId, targetExecution } = await resolveTargetLeadId(
    leadIdFromBody,
    executionId,
    email
  );

  if (!leadId) {
    console.warn(`[${sourceRoute}] Lead lookup failed: missing leadId and executionId`);
    return NextResponse.json(
      {
        success: false,
        error: "Could not resolve leadId from payload or executionId.",
      },
      { status: 400 }
    );
  }

  const lead = await dbRepository.getLeadById(leadId);
  if (!lead) {
    const isLiteralPlaceholder =
      leadId === "YOUR_DATABASE_LEAD_ID" ||
      leadId === "ACTUAL_LEAD_ID" ||
      leadId.includes("LEAD_ID");
    console.warn(
      `[${sourceRoute}] Lead not found in DB: leadId=${leadId} placeholder=${isLiteralPlaceholder}`
    );
    return NextResponse.json(
      {
        success: false,
        error: isLiteralPlaceholder
          ? `Lead not found for literal placeholder '${leadId}'. Map leadId in n8n using an expression such as ={{ $('Webhook').first().json.body.leadId }}.`
          : `Referenced lead '${leadId}' was not found in database.`,
      },
      { status: 404 }
    );
  }

  console.info(
    `[${sourceRoute}] Lead lookup matched: leadId=${lead.id} currentStatus=${lead.processing_status}`
  );

  const dedupeKey = `${leadId}:${executionId ?? "default"}`;
  if (inFlightCallbacks.has(dedupeKey)) {
    console.info(`[${sourceRoute}] In-flight duplicate callback ignored: leadId=${leadId}`);
    return NextResponse.json({
      success: true,
      received: true,
      duplicate: true,
      lead,
    });
  }

  // Idempotent duplicate callback guard
  if (
    lead.processing_status === "Completed" &&
    (!executionId || lead.n8n_execution_id === executionId)
  ) {
    console.info(`[${sourceRoute}] Duplicate callback ignored: leadId=${leadId}`);
    return NextResponse.json({
      success: true,
      received: true,
      duplicate: true,
      lead,
    });
  }

  let normalized;
  try {
    normalized = normalizeN8nResponse(raw);
    console.info(
      `[${sourceRoute}] Normalized callback: leadId=${leadId} status=${normalized.processingStatus} score=${normalized.score ?? "null"} category=${normalized.category ?? "null"}`
    );
  } catch (parseErr) {
    const errMsg =
      parseErr instanceof Error
        ? parseErr.message
        : "Malformed n8n callback payload.";
    await dbRepository.updateLead(leadId, {
      processing_status: "Failed",
      raw_n8n_response: raw,
    });
    const execKey = executionId ?? lead.n8n_execution_id;
    if (execKey) {
      await dbRepository.updateExecution(execKey, {
        status: "Failed",
        completed_at: new Date().toISOString(),
        error_message: errMsg,
        raw_execution_data: raw,
      });
    }
    return NextResponse.json({ success: false, error: errMsg }, { status: 422 });
  }

  const nowIso = new Date().toISOString();
  const isFinished =
    normalized.processingStatus === "Completed" ||
    normalized.processingStatus === "Failed";

  const execIdToUpdate =
    targetExecution?.n8n_execution_id ?? lead.n8n_execution_id;
  const execRow =
    targetExecution ??
    (execIdToUpdate ? await dbRepository.getExecutionById(execIdToUpdate) : null);
  const computedDuration =
    normalized.durationMs ??
    (execRow
      ? Math.max(100, Date.now() - new Date(execRow.started_at).getTime())
      : null);

  const stageLogs: WorkflowLog[] = execIdToUpdate
    ? normalized.processingStatus === "Completed"
      ? [
          {
            id: crypto.randomUUID(),
            lead_id: leadId,
            execution_id: execIdToUpdate,
            stage: "validation",
            node_name: "Lead Validation",
            status: "Completed",
            message: "Lead validation passed in n8n",
            timestamp: nowIso,
            duration: null,
            input_data: null,
            output_data: null,
          },
          {
            id: crypto.randomUUID(),
            lead_id: leadId,
            execution_id: execIdToUpdate,
            stage: "company_research",
            node_name: "Company Website Research",
            status: "Completed",
            message: `Fetched website ${lead.website}`,
            timestamp: nowIso,
            duration: null,
            input_data: null,
            output_data: null,
          },
          {
            id: crypto.randomUUID(),
            lead_id: leadId,
            execution_id: execIdToUpdate,
            stage: "information_extraction",
            node_name: "Business Information Extraction",
            status: "Completed",
            message: `Industry: ${normalized.industry ?? "Not provided"}`,
            timestamp: nowIso,
            duration: null,
            input_data: null,
            output_data: null,
          },
          {
            id: crypto.randomUUID(),
            lead_id: leadId,
            execution_id: execIdToUpdate,
            stage: "ai_lead_evaluation",
            node_name: "AI Lead Evaluation",
            status: "Completed",
            message: `Evaluated business fit, budget & requirements`,
            timestamp: nowIso,
            duration: null,
            input_data: null,
            output_data: null,
          },
          {
            id: crypto.randomUUID(),
            lead_id: leadId,
            execution_id: execIdToUpdate,
            stage: "lead_scoring",
            node_name: "Lead Scoring",
            status: "Completed",
            message: `Score: ${normalized.score ?? "Not provided"}/10`,
            timestamp: nowIso,
            duration: null,
            input_data: null,
            output_data: null,
          },
          {
            id: crypto.randomUUID(),
            lead_id: leadId,
            execution_id: execIdToUpdate,
            stage: "lead_routing",
            node_name: "HOT/WARM/COLD Routing",
            status: "Completed",
            message: `Routed to ${normalized.category ?? "Not provided"}`,
            timestamp: nowIso,
            duration: null,
            input_data: null,
            output_data: null,
          },
          {
            id: crypto.randomUUID(),
            lead_id: leadId,
            execution_id: execIdToUpdate,
            stage: "storage",
            node_name: "Google Sheets & DB Storage",
            status: "Completed",
            message: "Saved lead record to sheets and database",
            timestamp: nowIso,
            duration: null,
            input_data: null,
            output_data: null,
          },
          {
            id: crypto.randomUUID(),
            lead_id: leadId,
            execution_id: execIdToUpdate,
            stage: "email_communication",
            node_name: "Email & Notification",
            status: "Completed",
            message: "Downstream communication executed in n8n",
            timestamp: nowIso,
            duration: null,
            input_data: null,
            output_data: null,
          },
          {
            id: crypto.randomUUID(),
            lead_id: leadId,
            execution_id: execIdToUpdate,
            stage: "completed",
            node_name: "Analysis Completed",
            status: "Completed",
            message: "Completion callback persisted real AI evaluation",
            timestamp: nowIso,
            duration: computedDuration,
            input_data: null,
            output_data: normalized.rawResponse,
          },
        ]
      : [
          {
            id: crypto.randomUUID(),
            lead_id: leadId,
            execution_id: execIdToUpdate,
            stage: normalized.currentStage,
            node_name:
              normalized.workflowStatus === "Failed"
                ? "n8n Workflow Error"
                : "n8n Callback Update",
            status: normalized.workflowStatus,
            message:
              normalized.errorMessage ??
              `Updated stage ${normalized.currentStage}`,
            timestamp: nowIso,
            duration: computedDuration,
            input_data: null,
            output_data: normalized.rawResponse,
          },
        ]
    : [];

  let emailLog: EmailLog | undefined;
  let activities:
    | Array<{
        id: string;
        lead_id: string;
        execution_id: string | null;
        event_type: "AI evaluation completed";
        title: string;
        description: string;
        lead_name: string;
        company_name: string;
        category: typeof normalized.category;
        is_demo: boolean;
        created_at: string;
      }>
    | undefined;

  if (normalized.processingStatus === "Completed") {
    const leadCategory = normalized.category ?? "COLD";
    const emailType: EmailLog["email_type"] =
      leadCategory === "HOT"
        ? "HOT Lead Email"
        : leadCategory === "WARM"
        ? "WARM Lead Email"
        : leadCategory === "INVALID"
        ? "Invalid Lead Email"
        : "COLD Lead Email";

    emailLog = {
      id: crypto.randomUUID(),
      lead_id: leadId,
      lead_name: lead.name,
      company_name: lead.company_name,
      recipient: lead.email,
      email_type: emailType,
      subject:
        normalized.emailSubject ??
        `n8n Automated Follow-Up (${leadCategory})`,
      body_preview:
        normalized.emailBody ??
        "Triggered inside n8n workflow. Delivery status unconfirmed unless reported by Gmail.",
      lead_category: leadCategory,
      delivery_status:
        normalized.emailDeliveryStatus ?? "Delivery Unconfirmed",
      timestamp: nowIso,
      is_demo: false,
    };

    activities = [
      {
        id: crypto.randomUUID(),
        lead_id: leadId,
        execution_id: execIdToUpdate ?? null,
        event_type: "AI evaluation completed",
        title: "n8n AI evaluation completed",
        description: `Real n8n output: score ${normalized.score ?? "Not provided"} (${normalized.category ?? "Not provided"})`,
        lead_name: lead.name,
        company_name: lead.company_name,
        category: normalized.category,
        is_demo: false,
        created_at: nowIso,
      },
    ];
  }

  const commitPromise = withTimeoutAndRetry(
    () =>
      dbRepository.commitCompletedCallback({
        leadId,
        leadPatch: {
          processing_status: normalized.processingStatus,
          score: normalized.score ?? lead.score,
          category: normalized.category ?? lead.category,
          company_summary: normalized.company_summary ?? lead.company_summary,
          industry: normalized.industry ?? lead.industry,
          products_services:
            normalized.products_services.length > 0
              ? normalized.products_services
              : lead.products_services,
          target_customers: normalized.target_customers ?? lead.target_customers,
          company_size: normalized.company_size ?? lead.company_size,
          ai_automation_opportunities:
            normalized.ai_automation_opportunities.length > 0
              ? normalized.ai_automation_opportunities
              : lead.ai_automation_opportunities,
          business_fit: normalized.business_fit ?? lead.business_fit,
          budget_assessment: normalized.budget_assessment ?? lead.budget_assessment,
          requirement_analysis:
            normalized.requirement_analysis ?? lead.requirement_analysis,
          website_analysis: normalized.website_analysis ?? lead.website_analysis,
          recommended_solution:
            normalized.recommended_solution ?? lead.recommended_solution,
          estimated_project_value:
            normalized.estimated_project_value ?? lead.estimated_project_value,
          confidence: normalized.confidence ?? lead.confidence,
          recommendation: normalized.recommendation ?? lead.recommendation,
          reason_for_score: normalized.reason_for_score ?? lead.reason_for_score,
          raw_n8n_response: normalized.rawResponse,
          n8n_execution_id:
            normalized.n8nExecutionId ?? lead.n8n_execution_id ?? executionId ?? null,
          workflow_completed_at: isFinished ? nowIso : lead.workflow_completed_at,
        },
        executionId: execIdToUpdate,
        executionPatch: execIdToUpdate
          ? {
              status: normalized.workflowStatus,
              current_stage: normalized.currentStage,
              telemetry_source: "callback",
              completed_at: isFinished ? nowIso : null,
              duration: computedDuration,
              error_message: normalized.errorMessage ?? null,
              category: normalized.category ?? lead.category,
              score: normalized.score ?? lead.score,
              raw_execution_data: normalized.rawResponse,
            }
          : undefined,
        workflowLogs: stageLogs,
        emailLog,
        activities,
      }),
    `commitCompletedCallback(${leadId})`
  );

  let updatedLead: Awaited<ReturnType<typeof dbRepository.commitCompletedCallback>>;
  inFlightCallbacks.set(
    dedupeKey,
    commitPromise.then(
      () => undefined,
      () => undefined
    )
  );
  try {
    updatedLead = await commitPromise;
  } finally {
    inFlightCallbacks.delete(dedupeKey);
  }

  console.info(
    `[${sourceRoute}] DB updated: leadId=${leadId} processing_status=${updatedLead?.processing_status} durationMs=${Date.now() - startedMs}`
  );

  return NextResponse.json({
    success: true,
    received: true,
    duplicate: false,
    lead: updatedLead,
  });
}

function sanitizeErrorMessage(rawMessage: unknown): string {
  const text =
    typeof rawMessage === "string"
      ? rawMessage
      : rawMessage != null
        ? String(rawMessage)
        : "n8n workflow reported a failure.";
  const cleaned = text
    .replace(/(bearer\s+)[a-z0-9._-]+/gi, "$1[REDACTED]")
    .replace(
      /(api[_-]?key|callback[_-]?secret|secret|password|token)\s*[:=]\s*[^\s,;]+/gi,
      "$1=[REDACTED]"
    )
    .trim();
  return (cleaned || "n8n workflow reported a failure.").slice(0, 800);
}

export async function handleFailedCallback(
  request: NextRequest,
  sourceRoute: string
): Promise<NextResponse> {
  const startedMs = Date.now();
  const expectedSecret = getEnvConnectionConfig().callbackSecret;
  const authOk = verifyCallbackSecret(request);
  console.info(
    `[${sourceRoute}] Failure callback received: method=${request.method} host=${request.headers.get("host") ?? "unknown"} secretConfigured=${Boolean(expectedSecret)} auth=${authOk ? "PASSED" : "FAILED"}`
  );

  if (!authOk) {
    console.warn(`[${sourceRoute}] Failure callback auth failed`);
    return NextResponse.json(
      { success: false, error: "Invalid or missing x-callback-secret header." },
      { status: 401 }
    );
  }

  const body = await parseWebhookJsonBody(request);
  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { success: false, error: "Invalid JSON failure payload." },
      { status: 400 }
    );
  }

  const parsed = n8nFailedCallbackSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: "Failure callback validation failed.",
        issues: parsed.error.flatten(),
      },
      { status: 400 }
    );
  }

  const raw = body as Record<string, unknown>;
  const { leadId: leadIdFromBody, executionId, email } = extractIdentifiers(raw);
  const { leadId, targetExecution } = await resolveTargetLeadId(
    leadIdFromBody,
    executionId,
    email
  );

  const errMsg = sanitizeErrorMessage(
    parsed.data.errorMessage ??
      parsed.data.error_message ??
      parsed.data.error ??
      "n8n workflow reported a failure."
  );
  const nodeName = String(
    parsed.data.nodeName ?? parsed.data.node_name ?? "n8n Workflow Node"
  );
  const source =
    typeof parsed.data.source === "string" && parsed.data.source.trim()
      ? parsed.data.source.trim()
      : "n8n";
  const nowIso = new Date().toISOString();
  const eventTimestamp =
    typeof parsed.data.timestamp === "string" &&
    !Number.isNaN(Date.parse(parsed.data.timestamp))
      ? new Date(parsed.data.timestamp).toISOString()
      : nowIso;

  if (!leadId) {
    void dbRepository
      .appendActivities([
        {
          id: crypto.randomUUID(),
          lead_id: null,
          execution_id: executionId ?? null,
          event_type: "Workflow error",
          title: `${source} workflow failure notification`,
          description: errMsg,
          lead_name: null,
          company_name: null,
          category: null,
          is_demo: false,
          created_at: eventTimestamp,
        },
      ])
      .catch((bgErr) => {
        console.error(
          `[${sourceRoute}] Failed to store unlinked workflow error activity:`,
          bgErr
        );
      });

    console.warn(
      `[${sourceRoute}] Accepted workflow-level failure (no leadId) in ${Date.now() - startedMs}ms: source=${source} message=${errMsg}`
    );

    return NextResponse.json({
      success: true,
      received: true,
      recorded: "workflow_error_event",
      lead: null,
      errorMessage: errMsg,
      source,
      timestamp: eventTimestamp,
    });
  }

  const lead = await dbRepository.getLeadById(leadId);
  if (!lead) {
    return NextResponse.json(
      { success: false, error: "Referenced lead not found." },
      { status: 404 }
    );
  }

  const updatedLead = await withTimeoutAndRetry(
    () =>
      dbRepository.updateLead(leadId, {
        processing_status: "Failed",
        raw_n8n_response: raw,
        workflow_completed_at: nowIso,
      }),
    `markLeadFailed(${leadId})`
  );

  const execKey = targetExecution?.n8n_execution_id ?? lead.n8n_execution_id;
  void (async () => {
    try {
      if (execKey) {
        const execRow =
          targetExecution ?? (await dbRepository.getExecutionById(execKey));
        const duration = execRow
          ? Math.max(100, Date.now() - new Date(execRow.started_at).getTime())
          : null;

        await Promise.all([
          dbRepository.updateExecution(execKey, {
            status: "Failed",
            completed_at: nowIso,
            duration,
            error_message: errMsg,
            raw_execution_data: raw,
          }),
          dbRepository.appendWorkflowLogs([
            {
              id: crypto.randomUUID(),
              lead_id: leadId,
              execution_id: execKey,
              stage: execRow?.current_stage ?? "ai_lead_evaluation",
              node_name: nodeName,
              status: "Failed",
              message: errMsg,
              timestamp: nowIso,
              duration,
              input_data: null,
              output_data: raw,
            },
          ]),
        ]);
      }

      await dbRepository.appendActivities([
        {
          id: crypto.randomUUID(),
          lead_id: leadId,
          execution_id: execKey ?? null,
          event_type: "Workflow error",
          title: "n8n workflow failed",
          description: errMsg,
          lead_name: lead.name,
          company_name: lead.company_name,
          category: null,
          is_demo: false,
          created_at: nowIso,
        },
      ]);
    } catch (bgErr) {
      console.error(`[${sourceRoute}] Background failure telemetry error for leadId=${leadId}:`, bgErr);
    }
  })();

  console.warn(
    `[${sourceRoute}] Marked leadId=${leadId} as Failed in ${Date.now() - startedMs}ms: ${errMsg}`
  );

  return NextResponse.json({
    success: true,
    received: true,
    lead: updatedLead,
  });
}
