# n8n Workflow Node Reference

This reference describes the nodes in `n8n/AI Sales Intelligence & Lead Qualification System (Webhook Connected).json`.

![n8n Workflow Overview](./images/workflow.png)

## 1. Intake & Context Normalization

- **Webhook (`n8n-nodes-base.webhook`)**: Accepts `POST` lead payloads from Next.js (`POST /api/submit-lead` / `POST /api/leads`) containing both camelCase fields and Form Trigger compatible labels, plus `leadId`, `executionId`, `callbackUrl`, `completedCallbackUrl`, and `failedCallbackUrl`.
- **Unified Intake Context (`n8n-nodes-base.set`)**: Normalizes fields from either the Webhook JSON body or Form Trigger input so downstream nodes work uniformly.
- **Respond to Webhook (`n8n-nodes-base.respondToWebhook`)**: Acknowledges receipt back to the caller.

## 2. Validation & Enrichment

- **Validate Raw Data (`n8n-nodes-base.if`)**: Validates lead website/email rules; invalid submissions route to **Save Invalid Lead** (Google Sheets) and **Email to Invalid Lead** (Gmail).
- **Save Raw Lead (`n8n-nodes-base.googleSheets`)**: Records inbound valid leads before website scraping.
- **Return Company Website (`n8n-nodes-base.httpRequest`)**: Fetches website markdown/content (`https://r.jina.ai/...`) with `retryOnFail` enabled.
- **If (`n8n-nodes-base.if`)**: Checks for website fetch errors and routes failures to the error notification branch (`Error Email` → `Email Error Message to Admin` / `send email error` → `Send Failure Callback to Backend`).

## 3. AI Extraction & Qualification

- **Extract Business Summary (`@n8n/n8n-nodes-langchain.informationExtractor`)**: Extracts `company_summary`, `industry`, `products_services`, `target_customers`, `company_size`, and `ai_automation_opportunities`.
- **Normalize Company Summary (`n8n-nodes-base.set`)**: Formats extracted business details for evaluation.
- **AI Lead Evaluation Engine (`@n8n/n8n-nodes-langchain.agent` + Structured Output Parser)**: Scores the lead (`1–10`) and outputs `lead_score`, `lead_type` (`HOT`/`WARM`/`COLD`), `business_fit`, `budget_assessment`, `requirement_analysis`, `website_analysis`, `recommended_solution`, `estimated_project_value`, `confidence`, `recommendation`, and `reason_for_score`.

## 4. Routing, Notifications & Backend Callbacks

- **Route Lead by Score (`n8n-nodes-base.switch`)**: Routes to **Save Hot/Warm/Cold Leads** (Google Sheets) and **Send Hot/Warm/Cold Leads Email** (Gmail).
- **Notifies when new leads Comes up (`n8n-nodes-base.telegram`)**: Sends a real-time lead summary alert to the admin Telegram chat.
- **Prepare Final Callback (`n8n-nodes-base.code`)** → **Send Final Callback to Backend (`n8n-nodes-base.httpRequest`)**: Sends the structured AI qualification result (`POST` with `x-callback-secret`) back to Next.js (`/api/webhooks/n8n` or `/api/webhooks/n8n/completed`).
- **Send Failure Callback to Backend (`n8n-nodes-base.httpRequest`)**: Reports workflow failures safely (`processingStatus: "failed"`, `errorMessage`, `source`, `timestamp`, and `leadId` when available) to `/api/webhooks/n8n/failed`.
