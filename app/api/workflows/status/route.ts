import { NextResponse } from "next/server";
import { dbRepository, isSupabaseConfigured } from "@/lib/database/repository";
import { getEnvConnectionConfig, testN8nConnection } from "@/lib/n8n/client";
import type { WorkflowConnectionInfo } from "@/types/workflow";

export const dynamic = "force-dynamic";

async function buildConnectionInfo(
  performLiveProbe = false
): Promise<WorkflowConnectionInfo> {
  const env = getEnvConnectionConfig();
  const lastSuccess = await dbRepository.getLastCompletedExecutionAt();

  if (!env.n8nConfigured) {
    return {
      status: "demo",
      n8nConfigured: false,
      webhookSecretConfigured: env.webhookSecretConfigured,
      callbackSecretConfigured: env.callbackSecretConfigured,
      n8nApiConfigured: env.n8nApiConfigured,
      databaseMode: isSupabaseConfigured() ? "supabase" : "local",
      emailIntegrationConfigured: env.emailIntegrationConfigured,
      telegramIntegrationConfigured: env.telegramIntegrationConfigured,
      sheetsIntegrationConfigured: env.sheetsIntegrationConfigured,
      lastSuccessfulExecution: lastSuccess,
      message:
        "Operating in Demo Mode. Configure N8N_WEBHOOK_URL on the server to connect your live n8n workflow.",
    };
  }

  if (performLiveProbe) {
    const probe = await testN8nConnection();
    return {
      status: probe.status,
      n8nConfigured: true,
      webhookSecretConfigured: env.webhookSecretConfigured,
      callbackSecretConfigured: env.callbackSecretConfigured,
      n8nApiConfigured: env.n8nApiConfigured,
      databaseMode: isSupabaseConfigured() ? "supabase" : "local",
      emailIntegrationConfigured: env.emailIntegrationConfigured,
      telegramIntegrationConfigured: env.telegramIntegrationConfigured,
      sheetsIntegrationConfigured: env.sheetsIntegrationConfigured,
      lastSuccessfulExecution: lastSuccess,
      message:
        probe.latencyMs !== null
          ? `${probe.message} (${probe.latencyMs}ms)`
          : probe.message,
    };
  }

  return {
    status: "connected",
    n8nConfigured: true,
    webhookSecretConfigured: env.webhookSecretConfigured,
    callbackSecretConfigured: env.callbackSecretConfigured,
    n8nApiConfigured: env.n8nApiConfigured,
    databaseMode: isSupabaseConfigured() ? "supabase" : "local",
    emailIntegrationConfigured: env.emailIntegrationConfigured,
    telegramIntegrationConfigured: env.telegramIntegrationConfigured,
    sheetsIntegrationConfigured: env.sheetsIntegrationConfigured,
    lastSuccessfulExecution: lastSuccess,
    message: "n8n webhook URL is configured on the server.",
  };
}

export async function GET() {
  try {
    const info = await buildConnectionInfo(false);
    return NextResponse.json(info);
  } catch (error) {
    console.error("GET /api/workflows/status error:", error);
    return NextResponse.json(
      { error: "Failed to check workflow connection status." },
      { status: 500 }
    );
  }
}

export async function POST() {
  try {
    const info = await buildConnectionInfo(true);
    return NextResponse.json(info);
  } catch (error) {
    console.error("POST /api/workflows/status error:", error);
    return NextResponse.json(
      { error: "Failed to test workflow connection." },
      { status: 500 }
    );
  }
}
