import type { LeadCategory, NodeExecutionStatus } from "./lead";

export type { NodeExecutionStatus };

export type WorkflowStageId =
  | "lead_submitted"
  | "validation"
  | "invalid_storage"
  | "invalid_email"
  | "company_research"
  | "website_analysis"
  | "information_extraction"
  | "ai_lead_evaluation"
  | "lead_scoring"
  | "lead_routing"
  | "storage"
  | "email_communication"
  | "notification"
  | "completed";

export type TelemetrySource = "n8n_api" | "callback" | "estimated" | "simulated";

export interface WorkflowLog {
  id: string;
  lead_id: string;
  execution_id: string;
  stage: WorkflowStageId;
  node_name: string;
  status: NodeExecutionStatus;
  message: string;
  timestamp: string;
  duration: number | null;
  input_data: Record<string, unknown> | null;
  output_data: Record<string, unknown> | null;
}

export interface WorkflowExecution {
  id: string;
  lead_id: string;
  lead_name?: string;
  company_name?: string;
  category?: LeadCategory | null;
  score?: number | null;
  n8n_execution_id: string;
  status: NodeExecutionStatus;
  current_stage: WorkflowStageId;
  mode: "n8n" | "demo";
  telemetry_source: TelemetrySource;
  started_at: string;
  completed_at: string | null;
  duration: number | null;
  error_message: string | null;
  raw_execution_data: Record<string, unknown> | null;
  logs?: WorkflowLog[];
}

export type ConnectionStatus = "connected" | "disconnected" | "demo";

export interface WorkflowConnectionInfo {
  status: ConnectionStatus;
  n8nConfigured: boolean;
  webhookSecretConfigured: boolean;
  callbackSecretConfigured: boolean;
  n8nApiConfigured: boolean;
  databaseMode: "supabase" | "local";
  emailIntegrationConfigured: boolean;
  telegramIntegrationConfigured: boolean;
  sheetsIntegrationConfigured: boolean;
  lastSuccessfulExecution: string | null;
  message: string;
}
