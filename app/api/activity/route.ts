import { NextRequest, NextResponse } from "next/server";
import { dbRepository } from "@/lib/database/repository";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") ?? 30) || 30));
    const [activities, emails] = await Promise.all([
      dbRepository.listActivities(limit),
      dbRepository.listEmailLogs(),
    ]);
    return NextResponse.json(
      { activities, emails },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
        },
      }
    );
  } catch (error) {
    console.error("GET /api/activity error:", error);
    return NextResponse.json(
      { error: "Failed to load activity feed." },
      { status: 500 }
    );
  }
}
