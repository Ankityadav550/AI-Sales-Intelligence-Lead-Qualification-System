import { NextRequest, NextResponse } from "next/server";
import { handleCompletedCallback } from "@/lib/n8n/callbackHandler";

export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  return NextResponse.json({
    ok: true,
    endpoint: "/api/webhooks/n8n/completed",
    method: "POST",
  });
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    return await handleCompletedCallback(request, "webhooks/n8n/completed");
  } catch (error) {
    console.error("POST /api/webhooks/n8n/completed error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to process completion callback." },
      { status: 500 }
    );
  }
}
