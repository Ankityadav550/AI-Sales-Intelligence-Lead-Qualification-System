import type { ActivityEvent, EmailLog, Lead } from "@/types/lead";
import type { WorkflowExecution, WorkflowLog, WorkflowStageId } from "@/types/workflow";

export interface SeedDataset {
  leads: Lead[];
  executions: WorkflowExecution[];
  workflowLogs: WorkflowLog[];
  emailLogs: EmailLog[];
  activities: ActivityEvent[];
}

const BASE_TIME = new Date("2026-11-25T14:30:00.000Z").getTime();
const hoursAgo = (h: number) => new Date(BASE_TIME - h * 3600_000).toISOString();

const DEMO_LEADS: Lead[] = [
  {
    id: "10000000-0000-4000-8000-000000000001",
    name: "Aarav Mehta",
    company_name: "PulseCloud SaaS",
    website: "https://pulsecloud.io",
    email: "aarav.mehta@pulsecloud.io",
    phone: "+91 98204 51209",
    budget: "450000",
    requirement:
      "End-to-end AI SDR & inbound lead qualification pipeline integrated with HubSpot, automated product onboarding concierge, and Slack escalation for enterprise trials.",
    additional_information: "Currently using HubSpot Professional and Slack.",
    processing_status: "Completed",
    lead_status: "Meeting Scheduled",
    score: 10,
    category: "HOT",
    company_summary:
      "PulseCloud SaaS provides B2B observability and workflow telemetry for fast-growing engineering teams across India and Southeast Asia.",
    industry: "SaaS",
    products_services: [
      "Cloud Infrastructure Telemetry",
      "Incident Alerting Engine",
      "Deployment Analytics Suite",
    ],
    target_customers: "Mid-market & Enterprise DevOps and Engineering Leaders",
    company_size: "Medium Business",
    ai_automation_opportunities: [
      "AI-powered inbound trial qualification & lead scoring",
      "Automated HubSpot CRM enrichment & routing",
      "24/7 AI technical onboarding assistant",
    ],
    business_fit: "Strong fit — active B2B SaaS platform with high inbound trial volume.",
    budget_assessment:
      "Allocated budget of ₹4,50,000 strongly supports a multi-agent AI SDR and HubSpot sync.",
    requirement_analysis:
      "Clear scope with defined CRM integration targets (HubSpot, Slack) and measurable KPIs.",
    website_analysis:
      "Modern SaaS web presence with transparent pricing, enterprise case studies, and changelog.",
    recommended_solution: "Autonomous AI SDR + HubSpot Lead Routing & Onboarding Agent",
    estimated_project_value: "₹3,50,000 - ₹4,50,000",
    confidence: 0.96,
    recommendation:
      "Schedule a technical discovery call within 12 hours and present the HubSpot + AI SDR blueprint.",
    reason_for_score:
      "High-intent SaaS buyer with ₹4,50,000 budget, immediate CRM automation needs, and strong digital maturity.",
    raw_n8n_response: null,
    n8n_execution_id: "demo-exec-0001",
    workflow_started_at: hoursAgo(3),
    workflow_completed_at: hoursAgo(3),
    is_demo: true,
    created_at: hoursAgo(3),
    updated_at: hoursAgo(2),
  },
  {
    id: "10000000-0000-4000-8000-000000000002",
    name: "Dr. Priya Nair",
    company_name: "MedVantage Clinics",
    website: "https://medvantagecare.com",
    email: "priya.nair@medvantagecare.com",
    phone: "+91 98450 22319",
    budget: "380000",
    requirement:
      "WhatsApp & web AI appointment triage agent, automated patient intake pre-screening, and follow-up reminder workflows synced with our clinic EHR.",
    additional_information: "14 clinic branches across Bengaluru and Hyderabad.",
    processing_status: "Completed",
    lead_status: "Proposal Sent",
    score: 9,
    category: "HOT",
    company_summary:
      "MedVantage Clinics operates a network of 14 multi-specialty outpatient centers offering diagnostics, preventive care, and specialist consultations.",
    industry: "Healthcare",
    products_services: [
      "Outpatient Specialist Consultations",
      "Diagnostic Lab Services",
      "Preventive Health Packages",
    ],
    target_customers: "Urban families and corporate wellness programs",
    company_size: "Medium Business",
    ai_automation_opportunities: [
      "AI WhatsApp appointment booking & rescheduling agent",
      "Pre-visit symptom intake summarization",
      "Automated post-consultation follow-up reminders",
    ],
    business_fit: "Strong fit — multi-branch healthcare operator with repetitive booking traffic.",
    budget_assessment:
      "Budget of ₹3,80,000 aligns well with a multi-channel WhatsApp + web triage automation rollout.",
    requirement_analysis:
      "High operational ROI problem with clear integration boundaries.",
    website_analysis:
      "Well-structured healthcare portal featuring doctor directories and online booking flows.",
    recommended_solution: "Omnichannel AI Patient Intake & WhatsApp Scheduling Concierge",
    estimated_project_value: "₹2,80,000 - ₹3,80,000",
    confidence: 0.93,
    recommendation:
      "Prioritize discovery call with clinic operations head and demo intake flow.",
    reason_for_score:
      "Multi-branch healthcare operator with strong budget, urgent scheduling bottleneck, and clear ROI.",
    raw_n8n_response: null,
    n8n_execution_id: "demo-exec-0002",
    workflow_started_at: hoursAgo(9),
    workflow_completed_at: hoursAgo(9),
    is_demo: true,
    created_at: hoursAgo(9),
    updated_at: hoursAgo(5),
  },
  {
    id: "10000000-0000-4000-8000-000000000003",
    name: "Rohan Deshmukh",
    company_name: "Velora Commerce",
    website: "https://veloracommerce.in",
    email: "rohan@veloracommerce.in",
    phone: "+91 98111 77432",
    budget: "320000",
    requirement:
      "AI order-status & returns resolution chatbot for Shopify Plus, automated abandoned cart WhatsApp recovery, and AI ticket classification in Gorgias.",
    additional_information: "25,000+ monthly D2C orders.",
    processing_status: "Completed",
    lead_status: "Converted",
    score: 9,
    category: "HOT",
    company_summary:
      "Velora Commerce is a high-volume D2C home and lifestyle brand shipping 25,000+ monthly orders across India on Shopify Plus.",
    industry: "E-commerce",
    products_services: [
      "D2C Home & Lifestyle Goods",
      "Subscription Refill Kits",
      "Express Pan-India Delivery",
    ],
    target_customers: "Millennial & Gen-Z online shoppers across Tier 1 & Tier 2 cities",
    company_size: "Medium Business",
    ai_automation_opportunities: [
      "WISMO (Where Is My Order) AI self-service bot",
      "Automated return/exchange eligibility workflow",
      "Personalized WhatsApp cart abandonment sequences",
    ],
    business_fit: "Strong fit — high support ticket volume with clear Shopify/Gorgias stack.",
    budget_assessment:
      "₹3,20,000 budget is realistic for Shopify Plus + WhatsApp + Gorgias AI automation.",
    requirement_analysis:
      "Specific e-commerce pain points with direct impact on support deflection.",
    website_analysis:
      "Polished D2C storefront with high product catalog depth and fast checkout.",
    recommended_solution: "Shopify AI Support Deflection & WhatsApp Revenue Recovery System",
    estimated_project_value: "₹2,40,000 - ₹3,20,000",
    confidence: 0.94,
    recommendation:
      "Send Shopify automation ROI calculator and book a scoping call within 24 hours.",
    reason_for_score:
      "High order volume D2C brand with well-defined Shopify/Gorgias stack and healthy budget.",
    raw_n8n_response: null,
    n8n_execution_id: "demo-exec-0003",
    workflow_started_at: hoursAgo(18),
    workflow_completed_at: hoursAgo(18),
    is_demo: true,
    created_at: hoursAgo(18),
    updated_at: hoursAgo(6),
  },
  {
    id: "10000000-0000-4000-8000-000000000004",
    name: "Vikramaditya Kapoor",
    company_name: "ApexBuild Realty",
    website: "https://apexbuildrealty.com",
    email: "v.kapoor@apexbuildrealty.com",
    phone: "+91 99200 84110",
    budget: "500000",
    requirement:
      "AI property-matching voice/chat assistant for Meta & Google ad leads, automated site-visit scheduling, and CRM lead scoring across 6 luxury towers.",
    additional_information: "",
    processing_status: "Completed",
    lead_status: "Contacted",
    score: 9,
    category: "HOT",
    company_summary:
      "ApexBuild Realty is a commercial and luxury residential developer managing multi-crore developments in Mumbai and Pune.",
    industry: "Real Estate",
    products_services: [
      "Luxury Residential Developments",
      "Commercial Office Parks",
      "NRI Property Advisory",
    ],
    target_customers: "HNIs, corporate buyers, and NRI real estate investors",
    company_size: "Enterprise",
    ai_automation_opportunities: [
      "Instant AI lead qualification for Meta/Google ad traffic",
      "Automated brochure sharing & site-visit calendar booking",
      "Bilingual AI follow-up drip via WhatsApp",
    ],
    business_fit: "Excellent enterprise fit — high ad volume and high deal ticket size.",
    budget_assessment:
      "₹5,00,000 budget comfortably covers omnichannel lead qualification and CRM sync.",
    requirement_analysis:
      "Sub-60-second lead response directly increases site visits.",
    website_analysis:
      "Premium developer website with interactive floor plans and RERA disclosures.",
    recommended_solution: "Real Estate AI Ad-Lead Qualifier & Site-Visit Concierge",
    estimated_project_value: "₹3,80,000 - ₹5,00,000",
    confidence: 0.92,
    recommendation:
      "Schedule immediate executive call and prepare live WhatsApp qualification demo.",
    reason_for_score:
      "Enterprise developer with top-tier budget, high ad spend, and immediate need for instant routing.",
    raw_n8n_response: null,
    n8n_execution_id: "demo-exec-0004",
    workflow_started_at: hoursAgo(26),
    workflow_completed_at: hoursAgo(26),
    is_demo: true,
    created_at: hoursAgo(26),
    updated_at: hoursAgo(12),
  },
  {
    id: "10000000-0000-4000-8000-000000000005",
    name: "Ananya Iyer",
    company_name: "LearnSphere EdTech",
    website: "https://learnsphere.edu.in",
    email: "ananya@learnsphere.edu.in",
    phone: "+91 97401 33902",
    budget: "160000",
    requirement:
      "AI academic counselor chatbot to answer course syllabus questions, qualify student enrollments, and send automated scholarship eligibility summaries.",
    additional_information: "",
    processing_status: "Completed",
    lead_status: "Contacted",
    score: 8,
    category: "WARM",
    company_summary:
      "LearnSphere EdTech runs cohort-based upskilling programs in data analytics, finance, and product management.",
    industry: "Education",
    products_services: [
      "Live Cohort Bootcamps",
      "Career Placement Mentorship",
      "Corporate L&D Programs",
    ],
    target_customers: "Early-career professionals and college graduates",
    company_size: "Small Business",
    ai_automation_opportunities: [
      "24/7 AI course advisor & syllabus matcher",
      "Automated webinar attendee follow-up",
      "Student CRM scoring before counselor call",
    ],
    business_fit: "Good fit — clear counselor workload bottleneck.",
    budget_assessment:
      "₹1,60,000 is viable for a focused AI course advisor bot and CRM webhook pipeline.",
    requirement_analysis:
      "Clear student enrollment use case; needs phased rollout to stay within budget.",
    website_analysis:
      "Clean course catalog with syllabus downloads and cohort dates.",
    recommended_solution: "AI Enrollment Counselor & Webinar Lead Nurture Pipeline",
    estimated_project_value: "₹1,20,000 - ₹1,75,000",
    confidence: 0.86,
    recommendation:
      "Share phased MVP proposal starting with AI course Q&A and counselor handoff.",
    reason_for_score:
      "Strong educational fit and clear workflow need, with moderate budget requiring scoped Phase 1.",
    raw_n8n_response: null,
    n8n_execution_id: "demo-exec-0005",
    workflow_started_at: hoursAgo(34),
    workflow_completed_at: hoursAgo(34),
    is_demo: true,
    created_at: hoursAgo(34),
    updated_at: hoursAgo(20),
  },
  {
    id: "10000000-0000-4000-8000-000000000006",
    name: "Suresh Kulkarni",
    company_name: "ForgeTech Precision",
    website: "https://forgetechprecision.com",
    email: "suresh@forgetechprecision.com",
    phone: "+91 98220 61845",
    budget: "180000",
    requirement:
      "Automate RFQ (Request for Quote) PDF parsing from industrial buyers, extract part specifications into ERP sheets, and draft initial estimation emails.",
    additional_information: "",
    processing_status: "Completed",
    lead_status: "New",
    score: 8,
    category: "WARM",
    company_summary:
      "ForgeTech Precision manufactures CNC-machined automotive and aerospace components in Pune.",
    industry: "Manufacturing",
    products_services: [
      "Precision CNC Machining",
      "Automotive Sub-Assemblies",
      "Custom Metal Fabrication",
    ],
    target_customers: "Automotive Tier-1 suppliers and industrial OEM procurement teams",
    company_size: "Medium Business",
    ai_automation_opportunities: [
      "AI PDF/email RFQ extraction into structured quotes",
      "Vendor compliance document tracking",
      "Automated order status updates to OEM buyers",
    ],
    business_fit: "Good B2B industrial fit with clear back-office document bottleneck.",
    budget_assessment:
      "₹1,80,000 fits a targeted document-extraction and quote-drafting automation workflow.",
    requirement_analysis:
      "High-value back-office bottleneck; legacy ERP export format needs discovery.",
    website_analysis:
      "Credible B2B manufacturing site listing ISO certifications and machinery capacity.",
    recommended_solution: "AI RFQ Document Extractor & Quote Preparation Workflow",
    estimated_project_value: "₹1,50,000 - ₹2,10,000",
    confidence: 0.84,
    recommendation:
      "Request 3 sample RFQ PDFs and book a technical alignment call.",
    reason_for_score:
      "Legitimate industrial manufacturer with tangible RFQ pain point; needs ERP integration scoping.",
    raw_n8n_response: null,
    n8n_execution_id: "demo-exec-0006",
    workflow_started_at: hoursAgo(42),
    workflow_completed_at: hoursAgo(42),
    is_demo: true,
    created_at: hoursAgo(42),
    updated_at: hoursAgo(42),
  },
  {
    id: "10000000-0000-4000-8000-000000000007",
    name: "Meera Subramanian",
    company_name: "StratBridge Advisory",
    website: "https://stratbridgeadvisory.com",
    email: "meera@stratbridgeadvisory.com",
    phone: "+91 98409 11270",
    budget: "140000",
    requirement:
      "Internal AI knowledge assistant over past consulting decks and client SOPs, plus automated weekly client status report generation.",
    additional_information: "",
    processing_status: "Completed",
    lead_status: "Meeting Scheduled",
    score: 7,
    category: "WARM",
    company_summary:
      "StratBridge Advisory is a boutique management and supply-chain consulting firm advising mid-market retail brands.",
    industry: "Consulting",
    products_services: [
      "Supply Chain Optimization",
      "GTM Strategy Consulting",
      "Fractional Operations Advisory",
    ],
    target_customers: "Mid-market FMCG, retail, and logistics executives",
    company_size: "Small Business",
    ai_automation_opportunities: [
      "Private RAG knowledge base for consultant decks",
      "Automated meeting-notes-to-client-report generator",
      "Inbound RFP triage assistant",
    ],
    business_fit: "Good fit for internal knowledge automation.",
    budget_assessment:
      "₹1,40,000 is reasonable for a scoped internal RAG assistant + reporting workflow.",
    requirement_analysis:
      "Well-understood internal productivity goal; requires document access scoping.",
    website_analysis:
      "Clean boutique advisory site with partner bios and whitepapers.",
    recommended_solution: "Private RAG Knowledge Copilot & Weekly Client Report Automation",
    estimated_project_value: "₹1,20,000 - ₹1,60,000",
    confidence: 0.81,
    recommendation:
      "Send RAG security overview and propose a 2-week pilot.",
    reason_for_score:
      "Good consulting fit and clear problem, though modest budget requires starting with one core workflow.",
    raw_n8n_response: null,
    n8n_execution_id: "demo-exec-0007",
    workflow_started_at: hoursAgo(56),
    workflow_completed_at: hoursAgo(56),
    is_demo: true,
    created_at: hoursAgo(56),
    updated_at: hoursAgo(30),
  },
  {
    id: "10000000-0000-4000-8000-000000000008",
    name: "Kabir Malhotra",
    company_name: "NovaMetric Analytics",
    website: "https://novametric.ai",
    email: "kabir@novametric.ai",
    phone: "+91 98712 44019",
    budget: "150000",
    requirement:
      "Automate outbound LinkedIn & email prospect research summaries and sync qualified replies into Pipedrive CRM.",
    additional_information: "",
    processing_status: "Completed",
    lead_status: "New",
    score: 7,
    category: "WARM",
    company_summary:
      "NovaMetric Analytics builds revenue intelligence dashboards for B2B finance teams.",
    industry: "SaaS",
    products_services: [
      "SaaS CFO Reporting",
      "Cohort Retention Analytics",
      "Automated Board Decks",
    ],
    target_customers: "Series A-B SaaS founders and finance controllers",
    company_size: "Startup",
    ai_automation_opportunities: [
      "Automated company research brief before outbound outreach",
      "AI reply classification & Pipedrive stage updates",
      "Trial sign-up enrichment pipeline",
    ],
    business_fit: "Good SaaS fit — aligned with n8n + Pipedrive enrichment.",
    budget_assessment:
      "₹1,50,000 matches a lean n8n + Pipedrive enrichment and reply-triage pipeline.",
    requirement_analysis:
      "Feasible outbound research automation; needs compliance guardrails.",
    website_analysis:
      "Sleek early-stage SaaS site with dashboard previews and clear ICP.",
    recommended_solution: "AI Prospect Enrichment & Pipedrive Reply Triage Engine",
    estimated_project_value: "₹1,10,000 - ₹1,60,000",
    confidence: 0.83,
    recommendation:
      "Book a short consultation to review their Pipedrive schema.",
    reason_for_score:
      "Strong SaaS alignment and realistic expectations for a Phase 1 outbound research workflow.",
    raw_n8n_response: null,
    n8n_execution_id: "demo-exec-0008",
    workflow_started_at: hoursAgo(68),
    workflow_completed_at: hoursAgo(68),
    is_demo: true,
    created_at: hoursAgo(68),
    updated_at: hoursAgo(68),
  },
  {
    id: "10000000-0000-4000-8000-000000000009",
    name: "Deepak Verma",
    company_name: "UrbanNest Interiors",
    website: "https://urbannestinteriors.in",
    email: "deepak.urbannest@gmail.com",
    phone: "+91 98180 90211",
    budget: "25000",
    requirement:
      "Need an AI system that designs full 3D house interiors automatically and posts daily reels on Instagram and handles all client billing.",
    additional_information: "",
    processing_status: "Completed",
    lead_status: "New",
    score: 4,
    category: "COLD",
    company_summary:
      "UrbanNest Interiors is a local residential interior design studio offering modular kitchen and living room renovations.",
    industry: "Real Estate",
    products_services: ["Residential Interior Design", "Modular Kitchens"],
    target_customers: "Homeowners in NCR region",
    company_size: "Small Business",
    ai_automation_opportunities: [
      "Basic inquiry capture form + WhatsApp acknowledgment",
      "Simple estimate range calculator",
    ],
    business_fit: "Low fit — expectations exceed realistic budget.",
    budget_assessment:
      "Submitted budget of ₹25,000 is far below the engineering cost for 3D generative design and billing.",
    requirement_analysis:
      "Overly broad and unrealistic scope relative to budget.",
    website_analysis:
      "Basic portfolio website with static gallery images.",
    recommended_solution: "Starter Lead Capture & WhatsApp Auto-Responder Template",
    estimated_project_value: "₹45,000 - ₹75,000",
    confidence: 0.88,
    recommendation:
      "Send polite educational follow-up outlining realistic starter packages.",
    reason_for_score:
      "Severe mismatch between ₹25,000 budget and multi-system 3D AI + billing expectations.",
    raw_n8n_response: null,
    n8n_execution_id: "demo-exec-0009",
    workflow_started_at: hoursAgo(80),
    workflow_completed_at: hoursAgo(80),
    is_demo: true,
    created_at: hoursAgo(80),
    updated_at: hoursAgo(80),
  },
  {
    id: "10000000-0000-4000-8000-000000000010",
    name: "Neha Gupta",
    company_name: "BrightPath Coaching",
    website: "https://brightpathcoaching.org",
    email: "neha.brightpath@gmail.com",
    phone: "+91 97123 55091",
    budget: "30000",
    requirement:
      "Looking for some AI tools to save time on student messages maybe later this quarter.",
    additional_information: "",
    processing_status: "Completed",
    lead_status: "New",
    score: 5,
    category: "COLD",
    company_summary:
      "BrightPath Coaching is a neighborhood test-prep center running offline and hybrid classes.",
    industry: "Education",
    products_services: ["School Tuition Batches", "Board Exam Test Series"],
    target_customers: "Local high-school students and parents",
    company_size: "Small Business",
    ai_automation_opportunities: [
      "FAQ chatbot for batch timings and fee structure",
    ],
    business_fit: "Moderate fit — low urgency and tight budget.",
    budget_assessment:
      "₹30,000 budget only supports a lightweight FAQ template.",
    requirement_analysis:
      "Vague requirement with low urgency and no defined systems.",
    website_analysis:
      "Simple brochure website with limited digital funnel infrastructure.",
    recommended_solution: "Lightweight WhatsApp FAQ Auto-Reply Setup",
    estimated_project_value: "₹35,000 - ₹55,000",
    confidence: 0.82,
    recommendation:
      "Place in nurture sequence and revisit when enrollment season peaks.",
    reason_for_score:
      "Low urgency, vague scope, and constrained ₹30,000 budget limit immediate deal viability.",
    raw_n8n_response: null,
    n8n_execution_id: "demo-exec-0010",
    workflow_started_at: hoursAgo(96),
    workflow_completed_at: hoursAgo(96),
    is_demo: true,
    created_at: hoursAgo(96),
    updated_at: hoursAgo(96),
  },
  {
    id: "10000000-0000-4000-8000-000000000011",
    name: "Tarun Joshi",
    company_name: "CraftBazaar Gifts",
    website: "https://craftbazaargifts.com",
    email: "tarun@craftbazaargifts.com",
    phone: "+91 96501 78234",
    budget: "20000",
    requirement:
      "Just exploring AI chatbots for our small gift store to see pricing.",
    additional_information: "",
    processing_status: "Completed",
    lead_status: "Lost",
    score: 3,
    category: "COLD",
    company_summary:
      "CraftBazaar Gifts sells curated handmade gift hampers and seasonal corporate gifting boxes online.",
    industry: "E-commerce",
    products_services: ["Handmade Gift Hampers", "Festive Corporate Boxes"],
    target_customers: "Individual gift buyers and small offices",
    company_size: "Startup",
    ai_automation_opportunities: ["Basic catalog FAQ widget"],
    business_fit: "Low fit — budget below minimum custom implementation threshold.",
    budget_assessment:
      "₹20,000 budget is below minimum threshold for custom agency AI implementation.",
    requirement_analysis:
      "Early exploratory inquiry without specific pain points.",
    website_analysis:
      "Small storefront with minimal traffic indicators.",
    recommended_solution: "Off-the-shelf SaaS Chat Widget Recommendation",
    estimated_project_value: "₹25,000 - ₹40,000",
    confidence: 0.89,
    recommendation:
      "Send acknowledgment email with self-serve resources.",
    reason_for_score:
      "Exploratory intent only and ₹20,000 budget below agency custom build minimum.",
    raw_n8n_response: null,
    n8n_execution_id: "demo-exec-0011",
    workflow_started_at: hoursAgo(115),
    workflow_completed_at: hoursAgo(115),
    is_demo: true,
    created_at: hoursAgo(115),
    updated_at: hoursAgo(100),
  },
  {
    id: "10000000-0000-4000-8000-000000000012",
    name: "Harshvardhan Rao",
    company_name: "ClearCare Diagnostics",
    website: "https://clearcarediagnostics.in",
    email: "harsh.rao@clearcarediagnostics.in",
    phone: "+91 98802 19450",
    budget: "65000",
    requirement:
      "Automate lab report PDF delivery notifications over email and answer basic branch timing questions.",
    additional_information: "",
    processing_status: "Completed",
    lead_status: "New",
    score: 6,
    category: "COLD",
    company_summary:
      "ClearCare Diagnostics operates two regional pathology collection centers providing blood tests.",
    industry: "Healthcare",
    products_services: ["Pathology Lab Tests", "Home Sample Collection"],
    target_customers: "Local patients and walk-in clinic referrals",
    company_size: "Small Business",
    ai_automation_opportunities: [
      "Automated report-ready notification workflow",
      "Branch timing & home-collection FAQ assistant",
    ],
    business_fit: "Borderline fit — valid business with small rule-based task.",
    budget_assessment:
      "₹65,000 budget is borderline for custom healthcare integration.",
    requirement_analysis:
      "Technically feasible, mostly rule-based notification automation.",
    website_analysis:
      "Functional diagnostic center website with test price list.",
    recommended_solution: "Automated Report Notification & Branch FAQ Workflow",
    estimated_project_value: "₹75,000 - ₹1,10,000",
    confidence: 0.79,
    recommendation:
      "Keep in nurture pipeline; propose standardized workflow package if budget expands.",
    reason_for_score:
      "Valid business and clear small task, but ₹65,000 budget and low complexity place it in COLD tier.",
    raw_n8n_response: null,
    n8n_execution_id: "demo-exec-0012",
    workflow_started_at: hoursAgo(132),
    workflow_completed_at: hoursAgo(132),
    is_demo: true,
    created_at: hoursAgo(132),
    updated_at: hoursAgo(132),
  },
];

function buildSeedExecutionAndLogs(lead: Lead, index: number): {
  execution: WorkflowExecution;
  logs: WorkflowLog[];
  email: EmailLog;
  activities: ActivityEvent[];
} {
  const execId = lead.n8n_execution_id ?? `demo-exec-${String(index + 1).padStart(4, "0")}`;
  const startMs = new Date(lead.created_at).getTime();

  const stages: Array<{
    stage: WorkflowStageId;
    node: string;
    msg: string;
    duration: number;
    output: Record<string, unknown>;
  }> = [
    {
      stage: "lead_submitted",
      node: "Lead Submitted (Demo)",
      msg: `Demo lead captured for ${lead.company_name}`,
      duration: 95,
      output: { name: lead.name, companyName: lead.company_name },
    },
    {
      stage: "validation",
      node: "Validation",
      msg: "Validated required fields, public URL, and email format",
      duration: 85,
      output: { valid: true },
    },
    {
      stage: "company_research",
      node: "Company Research (Simulated)",
      msg: `Simulated website fetch for ${lead.website}`,
      duration: 1120,
      output: { simulated: true, website: lead.website },
    },
    {
      stage: "website_analysis",
      node: "Website Analysis (Simulated)",
      msg: "Evaluated online credibility and business presence (Demo)",
      duration: 640,
      output: { website_analysis: lead.website_analysis },
    },
    {
      stage: "information_extraction",
      node: "Information Extraction",
      msg: `Extracted industry (${lead.industry}) & ${lead.ai_automation_opportunities.length} opportunities`,
      duration: 980,
      output: { industry: lead.industry, company_size: lead.company_size },
    },
    {
      stage: "ai_lead_evaluation",
      node: "AI Lead Evaluation (Demo)",
      msg: `Simulated evaluation completed for ${lead.company_name}`,
      duration: 1450,
      output: { business_fit: lead.business_fit, recommended_solution: lead.recommended_solution },
    },
    {
      stage: "lead_scoring",
      node: "Lead Scoring (Demo)",
      msg: `Assigned score ${lead.score}/10`,
      duration: 120,
      output: { score: lead.score, confidence: lead.confidence },
    },
    {
      stage: "lead_routing",
      node: "HOT/WARM/COLD Routing",
      msg: `Routed to ${lead.category} track`,
      duration: 65,
      output: { category: lead.category },
    },
    {
      stage: "storage",
      node: "Storage",
      msg: "Persisted demo record locally",
      duration: 180,
      output: { stored: true, is_demo: true },
    },
    {
      stage: "email_communication",
      node: "Email Communication (Simulated)",
      msg: `Prepared simulated ${lead.category} email preview`,
      duration: 210,
      output: { simulatedEmail: true, recipient: lead.email },
    },
    {
      stage: "notification",
      node: "Notification (Simulated)",
      msg: "Logged simulated Telegram alert",
      duration: 130,
      output: { simulatedNotification: true },
    },
    {
      stage: "completed",
      node: "Completed",
      msg: `Demo pipeline completed (${lead.category})`,
      duration: 40,
      output: { status: "Completed" },
    },
  ];

  let cursor = startMs;
  const logs: WorkflowLog[] = stages.map((step, sIdx) => {
    const ts = new Date(cursor).toISOString();
    cursor += step.duration;
    return {
      id: `${execId}-log-${sIdx + 1}`,
      lead_id: lead.id,
      execution_id: execId,
      stage: step.stage,
      node_name: step.node,
      status: "Completed",
      message: step.msg,
      timestamp: ts,
      duration: step.duration,
      input_data: sIdx === 0 ? { leadId: lead.id } : null,
      output_data: step.output,
    };
  });

  const totalDuration = stages.reduce((acc, s) => acc + s.duration, 0);
  const completedAt = new Date(startMs + totalDuration).toISOString();

  const execution: WorkflowExecution = {
    id: `exec-row-${index + 1}`,
    lead_id: lead.id,
    lead_name: lead.name,
    company_name: lead.company_name,
    category: lead.category,
    score: lead.score,
    n8n_execution_id: execId,
    status: "Completed",
    current_stage: "completed",
    mode: "demo",
    telemetry_source: "simulated",
    started_at: lead.created_at,
    completed_at: completedAt,
    duration: totalDuration,
    error_message: null,
    raw_execution_data: null,
  };

  const category = lead.category ?? "COLD";
  const emailType: EmailLog["email_type"] =
    category === "HOT"
      ? "HOT Lead Email"
      : category === "WARM"
      ? "WARM Lead Email"
      : "COLD Lead Email";

  const subject =
    category === "HOT"
      ? `[Demo] We've Reviewed Your Request – ${lead.recommended_solution}`
      : `[Demo] Thanks for Your Inquiry, ${lead.name}`;

  const body_preview = `Hi ${lead.name},\n\n[Demo Mode Preview — Not sent via Gmail]\n\nCompany: ${lead.company_name}\nScore: ${lead.score}/10 (${category})\nRecommended Solution: ${lead.recommended_solution}\nEstimated Project Value: ${lead.estimated_project_value}\n\nNext Step: ${lead.recommendation}`;

  const email: EmailLog = {
    id: `demo-email-${index + 1}`,
    lead_id: lead.id,
    lead_name: lead.name,
    company_name: lead.company_name,
    recipient: lead.email,
    email_type: emailType,
    subject,
    body_preview,
    lead_category: category,
    delivery_status: "Simulated (Demo)",
    timestamp: completedAt,
    is_demo: true,
  };

  const activities: ActivityEvent[] = [
    {
      id: `demo-act-${index}-1`,
      lead_id: lead.id,
      execution_id: execId,
      event_type: "Lead submitted",
      title: "Demo lead received",
      description: `${lead.name} from ${lead.company_name} submitted (Demo Mode)`,
      lead_name: lead.name,
      company_name: lead.company_name,
      category: lead.category,
      is_demo: true,
      created_at: logs[0].timestamp,
    },
    {
      id: `demo-act-${index}-2`,
      lead_id: lead.id,
      execution_id: execId,
      event_type: "AI evaluation completed",
      title: "Simulated AI evaluation completed",
      description: `Demo score ${lead.score}/10 (${lead.category})`,
      lead_name: lead.name,
      company_name: lead.company_name,
      category: lead.category,
      is_demo: true,
      created_at: logs[6].timestamp,
    },
  ];

  return { execution, logs, email, activities };
}

export function getSeedDataset(): SeedDataset {
  const leads = DEMO_LEADS.map((l) => ({ ...l }));
  const executions: WorkflowExecution[] = [];
  const workflowLogs: WorkflowLog[] = [];
  const emailLogs: EmailLog[] = [];
  const activities: ActivityEvent[] = [];

  leads.forEach((lead, idx) => {
    const built = buildSeedExecutionAndLogs(lead, idx);
    executions.push(built.execution);
    workflowLogs.push(...built.logs);
    emailLogs.push(built.email);
    activities.push(...built.activities);
  });

  activities.sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
  executions.sort(
    (a, b) => new Date(b.started_at).getTime() - new Date(a.started_at).getTime()
  );
  emailLogs.sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );

  return {
    leads,
    executions,
    workflowLogs,
    emailLogs,
    activities,
  };
}
