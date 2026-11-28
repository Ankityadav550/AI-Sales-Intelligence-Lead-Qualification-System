import { NextRequest, NextResponse } from "next/server";
import { dbRepository } from "@/lib/database/repository";
import { buildN8nPayload, getEnvConnectionConfig } from "@/lib/n8n/client";
import { normalizeN8nResponse } from "@/lib/n8n/mapper";
import { isAdminRequest } from "@/lib/security/adminAuth";
import { checkRateLimit } from "@/lib/security/rateLimit";
import { leadSubmissionSchema } from "@/lib/validation/lead";
import type { EmailLog, Lead } from "@/types/lead";
import type { WorkflowExecution, WorkflowLog } from "@/types/workflow";

export const dynamic = "force-dynamic";

const DEFAULT_TIMEOUT_MS = 30_000;

export async function POST(request: NextRequest) {
  try {
    const callerIsAdmin = await isAdminRequest(request);
    const clientIp =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "local-client";

    const rate = checkRateLimit(`submit-lead:${clientIp}`, 20, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: `Rate limit exceeded. Please wait ${rate.retryAfterSeconds}s before submitting again.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) },
        }
      );
    }

    const config = getEnvConnectionConfig();
    if (!config.n8nConfigured) {
      return NextResponse.json(
        {
          success: false,
          error: callerIsAdmin
            ? "N8N_WEBHOOK_URL is not configured in .env.local. Cannot submit lead to n8n."
            : "Submission service is temporarily unavailable. Please try again shortly.",
        },
        { status: callerIsAdmin ? 500 : 503 }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { success: false, error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    // Accept either phone or contactNumber from the form
    const rawContactNumber =
      typeof (body as Record<string, unknown>).contactNumber === "string"
        ? String((body as Record<string, unknown>).contactNumber).trim()
        : typeof (body as Record<string, unknown>).phone === "string"
        ? String((body as Record<string, unknown>).phone).trim()
        : "";

    const parsed = leadSubmissionSchema.safeParse({
      ...(body as Record<string, unknown>),
      phone: rawContactNumber,
    });
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: "Please check the highlighted form fields.",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const input = parsed.data;

    // Duplicate protection within 30s
    const duplicate = await dbRepository.findRecentDuplicateLead(
      input.email,
      input.companyName,
      30_000
    );
    if (duplicate) {
      if (!callerIsAdmin) {
        return NextResponse.json(
          {
            success: false,
            error:
              "We already received a recent submission for this email and company. Our team will reach out shortly.",
          },
          { status: 409 }
        );
      }
      return NextResponse.json(
        {
          success: false,
          error:
            "A lead with this email and company was just submitted. Monitoring existing execution.",
          leadId: duplicate.id,
          executionId: duplicate.n8n_execution_id,
          status: duplicate.processing_status.toLowerCase(),
        },
        { status: 409 }
      );
    }

    // 1. Create Lead record immediately in database with processing status
    const leadId = crypto.randomUUID();
    const executionId = `exec-${Date.now()}-${leadId.slice(0, 6)}`;
    const nowIso = new Date().toISOString();
    const extraParts = [
      input.industry ? `Industry: ${input.industry}` : "",
      input.timeline ? `Project Timeline: ${input.timeline}` : "",
      input.additionalInformation ?? "",
    ].filter((part) => part.trim().length > 0);
    const combinedAdditionalInfo = extraParts.join("\n");

    const initialLead: Lead = {
      id: leadId,
      name: input.name,
      company_name: input.companyName,
      website: input.website,
      email: input.email,
      phone: rawContactNumber,
      budget: input.budget,
      requirement: input.requirement,
      additional_information: combinedAdditionalInfo,
      processing_status: "Processing",
      lead_status: "New",
      score: null,
      category: null,
      company_summary: null,
      industry: input.industry || null,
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
      raw_n8n_response: null,
      n8n_execution_id: executionId,
      workflow_started_at: nowIso,
      workflow_completed_at: null,
      is_demo: false,
      created_at: nowIso,
      updated_at: nowIso,
    };

    const initialExecution: WorkflowExecution = {
      id: crypto.randomUUID(),
      lead_id: leadId,
      lead_name: input.name,
      company_name: input.companyName,
      category: null,
      score: null,
      n8n_execution_id: executionId,
      status: "Running",
      current_stage: "lead_submitted",
      mode: "n8n",
      telemetry_source: "estimated",
      started_at: nowIso,
      completed_at: null,
      duration: null,
      error_message: null,
      raw_execution_data: null,
    };

    await dbRepository.createLead(initialLead);
    await dbRepository.createExecution(initialExecution);
    console.info(
      `[submit-lead] Lead created: leadId=${leadId} executionId=${executionId}`
    );
    await dbRepository.appendWorkflowLogs([
      {
        id: crypto.randomUUID(),
        lead_id: leadId,
        execution_id: executionId,
        stage: "lead_submitted",
        node_name: "Lead Received",
        status: "Completed",
        message: `Created lead ${leadId} and dispatched to n8n webhook`,
        timestamp: nowIso,
        duration: null,
        input_data: {
          leadId,
          name: input.name,
          companyName: input.companyName,
          website: input.website,
        },
        output_data: null,
      },
    ]);
    await dbRepository.appendActivities([
      {
        id: crypto.randomUUID(),
        lead_id: leadId,
        execution_id: executionId,
        event_type: "Lead submitted",
        title: "Lead submitted to n8n",
        description: `${input.name} (${input.companyName}) queued for AI qualification`,
        lead_name: input.name,
        company_name: input.companyName,
        category: null,
        is_demo: false,
        created_at: nowIso,
      },
    ]);

    // 2. Trigger n8n server-side with leadId, executionId, callbackUrl + form values
    const n8nPayload = buildN8nPayload(
      {
        ...input,
        phone: rawContactNumber,
        additionalInformation: combinedAdditionalInfo,
      },
      leadId,
      executionId
    );

    const timeoutMs = Number(process.env.N8N_TIMEOUT_MS) || DEFAULT_TIMEOUT_MS;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json",
    };
    if (config.webhookSecret) {
      headers["x-webhook-secret"] = config.webhookSecret;
    }

    const startMs = Date.now();
    try {
      const targetHost = new URL(config.webhookUrl).host;
      console.info(
        `[submit-lead] Sending n8n webhook request: host=${targetHost} leadId=${leadId} executionId=${executionId}`
      );
      const n8nRes = await fetch(config.webhookUrl, {
        method: "POST",
        headers,
        body: JSON.stringify(n8nPayload),
        signal: controller.signal,
      });

      const responseText = await n8nRes.text();
      console.info(
        `[submit-lead] n8n response received: httpStatus=${n8nRes.status} leadId=${leadId} bytes=${responseText.length}`
      );
      let parsedResponse: unknown = null;
      if (responseText.trim().length > 0) {
        try {
          parsedResponse = JSON.parse(responseText);
        } catch {
          parsedResponse = { message: responseText };
        }
      }

      if (!n8nRes.ok) {
        const errMsg = `n8n webhook returned HTTP ${n8nRes.status}. Ensure the workflow is active or listening for test events.`;
        const failedIso = new Date().toISOString();

        await dbRepository.updateLead(leadId, {
          processing_status: "Failed",
          raw_n8n_response:
            parsedResponse && typeof parsedResponse === "object"
              ? (parsedResponse as Record<string, unknown>)
              : { status: n8nRes.status, body: responseText },
        });
        await dbRepository.updateExecution(executionId, {
          status: "Failed",
          completed_at: failedIso,
          duration: Date.now() - startMs,
          error_message: errMsg,
        });
        await dbRepository.appendWorkflowLogs([
          {
            id: crypto.randomUUID(),
            lead_id: leadId,
            execution_id: executionId,
            stage: "lead_submitted",
            node_name: "n8n Webhook Dispatch",
            status: "Failed",
            message: errMsg,
            timestamp: failedIso,
            duration: Date.now() - startMs,
            input_data: null,
            output_data:
              parsedResponse && typeof parsedResponse === "object"
                ? (parsedResponse as Record<string, unknown>)
                : { body: responseText },
          },
        ]);
        await dbRepository.appendActivities([
          {
            id: crypto.randomUUID(),
            lead_id: leadId,
            execution_id: executionId,
            event_type: "Workflow error",
            title: "n8n webhook rejected request",
            description: errMsg,
            lead_name: input.name,
            company_name: input.companyName,
            category: null,
            is_demo: false,
            created_at: failedIso,
          },
        ]);

        if (!callerIsAdmin) {
          return NextResponse.json(
            {
              success: false,
              error:
                "We were unable to submit your request right now. Please try again in a few moments.",
            },
            { status: 502 }
          );
        }

        return NextResponse.json(
          {
            success: false,
            leadId,
            executionId,
            status: "failed",
            httpStatus: n8nRes.status,
            error: errMsg,
            rawResponse: parsedResponse ?? responseText,
          },
          { status: 502 }
        );
      }

      // Parse response: either immediate acknowledgement ("processing") or full AI output
      const normalized = normalizeN8nResponse(
        parsedResponse ?? {
          success: true,
          message: "Lead accepted",
          status: "processing",
        }
      );

      const ackIso = new Date().toISOString();
      const elapsedMs = Date.now() - startMs;

      if (normalized.isAsyncAccepted) {
        // Store webhook acknowledgement; keep status = processing, score = null, category = pending
        await dbRepository.updateLead(leadId, {
          processing_status: "Processing",
          raw_n8n_response: normalized.rawResponse,
          n8n_execution_id: normalized.n8nExecutionId ?? executionId,
        });

        await dbRepository.updateExecution(executionId, {
          status: "Running",
          current_stage: "validation",
          telemetry_source: "estimated",
          raw_execution_data: normalized.rawResponse,
        });

        await dbRepository.appendWorkflowLogs([
          {
            id: crypto.randomUUID(),
            lead_id: leadId,
            execution_id: executionId,
            stage: "validation",
            node_name: "n8n Webhook Acknowledgement",
            status: "Running",
            message:
              "Lead accepted by n8n. AI qualification is running asynchronously.",
            timestamp: ackIso,
            duration: elapsedMs,
            input_data: null,
            output_data: normalized.rawResponse,
          },
        ]);

        if (!callerIsAdmin) {
          return NextResponse.json(
            {
              success: true,
              status: "accepted",
              message:
                "Thank you! Your inquiry has been received and our team will reach out shortly.",
            },
            { status: 202 }
          );
        }

        return NextResponse.json(
          {
            success: true,
            leadId,
            executionId,
            status: "processing",
            category: "pending",
            httpStatus: n8nRes.status,
            message:
              "Lead submitted successfully and AI analysis is running.",
            rawResponse: normalized.rawResponse,
          },
          { status: 202 }
        );
      }

      if (normalized.processingStatus === "Failed") {
        const errMsg =
          normalized.errorMessage || "n8n workflow reported an execution error.";
        await dbRepository.updateLead(leadId, {
          processing_status: "Failed",
          raw_n8n_response: normalized.rawResponse,
        });
        await dbRepository.updateExecution(executionId, {
          status: "Failed",
          completed_at: ackIso,
          duration: elapsedMs,
          error_message: errMsg,
          raw_execution_data: normalized.rawResponse,
        });
        if (!callerIsAdmin) {
          return NextResponse.json(
            {
              success: false,
              error:
                "We were unable to process your inquiry right now. Please try again shortly.",
            },
            { status: 502 }
          );
        }

        return NextResponse.json(
          {
            success: false,
            leadId,
            executionId,
            status: "failed",
            error: errMsg,
            rawResponse: normalized.rawResponse,
          },
          { status: 502 }
        );
      }

      // Synchronous completion: persist exact returned AI results
      const updatedLead =
        (await dbRepository.updateLead(leadId, {
          processing_status: "Completed",
          score: normalized.score,
          category: normalized.category,
          company_summary: normalized.company_summary,
          industry: normalized.industry,
          products_services: normalized.products_services,
          target_customers: normalized.target_customers,
          company_size: normalized.company_size,
          ai_automation_opportunities: normalized.ai_automation_opportunities,
          business_fit: normalized.business_fit,
          budget_assessment: normalized.budget_assessment,
          requirement_analysis: normalized.requirement_analysis,
          website_analysis: normalized.website_analysis,
          recommended_solution: normalized.recommended_solution,
          estimated_project_value: normalized.estimated_project_value,
          confidence: normalized.confidence,
          recommendation: normalized.recommendation,
          reason_for_score: normalized.reason_for_score,
          raw_n8n_response: normalized.rawResponse,
          n8n_execution_id: normalized.n8nExecutionId ?? executionId,
          workflow_completed_at: ackIso,
        })) ?? initialLead;

      const syncLogs: WorkflowLog[] = [
        {
          id: crypto.randomUUID(),
          lead_id: leadId,
          execution_id: executionId,
          stage: "completed",
          node_name: "n8n Analysis Completed",
          status: "Completed",
          message: `Completed with score ${normalized.score ?? "Not provided"} (${normalized.category ?? "Not provided"})`,
          timestamp: ackIso,
          duration: normalized.durationMs ?? elapsedMs,
          input_data: null,
          output_data: normalized.rawResponse,
        },
      ];
      await dbRepository.appendWorkflowLogs(syncLogs);
      await dbRepository.updateExecution(executionId, {
        status: "Completed",
        current_stage: "completed",
        telemetry_source: "callback",
        completed_at: ackIso,
        duration: normalized.durationMs ?? elapsedMs,
        category: normalized.category,
        score: normalized.score,
        raw_execution_data: normalized.rawResponse,
      });

      const leadCategory = normalized.category ?? "COLD";
      const emailType: EmailLog["email_type"] =
        leadCategory === "HOT"
          ? "HOT Lead Email"
          : leadCategory === "WARM"
          ? "WARM Lead Email"
          : leadCategory === "INVALID"
          ? "Invalid Lead Email"
          : "COLD Lead Email";

      await dbRepository.createEmailLog({
        id: crypto.randomUUID(),
        lead_id: leadId,
        lead_name: input.name,
        company_name: input.companyName,
        recipient: input.email,
        email_type: emailType,
        subject:
          normalized.emailSubject ??
          `n8n Automated Follow-up (${leadCategory})`,
        body_preview:
          normalized.emailBody ??
          "Triggered inside n8n workflow. Delivery status unconfirmed unless reported.",
        lead_category: leadCategory,
        delivery_status:
          normalized.emailDeliveryStatus ?? "Delivery Unconfirmed",
        timestamp: ackIso,
        is_demo: false,
      });

      if (!callerIsAdmin) {
        return NextResponse.json({
          success: true,
          status: "accepted",
          message:
            "Thank you! Your inquiry has been received and our team will reach out shortly.",
        });
      }

      return NextResponse.json({
        success: true,
        leadId,
        executionId,
        status: "completed",
        category: updatedLead.category ?? "pending",
        httpStatus: n8nRes.status,
        message: "n8n workflow completed and saved AI analysis.",
        lead: updatedLead,
        rawResponse: normalized.rawResponse,
      });
    } catch (fetchErr) {
      const errMsg =
        fetchErr instanceof Error && fetchErr.name === "AbortError"
          ? `Request to n8n timed out after ${Math.round(timeoutMs / 1000)}s.`
          : `Could not reach n8n webhook (${
              fetchErr instanceof Error ? fetchErr.message : "Network error"
            }).`;

      const failedIso = new Date().toISOString();
      await dbRepository.updateLead(leadId, { processing_status: "Failed" });
      await dbRepository.updateExecution(executionId, {
        status: "Failed",
        completed_at: failedIso,
        duration: Date.now() - startMs,
        error_message: errMsg,
      });
      await dbRepository.appendWorkflowLogs([
        {
          id: crypto.randomUUID(),
          lead_id: leadId,
          execution_id: executionId,
          stage: "lead_submitted",
          node_name: "n8n Webhook Dispatch",
          status: "Failed",
          message: errMsg,
          timestamp: failedIso,
          duration: Date.now() - startMs,
          input_data: null,
          output_data: { error: errMsg },
        },
      ]);

      const statusCode =
        fetchErr instanceof Error && fetchErr.name === "AbortError" ? 504 : 502;
      if (!callerIsAdmin) {
        return NextResponse.json(
          {
            success: false,
            error:
              "We encountered a temporary connection delay. Please try submitting again.",
          },
          { status: statusCode }
        );
      }

      return NextResponse.json(
        {
          success: false,
          leadId,
          executionId,
          status: "failed",
          error: errMsg,
        },
        { status: statusCode }
      );
    } finally {
      clearTimeout(timer);
    }
  } catch (error) {
    console.error("POST /api/submit-lead error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Unexpected server error while submitting lead.",
      },
      { status: 500 }
    );
  }
}
