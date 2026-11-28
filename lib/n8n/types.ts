import type { LeadCategory, NodeExecutionStatus, ProcessingStatus } from "@/types/lead";
import type { WorkflowStageId } from "@/types/workflow";

export interface N8nOutboundPayload {
  leadId: string;
  executionId: string;
  callbackUrl: string;
  completedCallbackUrl: string;
  failedCallbackUrl: string;
  name: string;
  companyName: string;
  website: string;
  email: string;
  phone: string;
  contactNumber: string;
  budget: string;
  requirement: string;
  additionalInformation: string;
  // Compatibility aliases matching the existing n8n formTrigger fields
  Name: string;
  "Company Name": string;
  "Website Link": string;
  Email: string;
  "Contact Number": string;
  Budget: string;
  Requirement: string;
  "Additional Information": string;
}

export interface NormalizedN8nAnalysis {
  isAsyncAccepted: boolean;
  n8nExecutionId?: string;
  processingStatus: ProcessingStatus;
  workflowStatus: NodeExecutionStatus;
  currentStage: WorkflowStageId;
  errorMessage?: string;
  durationMs?: number;

  score: number | null;
  category: LeadCategory | null;
  company_summary: string | null;
  industry: string | null;
  products_services: string[];
  target_customers: string | null;
  company_size: string | null;
  ai_automation_opportunities: string[];
  business_fit: string | null;
  budget_assessment: string | null;
  requirement_analysis: string | null;
  website_analysis: string | null;
  recommended_solution: string | null;
  estimated_project_value: string | null;
  confidence: number | null;
  recommendation: string | null;
  reason_for_score: string | null;

  emailSent: boolean;
  emailSubject?: string;
  emailBody?: string;
  emailDeliveryStatus?:
    | "Triggered in n8n"
    | "Delivery Unconfirmed"
    | "Delivered"
    | "Failed";
  telegramNotified: boolean;
  rawResponse: Record<string, unknown>;
}
