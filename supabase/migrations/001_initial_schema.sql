-- =============================================================================
-- AI Sales Intelligence & Lead Qualification Platform
-- PostgreSQL / Supabase Migration
-- =============================================================================

create extension if not exists "pgcrypto";

-- 1. Leads Table
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  company_name text not null,
  website text not null,
  email text not null,
  phone text default '',
  budget text not null,
  requirement text not null,
  additional_information text default '',

  -- Processing & Lifecycle Statuses (kept strictly separate)
  processing_status text not null default 'Submitted' check (
    processing_status in ('Submitted', 'Processing', 'Completed', 'Failed')
  ),
  lead_status text not null default 'New' check (
    lead_status in ('New', 'Contacted', 'Meeting Scheduled', 'Proposal Sent', 'Converted', 'Lost')
  ),

  -- Real AI Output from n8n (nullable until n8n returns)
  score numeric(4, 2) check (score >= 0 and score <= 10),
  category text check (category in ('HOT', 'WARM', 'COLD', 'INVALID')),
  company_summary text,
  industry text,
  products_services jsonb not null default '[]'::jsonb,
  target_customers text,
  company_size text,
  ai_automation_opportunities jsonb not null default '[]'::jsonb,
  business_fit text,
  budget_assessment text,
  requirement_analysis text,
  website_analysis text,
  recommended_solution text,
  estimated_project_value text,
  confidence numeric(5, 3),
  recommendation text,
  reason_for_score text,

  -- Raw n8n Provenance & Execution Tracking
  raw_n8n_response jsonb,
  n8n_execution_id text,
  workflow_started_at timestamptz,
  workflow_completed_at timestamptz,
  is_demo boolean not null default false,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_leads_category on public.leads (category);
create index if not exists idx_leads_processing_status on public.leads (processing_status);
create index if not exists idx_leads_lead_status on public.leads (lead_status);
create index if not exists idx_leads_score on public.leads (score desc);
create index if not exists idx_leads_created_at on public.leads (created_at desc);
create index if not exists idx_leads_is_demo on public.leads (is_demo);

-- 2. Workflow Executions Table
create table if not exists public.workflow_executions (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete cascade,
  n8n_execution_id text not null unique,
  status text not null default 'Waiting' check (
    status in ('Waiting', 'Running', 'Completed', 'Failed', 'Skipped')
  ),
  current_stage text not null default 'lead_submitted',
  mode text not null default 'n8n' check (mode in ('n8n', 'demo')),
  telemetry_source text not null default 'estimated' check (
    telemetry_source in ('n8n_api', 'callback', 'estimated', 'simulated')
  ),
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  duration integer,
  error_message text,
  raw_execution_data jsonb
);

create index if not exists idx_workflow_executions_lead_id on public.workflow_executions (lead_id);
create index if not exists idx_workflow_executions_started_at on public.workflow_executions (started_at desc);

-- 3. Workflow Logs Table
create table if not exists public.workflow_logs (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete cascade,
  execution_id text not null references public.workflow_executions(n8n_execution_id) on delete cascade,
  stage text not null,
  node_name text not null,
  status text not null check (status in ('Waiting', 'Running', 'Completed', 'Failed', 'Skipped')),
  message text not null,
  timestamp timestamptz not null default now(),
  duration integer,
  input_data jsonb,
  output_data jsonb
);

create index if not exists idx_workflow_logs_execution_id on public.workflow_logs (execution_id);
create index if not exists idx_workflow_logs_lead_id on public.workflow_logs (lead_id);
create index if not exists idx_workflow_logs_timestamp on public.workflow_logs (timestamp asc);

-- 4. Email Logs Table
create table if not exists public.email_logs (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete cascade,
  recipient text not null,
  email_type text not null check (
    email_type in ('Invalid Lead Email', 'HOT Lead Email', 'WARM Lead Email', 'COLD Lead Email')
  ),
  subject text not null,
  body_preview text not null default '',
  lead_category text not null check (lead_category in ('HOT', 'WARM', 'COLD', 'INVALID')),
  delivery_status text not null check (
    delivery_status in ('Simulated (Demo)', 'Triggered in n8n', 'Delivery Unconfirmed', 'Delivered', 'Failed')
  ),
  timestamp timestamptz not null default now(),
  is_demo boolean not null default false
);

create index if not exists idx_email_logs_lead_id on public.email_logs (lead_id);
create index if not exists idx_email_logs_timestamp on public.email_logs (timestamp desc);

-- 5. Activity Events Table
create table if not exists public.activity_events (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references public.leads(id) on delete cascade,
  execution_id text,
  event_type text not null,
  title text not null,
  description text not null,
  lead_name text,
  company_name text,
  category text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_activity_events_created_at on public.activity_events (created_at desc);

-- Auto-update updated_at trigger on leads
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_leads_updated_at on public.leads;
create trigger trg_leads_updated_at
  before update on public.leads
  for each row execute function public.set_updated_at();

-- Row Level Security (Server uses service_role key; deny direct anon writes)
alter table public.leads enable row level security;
alter table public.workflow_executions enable row level security;
alter table public.workflow_logs enable row level security;
alter table public.email_logs enable row level security;
alter table public.activity_events enable row level security;
