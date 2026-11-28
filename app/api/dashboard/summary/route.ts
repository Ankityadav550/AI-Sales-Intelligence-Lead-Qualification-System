import { NextResponse } from "next/server";
import { calculateDashboardStats } from "@/lib/analytics/calculator";
import { dbRepository } from "@/lib/database/repository";
import { isN8nConfigured } from "@/lib/n8n/client";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const mode = isN8nConfigured() ? "n8n" : "demo";
    const leads = await dbRepository.listLeads();
    const stats = calculateDashboardStats(leads, [], [], mode);

    return NextResponse.json(
      {
        mode: stats.mode,
        totalLeads: stats.totalLeads,
        hotLeads: stats.hotLeads,
        warmLeads: stats.warmLeads,
        coldLeads: stats.coldLeads,
        leadsProcessing: stats.leadsProcessing,
        leadsFailed: stats.leadsFailed,
        averageScore: stats.averageScore,
        conversionPotentialPercent: stats.conversionPotentialPercent,
        estimatedPipelineValueDisplay: stats.estimatedPipelineValueDisplay,
        estimatedPipelineValueRaw: stats.estimatedPipelineValueRaw,
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
        },
      }
    );
  } catch (error) {
    console.error("GET /api/dashboard/summary error:", error);
    return NextResponse.json(
      { error: "Failed to load KPI summary metrics." },
      { status: 500 }
    );
  }
}
