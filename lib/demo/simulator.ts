import { parseBudgetNumber } from "@/lib/utils";
import type {
  ActivityEvent,
  EmailLog,
  Lead,
  LeadCategory,
  LeadCreateInput,
} from "@/types/lead";
import type { WorkflowExecution, WorkflowLog, WorkflowStageId } from "@/types/workflow";

interface IndustryProfile {
  industry: string;
  products: string[];
  targetCustomers: string;
  opportunities: string[];
  solution: string;
}

const INDUSTRY_KEYWORDS: Array<{ keywords: string[]; profile: IndustryProfile }> = [
  {
    keywords: ["saas", "software", "cloud", "crm", "platform", "api", "app", "analytics"],
    profile: {
      industry: "SaaS",
      products: ["Cloud Software Platform", "API & Workflow Integrations"],
      targetCustomers: "B2B product, operations, and revenue teams",
      opportunities: [
        "AI inbound trial qualification & lead scoring",
        "Automated CRM enrichment and routing",
      ],
      solution: "Autonomous AI SDR + CRM Lead Qualification Pipeline",
    },
  },
  {
    keywords: ["clinic", "health", "medical", "hospital", "doctor", "patient", "diagnostic"],
    profile: {
      industry: "Healthcare",
      products: ["Patient Care Services", "Diagnostic & Consultation Portal"],
      targetCustomers: "Patients, families, and corporate wellness clients",
      opportunities: [
        "WhatsApp & web AI appointment scheduling triage",
        "Automated pre-visit intake summarization",
      ],
      solution: "AI Patient Intake & Omnichannel Appointment Concierge",
    },
  },
  {
    keywords: ["shop", "store", "ecommerce", "e-commerce", "shopify", "d2c", "order", "cart"],
    profile: {
      industry: "E-commerce",
      products: ["Online Retail Storefront", "Direct-to-Consumer Catalog"],
      targetCustomers: "Online retail shoppers",
      opportunities: [
        "AI order-tracking & returns resolution chatbot",
        "Automated WhatsApp abandoned-cart recovery",
      ],
      solution: "E-commerce AI Support Deflection & Cart Recovery Agent",
    },
  },
];

function inferIndustryProfile(input: LeadCreateInput): IndustryProfile {
  const haystack = `${input.companyName} ${input.website} ${input.requirement}`.toLowerCase();
  for (const entry of INDUSTRY_KEYWORDS) {
    if (entry.keywords.some((kw) => haystack.includes(kw))) {
      return entry.profile;
    }
  }
  return {
    industry: "Consulting",
    products: ["B2B Services & Advisory"],
    targetCustomers: "Small and mid-market business decision makers",
    opportunities: [
      "AI inbound lead qualification & routing",
      "Automated proposal & status report drafting",
    ],
    solution: "Custom AI Lead Qualification & Workflow Automation Suite",
  };
}

export interface DemoSimulationOutput {
  lead: Lead;
  execution: WorkflowExecution;
  logs: WorkflowLog[];
  email: EmailLog;
  activities: ActivityEvent[];
}

export function simulateDemoQualification(
  input: LeadCreateInput,
  leadId: string,
  executionId: string
): DemoSimulationOutput {
  const budgetNum = parseBudgetNumber(input.budget);
  const reqWords = input.requirement.trim().split(/\s+/).length;
  const profile = inferIndustryProfile(input);

  let score = 4;
  if (budgetNum >= 300000) score += 4;
  else if (budgetNum >= 150000) score += 3;
  else if (budgetNum >= 80000) score += 2;
  else if (budgetNum >= 40000) score += 1;
  if (reqWords >= 14) score += 2;
  else if (reqWords >= 8) score += 1;
  score = Math.max(1, Math.min(10, score));

  const category: LeadCategory =
    score >= 9 ? "HOT" : score >= 7 ? "WARM" : "COLD";
  const confidence = Number((0.76 + Math.min(0.2, score * 0.02)).toFixed(2));
  const companySize =
    budgetNum >= 350000
      ? "Medium Business"
      : budgetNum >= 120000
      ? "Small Business"
      : "Startup";

  const estimatedValue =
    category === "HOT"
      ? "₹2,50,000 - ₹4,50,000"
      : category === "WARM"
      ? "₹1,10,000 - ₹1,80,000"
      : "₹40,000 - ₹75,000";

  const now = new Date();
  const createdAt = now.toISOString();

  const lead: Lead = {
    id: leadId,
    name: input.name,
    company_name: input.companyName,
    website: input.website,
    email: input.email,
    phone: input.phone ?? "",
    budget: input.budget,
    requirement: input.requirement,
    additional_information: input.additionalInformation ?? "",
    processing_status: "Completed",
    lead_status: "New",
    score,
    category,
    company_summary: `[Demo Mode Simulation] ${input.companyName} operates in the ${profile.industry} sector. Connect N8N_WEBHOOK_URL to analyze real website content.`,
    industry: profile.industry,
    products_services: profile.products,
    target_customers: profile.targetCustomers,
    company_size: companySize,
    ai_automation_opportunities: profile.opportunities,
    business_fit:
      score >= 6
        ? "Simulated positive fit (Demo Mode)"
        : "Simulated low fit (Demo Mode)",
    budget_assessment: `[Demo Mode] Submitted budget (${input.budget}) evaluated against ${profile.industry} scope.`,
    requirement_analysis: `[Demo Mode] Requirement (${reqWords} words) evaluated for automation feasibility.`,
    website_analysis: `[Demo Mode] No live website scrape performed. Connect n8n to run Jina Reader extraction.`,
    recommended_solution: profile.solution,
    estimated_project_value: estimatedValue,
    confidence,
    recommendation:
      category === "HOT"
        ? "[Demo] Schedule discovery call within 24 hours."
        : category === "WARM"
        ? "[Demo] Send scoped Phase 1 proposal."
        : "[Demo] Place into automated nurture sequence.",
    reason_for_score: `[Demo Mode Simulation] Scored ${score}/10 based on submitted budget and requirement length.`,
    raw_n8n_response: null,
    n8n_execution_id: executionId,
    workflow_started_at: createdAt,
    workflow_completed_at: createdAt,
    is_demo: true,
    created_at: createdAt,
    updated_at: createdAt,
  };

  const stages: Array<{
    stage: WorkflowStageId;
    node: string;
    msg: string;
    duration: number;
  }> = [
    { stage: "lead_submitted", node: "Lead Submitted (Demo)", msg: `Submitted ${input.companyName}`, duration: 90 },
    { stage: "validation", node: "Validation", msg: "Validated form inputs", duration: 80 },
    { stage: "company_research", node: "Company Research (Simulated)", msg: "Simulated step — no live HTTP scrape in Demo Mode", duration: 480 },
    { stage: "website_analysis", node: "Website Analysis (Simulated)", msg: "Simulated website check", duration: 310 },
    { stage: "information_extraction", node: "Information Extraction (Simulated)", msg: `Simulated extraction: ${profile.industry}`, duration: 420 },
    { stage: "ai_lead_evaluation", node: "AI Lead Evaluation (Simulated)", msg: "Simulated AI scoring (n8n not connected)", duration: 540 },
    { stage: "lead_scoring", node: "Lead Scoring (Simulated)", msg: `Demo score: ${score}/10`, duration: 100 },
    { stage: "lead_routing", node: "HOT/WARM/COLD Routing", msg: `Routed to ${category}`, duration: 60 },
    { stage: "storage", node: "Storage", msg: "Saved demo record locally", duration: 120 },
    { stage: "email_communication", node: "Email Communication (Simulated)", msg: "Generated Demo Email preview (not transmitted)", duration: 140 },
    { stage: "notification", node: "Notification (Simulated)", msg: "Logged Demo Notification", duration: 90 },
    { stage: "completed", node: "Completed", msg: "Simulated execution finished", duration: 40 },
  ];

  let cursor = now.getTime();
  const logs: WorkflowLog[] = stages.map((s, idx) => {
    const ts = new Date(cursor).toISOString();
    cursor += s.duration;
    return {
      id: `${executionId}-log-${idx + 1}`,
      lead_id: leadId,
      execution_id: executionId,
      stage: s.stage,
      node_name: s.node,
      status: "Completed",
      message: s.msg,
      timestamp: ts,
      duration: s.duration,
      input_data: idx === 0 ? { leadId, email: input.email } : null,
      output_data: s.stage === "lead_scoring" ? { score, category, simulated: true } : null,
    };
  });

  const totalDuration = stages.reduce((acc, s) => acc + s.duration, 0);
  const completedAt = new Date(now.getTime() + totalDuration).toISOString();

  const execution: WorkflowExecution = {
    id: crypto.randomUUID(),
    lead_id: leadId,
    lead_name: input.name,
    company_name: input.companyName,
    category,
    score,
    n8n_execution_id: executionId,
    status: "Completed",
    current_stage: "completed",
    mode: "demo",
    telemetry_source: "simulated",
    started_at: createdAt,
    completed_at: completedAt,
    duration: totalDuration,
    error_message: null,
    raw_execution_data: null,
  };

  const emailType: EmailLog["email_type"] =
    category === "HOT"
      ? "HOT Lead Email"
      : category === "WARM"
      ? "WARM Lead Email"
      : "COLD Lead Email";

  const email: EmailLog = {
    id: crypto.randomUUID(),
    lead_id: leadId,
    lead_name: input.name,
    company_name: input.companyName,
    recipient: input.email,
    email_type: emailType,
    subject: `[Demo] Inquiry Received for ${input.companyName}`,
    body_preview: `Hi ${input.name},\n\n[Demo Mode Preview — No real email was sent]\n\nScore: ${score}/10 (${category})\nRecommended Solution: ${profile.solution}`,
    lead_category: category,
    delivery_status: "Simulated (Demo)",
    timestamp: completedAt,
    is_demo: true,
  };

  const activities: ActivityEvent[] = [
    {
      id: crypto.randomUUID(),
      lead_id: leadId,
      execution_id: executionId,
      event_type: "Lead submitted",
      title: "Demo lead submitted",
      description: `${input.name} (${input.companyName}) queued in Demo Mode`,
      lead_name: input.name,
      company_name: input.companyName,
      category,
      is_demo: true,
      created_at: logs[0].timestamp,
    },
    {
      id: crypto.randomUUID(),
      lead_id: leadId,
      execution_id: executionId,
      event_type: "AI evaluation completed",
      title: "Simulated AI evaluation completed",
      description: `Demo score ${score}/10 (${category})`,
      lead_name: input.name,
      company_name: input.companyName,
      category,
      is_demo: true,
      created_at: logs[6].timestamp,
    },
  ];

  return { lead, execution, logs, email, activities };
}
