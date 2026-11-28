import { NextResponse } from "next/server";
import { calculateAnalyticsData } from "@/lib/analytics/calculator";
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
    const analytics = calculateAnalyticsData(leads, executions, mode);
    return NextResponse.json(analytics, {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
      },
    });
  } catch (error) {
    console.error("GET /api/analytics error:", error);
    return NextResponse.json(
      { error: "Failed to compute analytics." },
      { status: 500 }
    );
  }
}
