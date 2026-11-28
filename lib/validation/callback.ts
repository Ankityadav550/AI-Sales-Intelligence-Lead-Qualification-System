import { z } from "zod";

const flexibleText = z
  .union([z.string(), z.number(), z.boolean(), z.null()])
  .optional();

const flexibleArrayOrText = z
  .union([z.array(z.string()), z.string(), z.null()])
  .optional();

const optionalId = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v && v.length > 0 ? v : undefined));

export const n8nCompletedCallbackSchema = z
  .object({
    leadId: optionalId,
    lead_id: optionalId,
    executionId: optionalId,
    execution_id: optionalId,
    n8n_execution_id: optionalId,
    n8nExecutionId: optionalId,
    email: optionalId,

    status: z.string().optional(),
    processingStatus: z.string().optional(),
    processing_status: z.string().optional(),
    workflow_status: z.string().optional(),
    workflowStatus: z.string().optional(),

    score: z.union([z.number(), z.string(), z.null()]).optional(),
    lead_score: z.union([z.number(), z.string(), z.null()]).optional(),
    leadScore: z.union([z.number(), z.string(), z.null()]).optional(),
    aiScore: z.union([z.number(), z.string(), z.null()]).optional(),

    category: z.string().nullable().optional(),
    lead_category: z.string().nullable().optional(),
    leadCategory: z.string().nullable().optional(),
    lead_type: z.string().nullable().optional(),
    leadType: z.string().nullable().optional(),

    companySummary: flexibleText,
    company_summary: flexibleText,
    industry: flexibleText,
    productsServices: flexibleArrayOrText,
    products_services: flexibleArrayOrText,
    targetCustomers: flexibleText,
    target_customers: flexibleText,
    companySize: flexibleText,
    company_size: flexibleText,
    automationOpportunities: flexibleArrayOrText,
    aiAutomationOpportunities: flexibleArrayOrText,
    ai_automation_opportunities: flexibleArrayOrText,

    businessFit: flexibleText,
    business_fit: flexibleText,
    budgetAssessment: flexibleText,
    budget_assessment: flexibleText,
    requirementAnalysis: flexibleText,
    requirement_analysis: flexibleText,
    websiteAnalysis: flexibleText,
    website_analysis: flexibleText,
    recommendedSolution: flexibleText,
    recommended_solution: flexibleText,
    estimatedProjectValue: flexibleText,
    estimated_project_value: flexibleText,
    projectValue: flexibleText,
    confidence: z.union([z.number(), z.string(), z.null()]).optional(),
    confidenceScore: z.union([z.number(), z.string(), z.null()]).optional(),
    confidence_score: z.union([z.number(), z.string(), z.null()]).optional(),
    recommendation: flexibleText,
    reasonForScore: flexibleText,
    reason_for_score: flexibleText,

    duration: z.union([z.number(), z.string()]).optional(),
    executionDuration: z.union([z.number(), z.string()]).optional(),
    execution_duration: z.union([z.number(), z.string()]).optional(),

    email_sent: z.boolean().optional(),
    emailSent: z.boolean().optional(),
    telegram_notified: z.boolean().optional(),
    telegramNotified: z.boolean().optional(),
  })
  .passthrough()
  .refine(
    (data) =>
      Boolean(
        data.leadId ||
          data.lead_id ||
          data.executionId ||
          data.execution_id ||
          data.n8n_execution_id ||
          data.n8nExecutionId ||
          data.email
      ),
    {
      message:
        "Callback payload must include leadId, executionId, or email to identify the lead.",
    }
  );

export const n8nFailedCallbackSchema = z
  .object({
    leadId: optionalId,
    lead_id: optionalId,
    executionId: optionalId,
    execution_id: optionalId,
    n8n_execution_id: optionalId,
    email: optionalId,
    status: z.string().optional(),
    processingStatus: z.string().optional(),
    processing_status: z.string().optional(),
    error: flexibleText,
    errorMessage: flexibleText,
    error_message: flexibleText,
    nodeName: flexibleText,
    node_name: flexibleText,
    source: flexibleText,
    timestamp: flexibleText,
    stage: flexibleText,
  })
  .passthrough()
  .refine(
    (data) => {
      const hasIdentifier = Boolean(
        data.leadId ||
          data.lead_id ||
          data.executionId ||
          data.execution_id ||
          data.n8n_execution_id ||
          data.email
      );
      const hasErrorContext = Boolean(
        data.error ||
          data.errorMessage ||
          data.error_message ||
          ["failed", "error"].includes(
            String(
              data.processingStatus ?? data.processing_status ?? data.status ?? ""
            )
              .trim()
              .toLowerCase()
          )
      );
      return hasIdentifier || hasErrorContext;
    },
    {
      message:
        "Failure callback payload must include leadId/executionId/email or a failure status/errorMessage.",
    }
  );
