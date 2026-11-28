import { NextRequest, NextResponse } from "next/server";
import { dbRepository } from "@/lib/database/repository";
import { fetchN8nExecutionDetails } from "@/lib/n8n/client";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ executionId: string }> }
) {
  try {
    const { executionId } = await context.params;
    const execution = await dbRepository.getExecutionById(executionId);
    if (!execution) {
      return NextResponse.json(
        { error: "Workflow execution not found." },
        { status: 404 }
      );
    }

    const lead = await dbRepository.getLeadById(execution.lead_id);

    // Optional live n8n execution API enrichment if N8N_BASE_URL + N8N_API_KEY are set
    const liveDetails =
      execution.mode === "n8n" && execution.status === "Running"
        ? await fetchN8nExecutionDetails(execution.n8n_execution_id)
        : null;

    const processingStatus = lead
      ? lead.processing_status.toLowerCase()
      : execution.status === "Completed"
      ? "completed"
      : execution.status === "Failed"
      ? "failed"
      : "processing";

    return NextResponse.json({
      executionId: execution.n8n_execution_id,
      leadId: execution.lead_id,
      status: processingStatus,
      workflowStatus: execution.status,
      currentStage: execution.current_stage,
      telemetrySource: liveDetails ? "n8n_api" : execution.telemetry_source,
      startedAt: execution.started_at,
      completedAt: execution.completed_at,
      duration: execution.duration,
      errorMessage: execution.error_message,
      score: lead?.score ?? execution.score ?? null,
      category: lead?.category ?? execution.category ?? "pending",
      logs: execution.logs ?? [],
      lead: lead ?? null,
    });
  } catch (error) {
    console.error("GET /api/workflows/status/[executionId] error:", error);
    return NextResponse.json(
      { error: "Failed to check workflow execution status." },
      { status: 500 }
    );
  }
}
