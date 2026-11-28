# AI Sales Intelligence & Lead Qualification Platform

Full-stack **AI Automation Agency Website** and **AI Sales Intelligence Admin Platform** powered by **Next.js 15 (App Router)**, **TypeScript**, **n8n**, and **Supabase PostgreSQL** (with automatic local JSON persistence and Demo Mode fallback).

![n8n Lead Qualification Workflow](docs/images/workflow.png)

---

## Architecture Overview

The application combines two tightly integrated surfaces in a single Next.js codebase:

1. **Public Agency Website** (`/`, `/services`, `/about`, `/contact`, `/thank-you`, `/privacy`)
   - Dark-themed SaaS agency site with responsive hero workflow visualization, service catalog, and sanitized public lead intake (`POST /api/submit-lead`) that never leaks internal AI scoring or admin data.
2. **Authenticated Admin Operations Panel** (`/admin/login`, `/dashboard`, `/leads`, `/analyze`, `/workflow`, `/analytics`, `/activity`, `/settings`)
   - Protected by signed `HttpOnly` session cookies (`middleware.ts` + `/api/admin/auth/*`) or `x-admin-secret` header for programmatic access.
   - Real-time metrics, lead scoring & AI analysis views, React Flow workflow stage visualizer, email & automation activity logs, and health diagnostics.
3. **n8n AI Qualification Pipeline** (`n8n/`)
   - Receives leads via webhook, validates submissions, scrapes and summarizes company websites, scores leads (`HOT` / `WARM` / `COLD` on a `1–10` scale), logs to Google Sheets, sends Gmail & Telegram alerts, and posts structured results or failures back to Next.js (`/api/webhooks/n8n/*`).

---

## Project Structure

```text
.
├── app/
│   ├── (public pages)         # /, /services, /about, /contact, /thank-you, /privacy
│   ├── (admin pages)          # /admin/login, /dashboard, /leads, /leads/[id], /analyze, /workflow, /analytics, /activity, /settings
│   └── api/
│       ├── admin/auth/        # login, logout, status
│       ├── dashboard/         # stats, summary, charts, SSE stream
│       ├── leads/             # CRUD, analysis, retry, status updates
│       ├── submit-lead/       # Public & admin sanitized intake endpoint
│       ├── webhooks/n8n/      # /api/webhooks/n8n, /completed, /failed
│       └── workflows/         # execution & status telemetry endpoints
├── components/
│   ├── analysis/              # Lead AI breakdown & score gauge components
│   ├── analytics/             # Analytics charts grid
│   ├── dashboard/             # KPI cards, charts, recent leads & activity feed
│   ├── layout/                # Admin AppShell, Header, Sidebar
│   ├── public/                # Public navbar, footer, shell, workflow visual
│   ├── ui/                    # Reusable Radix/Tailwind UI primitives
│   └── workflow/              # React Flow interactive pipeline canvas
├── docs/
│   ├── images/workflow.png    # n8n workflow architecture diagram
│   ├── n8n-setup.md           # Credential, Docker/host, & webhook setup guide
│   └── n8n-node-reference.md  # Node-by-node n8n workflow documentation
├── lib/
│   ├── analytics/             # Funnel, score, and revenue calculations
│   ├── data/                  # Public agency copy & service definitions
│   ├── database/              # Repository abstraction (Supabase + .data/db.json)
│   ├── demo/                  # Demo simulator & seed helpers
│   ├── n8n/                   # Webhook client, response mapper, callback handlers
│   ├── realtime/              # In-memory SSE event bus
│   ├── security/              # Session cookie auth & rate limiter
│   ├── validation/            # Zod schemas for leads & n8n callbacks
│   └── workflow/              # Pipeline stage metadata
├── n8n/                       # Sanitized importable n8n workflow JSON templates
├── supabase/
│   └── migrations/            # PostgreSQL schema (001_initial_schema.sql)
├── tests/
│   └── callback-integration.test.mjs  # End-to-end integration test suite
├── types/                     # Shared TypeScript interfaces
├── middleware.ts              # Route & API authentication guard
├── .env.example               # Server environment variable template
└── package.json
```

---

## Routes & API Endpoints

### Public Pages
- `/` — Agency landing page with interactive workflow preview
- `/services` — AI automation & sales engineering services
- `/about` — Agency overview and methodology
- `/contact` — Public project intake form (`POST /api/submit-lead`)
- `/thank-you`, `/privacy` — Confirmation and privacy policy pages

### Admin Pages (Authentication Required)
- `/admin/login` — Administrator sign-in
- `/dashboard` — Executive KPIs, score/category charts, recent leads, live activity feed
- `/leads` & `/leads/[id]` — Searchable/filterable CRM table, CSV export, and full AI evaluation detail
- `/analyze` — Internal lead submission & live processing monitor
- `/workflow` — Interactive React Flow n8n pipeline stage monitor
- `/analytics` — Conversion funnel, budget tiers, and AI metrics
- `/activity` — Email delivery logs and chronological automation timeline
- `/settings` — n8n webhook connectivity checks, database mode, and security status

### Webhook & Core API Routes
- `POST /api/submit-lead` — Validates & saves lead, triggers `N8N_WEBHOOK_URL` (or Demo simulator if unconfigured)
- `POST /api/webhooks/n8n` — Unified callback router (`completed` / `failed`) verified with `x-callback-secret`
- `POST /api/webhooks/n8n/completed` — Completion callback handler (`GET` returns readiness JSON)
- `POST /api/webhooks/n8n/failed` — Failure callback handler (`GET` returns readiness JSON)

---

## Tech Stack

- **Framework:** Next.js 15.3+ (App Router), React 19, TypeScript
- **Styling & UI:** Tailwind CSS, Radix UI, Framer Motion, Lucide Icons, Sonner
- **Visualization:** Recharts, React Flow (`@xyflow/react`)
- **Validation & Forms:** Zod, React Hook Form
- **Automation & Database:** n8n Webhooks & REST API, Supabase PostgreSQL (`@supabase/supabase-js`) with local `.data/db.json` fallback

---

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local` and set at least `ADMIN_PASSWORD`:

```bash
cp .env.example .env.local
```

| Variable | Purpose | Required |
| --- | --- | --- |
| `ADMIN_PASSWORD` | Password for `/admin/login` dashboard access | Yes (for admin UI) |
| `ADMIN_SESSION_SECRET` | Optional dedicated HMAC key for session cookies | No |
| `ADMIN_API_SECRET` | Optional `x-admin-secret` header for API automation/tests | No |
| `N8N_WEBHOOK_URL` | Full n8n Webhook Trigger URL (omit to run in Demo Mode) | No |
| `N8N_WEBHOOK_SECRET` | `x-webhook-secret` sent to n8n on lead submission | No |
| `N8N_CALLBACK_SECRET` | `x-callback-secret` checked on `/api/webhooks/n8n/*` | Recommended |
| `N8N_BASE_URL` / `N8N_API_KEY` | Optional n8n REST API credentials for execution telemetry | No |
| `APP_URL` | Base callback URL sent to n8n (default `http://127.0.0.1:3000`) | No |
| `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` | Supabase PostgreSQL credentials (falls back to `.data/db.json`) | No |

### 3. Optional: Supabase Setup

Run `supabase/migrations/001_initial_schema.sql` in your Supabase SQL Editor and add `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to `.env.local`.

### 4. Optional: n8n Workflow Setup

Import `n8n/AI Sales Intelligence & Lead Qualification System (Webhook Connected).json` into n8n and follow [docs/n8n-setup.md](docs/n8n-setup.md) and [docs/n8n-node-reference.md](docs/n8n-node-reference.md).

### 5. Run the App

```bash
# Development server (binds 0.0.0.0:3000 for local & Docker n8n compatibility)
npm run dev

# Production build & start
npm run build
npm run start
```

Open `http://localhost:3000`.

---

## Verification Commands

```bash
npm run typecheck
npm run lint
npm run build
npm test
```

> **Note:** `npm test` runs `tests/callback-integration.test.mjs`, which boots a built Next.js server against an isolated mock n8n listener, so run `npm run build` before `npm test`.
