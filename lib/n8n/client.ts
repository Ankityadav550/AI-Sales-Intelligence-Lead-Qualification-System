import type { LeadCreateInput } from "@/types/lead";
import type { ConnectionStatus } from "@/types/workflow";
import { normalizeN8nResponse } from "./mapper";
import type { N8nOutboundPayload, NormalizedN8nAnalysis } from "./types";

const DEFAULT_TIMEOUT_MS = 60_000;

export function isN8nConfigured(): boolean {
  const url = process.env.N8N_WEBHOOK_URL?.trim();
  return Boolean(url && /^https?:\/\//i.test(url));
}

export function getEnvConnectionConfig() {
  const webhookUrl = process.env.N8N_WEBHOOK_URL?.trim() ?? "";
  const webhookSecret = process.env.N8N_WEBHOOK_SECRET?.trim() ?? "";
  const callbackSecret =
    process.env.N8N_CALLBACK_SECRET?.trim() || webhookSecret;
  const n8nBaseUrl = process.env.N8N_BASE_URL?.trim() ?? "";
  const n8nApiKey = process.env.N8N_API_KEY?.trim() ?? "";

  return {
    n8nConfigured: isN8nConfigured(),
    webhookSecretConfigured: webhookSecret.length > 0,
    callbackSecretConfigured: callbackSecret.length > 0,
    n8nApiConfigured: Boolean(n8nBaseUrl && n8nApiKey),
    webhookUrl,
    webhookSecret,
    callbackSecret,
    n8nBaseUrl,
    n8nApiKey,
    emailIntegrationConfigured:
      process.env.INTEGRATION_EMAIL_CONFIGURED === "true" || isN8nConfigured(),
    telegramIntegrationConfigured:
      process.env.INTEGRATION_TELEGRAM_CONFIGURED === "true" || isN8nConfigured(),
    sheetsIntegrationConfigured:
      process.env.INTEGRATION_SHEETS_CONFIGURED === "true" || isN8nConfigured(),
  };
}

export function buildN8nPayload(
  input: LeadCreateInput,
  leadId: string,
  executionId: string
): N8nOutboundPayload {
  const appUrl =
    (process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL || "")
      .trim()
      .replace(/\/$/, "") || "http://127.0.0.1:3000";

  return {
    leadId,
    executionId,
    callbackUrl: `${appUrl}/api/webhooks/n8n`,
    completedCallbackUrl: `${appUrl}/api/webhooks/n8n/completed`,
    failedCallbackUrl: `${appUrl}/api/webhooks/n8n/failed`,
    name: input.name,
    companyName: input.companyName,
    website: input.website,
    email: input.email,
    phone: input.phone ?? "",
    contactNumber: input.phone ?? "",
    budget: input.budget,
    requirement: input.requirement,
    additionalInformation: input.additionalInformation ?? "",
    // Form Trigger compatibility keys
    Name: input.name,
    "Company Name": input.companyName,
    "Website Link": input.website,
    Email: input.email,
    "Contact Number": input.phone ?? "",
    Budget: input.budget,
    Requirement: input.requirement,
    "Additional Information": input.additionalInformation ?? "",
  };
}

export async function triggerN8nWorkflow(
  input: LeadCreateInput,
  leadId: string,
  executionId: string
): Promise<NormalizedN8nAnalysis> {
  const config = getEnvConnectionConfig();
  if (!config.n8nConfigured) {
    throw new Error("N8N_WEBHOOK_URL is not configured.");
  }

  const timeoutMs = Number(process.env.N8N_TIMEOUT_MS) || DEFAULT_TIMEOUT_MS;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const payload = buildN8nPayload(input, leadId, executionId);
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };
  if (config.webhookSecret) {
    headers["x-webhook-secret"] = config.webhookSecret;
  }

  try {
    const response = await fetch(config.webhookUrl, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const text = await response.text();
    let parsed: unknown = null;
    if (text.trim().length > 0) {
      try {
        parsed = JSON.parse(text);
      } catch {
        if (!response.ok) {
          throw new Error(
            `n8n webhook returned HTTP ${response.status}: ${text.slice(0, 200)}`
          );
        }
        throw new Error(
          "n8n webhook returned a non-JSON response. Ensure Respond to Webhook outputs valid JSON."
        );
      }
    }

    if (!response.ok) {
      const errMsg =
        parsed && typeof parsed === "object" && "message" in parsed
          ? String((parsed as { message: unknown }).message)
          : `HTTP ${response.status}`;
      throw new Error(`n8n webhook failed: ${errMsg}`);
    }

    if (!parsed) {
      return {
        isAsyncAccepted: true,
        n8nExecutionId: executionId,
        processingStatus: "Processing",
        workflowStatus: "Running",
        currentStage: "company_research",
        score: null,
        category: null,
        company_summary: null,
        industry: null,
        products_services: [],
        target_customers: null,
        company_size: null,
        ai_automation_opportunities: [],
        business_fit: null,
        budget_assessment: null,
        requirement_analysis: null,
        website_analysis: null,
        recommended_solution: null,
        estimated_project_value: null,
        confidence: null,
        recommendation: null,
        reason_for_score: null,
        emailSent: false,
        emailDeliveryStatus: "Delivery Unconfirmed",
        telegramNotified: false,
        rawResponse: { accepted: true, status: response.status },
      };
    }

    return normalizeN8nResponse(parsed);
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error(
        `n8n workflow timed out after ${Math.round(timeoutMs / 1000)}s.`
      );
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Optionally fetches real execution details from n8n REST API when N8N_BASE_URL & N8N_API_KEY are configured.
 */
export async function fetchN8nExecutionDetails(
  n8nExecutionId: string
): Promise<Record<string, unknown> | null> {
  const config = getEnvConnectionConfig();
  if (!config.n8nApiConfigured || !n8nExecutionId) return null;

  const base = config.n8nBaseUrl.replace(/\/$/, "");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(
      `${base}/api/v1/executions/${encodeURIComponent(n8nExecutionId)}?includeData=true`,
      {
        headers: {
          "X-N8N-API-KEY": config.n8nApiKey,
          Accept: "application/json",
        },
        signal: controller.signal,
      }
    );
    if (!res.ok) return null;
    return (await res.json()) as Record<string, unknown>;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function testN8nConnection(): Promise<{
  status: ConnectionStatus;
  reachable: boolean;
  message: string;
  latencyMs: number | null;
}> {
  const config = getEnvConnectionConfig();
  if (!config.n8nConfigured) {
    return {
      status: "demo",
      reachable: false,
      message:
        "N8N_WEBHOOK_URL is not configured. Operating in Demo Mode.",
      latencyMs: null,
    };
  }

  const start = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);

  try {
    if (config.n8nApiConfigured) {
      const base = config.n8nBaseUrl.replace(/\/$/, "");
      const res = await fetch(`${base}/api/v1/workflows?limit=1`, {
        method: "GET",
        headers: {
          "X-N8N-API-KEY": config.n8nApiKey,
          Accept: "application/json",
        },
        signal: controller.signal,
      });
      const latencyMs = Date.now() - start;
      if (res.ok) {
        return {
          status: "connected",
          reachable: true,
          message: "Connected to n8n REST API and webhook configuration verified.",
          latencyMs,
        };
      }
      return {
        status: "disconnected",
        reachable: false,
        message: `n8n API returned HTTP ${res.status}. Verify N8N_API_KEY and N8N_BASE_URL.`,
        latencyMs,
      };
    }

    const parsedUrl = new URL(config.webhookUrl);
    const probeRes = await fetch(parsedUrl.origin, {
      method: "HEAD",
      signal: controller.signal,
    });
    const latencyMs = Date.now() - start;

    if (probeRes.status < 500) {
      return {
        status: "connected",
        reachable: true,
        message: `n8n host (${parsedUrl.host}) is reachable and webhook URL is configured.`,
        latencyMs,
      };
    }

    return {
      status: "disconnected",
      reachable: false,
      message: `n8n host returned HTTP ${probeRes.status}.`,
      latencyMs,
    };
  } catch (err) {
    return {
      status: "disconnected",
      reachable: false,
      message:
        err instanceof Error
          ? `Unable to reach n8n instance: ${err.message}`
          : "Unable to reach n8n instance.",
      latencyMs: null,
    };
  } finally {
    clearTimeout(timer);
  }
}
