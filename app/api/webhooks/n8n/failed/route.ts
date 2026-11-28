import { NextRequest, NextResponse } from "next/server";
import { handleFailedCallback } from "@/lib/n8n/callbackHandler";

export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  return NextResponse.json({
    ok: true,
    endpoint: "/api/webhooks/n8n/failed",
    method: "POST",
  });
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    return await handleFailedCallback(request, "webhooks/n8n/failed");
  } catch (error) {
    console.error("POST /api/webhooks/n8n/failed error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to process failure callback." },
      { status: 500 }
    );
  }
}
