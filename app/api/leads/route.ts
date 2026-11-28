import { NextRequest, NextResponse } from "next/server";
import { dbRepository } from "@/lib/database/repository";
import { simulateDemoQualification } from "@/lib/demo/simulator";
import { isN8nConfigured, triggerN8nWorkflow } from "@/lib/n8n/client";
import { checkRateLimit } from "@/lib/security/rateLimit";
import { leadSubmissionSchema } from "@/lib/validation/lead";
import type { EmailLog, Lead } from "@/types/lead";
import type { WorkflowExecution, WorkflowLog } from "@/types/workflow";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const search = (searchParams.get("search") ?? "").trim().toLowerCase();
    const category = (searchParams.get("category") ?? "ALL").toUpperCase();
    const processingStatus = searchParams.get("processingStatus") ?? "ALL";
    const status = searchParams.get("status") ?? "ALL";
    const minScoreParam = searchParams.get("minScore");
    const minScore = minScoreParam ? Number(minScoreParam) : null;
    const sortBy = searchParams.get("sortBy") ?? "date";
    const sortOrder = searchParams.get("sortOrder") ?? "desc";
    const page = Math.max(1, Number(searchParams.get("page") ?? 1) || 1);
    const pageSize = Math.min(
      100,
      Math.max(1, Number(searchParams.get("pageSize") ?? 10) || 10)
    );

    let leads = await dbRepository.listLeads();

    if (search) {
      leads = leads.filter(
        (l) =>
          l.name.toLowerCase().includes(search) ||
          l.company_name.toLowerCase().includes(search) ||
          l.email.toLowerCase().includes(search) ||
          (l.recommended_solution ?? "").toLowerCase().includes(search) ||
          (l.industry ?? "").toLowerCase().includes(search)
      );
    }

    if (category !== "ALL") {
      leads = leads.filter((l) => l.category === category);
    }

    if (processingStatus !== "ALL") {
      leads = leads.filter((l) => l.processing_status === processingStatus);
    }

    if (status !== "ALL") {
      leads = leads.filter((l) => l.lead_status === status);
    }

    if (minScore !== null && Number.isFinite(minScore)) {
      leads = leads.filter((l) => (l.score ?? -1) >= minScore);
    }

    leads.sort((a, b) => {
      let cmp = 0;
      if (sortBy === "score") {
        cmp = (a.score ?? -1) - (b.score ?? -1);
      } else {
        cmp =
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      }
      return sortOrder === "asc" ? cmp : -cmp;
    });

    const total = leads.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * pageSize;
    const items = leads.slice(start, start + pageSize);

    return NextResponse.json(
      {
        mode: isN8nConfigured() ? "n8n" : "demo",
        items,
        pagination: {
          page: safePage,
          pageSize,
          total,
          totalPages,
        },
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
        },
      }
    );
  } catch (error) {
    console.error("GET /api/leads error:", error);
    return NextResponse.json(
      { error: "Failed to retrieve leads." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const clientIp =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "local-client";

    const rate = checkRateLimit(`lead-submit:${clientIp}`, 12, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Rate limit exceeded. Please wait ${rate.retryAfterSeconds}s before submitting another lead.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) },
        }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    const parsed = leadSubmissionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Validation failed.",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const input = parsed.data;

    // Prevent accidental duplicate submissions within 60 seconds
    const duplicate = await dbRepository.findRecentDuplicateLead(
      input.email,
      input.companyName,
      60_000
    );
    if (duplicate) {
      return NextResponse.json(
        {
          error:
            "A lead with this email and company was just submitted. Open the existing record or wait 60 seconds before resubmitting.",
          duplicateLeadId: duplicate.id,
        },
        { status: 409 }
      );
    }

    const leadId = crypto.randomUUID();
    const executionId = `exec-${Date.now()}-${leadId.slice(0, 6)}`;

    // DEMO MODE when N8N_WEBHOOK_URL is not configured
    if (!isN8nConfigured()) {
      const sim = simulateDemoQualification(input, leadId, executionId);
      await dbRepository.createLead(sim.lead);
      await dbRepository.createExecution(sim.execution);
      await dbRepository.appendWorkflowLogs(sim.logs);
      await dbRepository.createEmailLog(sim.email);
      await dbRepository.appendActivities(sim.activities);

      return NextResponse.json(
        {
          mode: "demo",
          async: false,
          lead: sim.lead,
          execution: { ...sim.execution, logs: sim.logs },
          message:
            "Lead processed in Demo Mode simulation (n8n webhook not configured).",
        },
        { status: 201 }
      );
    }

    // REAL N8N MODE
    const nowIso = new Date().toISOString();
    const initialLead: Lead = {
      id: leadId,
      name: input.name,
      company_name: input.companyName,
      website: input.website,
      email: input.email,
      phone: input.phone ?? "",
      budget: input.budget,
      requirement: input.requirement,
      additional_information: input.additionalInformation ?? "",
      processing_status: "Processing",
      lead_status: "New",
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
    await dbRepository.appendWorkflowLogs([
      {
        id: crypto.randomUUID(),
        lead_id: leadId,
        execution_id: executionId,
        stage: "lead_submitted",
        node_name: "Lead Submitted",
        status: "Completed",
        message: `Dispatched ${input.companyName} payload to n8n webhook`,
        timestamp: nowIso,
        duration: null,
        input_data: {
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
        title: "Lead dispatched to n8n",
        description: `${input.name} from ${input.companyName} sent to n8n workflow`,
        lead_name: input.name,
        company_name: input.companyName,
        category: null,
        is_demo: false,
        created_at: nowIso,
      },
    ]);

    const startMs = Date.now();
    try {
      const normalized = await triggerN8nWorkflow(input, leadId, executionId);
      const elapsedMs = Date.now() - startMs;
      const doneIso = new Date().toISOString();
      const realExecId = normalized.n8nExecutionId || executionId;

      if (normalized.isAsyncAccepted) {
        const asyncLog: WorkflowLog = {
          id: crypto.randomUUID(),
          lead_id: leadId,
          execution_id: executionId,
          stage: normalized.currentStage,
          node_name: "n8n Workflow Started",
          status: "Running",
          message:
            "n8n accepted the webhook payload and is executing asynchronously",
          timestamp: doneIso,
          duration: elapsedMs,
          input_data: null,
          output_data: normalized.rawResponse,
        };
        await dbRepository.appendWorkflowLogs([asyncLog]);
        await dbRepository.updateExecution(executionId, {
          status: "Running",
          current_stage: normalized.currentStage,
          telemetry_source: "estimated",
          raw_execution_data: normalized.rawResponse,
        });

        return NextResponse.json(
          {
            mode: "n8n",
            async: true,
            lead: initialLead,
            execution: {
              ...initialExecution,
              status: "Running",
              logs: [asyncLog],
            },
            message:
              "Lead sent to n8n. AI analysis in progress — waiting for completion callback.",
          },
          { status: 202 }
        );
      }

      if (normalized.processingStatus === "Failed") {
        throw new Error(
          normalized.errorMessage || "n8n workflow reported a failure."
        );
      }

      // Synchronous n8n completion — persist exact returned fields without inventing missing ones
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
          n8n_execution_id: realExecId,
          workflow_completed_at: doneIso,
        })) ?? initialLead;

      const syncLogs: WorkflowLog[] = [
        {
          id: crypto.randomUUID(),
          lead_id: leadId,
          execution_id: executionId,
          stage: "ai_lead_evaluation",
          node_name: "n8n AI Lead Evaluation",
          status: "Completed",
          message: `n8n returned score ${normalized.score ?? "Not provided"} (${normalized.category ?? "Not provided"})`,
          timestamp: doneIso,
          duration: elapsedMs,
          input_data: null,
          output_data: normalized.rawResponse,
        },
        {
          id: crypto.randomUUID(),
          lead_id: leadId,
          execution_id: executionId,
          stage: "completed",
          node_name: "Completed",
          status: "Completed",
          message: "Real n8n output persisted to database",
          timestamp: doneIso,
          duration: 25,
          input_data: null,
          output_data: {
            score: normalized.score,
            category: normalized.category,
          },
        },
      ];

      await dbRepository.appendWorkflowLogs(syncLogs);
      await dbRepository.updateExecution(executionId, {
        status: "Completed",
        current_stage: "completed",
        telemetry_source: "callback",
        completed_at: doneIso,
        duration: elapsedMs,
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
          "Dispatched inside n8n workflow. Delivery status is unconfirmed unless reported by Gmail.",
        lead_category: leadCategory,
        delivery_status:
          normalized.emailDeliveryStatus ?? "Delivery Unconfirmed",
        timestamp: doneIso,
        is_demo: false,
      });

      await dbRepository.appendActivities([
        {
          id: crypto.randomUUID(),
          lead_id: leadId,
          execution_id: executionId,
          event_type: "AI evaluation completed",
          title: "n8n AI evaluation completed",
          description: `Real n8n output: score ${normalized.score ?? "Not provided"} (${normalized.category ?? "Not provided"})`,
          lead_name: input.name,
          company_name: input.companyName,
          category: normalized.category,
          is_demo: false,
          created_at: doneIso,
        },
      ]);

      return NextResponse.json(
        {
          mode: "n8n",
          async: false,
          lead: updatedLead,
          execution: {
            ...initialExecution,
            status: "Completed",
            completed_at: doneIso,
            duration: elapsedMs,
            logs: syncLogs,
          },
          message: "Lead analyzed by n8n workflow.",
        },
        { status: 201 }
      );
    } catch (n8nError) {
      const errMsg =
        n8nError instanceof Error
          ? n8nError.message
          : "Unknown n8n integration failure.";
      const failedIso = new Date().toISOString();
      const elapsedMs = Date.now() - startMs;

      // Preserve submitted lead record with Failed status for review & retry
      const failedLead = await dbRepository.updateLead(leadId, {
        processing_status: "Failed",
      });

      await dbRepository.updateExecution(executionId, {
        status: "Failed",
        completed_at: failedIso,
        duration: elapsedMs,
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
          duration: elapsedMs,
          input_data: { website: input.website },
          output_data: { error: errMsg },
        },
      ]);

      await dbRepository.appendActivities([
        {
          id: crypto.randomUUID(),
          lead_id: leadId,
          execution_id: executionId,
          event_type: "Workflow error",
          title: "n8n execution failed",
          description: errMsg,
          lead_name: input.name,
          company_name: input.companyName,
          category: null,
          is_demo: false,
          created_at: failedIso,
        },
      ]);

      return NextResponse.json(
        {
          error: errMsg,
          lead: failedLead ?? initialLead,
          leadId,
          executionId,
        },
        { status: 502 }
      );
    }
  } catch (error) {
    console.error("POST /api/leads error:", error);
    return NextResponse.json(
      { error: "Internal server error while processing lead." },
      { status: 500 }
    );
  }
}
