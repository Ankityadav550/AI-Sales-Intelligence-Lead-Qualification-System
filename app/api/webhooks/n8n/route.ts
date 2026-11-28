import { NextRequest, NextResponse } from "next/server";
import {
  handleCompletedCallback,
  handleFailedCallback,
} from "@/lib/n8n/callbackHandler";

export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  return NextResponse.json({
    ok: true,
    endpoint: "/api/webhooks/n8n",
    method: "POST",
  });
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const cloned = request.clone();
    const body = (await cloned.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;
    const status = String(
      body?.processingStatus ??
        body?.processing_status ??
        body?.workflow_status ??
        body?.workflowStatus ??
        body?.status ??
        ""
    )
      .trim()
      .toLowerCase();

    if (status === "failed" || status === "error" || body?.error || body?.errorMessage) {
      return await handleFailedCallback(request, "webhooks/n8n");
    }
    return await handleCompletedCallback(request, "webhooks/n8n");
  } catch (error) {
    console.error("POST /api/webhooks/n8n error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to process n8n callback." },
      { status: 500 }
    );
  }
}
