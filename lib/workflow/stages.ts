import type { WorkflowStageId } from "@/types/workflow";

export interface WorkflowNodeMeta {
  id: WorkflowStageId;
  stageNumber: string;
  label: string;
  description: string;
  position: { x: number; y: number };
  isBranch?: boolean;
}

export const WORKFLOW_NODES_META: WorkflowNodeMeta[] = [
  {
    id: "lead_submitted",
    stageNumber: "Stage 1",
    label: "Lead Submitted",
    description:
      "Webhook / Form Trigger receives Name, Company, Website, Email, Phone, Budget, and Requirement.",
    position: { x: 40, y: 170 },
  },
  {
    id: "validation",
    stageNumber: "Stage 2",
    label: "Validation",
    description:
      "Validate Raw Data node checks URL, email format, and required fields.",
    position: { x: 280, y: 170 },
  },
  {
    id: "invalid_storage",
    stageNumber: "Branch",
    label: "Invalid Lead Storage",
    description: "Stores invalid submissions in the Unsatisfied Lead sheet.",
    position: { x: 280, y: 360 },
    isBranch: true,
  },
  {
    id: "invalid_email",
    stageNumber: "Branch",
    label: "Invalid Lead Email",
    description: "Sends missing/invalid data notice to the submitter.",
    position: { x: 520, y: 360 },
    isBranch: true,
  },
  {
    id: "company_research",
    stageNumber: "Stage 3",
    label: "Company Research",
    description: "Fetches company website content via Jina Reader / HTTP Request.",
    position: { x: 520, y: 170 },
  },
  {
    id: "website_analysis",
    stageNumber: "Stage 4",
    label: "Website Analysis",
    description: "Checks website accessibility, credibility, and online presence.",
    position: { x: 760, y: 170 },
  },
  {
    id: "information_extraction",
    stageNumber: "Stage 5",
    label: "Information Extraction",
    description:
      "Groq Information Extractor extracts Summary, Industry, Products/Services, Target Customers, Company Size, and AI Opportunities.",
    position: { x: 1000, y: 170 },
  },
  {
    id: "ai_lead_evaluation",
    stageNumber: "Stage 6",
    label: "AI Lead Evaluation",
    description:
      "AI Lead Evaluation Engine evaluates Business Fit, Budget Feasibility, and Requirement Quality.",
    position: { x: 1240, y: 170 },
  },
  {
    id: "lead_scoring",
    stageNumber: "Stage 7",
    label: "Lead Scoring",
    description:
      "Structured Output Parser assigns 1–10 score, confidence, and estimated project value.",
    position: { x: 1480, y: 170 },
  },
  {
    id: "lead_routing",
    stageNumber: "Stage 8",
    label: "HOT/WARM/COLD Routing",
    description:
      "Switch node routes leads into HOT (9–10), WARM (7–8), or COLD (1–6) paths.",
    position: { x: 1720, y: 170 },
  },
  {
    id: "storage",
    stageNumber: "Stage 9",
    label: "Storage",
    description:
      "Persists classified lead into the designated Google Sheets tab and PostgreSQL.",
    position: { x: 1960, y: 170 },
  },
  {
    id: "email_communication",
    stageNumber: "Stage 10",
    label: "Email Communication",
    description:
      "Gmail node sends tailored HOT, WARM, or COLD outreach email.",
    position: { x: 2200, y: 170 },
  },
  {
    id: "notification",
    stageNumber: "Stage 11",
    label: "Notification",
    description: "Telegram node alerts the agency admin with lead summary.",
    position: { x: 2440, y: 170 },
  },
  {
    id: "completed",
    stageNumber: "Stage 12",
    label: "Completed",
    description:
      "Finalizes workflow response/callback and updates the live dashboard.",
    position: { x: 2680, y: 170 },
  },
];
