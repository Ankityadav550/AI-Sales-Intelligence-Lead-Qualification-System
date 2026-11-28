import { NextRequest, NextResponse } from "next/server";
import { dbRepository } from "@/lib/database/repository";
import { fetchN8nExecutionDetails } from "@/lib/n8n/client";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const execution = await dbRepository.getExecutionById(id);
    if (!execution) {
      return NextResponse.json(
        { error: "Workflow execution not found." },
        { status: 404 }
      );
    }

    // If n8n REST API is configured and execution has a numeric/real n8n execution ID, fetch live node data
    const liveDetails =
      execution.mode === "n8n"
        ? await fetchN8nExecutionDetails(execution.n8n_execution_id)
        : null;

    return NextResponse.json({
      execution: liveDetails
        ? {
            ...execution,
            telemetry_source: "n8n_api",
            raw_execution_data: liveDetails,
          }
        : execution,
    });
  } catch (error) {
    console.error("GET /api/workflows/executions/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to retrieve workflow execution." },
      { status: 500 }
    );
  }
}
