import { NextRequest, NextResponse } from "next/server";
import { dbRepository } from "@/lib/database/repository";
import { isN8nConfigured, triggerN8nWorkflow } from "@/lib/n8n/client";
import type { EmailLog, LeadCreateInput } from "@/types/lead";
import type { WorkflowExecution, WorkflowLog } from "@/types/workflow";

export const dynamic = "force-dynamic";

/**
 * Retries a failed (or pending) lead workflow execution without creating a duplicate lead record.
 */
export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const lead = await dbRepository.getLeadById(id);
    if (!lead) {
      return NextResponse.json({ error: "Lead not found." }, { status: 404 });
    }

    if (lead.processing_status === "Processing") {
      return NextResponse.json(
        { error: "Lead workflow is already processing." },
        { status: 409 }
      );
    }

    if (!isN8nConfigured()) {
      return NextResponse.json(
        {
          error:
            "N8N_WEBHOOK_URL is not configured. Configure n8n before retrying live executions.",
        },
        { status: 400 }
      );
    }

    const executionId = `exec-retry-${Date.now()}-${lead.id.slice(0, 6)}`;
    const nowIso = new Date().toISOString();

    await dbRepository.updateLead(lead.id, {
      processing_status: "Processing",
      n8n_execution_id: executionId,
      workflow_started_at: nowIso,
      workflow_completed_at: null,
    });

    const newExec: WorkflowExecution = {
      id: crypto.randomUUID(),
      lead_id: lead.id,
      lead_name: lead.name,
      company_name: lead.company_name,
      category: lead.category,
      score: lead.score,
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
    await dbRepository.createExecution(newExec);

    const payloadInput: LeadCreateInput = {
      name: lead.name,
      companyName: lead.company_name,
      website: lead.website,
      email: lead.email,
      phone: lead.phone,
      budget: lead.budget,
      requirement: lead.requirement,
      additionalInformation: lead.additional_information,
    };

    const startMs = Date.now();
    try {
      const normalized = await triggerN8nWorkflow(
        payloadInput,
        lead.id,
        executionId
      );
      const elapsedMs = Date.now() - startMs;
      const doneIso = new Date().toISOString();

      if (normalized.isAsyncAccepted) {
        await dbRepository.updateExecution(executionId, {
          status: "Running",
          current_stage: normalized.currentStage,
          raw_execution_data: normalized.rawResponse,
        });
        return NextResponse.json(
          { async: true, leadId: lead.id, executionId },
          { status: 202 }
        );
      }

      if (normalized.processingStatus === "Failed") {
        throw new Error(
          normalized.errorMessage || "n8n workflow failed on retry."
        );
      }

      const updatedLead = await dbRepository.updateLead(lead.id, {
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
        workflow_completed_at: doneIso,
      });

      const logs: WorkflowLog[] = [
        {
          id: crypto.randomUUID(),
          lead_id: lead.id,
          execution_id: executionId,
          stage: "completed",
          node_name: "Retry Completed",
          status: "Completed",
          message: `Retry succeeded (${normalized.score ?? "Not provided"} / ${normalized.category ?? "Not provided"})`,
          timestamp: doneIso,
          duration: elapsedMs,
          input_data: null,
          output_data: normalized.rawResponse,
        },
      ];
      await dbRepository.appendWorkflowLogs(logs);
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
          : "COLD Lead Email";

      await dbRepository.createEmailLog({
        id: crypto.randomUUID(),
        lead_id: lead.id,
        lead_name: lead.name,
        company_name: lead.company_name,
        recipient: lead.email,
        email_type: emailType,
        subject:
          normalized.emailSubject ??
          `n8n Automated Follow-up (${leadCategory})`,
        body_preview:
          normalized.emailBody ?? "Triggered by n8n workflow retry.",
        lead_category: leadCategory,
        delivery_status:
          normalized.emailDeliveryStatus ?? "Delivery Unconfirmed",
        timestamp: doneIso,
        is_demo: false,
      });

      return NextResponse.json({
        async: false,
        lead: updatedLead,
        executionId,
      });
    } catch (err) {
      const errMsg =
        err instanceof Error ? err.message : "Retry failed in n8n.";
      const failedIso = new Date().toISOString();
      await dbRepository.updateLead(lead.id, { processing_status: "Failed" });
      await dbRepository.updateExecution(executionId, {
        status: "Failed",
        completed_at: failedIso,
        duration: Date.now() - startMs,
        error_message: errMsg,
      });
      return NextResponse.json({ error: errMsg }, { status: 502 });
    }
  } catch (error) {
    console.error("POST /api/leads/[id]/retry error:", error);
    return NextResponse.json(
      { error: "Failed to retry lead execution." },
      { status: 500 }
    );
  }
}
