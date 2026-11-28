import { NextResponse } from "next/server";
import { calculateDashboardStats } from "@/lib/analytics/calculator";
import { dbRepository } from "@/lib/database/repository";
import { isN8nConfigured } from "@/lib/n8n/client";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const mode = isN8nConfigured() ? "n8n" : "demo";
    const [leads, activities, executions] = await Promise.all([
      dbRepository.listLeads(),
      dbRepository.listActivities(20),
      dbRepository.listExecutionSummaries(100),
    ]);
    const stats = calculateDashboardStats(leads, activities, executions, mode);
    return NextResponse.json(stats, {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
      },
    });
  } catch (error) {
    console.error("GET /api/dashboard/stats error:", error);
    return NextResponse.json(
      { error: "Failed to compute dashboard statistics." },
      { status: 500 }
    );
  }
}
