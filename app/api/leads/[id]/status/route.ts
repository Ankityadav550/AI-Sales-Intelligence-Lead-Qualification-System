import { NextRequest, NextResponse } from "next/server";
import { dbRepository } from "@/lib/database/repository";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const lead = await dbRepository.getLeadById(id);
    if (!lead) {
      return NextResponse.json({ error: "Lead not found." }, { status: 404 });
    }

    const execution = lead.n8n_execution_id
      ? await dbRepository.getExecutionById(lead.n8n_execution_id)
      : null;

    return NextResponse.json({
      leadId: lead.id,
      processing_status: lead.processing_status,
      lead_status: lead.lead_status,
      n8n_execution_id: lead.n8n_execution_id,
      workflow_started_at: lead.workflow_started_at,
      workflow_completed_at: lead.workflow_completed_at,
      score: lead.score,
      category: lead.category,
      execution: execution
        ? {
            status: execution.status,
            current_stage: execution.current_stage,
            telemetry_source: execution.telemetry_source,
            error_message: execution.error_message,
            duration: execution.duration,
          }
        : null,
    });
  } catch (error) {
    console.error("GET /api/leads/[id]/status error:", error);
    return NextResponse.json(
      { error: "Failed to check lead status." },
      { status: 500 }
    );
  }
}
