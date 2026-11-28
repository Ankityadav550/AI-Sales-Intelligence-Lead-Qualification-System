export interface AgencyServiceItem {
  id: string;
  title: string;
  shortDescription: string;
  fullDescription: string;
  iconName:
    | "Bot"
    | "Workflow"
    | "MessageSquare"
    | "DatabaseZap"
    | "BarChart3"
    | "Cpu";
  capabilities: string[];
  deliverables: string[];
}

export const AGENCY_BRAND = {
  name: "VanguardFlow AI",
  tagline: "AI Automation Agency",
  summary:
    "We design production-grade AI agents, workflow automation, and intelligent business systems that eliminate repetitive work and accelerate operations.",
};

export const AGENCY_SERVICES: AgencyServiceItem[] = [
  {
    id: "ai-agents",
    title: "AI Agents",
    shortDescription:
      "Intelligent agents that automate repetitive tasks and assist business operations.",
    fullDescription:
      "Deploy task-specific autonomous AI agents capable of reading context, researching accounts, drafting structured outputs, invoking APIs, and routing decisions with human oversight.",
    iconName: "Bot",
    capabilities: [
      "Multi-step reasoning and tool orchestration",
      "Automated prospect research & enrichment",
      "Structured JSON extraction & classification",
      "Human-in-the-loop escalation guardrails",
    ],
    deliverables: [
      "Custom agent prompt & evaluation architecture",
      "Connected API tools and retrieval pipelines",
      "Execution audit trail & observability hooks",
    ],
  },
  {
    id: "workflow-automation",
    title: "Workflow Automation",
    shortDescription:
      "Connect applications and eliminate repetitive manual workflows.",
    fullDescription:
      "Unify disconnected SaaS tools, spreadsheets, webhooks, and databases into resilient automated pipelines orchestrated end-to-end.",
    iconName: "Workflow",
    capabilities: [
      "Webhook & event-driven backend orchestration",
      "Automated document and form intake processing",
      "Cross-platform data synchronization",
      "Retry logic and failure alerting",
    ],
    deliverables: [
      "Production n8n & API integration workflows",
      "Error-handling and webhook callback layers",
      "Operational runbook and monitoring views",
    ],
  },
  {
    id: "ai-chatbots",
    title: "AI Chatbots",
    shortDescription:
      "Deploy AI-powered customer support and sales assistants.",
    fullDescription:
      "Build responsive conversational assistants trained on your approved product documentation, FAQs, and qualification logic to engage visitors around the clock.",
    iconName: "MessageSquare",
    capabilities: [
      "Context-aware customer support triage",
      "Guided sales discovery & lead capture",
      "Knowledge base grounding with source citations",
      "Seamless handoff to live team members",
    ],
    deliverables: [
      "Web chat assistant & backend API orchestration",
      "Curated knowledge indexing workflow",
      "Escalation triggers to email, CRM, or Slack/Telegram",
    ],
  },
  {
    id: "crm-automation",
    title: "CRM Automation",
    shortDescription:
      "Automate lead management, follow-ups, and customer lifecycle workflows.",
    fullDescription:
      "Turn raw inbound inquiries into structured CRM opportunities automatically—complete with enrichment, prioritization, tailored outreach drafts, and team alerts.",
    iconName: "DatabaseZap",
    capabilities: [
      "Instant inbound lead enrichment and scoring",
      "Priority routing based on budget and fit",
      "Automated personalized follow-up sequences",
      "Unified activity timeline and pipeline tracking",
    ],
    deliverables: [
      "Lead capture & CRM synchronization pipelines",
      "Tiered routing rules (HOT / WARM / COLD)",
      "Real-time internal sales notification flows",
    ],
  },
  {
    id: "ai-business-intelligence",
    title: "AI Business Intelligence",
    shortDescription:
      "Extract insights and improve business decision-making.",
    fullDescription:
      "Transform unstructured calls, support tickets, web presence data, and operational logs into clear executive dashboards and actionable summaries.",
    iconName: "BarChart3",
    capabilities: [
      "Automated executive summaries and briefs",
      "Customer intent and pipeline trend tracking",
      "Operational bottleneck identification",
      "Structured scoring frameworks across data sources",
    ],
    deliverables: [
      "Normalized analytics schemas & reporting pipelines",
      "Custom command-center dashboards",
      "Scheduled digest and anomaly notifications",
    ],
  },
  {
    id: "custom-ai-solutions",
    title: "Custom AI Solutions",
    shortDescription:
      "Build tailored AI systems based on business requirements.",
    fullDescription:
      "Architect bespoke full-stack AI applications, internal portals, and model evaluation workflows engineered around your proprietary operational processes.",
    iconName: "Cpu",
    capabilities: [
      "Full-stack Next.js portals + AI backends",
      "Custom validation & schema enforcement",
      "Private database & webhook security layers",
      "Vendor-agnostic LLM routing architecture",
    ],
    deliverables: [
      "Tailored technical blueprint and source code",
      "Secure API authentication and data pipelines",
      "Deployment support & iterative tuning",
    ],
  },
];

export const PROCESS_STEPS = [
  {
    step: "01",
    title: "Discover",
    description:
      "Understand the business and its problems across manual workflows, customer touchpoints, and internal bottlenecks.",
  },
  {
    step: "02",
    title: "Strategize",
    description:
      "Identify high-leverage automation opportunities, define data boundaries, and select reliable AI and integration architectures.",
  },
  {
    step: "03",
    title: "Build",
    description:
      "Develop, integrate, and test production AI agents, APIs, and workflow pipelines with validation and observability.",
  },
  {
    step: "04",
    title: "Optimize",
    description:
      "Monitor execution quality, refine prompts and routing rules, and scale automation safely as operations grow.",
  },
] as const;

export const AGENCY_BENEFITS = [
  {
    title: "Reduce manual work",
    description:
      "Eliminate repetitive copy-pasting, triage, and data entry across spreadsheets, forms, and SaaS tools.",
  },
  {
    title: "Faster response times",
    description:
      "Evaluate incoming inquiries and trigger tailored follow-ups within moments rather than waiting on manual review.",
  },
  {
    title: "Better operational efficiency",
    description:
      "Connect sales, operations, and internal alerts into cohesive workflows with consistent execution standards.",
  },
  {
    title: "Scalable workflows",
    description:
      "Handle higher lead and ticket volume cleanly without linearly adding manual coordination overhead.",
  },
  {
    title: "Improved customer experience",
    description:
      "Deliver timely, relevant communication and structured onboarding experiences from the first interaction.",
  },
  {
    title: "Data-driven decisions",
    description:
      "Capture structured intelligence on demand, requirements, and pipeline readiness directly inside your dashboard.",
  },
] as const;

export const AGENCY_INDUSTRIES = [
  {
    name: "E-commerce",
    focus: "Order support automation, catalog enrichment, and post-purchase customer workflows.",
  },
  {
    name: "SaaS",
    focus: "Inbound demo qualification, onboarding orchestration, and account research pipelines.",
  },
  {
    name: "Finance",
    focus: "Structured document intake, client request routing, and internal reporting workflows.",
  },
  {
    name: "Healthcare",
    focus: "Administrative scheduling coordination, inquiry triage, and operational workflow streamlining.",
  },
  {
    name: "Real Estate",
    focus: "Property inquiry qualification, CRM updates, and instant prospect follow-up workflows.",
  },
  {
    name: "Professional Services",
    focus: "Proposal intake analysis, client scoping automation, and resource coordination.",
  },
] as const;
