"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Briefcase,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  Cpu,
  DollarSign,
  ExternalLink,
  FileText,
  FlaskConical,
  GitBranch,
  Globe,
  Lightbulb,
  Loader2,
  Mail,
  Phone,
  Sparkles,
  Target,
  Users,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DemoBadge,
  LeadCategoryBadge,
  LeadStatusBadge,
  ProcessingStatusBadge,
} from "@/components/ui/lead-badges";
import { formatBudgetDisplay, formatDateTime } from "@/lib/utils";
import type { Lead, LeadStatus } from "@/types/lead";
import type { WorkflowExecution } from "@/types/workflow";

interface LeadAnalysisViewProps {
  lead: Lead;
  execution?: WorkflowExecution | null;
  onStatusChange?: (status: LeadStatus) => Promise<void>;
  updatingStatus?: boolean;
}

const LEAD_STATUS_OPTIONS: LeadStatus[] = [
  "New",
  "Contacted",
  "Meeting Scheduled",
  "Proposal Sent",
  "Converted",
  "Lost",
];

function displayValue(val: string | null | undefined): string {
  return val && val.trim().length > 0 ? val : "Not provided";
}

export function LeadAnalysisView({
  lead,
  execution,
  onStatusChange,
  updatingStatus,
}: LeadAnalysisViewProps) {
  const [showRawJson, setShowRawJson] = useState(false);

  const isProcessing =
    lead.processing_status === "Processing" ||
    lead.processing_status === "Submitted";
  const score = lead.score;
  const confidencePct =
    lead.confidence !== null ? Math.round(lead.confidence * 100) : null;
  const formattedBudget = formatBudgetDisplay(lead.budget);

  const scoreRingColor =
    lead.category === "HOT"
      ? "#EF4444"
      : lead.category === "WARM"
      ? "#F59E0B"
      : lead.category === "COLD"
      ? "#3B82F6"
      : "#6366F1";

  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const dashOffset =
    score !== null ? circumference - (score / 10) * circumference : circumference;

  return (
    <div className="space-y-6">
      {/* Top Lead Header Card */}
      <Card className="overflow-hidden border-white/[0.1] bg-gradient-to-br from-surface via-surface to-indigo-950/25">
        <CardContent className="p-6">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <LeadCategoryBadge category={lead.category} size="md" />
                <ProcessingStatusBadge status={lead.processing_status} />
                <LeadStatusBadge status={lead.lead_status} />
                <DemoBadge isDemo={lead.is_demo} />
                {lead.is_demo && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-violet-500/30 bg-violet-500/12 px-2.5 py-0.5 text-[11px] font-medium text-violet-300">
                    <FlaskConical className="h-3 w-3" />
                    Demo Simulation
                  </span>
                )}
              </div>

              <div>
                <h2 className="text-2xl font-bold tracking-tight text-foreground">
                  {lead.name}
                </h2>
                <p className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                  <span className="font-medium text-slate-200">
                    {lead.company_name}
                  </span>
                  <span>•</span>
                  <a
                    href={lead.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-primary hover:underline"
                  >
                    {lead.website}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-slate-400" />
                  {lead.email}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-slate-400" />
                  {lead.phone ? lead.phone : "Not provided"}
                </span>
                <span>Submitted {formatDateTime(lead.created_at)}</span>
                {lead.n8n_execution_id && (
                  <span className="font-mono text-[11px] text-slate-400">
                    Exec: {lead.n8n_execution_id}
                  </span>
                )}
              </div>
            </div>

            {/* Right Score Gauge & Controls */}
            <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
              <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-background/70 px-5 py-3.5">
                <div className="relative flex h-28 w-28 items-center justify-center">
                  <svg className="h-28 w-28 -rotate-90" viewBox="0 0 128 128">
                    <circle
                      cx="64"
                      cy="64"
                      r={radius}
                      fill="none"
                      stroke="rgba(148,163,184,0.14)"
                      strokeWidth="10"
                    />
                    <circle
                      cx="64"
                      cy="64"
                      r={radius}
                      fill="none"
                      stroke={scoreRingColor}
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      strokeDashoffset={dashOffset}
                      className="transition-all duration-700"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    {isProcessing ? (
                      <>
                        <Loader2 className="h-5 w-5 animate-spin text-primary" />
                        <span className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                          Pending
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="text-2xl font-bold text-foreground">
                          {score !== null ? `${score}/10` : "N/A"}
                        </span>
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                          {lead.category ?? "Not provided"}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <div>
                    <p className="text-[11px] text-muted-foreground">
                      Confidence
                    </p>
                    <p className="text-lg font-bold text-foreground">
                      {isProcessing
                        ? "Pending"
                        : confidencePct !== null
                        ? `${confidencePct}%`
                        : "Not provided"}
                    </p>
                    <div className="mt-1 h-1.5 w-28 overflow-hidden rounded-full bg-elevated">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-primary to-accent transition-all duration-500"
                        style={{ width: `${confidencePct ?? 0}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <p className="text-[11px] text-muted-foreground">
                      Estimated Project Value
                    </p>
                    <p className="text-sm font-semibold text-emerald-300">
                      {isProcessing
                        ? "Pending"
                        : displayValue(lead.estimated_project_value)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                {onStatusChange && (
                  <label className="space-y-1">
                    <span className="block text-[11px] font-medium text-muted-foreground">
                      Sales Lifecycle Status
                    </span>
                    <select
                      value={lead.lead_status}
                      disabled={updatingStatus}
                      onChange={(e) =>
                        void onStatusChange(e.target.value as LeadStatus)
                      }
                      className="h-9 rounded-lg border border-white/12 bg-background px-3 text-xs font-medium text-foreground focus:border-primary focus:outline-none"
                    >
                      {LEAD_STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                {execution && (
                  <Link
                    href={`/workflow?executionId=${encodeURIComponent(
                      execution.n8n_execution_id
                    )}`}
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-white/12 bg-elevated px-3 text-xs font-medium text-foreground transition hover:bg-[#232b3b]"
                  >
                    <GitBranch className="h-3.5 w-3.5 text-primary" />
                    Inspect Workflow Run
                  </Link>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Recommended Solution, Recommendation, Reason for Score */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-7 border-primary/25 bg-gradient-to-br from-surface to-indigo-950/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lightbulb className="h-4.5 w-4.5 text-primary" />
              Recommended Solution &amp; Recommendation
            </CardTitle>
            <CardDescription>
              Direct recommendation returned by your n8n AI Lead Evaluation Engine
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-xl border border-primary/20 bg-background/60 p-4">
              <p className="text-xs font-medium uppercase tracking-wider text-primary">
                Recommended Solution
              </p>
              <p className="mt-1 text-base font-semibold text-foreground">
                {isProcessing
                  ? "AI analysis in progress..."
                  : displayValue(lead.recommended_solution)}
              </p>
              <div className="mt-3 flex flex-wrap gap-4 text-xs">
                <div>
                  <span className="text-muted-foreground">
                    Estimated Project Value:{" "}
                  </span>
                  <span className="font-semibold text-emerald-300">
                    {isProcessing
                      ? "Pending"
                      : displayValue(lead.estimated_project_value)}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">Submitted Budget: </span>
                  <span className="font-semibold text-foreground">
                    {formattedBudget}
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-white/[0.07] bg-elevated/50 p-4">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <ArrowRight className="h-3.5 w-3.5 text-accent" />
                Final Recommendation
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
                {isProcessing
                  ? "Waiting for n8n recommendation..."
                  : displayValue(lead.recommendation)}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-4.5 w-4.5 text-accent" />
              Reason for Score
            </CardTitle>
            <CardDescription>
              Explicit scoring rationale returned by n8n
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="rounded-xl border border-white/[0.07] bg-background/60 p-4 text-sm leading-relaxed text-slate-200">
              {isProcessing
                ? "AI analysis in progress..."
                : displayValue(lead.reason_for_score)}
            </p>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Confidence</span>
                <span className="font-mono font-semibold text-foreground">
                  {confidencePct !== null ? `${confidencePct}%` : "Not provided"}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-elevated">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-purple-500"
                  style={{ width: `${confidencePct ?? 0}%` }}
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 4 Evaluation Cards */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <BadgeCheck className="h-4 w-4 text-emerald-400" />
              Business Fit
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="rounded-xl border border-white/[0.06] bg-background/60 p-3.5 text-slate-200 leading-relaxed">
              {isProcessing
                ? "Pending..."
                : displayValue(lead.business_fit)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <DollarSign className="h-4 w-4 text-amber-400" />
              Budget Assessment
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-elevated/45 p-3">
              <span className="text-muted-foreground">Submitted Budget</span>
              <span className="font-semibold text-foreground">
                {formattedBudget}
              </span>
            </div>
            <div className="rounded-xl border border-white/[0.06] bg-background/60 p-3 text-slate-200 leading-relaxed">
              {isProcessing
                ? "Pending..."
                : displayValue(lead.budget_assessment)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <FileText className="h-4 w-4 text-indigo-400" />
              Requirement Analysis
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="rounded-xl border border-white/[0.06] bg-background/60 p-3">
              <p className="text-[11px] font-medium text-muted-foreground">
                Submitted Requirement
              </p>
              <p className="mt-1 text-slate-200 leading-relaxed">
                {lead.requirement}
              </p>
              {lead.additional_information && (
                <p className="mt-2 border-t border-white/[0.06] pt-2 text-[11px] text-muted-foreground">
                  Additional Info: {lead.additional_information}
                </p>
              )}
            </div>
            <p className="rounded-xl border border-white/[0.06] bg-elevated/35 p-3 text-slate-200 leading-relaxed">
              {isProcessing
                ? "Pending..."
                : displayValue(lead.requirement_analysis)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Globe className="h-4 w-4 text-sky-400" />
              Website Analysis
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-elevated/45 p-3">
              <span className="text-muted-foreground">Target Website</span>
              <a
                href={lead.website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
              >
                {lead.website}
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <p className="rounded-xl border border-white/[0.06] bg-background/60 p-3 text-slate-200 leading-relaxed">
              {isProcessing
                ? "Pending..."
                : displayValue(lead.website_analysis)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Company Intelligence & AI Automation Opportunities */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-4.5 w-4.5 text-primary" />
            Company Intelligence &amp; AI Automation Opportunities
          </CardTitle>
          <CardDescription>
            Business facts extracted by your n8n Extract Business Summary node
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="rounded-xl border border-white/[0.07] bg-background/60 p-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Company Summary
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
              {isProcessing
                ? "AI analysis in progress..."
                : displayValue(lead.company_summary)}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-white/[0.06] bg-elevated/45 p-3.5">
              <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <Briefcase className="h-3.5 w-3.5 text-indigo-400" />
                Industry
              </p>
              <p className="mt-1 text-sm font-semibold text-foreground">
                {displayValue(lead.industry)}
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.06] bg-elevated/45 p-3.5">
              <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <Users className="h-3.5 w-3.5 text-purple-400" />
                Company Size
              </p>
              <p className="mt-1 text-sm font-semibold text-foreground">
                {displayValue(lead.company_size)}
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.06] bg-elevated/45 p-3.5">
              <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <Target className="h-3.5 w-3.5 text-emerald-400" />
                Target Customers
              </p>
              <p className="mt-1 text-sm font-semibold text-foreground">
                {displayValue(lead.target_customers)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-white/[0.06] bg-elevated/40 p-4">
              <p className="text-xs font-semibold text-foreground">
                Products &amp; Services
              </p>
              {lead.products_services.length === 0 ? (
                <p className="mt-2 text-xs text-muted-foreground">
                  Not provided
                </p>
              ) : (
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {lead.products_services.map((prod) => (
                    <span
                      key={prod}
                      className="rounded-lg border border-white/10 bg-background/80 px-2.5 py-1 text-xs text-slate-200"
                    >
                      {prod}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-white/[0.06] bg-elevated/40 p-4">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <Cpu className="h-3.5 w-3.5 text-primary" />
                AI Automation Opportunities
              </p>
              {lead.ai_automation_opportunities.length === 0 ? (
                <p className="mt-2 text-xs text-muted-foreground">
                  Not provided
                </p>
              ) : (
                <ul className="mt-2.5 space-y-1.5">
                  {lead.ai_automation_opportunities.map((opp) => (
                    <li
                      key={opp}
                      className="flex items-start gap-2 text-xs text-slate-200"
                    >
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                      <span>{opp}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Raw n8n Response Inspector */}
      {lead.raw_n8n_response && (
        <Card>
          <CardHeader className="py-3.5">
            <button
              type="button"
              onClick={() => setShowRawJson((v) => !v)}
              className="flex w-full items-center justify-between text-left"
            >
              <span className="flex items-center gap-2 text-xs font-semibold text-foreground">
                <Code2 className="h-4 w-4 text-primary" />
                Persisted Raw n8n Response Payload
              </span>
              {showRawJson ? (
                <ChevronUp className="h-4 w-4 text-muted-foreground" />
              ) : (
                <ChevronDown className="h-4 w-4 text-muted-foreground" />
              )}
            </button>
          </CardHeader>
          {showRawJson && (
            <CardContent className="pt-0">
              <pre className="max-h-80 overflow-auto rounded-xl border border-white/10 bg-background p-4 font-mono text-[11px] text-slate-300">
                {JSON.stringify(lead.raw_n8n_response, null, 2)}
              </pre>
            </CardContent>
          )}
        </Card>
      )}
    </div>
  );
}
