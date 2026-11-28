export type LeadCategory = "HOT" | "WARM" | "COLD" | "INVALID";

export type ProcessingStatus = "Submitted" | "Processing" | "Completed" | "Failed";

export type LeadStatus =
  | "New"
  | "Contacted"
  | "Meeting Scheduled"
  | "Proposal Sent"
  | "Converted"
  | "Lost";

export type NodeExecutionStatus =
  | "Waiting"
  | "Running"
  | "Completed"
  | "Failed"
  | "Skipped";

export interface Lead {
  id: string;
  name: string;
  company_name: string;
  website: string;
  email: string;
  phone: string;
  budget: string;
  requirement: string;
  additional_information: string;

  // Separate workflow processing status & sales CRM lifecycle status
  processing_status: ProcessingStatus;
  lead_status: LeadStatus;

  // Real n8n AI Analysis Fields (null when not returned by n8n)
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

  // Provenance & Execution Tracking
  raw_n8n_response: Record<string, unknown> | null;
  n8n_execution_id: string | null;
  workflow_started_at: string | null;
  workflow_completed_at: string | null;
  is_demo: boolean;

  created_at: string;
  updated_at: string;
}

export interface LeadCreateInput {
  name: string;
  companyName: string;
  website: string;
  email: string;
  phone?: string;
  industry?: string;
  budget: string;
  timeline?: string;
  requirement: string;
  additionalInformation?: string;
}

export interface EmailLog {
  id: string;
  lead_id: string;
  lead_name?: string;
  company_name?: string;
  recipient: string;
  email_type:
    | "Invalid Lead Email"
    | "HOT Lead Email"
    | "WARM Lead Email"
    | "COLD Lead Email";
  subject: string;
  body_preview: string;
  lead_category: LeadCategory;
  delivery_status:
    | "Simulated (Demo)"
    | "Triggered in n8n"
    | "Delivery Unconfirmed"
    | "Delivered"
    | "Failed";
  timestamp: string;
  is_demo: boolean;
}

export type ActivityEventType =
  | "Lead submitted"
  | "New lead received"
  | "Lead validated"
  | "Website analyzed"
  | "AI evaluation completed"
  | "Lead classified"
  | "Email sent"
  | "Telegram notification sent"
  | "Workflow error";

export interface ActivityEvent {
  id: string;
  lead_id: string | null;
  execution_id: string | null;
  event_type: ActivityEventType;
  title: string;
  description: string;
  lead_name: string | null;
  company_name: string | null;
  category: LeadCategory | null;
  is_demo: boolean;
  created_at: string;
}
