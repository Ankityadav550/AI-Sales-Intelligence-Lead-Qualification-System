import { NextRequest, NextResponse } from "next/server";
import { dbRepository } from "@/lib/database/repository";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const executionId = searchParams.get("executionId");
    const limit = Math.min(
      100,
      Math.max(1, Number(searchParams.get("limit") ?? 25) || 25)
    );

    if (executionId) {
      const execution = await dbRepository.getExecutionById(executionId);
      if (!execution) {
        return NextResponse.json(
          { error: "Workflow execution not found." },
          { status: 404 }
        );
      }
      return NextResponse.json({ execution });
    }

    const executions = await dbRepository.listExecutions(limit);
    return NextResponse.json(
      { executions },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
        },
      }
    );
  } catch (error) {
    console.error("GET /api/workflows/executions error:", error);
    return NextResponse.json(
      { error: "Failed to load workflow executions." },
      { status: 500 }
    );
  }
}
