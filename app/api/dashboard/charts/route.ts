import { NextResponse } from "next/server";
import { calculateDashboardStats } from "@/lib/analytics/calculator";
import { dbRepository } from "@/lib/database/repository";
import { isN8nConfigured } from "@/lib/n8n/client";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const mode = isN8nConfigured() ? "n8n" : "demo";
    const [leads, executions] = await Promise.all([
      dbRepository.listLeads(),
      dbRepository.listExecutionSummaries(100),
    ]);
    const stats = calculateDashboardStats(leads, [], executions, mode);

    return NextResponse.json(
      {
        mode: stats.mode,
        totalLeads: stats.totalLeads,
        workflowSuccessRate: stats.workflowSuccessRate,
        workflowCompletedCount: stats.workflowCompletedCount,
        workflowFailedCount: stats.workflowFailedCount,
        categoryDistribution: stats.categoryDistribution,
        scoreDistribution: stats.scoreDistribution,
        leadsOverTime: stats.leadsOverTime,
        pipelineDistribution: stats.pipelineDistribution,
        estimatedProjectValueByCategory: stats.estimatedProjectValueByCategory,
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
        },
      }
    );
  } catch (error) {
    console.error("GET /api/dashboard/charts error:", error);
    return NextResponse.json(
      { error: "Failed to compute dashboard charts." },
      { status: 500 }
    );
  }
}
