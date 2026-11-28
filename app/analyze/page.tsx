"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  GitBranch,
  Loader2,
  RotateCcw,
  Sparkles,
  Wand2,
  Wifi,
  WifiOff,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { useWorkflowConnection } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { LeadCategoryBadge } from "@/components/ui/lead-badges";
import { Skeleton } from "@/components/ui/skeleton";
import {
  leadSubmissionSchema,
  type LeadSubmissionFormValues,
} from "@/lib/validation/lead";
import type { Lead } from "@/types/lead";
import type {
  WorkflowExecution,
  WorkflowLog,
  WorkflowStageId,
} from "@/types/workflow";

const LeadAnalysisView = dynamic(
  () =>
    import("@/components/analysis/LeadAnalysisView").then(
      (mod) => mod.LeadAnalysisView
    ),
  {
    loading: () => (
      <div className="space-y-4">
        <Skeleton className="h-44 rounded-2xl" />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Skeleton className="h-52 rounded-2xl" />
          <Skeleton className="h-52 rounded-2xl" />
        </div>
      </div>
    ),
  }
);

type StagePillStatus =
  | "Pending"
  | "Processing"
  | "Completed"
  | "Failed"
  | "Skipped";

const TEN_STAGE_TIMELINE: Array<{
  key: string;
  label: string;
  matchStages: WorkflowStageId[];
}> = [
  {
    key: "lead_received",
    label: "Lead received",
    matchStages: ["lead_submitted"],
  },
  {
    key: "validating",
    label: "Validating lead information",
    matchStages: ["validation"],
  },
  {
    key: "researching",
    label: "Researching company website",
    matchStages: ["company_research", "website_analysis"],
  },
  {
    key: "extracting",
    label: "Extracting company information",
    matchStages: ["information_extraction"],
  },
  {
    key: "evaluating",
    label: "AI evaluating lead",
    matchStages: ["ai_lead_evaluation"],
  },
  {
    key: "scoring",
    label: "Generating score",
    matchStages: ["lead_scoring"],
  },
  {
    key: "routing",
    label: "Routing lead",
    matchStages: ["lead_routing"],
  },
  {
    key: "saving",
    label: "Saving lead analysis",
    matchStages: ["storage"],
  },
  {
    key: "communication",
    label: "Preparing communication",
    matchStages: ["email_communication", "notification"],
  },
  {
    key: "completed",
    label: "Analysis completed",
    matchStages: ["completed"],
  },
];

interface SubmitLeadResponse {
  success: boolean;
  leadId?: string;
  executionId?: string;
  status?: "processing" | "completed" | "failed";
  category?: string;
  message?: string;
  error?: string;
  lead?: Lead;
}

interface LeadPollResponse {
  lead: Lead;
  status: string;
  category: string;
  score: number | null;
  execution: WorkflowExecution | null;
}

const SESSION_KEY = "ai_sales_active_qualification";

function AnalyzePageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const connection = useWorkflowConnection();
  const [submitting, setSubmitting] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [activeLeadId, setActiveLeadId] = useState<string | null>(null);
  const [activeExecId, setActiveExecId] = useState<string | null>(null);
  const [processingState, setProcessingState] = useState<
    "idle" | "processing" | "completed" | "failed"
  >("idle");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [callbackDelayed, setCallbackDelayed] = useState(false);
  const [pollError, setPollError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [workflowLogs, setWorkflowLogs] = useState<WorkflowLog[]>([]);
  const [completedLead, setCompletedLead] = useState<Lead | null>(null);

  const mountedRef = useRef(true);
  const pollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pollAbortRef = useRef<AbortController | null>(null);
  const startedAtRef = useRef<number | null>(null);
  const isPollingRef = useRef(false);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<LeadSubmissionFormValues>({
    resolver: zodResolver(leadSubmissionSchema),
    defaultValues: {
      name: "",
      companyName: "",
      website: "",
      email: "",
      phone: "",
      budget: "",
      requirement: "",
      additionalInformation: "",
      website_hp: "",
    },
  });

  const stopPolling = useCallback(() => {
    isPollingRef.current = false;
    if (pollTimerRef.current) {
      clearTimeout(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    if (pollAbortRef.current) {
      pollAbortRef.current.abort();
      pollAbortRef.current = null;
    }
  }, []);

  const persistActiveSession = useCallback(
    (leadId: string | null, execId: string | null) => {
      try {
        if (leadId) {
          sessionStorage.setItem(
            SESSION_KEY,
            JSON.stringify({ leadId, executionId: execId })
          );
          const url = new URL(window.location.href);
          url.searchParams.set("leadId", leadId);
          if (execId) url.searchParams.set("executionId", execId);
          window.history.replaceState({}, "", url.toString());
        } else {
          sessionStorage.removeItem(SESSION_KEY);
          const url = new URL(window.location.href);
          url.searchParams.delete("leadId");
          url.searchParams.delete("executionId");
          window.history.replaceState({}, "", url.toString());
        }
      } catch {
        // Ignore storage errors
      }
    },
    []
  );

  /**
   * Polls GET /api/leads/[id]?poll=1 every 2.5 seconds using the leadId
   * so we always fetch the latest persisted lead record from the database.
   */
  const pollLeadById = useCallback(
    async (leadId: string) => {
      if (!mountedRef.current || !isPollingRef.current) return;

      if (pollAbortRef.current) pollAbortRef.current.abort();
      const controller = new AbortController();
      pollAbortRef.current = controller;

      try {
        const res = await fetch(
          `/api/leads/${encodeURIComponent(leadId)}?poll=1`,
          { signal: controller.signal, cache: "no-store" }
        );
        if (!mountedRef.current || !isPollingRef.current) return;

        if (!res.ok) {
          if (res.status === 404) {
            persistActiveSession(null, null);
            setPollError("Lead record no longer exists.");
            stopPolling();
            return;
          }
          throw new Error(`Status check returned HTTP ${res.status}`);
        }

        setPollError(null);
        const data = (await res.json()) as LeadPollResponse;
        if (!mountedRef.current || !isPollingRef.current) return;

        const lead = data.lead;
        if (lead.n8n_execution_id) {
          setActiveExecId(lead.n8n_execution_id);
        }
        if (data.execution?.logs) {
          setWorkflowLogs(data.execution.logs);
        }

        if (lead.processing_status === "Completed") {
          setCompletedLead(lead);
          setProcessingState("completed");
          setCallbackDelayed(false);
          setStatusMessage("AI qualification completed.");
          toast.success(
            `AI analysis completed: ${lead.score ?? "N/A"}/10 (${
              lead.category ?? "Completed"
            })`
          );
          stopPolling();
          return;
        }

        if (lead.processing_status === "Failed") {
          setProcessingState("failed");
          setCallbackDelayed(false);
          const errMsg =
            data.execution?.error_message ||
            "n8n workflow failed. Lead data has been preserved.";
          setSubmitError(errMsg);
          toast.error(errMsg);
          stopPolling();
          return;
        }

        // Still processing — check if > 25s elapsed without callback
        if (
          startedAtRef.current &&
          Date.now() - startedAtRef.current > 25_000
        ) {
          setCallbackDelayed(true);
        }

        if (mountedRef.current && isPollingRef.current) {
          pollTimerRef.current = setTimeout(() => {
            void pollLeadById(leadId);
          }, 2500);
        }
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        setPollError(
          err instanceof Error ? err.message : "Temporary polling error"
        );
        if (mountedRef.current && isPollingRef.current) {
          pollTimerRef.current = setTimeout(() => {
            void pollLeadById(leadId);
          }, 3000);
        }
      }
    },
    [persistActiveSession, stopPolling]
  );

  const startPollingLead = useCallback(
    (leadId: string) => {
      stopPolling();
      isPollingRef.current = true;
      void pollLeadById(leadId);
    },
    [pollLeadById, stopPolling]
  );

  // Recover active or completed lead across browser refresh
  useEffect(() => {
    mountedRef.current = true;

    let recoverLeadId = searchParams.get("leadId");
    let recoverExecId = searchParams.get("executionId");

    if (!recoverLeadId) {
      try {
        const saved = sessionStorage.getItem(SESSION_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as {
            leadId?: string;
            executionId?: string;
          };
          recoverLeadId = parsed.leadId || null;
          recoverExecId = recoverExecId || parsed.executionId || null;
        }
      } catch {
        // Ignore
      }
    }

    if (recoverLeadId) {
      setActiveLeadId(recoverLeadId);
      if (recoverExecId) setActiveExecId(recoverExecId);
      setProcessingState("processing");
      setStatusMessage("Checking persisted lead status...");
      startedAtRef.current = Date.now();
      startPollingLead(recoverLeadId);
    }

    return () => {
      mountedRef.current = false;
      stopPolling();
    };
  }, [searchParams, startPollingLead, stopPolling]);

  const fillSampleProspect = () => {
    setValue("name", "Siddharth Joshi", { shouldValidate: true });
    setValue("companyName", "FinPulse Payments", { shouldValidate: true });
    setValue("website", "https://www.freshworks.com", { shouldValidate: true });
    setValue("email", "siddharth.demo@gmail.com", { shouldValidate: true });
    setValue("phone", "+91 98201 44510", { shouldValidate: true });
    setValue("budget", "400000", { shouldValidate: true });
    setValue(
      "requirement",
      "Build an AI sales qualification chatbot, automated KYC onboarding workflow, and instant HubSpot CRM sync with Slack notifications.",
      { shouldValidate: true }
    );
  };

  const onSubmit = async (values: LeadSubmissionFormValues) => {
    stopPolling();
    setSubmitting(true);
    setSubmitError(null);
    setPollError(null);
    setCompletedLead(null);
    setWorkflowLogs([]);
    setCallbackDelayed(false);
    setProcessingState("processing");
    setStatusMessage("Submitting lead to backend and n8n webhook...");
    startedAtRef.current = Date.now();

    const payload = {
      name: values.name,
      companyName: values.companyName,
      website: values.website,
      email: values.email,
      contactNumber: values.phone ?? "",
      budget: values.budget,
      requirement: values.requirement,
      additionalInformation: values.additionalInformation ?? "",
    };

    try {
      const res = await fetch("/api/submit-lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = (await res.json()) as SubmitLeadResponse;

      if (json.leadId) setActiveLeadId(json.leadId);
      if (json.executionId) setActiveExecId(json.executionId);

      if (!res.ok || !json.success) {
        setProcessingState("failed");
        setSubmitError(
          json.error ?? `Webhook submission failed (HTTP ${res.status}).`
        );
        if (json.leadId) {
          persistActiveSession(json.leadId, json.executionId ?? null);
        }
        toast.error(json.error ?? "Failed to submit lead to n8n.");
        return;
      }

      if (json.leadId) {
        persistActiveSession(json.leadId, json.executionId ?? null);
      }

      if (json.status === "completed" && json.lead) {
        setCompletedLead(json.lead);
        setProcessingState("completed");
        setStatusMessage("AI qualification completed.");
        toast.success("AI qualification completed!");
        return;
      }

      // Async processing: n8n acknowledged receipt; start polling GET /api/leads/[id]
      setProcessingState("processing");
      setStatusMessage("Lead accepted by n8n. AI qualification is running.");
      toast.success("Lead accepted by n8n. AI qualification is running.");

      if (json.leadId) {
        startPollingLead(json.leadId);
      }
    } catch (err) {
      setProcessingState("failed");
      const msg =
        err instanceof Error ? err.message : "Failed to submit lead.";
      setSubmitError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRetry = async () => {
    if (!activeLeadId) return;
    stopPolling();
    setRetrying(true);
    setSubmitError(null);
    setPollError(null);
    setCallbackDelayed(false);
    setProcessingState("processing");
    setStatusMessage("Retrying n8n workflow execution...");
    startedAtRef.current = Date.now();

    try {
      const res = await fetch(
        `/api/leads/${encodeURIComponent(activeLeadId)}/retry`,
        { method: "POST" }
      );
      const json = (await res.json()) as {
        async?: boolean;
        executionId?: string;
        lead?: Lead;
        error?: string;
      };
      if (!res.ok) throw new Error(json.error ?? "Retry failed.");

      if (json.executionId) {
        setActiveExecId(json.executionId);
        persistActiveSession(activeLeadId, json.executionId);
      }

      if (json.async) {
        setStatusMessage("Lead accepted by n8n. AI qualification is running.");
        startPollingLead(activeLeadId);
      } else if (json.lead) {
        setCompletedLead(json.lead);
        setProcessingState("completed");
        setStatusMessage("AI qualification completed.");
        toast.success("Workflow retry completed!");
      }
    } catch (err) {
      setProcessingState("failed");
      const msg = err instanceof Error ? err.message : "Retry failed.";
      setSubmitError(msg);
      toast.error(msg);
    } finally {
      setRetrying(false);
    }
  };

  const getTimelineStageStatus = (
    stageKey: string,
    matchStages: WorkflowStageId[]
  ): StagePillStatus => {
    const matchingLog = workflowLogs.find((l) => matchStages.includes(l.stage));
    if (matchingLog) {
      if (matchingLog.status === "Completed") return "Completed";
      if (matchingLog.status === "Failed") return "Failed";
      if (matchingLog.status === "Skipped") return "Skipped";
      if (matchingLog.status === "Running") return "Processing";
    }

    if (processingState === "completed") return "Completed";
    if (processingState === "failed") {
      return stageKey === "lead_received" ? "Completed" : "Failed";
    }
    if (processingState === "processing") {
      return stageKey === "lead_received" ? "Completed" : "Processing";
    }
    return "Pending";
  };

  const isWorking = submitting || processingState === "processing" || retrying;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-white/[0.08] bg-gradient-to-r from-surface via-surface to-purple-950/25 p-5 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-bold tracking-tight text-foreground">
              Qualify a New Lead
            </h2>
            {connection?.n8nConfigured ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                <Wifi className="h-3 w-3" />
                Live n8n Async Pipeline
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-medium text-amber-300">
                <WifiOff className="h-3 w-3" />
                Webhook URL Missing
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Submit a prospect&apos;s information to trigger your n8n AI qualification workflow and watch live updates as callbacks arrive.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          type="button"
          onClick={fillSampleProspect}
          disabled={isWorking}
        >
          <Wand2 className="h-3.5 w-3.5 text-primary" />
          Fill Sample Input
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <Card className="xl:col-span-7">
          <CardHeader>
            <CardTitle>Prospect Intake Form</CardTitle>
            <CardDescription>
              Creates a persisted lead record immediately, triggers n8n server-side, and polls by leadId until n8n sends the callback.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleSubmit(onSubmit)}
              className="space-y-4"
              noValidate
            >
              <input
                type="text"
                tabIndex={-1}
                autoComplete="off"
                className="hidden"
                {...register("website_hp")}
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-200">
                    Full Name <span className="text-danger">*</span>
                  </label>
                  <Input placeholder="e.g. Aarav Mehta" {...register("name")} />
                  {errors.name && (
                    <p className="text-[11px] text-red-400">
                      {errors.name.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-200">
                    Company Name <span className="text-danger">*</span>
                  </label>
                  <Input
                    placeholder="e.g. PulseCloud SaaS"
                    {...register("companyName")}
                  />
                  {errors.companyName && (
                    <p className="text-[11px] text-red-400">
                      {errors.companyName.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-200">
                    Website URL <span className="text-danger">*</span>
                  </label>
                  <Input
                    type="url"
                    placeholder="https://example.com"
                    {...register("website")}
                  />
                  {errors.website && (
                    <p className="text-[11px] text-red-400">
                      {errors.website.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-200">
                    Email <span className="text-danger">*</span>
                  </label>
                  <Input
                    type="email"
                    placeholder="founder@company.com"
                    {...register("email")}
                  />
                  {errors.email && (
                    <p className="text-[11px] text-red-400">
                      {errors.email.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-200">
                    Contact Number
                  </label>
                  <Input placeholder="+91 98XXXXXXXX" {...register("phone")} />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-200">
                    Budget <span className="text-danger">*</span>
                  </label>
                  <Input placeholder="e.g. 250000" {...register("budget")} />
                  {errors.budget && (
                    <p className="text-[11px] text-red-400">
                      {errors.budget.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-200">
                  Automation Requirement <span className="text-danger">*</span>
                </label>
                <Textarea
                  placeholder="Describe the prospect's workflow bottlenecks, CRM tools, and AI automation goals..."
                  {...register("requirement")}
                />
                {errors.requirement && (
                  <p className="text-[11px] text-red-400">
                    {errors.requirement.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-200">
                  Additional Information (Optional)
                </label>
                <Input
                  placeholder="Timeline, team size, or notes..."
                  {...register("additionalInformation")}
                />
              </div>

              {processingState === "processing" && (
                <div
                  className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-xs ${
                    callbackDelayed
                      ? "border-amber-500/35 bg-amber-500/12 text-amber-200"
                      : "border-indigo-500/35 bg-indigo-500/12 text-indigo-200"
                  }`}
                >
                  <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin" />
                  <div className="space-y-1">
                    <p className="font-semibold">
                      {callbackDelayed
                        ? "n8n workflow completed, but AI results have not been received by the application yet."
                        : statusMessage ??
                          "Lead accepted by n8n. AI qualification is running."}
                    </p>
                    <p className="text-[11px] opacity-85">
                      {callbackDelayed
                        ? "Verify your n8n HTTP Request callback node sends a POST to http://127.0.0.1:3000/api/webhooks/n8n with x-callback-secret, leadId, processingStatus, and AI output fields. Still polling..."
                        : "Polling GET /api/leads/[id] every 2.5s for the persisted database update."}
                    </p>
                    {pollError && (
                      <p className="text-[11px] text-red-300">
                        Polling notice: {pollError}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {submitError && (
                <div className="flex flex-col justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-3.5 text-xs text-red-200 sm:flex-row sm:items-center">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                    <span>{submitError}</span>
                  </div>
                  {activeLeadId && (
                    <div className="flex shrink-0 items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={handleRetry}
                        disabled={retrying}
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Retry
                      </Button>
                      <Button type="button" size="sm" variant="outline" asChild>
                        <Link href={`/leads/${activeLeadId}`}>View Lead</Link>
                      </Button>
                    </div>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Button type="submit" size="lg" disabled={isWorking}>
                  {isWorking ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      AI analysis in progress...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      Analyze Lead with AI
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  disabled={submitting}
                  onClick={() => {
                    stopPolling();
                    reset();
                    setSubmitError(null);
                    setPollError(null);
                    setCompletedLead(null);
                    setWorkflowLogs([]);
                    setActiveLeadId(null);
                    setActiveExecId(null);
                    setProcessingState("idle");
                    setStatusMessage(null);
                    setCallbackDelayed(false);
                    persistActiveSession(null, null);
                  }}
                >
                  <RotateCcw className="h-4 w-4" />
                  Clear Form
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Live 10-Stage Workflow Timeline */}
        <Card className="xl:col-span-5">
          <CardHeader>
            <CardTitle>Live Workflow Timeline</CardTitle>
            <CardDescription>
              {processingState === "processing"
                ? "Waiting for workflow callback from n8n..."
                : processingState === "completed"
                ? "Completed — real n8n evaluation saved"
                : processingState === "failed"
                ? "Execution failed — lead record preserved"
                : "Submit a lead to track real-time execution stages"}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2 rounded-xl border border-white/[0.08] bg-background/70 p-3.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Status</span>
                <span className="font-semibold capitalize text-foreground">
                  {processingState === "idle" ? "Ready" : processingState}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Lead Score</span>
                <span className="font-mono font-bold text-foreground">
                  {completedLead?.score !== null &&
                  completedLead?.score !== undefined
                    ? `${completedLead.score}/10`
                    : "Pending"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Lead Category</span>
                {completedLead?.category ? (
                  <LeadCategoryBadge category={completedLead.category} />
                ) : (
                  <span className="font-medium text-muted-foreground">
                    Pending
                  </span>
                )}
              </div>
              {activeLeadId && (
                <div className="flex items-center justify-between border-t border-white/[0.06] pt-2 text-[11px] text-muted-foreground">
                  <span>Lead ID: {activeLeadId.slice(0, 8)}…</span>
                  {activeExecId && (
                    <Link
                      href={`/workflow?executionId=${encodeURIComponent(
                        activeExecId
                      )}`}
                      className="inline-flex items-center gap-1 text-primary hover:underline"
                    >
                      <GitBranch className="h-3 w-3" />
                      Monitor
                    </Link>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-2">
              {TEN_STAGE_TIMELINE.map((stage, idx) => {
                const st = getTimelineStageStatus(stage.key, stage.matchStages);
                return (
                  <div
                    key={stage.key}
                    className={`flex items-center justify-between rounded-xl border px-3.5 py-2 text-xs transition-colors ${
                      st === "Completed"
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
                        : st === "Processing"
                        ? "border-primary/40 bg-primary/12 text-slate-100"
                        : st === "Failed"
                        ? "border-red-500/35 bg-red-500/12 text-red-200"
                        : "border-white/[0.06] bg-elevated/40 text-muted-foreground"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      {st === "Completed" ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                      ) : st === "Processing" ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                      ) : st === "Failed" ? (
                        <AlertCircle className="h-3.5 w-3.5 text-red-400" />
                      ) : (
                        <Clock className="h-3.5 w-3.5 opacity-50" />
                      )}
                      <span className="font-medium">
                        {idx + 1}. {stage.label}
                      </span>
                    </div>
                    <span className="text-[10px] uppercase tracking-wider opacity-85">
                      {st}
                    </span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Live AI Results Section */}
      {completedLead && (
        <div className="space-y-4 pt-2 animate-in fade-in duration-200">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-foreground">
                Live AI Qualification Results
              </h3>
              <p className="text-xs text-muted-foreground">
                Automatically updated from your n8n workflow callback
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" asChild>
                <Link href={`/leads/${completedLead.id}`}>
                  Open Lead Detail Page
                </Link>
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => router.push("/dashboard")}
              >
                View Dashboard
              </Button>
            </div>
          </div>
          <LeadAnalysisView lead={completedLead} />
        </div>
      )}
    </div>
  );
}

export default function AnalyzePage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-xs text-muted-foreground">
          Loading AI Lead Qualification workspace...
        </div>
      }
    >
      <AnalyzePageContent />
    </Suspense>
  );
}
