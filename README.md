# AI Sales Intelligence & Lead Qualification Platform

An AI-powered lead management platform that combines a public agency website with an authenticated sales operations dashboard. The system captures leads, enriches and qualifies them through an n8n automation workflow, stores results, and provides real-time analytics and reporting.

![n8n Lead Qualification Workflow](docs/images/workflow.png)

## Highlights

- **Public lead capture** with validated, sanitized forms
- **AI lead qualification** with HOT, WARM, and COLD classifications
- **n8n automation pipeline** for research, analysis, notifications, and callbacks
- **Supabase PostgreSQL storage** with an isolated local JSON fallback
- **Demo Mode** for evaluating the platform without external services
- **Protected admin dashboard** with signed session authentication
- **Real-time updates** through Server-Sent Events
- **Execution telemetry** for workflow stages, logs, failures, and activity

## System Overview

The application provides two connected experiences:

### Public Website

- Agency landing page
- Services and company information
- Public contact and lead submission
- Thank-you and privacy pages
- No exposure of internal lead scores or operational data

### Admin Operations Dashboard

- Lead management and lead-detail views
- AI qualification analysis
- KPI, conversion, funnel, and category analytics
- Interactive workflow visualization
- Email and automation activity history
- n8n status and integration settings

## Technology Stack

| Area | Technology |
| --- | --- |
| Framework | Next.js 15 App Router |
| Language | TypeScript |
| UI | React 19, Tailwind CSS, Radix UI |
| Visualization | Recharts, React Flow |
| Automation | n8n |
| Database | Supabase PostgreSQL or local JSON persistence |
| Validation | Zod |
| Forms | React Hook Form |

## Repository Structure

```text
app/              Public pages, admin pages, and API routes
components/       Shared UI and feature components
docs/             n8n setup and node documentation
lib/              Database, n8n, security, analytics, and validation logic
n8n/              Importable n8n workflow JSON files
supabase/         PostgreSQL migrations
tests/            Integration tests
types/            Shared TypeScript types
middleware.ts     Admin route and API authentication
```

## Qualification Workflow

1. A lead is submitted through the public website or admin interface.
2. The Next.js API validates the request and stores the initial lead record.
3. The lead payload is sent to the configured n8n webhook.
4. n8n extracts company context and evaluates fit, budget, requirements, and website data.
5. The workflow assigns a score from 1 to 10 and a HOT, WARM, or COLD category.
6. n8n sends a completion or failure callback to Next.js.
7. The dashboard updates the lead record and workflow activity.

When `N8N_WEBHOOK_URL` is not configured, the authenticated admin lead endpoint can generate deterministic Demo Mode results. Without a Supabase connection, the application uses `.data/db.json` for local persistence.

## Prerequisites

- Node.js 20 or later
- npm
- An n8n instance for live workflow processing
- A Supabase project for persistent production storage, optional for local development

## Installation

1. Clone the repository:

```bash
git clone https://github.com/Ankityadav550/AI-Sales-Intelligence-Lead-Qualification-System.git
cd AI-Sales-Intelligence-Lead-Qualification-System
```

2. Install dependencies:

```bash
npm ci
```

3. Create the local environment file:

```bash
Copy-Item .env.example .env.local
```

On macOS or Linux:

```bash
cp .env.example .env.local
```

4. Set the required values in `.env.local`:

```env
ADMIN_PASSWORD=replace-with-a-strong-password
ADMIN_SESSION_SECRET=replace-with-a-long-random-secret
ADMIN_API_SECRET=replace-with-an-api-secret
N8N_CALLBACK_SECRET=replace-with-a-shared-callback-secret
```

Restart the development server after changing environment variables.

## Environment Configuration

| Variable | Required | Description |
| --- | --- | --- |
| `ADMIN_PASSWORD` | Yes | Password used to access the admin dashboard |
| `ADMIN_SESSION_SECRET` | Recommended | HMAC secret for signed admin session cookies |
| `ADMIN_API_SECRET` | Recommended | Shared secret for `x-admin-secret` API requests |
| `N8N_WEBHOOK_URL` | No | n8n production webhook URL; enables live processing |
| `N8N_WEBHOOK_SECRET` | No | Shared secret sent to n8n as `x-webhook-secret` |
| `N8N_CALLBACK_SECRET` | Recommended | Secret validated on n8n callback requests |
| `N8N_BASE_URL` | No | n8n REST API base URL |
| `N8N_API_KEY` | No | n8n REST API key |
| `N8N_TIMEOUT_MS` | No | Webhook request timeout in milliseconds |
| `N8N_PROCESSING_TIMEOUT_MS` | No | Maximum lead-processing duration |
| `APP_URL` | Recommended | Public Next.js base URL sent to n8n |
| `SUPABASE_URL` | No | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | No | Supabase service-role key |

Keep all secrets server-side. Never expose credentials with `NEXT_PUBLIC_` variables.

## Running the Application

### Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Production

```bash
npm run build
npm run start
```

The development and production servers listen on `0.0.0.0:3000`.

## n8n Integration

1. Start n8n locally or with Docker.
2. Import:

   `n8n/AI Sales Intelligence & Lead Qualification System (Webhook Connected).json`

3. Configure the required n8n credentials:
   - AI provider
   - Google Sheets
   - Gmail
   - Telegram
   - Website reader
4. Copy the production webhook URL into `N8N_WEBHOOK_URL`.
5. Set matching callback secrets in Next.js and n8n.
6. Activate the workflow.

For Docker-based n8n, use `http://host.docker.internal:3000` for callbacks to a Next.js server running on the host.

See [n8n setup guide](docs/n8n-setup.md) and [node reference](docs/n8n-node-reference.md) for detailed instructions.

## Supabase Setup

Supabase is optional for local development. To enable PostgreSQL persistence:

1. Create a Supabase project.
2. Open the SQL Editor.
3. Run `supabase/migrations/001_initial_schema.sql`.
4. Add `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to `.env.local`.
5. Restart the Next.js server.

If the Supabase variables are absent or incomplete, the application falls back to `.data/db.json`.

## Main Routes

| Route | Access | Purpose |
| --- | --- | --- |
| `/` | Public | Agency landing page |
| `/services` | Public | Service catalog |
| `/about` | Public | Company overview |
| `/contact` | Public | Lead submission |
| `/admin/login` | Public | Administrator sign-in |
| `/dashboard` | Protected | Executive overview |
| `/leads` | Protected | Lead search and management |
| `/analyze` | Protected | Lead submission and processing |
| `/workflow` | Protected | Workflow stage visualization |
| `/analytics` | Protected | Conversion and scoring analytics |
| `/activity` | Protected | Automation and email activity |
| `/settings` | Protected | Integration and environment status |

## Security

- Admin pages and APIs are protected by `middleware.ts`.
- Browser sessions use signed, HttpOnly cookies.
- API automation can use `x-admin-secret` authentication.
- Lead and callback payloads are validated before processing.
- Public intake responses do not expose internal scores or raw AI output.
- n8n callbacks support a shared `x-callback-secret`.
- Supabase is configured for server-side service-role access.
- Local fallback data is excluded through `.gitignore`.

## Validation and Testing

Run static checks:

```bash
npm run typecheck
npm run lint
npm run build
```

Run the integration test:

```bash
npm test
```

The test suite starts a mock n8n server and a built Next.js server, then verifies public pages, admin protection, lead submission, and callback handling.

> Build the application before running `npm test`.

## Troubleshooting

### Admin login is unavailable

- Confirm `ADMIN_PASSWORD` is set.
- Restart Next.js after changing environment variables.

### Public submissions fail

- Configure `N8N_WEBHOOK_URL` for live submissions.
- Activate the n8n workflow and verify the production webhook URL.
- Use the admin lead endpoint for Demo Mode without n8n.

### n8n callbacks are rejected

- Match `N8N_CALLBACK_SECRET` in Next.js and the n8n HTTP request nodes.
- Confirm the callback URL is reachable from n8n.
- Use `host.docker.internal` when n8n runs in Docker on the same host.

### Data is not persisted

- Supply both Supabase environment variables.
- Apply `001_initial_schema.sql`.
- Confirm the service-role key is valid.
- Otherwise, use `.data/db.json` as the documented local fallback.
