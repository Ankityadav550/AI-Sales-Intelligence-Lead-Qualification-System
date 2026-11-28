"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Clock,
  FlaskConical,
  GitBranch,
  Info,
  Play,
  RefreshCw,
  RotateCcw,
  Terminal,
} from "lucide-react";
import { toast } from "sonner";
import { useDataRevision } from "@/components/layout/AppShell";
import { WORKFLOW_NODES_META } from "@/lib/workflow/stages";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  LeadCategoryBadge,
  WorkflowStatusBadge,
} from "@/components/ui/lead-badges";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDateTime } from "@/lib/utils";
import type { NodeExecutionStatus } from "@/types/lead";
import type {
  WorkflowExecution,
  WorkflowLog,
  WorkflowStageId,
} from "@/types/workflow";

const WorkflowCanvas = dynamic(
  () =>
    import("@/components/workflow/WorkflowCanvas").then(
      (mod) => mod.WorkflowCanvas
    ),
  {
    ssr: false,
    loading: () => <Skeleton className="h-[520px] w-full rounded-2xl" />,
  }
);

const MAIN_STAGE_SEQUENCE: WorkflowStageId[] = [
  "lead_submitted",
  "validation",
  "company_research",
  "website_analysis",
  "information_extraction",
  "ai_lead_evaluation",
  "lead_scoring",
  "lead_routing",
  "storage",
  "email_communication",
  "notification",
  "completed",
];

function WorkflowMonitorContent() {
  const searchParams = useSearchParams();
  const requestedExecId = searchParams.get("executionId");
  const dataRevision = useDataRevision();

  const [executions, setExecutions] = useState<WorkflowExecution[]>([]);
  const [selectedExecId, setSelectedExecId] = useState<string>("");
  const [selectedStage, setSelectedStage] =
    useState<WorkflowStageId>("ai_lead_evaluation");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);
  const [replaying, setReplaying] = useState(false);
  const [replayStep, setReplayStep] = useState<number | null>(null);

  const fetchExecutions = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/workflows/executions?limit=25", {
        cache: "no-store",
      });
      if (!res.ok) throw new Error("Failed to load workflow executions.");
      const json = (await res.json()) as { executions: WorkflowExecution[] };
      setExecutions(json.executions);
      if (json.executions.length > 0) {
        const match =
          requestedExecId &&
          json.executions.find((e) => e.n8n_execution_id === requestedExecId);
        setSelectedExecId((prev) =>
          match
            ? match.n8n_execution_id
            : prev || json.executions[0].n8n_execution_id
        );
      } else {
        setSelectedExecId("");
      }
    } catch (err) {
      if (!silent) {
        setError(
          err instanceof Error ? err.message : "Failed to load executions."
        );
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [requestedExecId]);

  useEffect(() => {
    void fetchExecutions(executions.length > 0 && dataRevision > 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchExecutions, dataRevision]);

  const hasRunning = useMemo(
    () =>
      executions.some((e) => e.status === "Running" || e.status === "Waiting"),
    [executions]
  );

  // Auto-refresh workflow monitor while any execution is Running / Waiting
  useEffect(() => {
    if (!hasRunning) return;
    const timer = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      void fetchExecutions(true);
    }, 3000);
    return () => clearInterval(timer);
  }, [hasRunning, fetchExecutions]);

  const activeExec = useMemo(
    () =>
      executions.find((e) => e.n8n_execution_id === selectedExecId) ??
      executions[0] ??
      null,
    [executions, selectedExecId]
  );

  /**
   * Honest stage mapping:
   * - Uses explicit per-node logs where logged.
   * - Never fabricates per-node completion in live n8n mode unless the execution itself completed
   *   and clearly labels telemetry_source as "estimated" when webhook-only integration is used.
   */
  const { stageStatuses, stageDurations, logByStage } = useMemo(() => {
    const statuses: Record<WorkflowStageId, NodeExecutionStatus> = {
      lead_submitted: "Waiting",
      validation: "Waiting",
      invalid_storage: "Skipped",
      invalid_email: "Skipped",
      company_research: "Waiting",
      website_analysis: "Waiting",
      information_extraction: "Waiting",
      ai_lead_evaluation: "Waiting",
      lead_scoring: "Waiting",
      lead_routing: "Waiting",
      storage: "Waiting",
      email_communication: "Waiting",
      notification: "Waiting",
      completed: "Waiting",
    };
    const durations: Partial<Record<WorkflowStageId, number | null>> = {};
    const byStage = new Map<WorkflowStageId, WorkflowLog>();

    if (activeExec?.logs) {
      for (const log of activeExec.logs) {
        byStage.set(log.stage, log);
        statuses[log.stage] = log.status;
        durations[log.stage] = log.duration;
      }
    }

    if (replayStep !== null) {
      MAIN_STAGE_SEQUENCE.forEach((st, idx) => {
        if (idx < replayStep) statuses[st] = "Completed";
        else if (idx === replayStep) statuses[st] = "Running";
        else statuses[st] = "Waiting";
      });
    } else if (activeExec?.status === "Completed") {
      for (const st of MAIN_STAGE_SEQUENCE) {
        if (statuses[st] === "Waiting") statuses[st] = "Completed";
      }
    } else if (activeExec?.status === "Failed") {
      if (statuses[activeExec.current_stage] === "Waiting") {
        statuses[activeExec.current_stage] = "Failed";
      }
    }

    return {
      stageStatuses: statuses,
      stageDurations: durations,
      logByStage: byStage,
    };
  }, [activeExec, replayStep]);

  const runReplayAnimation = () => {
    if (replaying) return;
    setReplaying(true);
    setReplayStep(0);
    let step = 0;
    const timer = setInterval(() => {
      step += 1;
      if (step >= MAIN_STAGE_SEQUENCE.length) {
        clearInterval(timer);
        setReplayStep(null);
        setReplaying(false);
        return;
      }
      setReplayStep(step);
      setSelectedStage(MAIN_STAGE_SEQUENCE[step]);
    }, 500);
  };

  const handleRetryExecution = async () => {
    if (!activeExec) return;
    setRetrying(true);
    try {
      const res = await fetch(`/api/leads/${activeExec.lead_id}/retry`, {
        method: "POST",
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        executionId?: string;
      };
      if (!res.ok) throw new Error(json.error ?? "Retry failed.");
      toast.success("Retried workflow execution!");
      await fetchExecutions();
      if (json.executionId) setSelectedExecId(json.executionId);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Retry failed.");
    } finally {
      setRetrying(false);
    }
  };

  const selectedMeta =
    WORKFLOW_NODES_META.find((m) => m.id === selectedStage) ??
    WORKFLOW_NODES_META[0];
  const selectedLog = logByStage.get(selectedStage) ?? null;

  if (loading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-20 rounded-2xl" />
        <Skeleton className="h-[520px] rounded-2xl" />
      </div>
    );
  }

  if (error && executions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-red-500/20 bg-surface p-12 text-center">
        <AlertCircle className="h-8 w-8 text-danger" />
        <p className="mt-3 text-sm font-semibold text-foreground">{error}</p>
        <Button
          variant="secondary"
          size="sm"
          className="mt-4"
          onClick={() => void fetchExecutions(false)}
        >
          <RefreshCw className="h-4 w-4" />
          Retry
        </Button>
      </div>
    );
  }

  if (executions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-white/[0.08] bg-surface p-14 text-center">
        <GitBranch className="h-9 w-9 text-primary/80" />
        <h3 className="mt-4 text-base font-semibold text-foreground">
          No live n8n executions recorded yet
        </h3>
        <p className="mt-1 max-w-md text-xs text-muted-foreground">
          Submit a lead to execute your n8n AI Sales Intelligence workflow and inspect real execution telemetry here.
        </p>
        <Button asChild className="mt-5">
          <Link href="/analyze">Submit First Lead</Link>
        </Button>
      </div>
    );
  }

  const telemetryLabel =
    activeExec?.telemetry_source === "n8n_api"
      ? "Real n8n Execution API Telemetry"
      : activeExec?.telemetry_source === "callback"
      ? "Confirmed via n8n Response / Callback"
      : activeExec?.telemetry_source === "simulated"
      ? "Simulated Execution (Demo Mode)"
      : "Estimated from Webhook Status";

  return (
    <div className="space-y-5">
      {/* Top Controls Bar */}
      <Card>
        <CardContent className="flex flex-col justify-between gap-4 p-4 lg:flex-row lg:items-center">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <label className="block text-[11px] font-medium text-muted-foreground">
                Inspected Workflow Execution
              </label>
              <select
                value={activeExec?.n8n_execution_id ?? ""}
                onChange={(e) => {
                  setReplayStep(null);
                  setReplaying(false);
                  setSelectedExecId(e.target.value);
                }}
                className="mt-1 h-9 min-w-[260px] rounded-lg border border-white/12 bg-background px-3 text-xs font-medium text-foreground focus:border-primary focus:outline-none"
              >
                {executions.map((exec) => (
                  <option
                    key={exec.n8n_execution_id}
                    value={exec.n8n_execution_id}
                  >
                    {exec.company_name ?? exec.lead_id} (
                    {exec.category ?? exec.status}) — {exec.n8n_execution_id}
                  </option>
                ))}
              </select>
            </div>

            {activeExec && (
              <div className="flex flex-wrap items-center gap-2 pt-3 lg:pt-0">
                <WorkflowStatusBadge status={activeExec.status} />
                {activeExec.category && (
                  <LeadCategoryBadge category={activeExec.category} />
                )}
                {activeExec.score !== null && activeExec.score !== undefined && (
                  <span className="rounded-lg border border-white/10 bg-elevated px-2.5 py-1 font-mono text-[11px] font-semibold text-foreground">
                    Score: {activeExec.score}/10
                  </span>
                )}
                <Link
                  href={`/leads/${activeExec.lead_id}`}
                  className="rounded-lg border border-white/10 bg-elevated px-2.5 py-1 font-mono text-[11px] text-primary hover:underline"
                >
                  Lead: {activeExec.lead_id.slice(0, 8)}…
                </Link>
                <span className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-elevated px-2.5 py-0.5 text-[11px] text-slate-300">
                  {activeExec.mode === "demo" ? (
                    <>
                      <FlaskConical className="h-3 w-3 text-violet-400" />
                      DEMO
                    </>
                  ) : (
                    <>
                      <Info className="h-3 w-3 text-primary" />
                      {telemetryLabel}
                    </>
                  )}
                </span>
                {activeExec.duration !== null && (
                  <span className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-elevated px-2.5 py-1 font-mono text-[11px] text-slate-300">
                    <Clock className="h-3 w-3 text-primary" />
                    {(activeExec.duration / 1000).toFixed(2)}s
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {activeExec?.status === "Failed" && activeExec.mode === "n8n" && (
              <Button
                variant="secondary"
                size="sm"
                onClick={handleRetryExecution}
                disabled={retrying}
              >
                <RotateCcw
                  className={`h-3.5 w-3.5 ${retrying ? "animate-spin" : ""}`}
                />
                {retrying ? "Retrying..." : "Retry Execution"}
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => void fetchExecutions(false)}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </Button>
            <Button size="sm" onClick={runReplayAnimation} disabled={replaying}>
              {replaying ? (
                <>
                  <RotateCcw className="h-3.5 w-3.5 animate-spin" />
                  Animating...
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  Animate Stage Flow
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {activeExec?.error_message && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-red-500/35 bg-red-500/12 p-4 text-xs text-red-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
          <div>
            <p className="font-semibold">Execution Error</p>
            <p className="mt-0.5">{activeExec.error_message}</p>
          </div>
        </div>
      )}

      {/* React Flow Interactive Canvas + Node Inspector */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <WorkflowCanvas
            stageStatuses={stageStatuses}
            stageDurations={stageDurations}
            selectedStage={selectedStage}
            onSelectStage={setSelectedStage}
          />
          <div className="mt-2.5 flex flex-wrap items-center gap-4 px-1 text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              Completed
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-primary animate-pulse" />
              Running
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-danger" />
              Failed
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-slate-600" />
              Waiting / Skipped
            </span>
            <span className="ml-auto">
              Click any node to inspect execution details
            </span>
          </div>
        </div>

        {/* Node Details Panel */}
        <Card className="xl:col-span-4">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                {selectedMeta.stageNumber}
              </span>
              <WorkflowStatusBadge status={stageStatuses[selectedStage]} />
            </div>
            <CardTitle className="text-base">{selectedMeta.label}</CardTitle>
            <CardDescription>{selectedMeta.description}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-white/[0.06] bg-elevated/50 p-3">
                <p className="text-[10px] uppercase text-muted-foreground">
                  Duration
                </p>
                <p className="mt-1 font-mono text-sm font-semibold text-foreground">
                  {selectedLog?.duration !== null &&
                  selectedLog?.duration !== undefined
                    ? `${selectedLog.duration} ms`
                    : "Not provided"}
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.06] bg-elevated/50 p-3">
                <p className="text-[10px] uppercase text-muted-foreground">
                  Timestamp
                </p>
                <p className="mt-1 truncate font-medium text-foreground">
                  {selectedLog ? formatDateTime(selectedLog.timestamp) : "—"}
                </p>
              </div>
            </div>

            {selectedLog?.message && (
              <div className="rounded-xl border border-white/[0.07] bg-background/70 p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Execution Log
                </p>
                <p className="mt-1 text-slate-200">{selectedLog.message}</p>
              </div>
            )}

            <div className="space-y-1.5">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
                <Terminal className="h-3.5 w-3.5 text-primary" />
                Node Input Data
              </p>
              <pre className="max-h-36 overflow-auto rounded-xl border border-white/[0.07] bg-background/90 p-3 font-mono text-[11px] text-slate-300">
                {selectedLog?.input_data
                  ? JSON.stringify(selectedLog.input_data, null, 2)
                  : "// Input passed from upstream n8n node"}
              </pre>
            </div>

            <div className="space-y-1.5">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
                <Terminal className="h-3.5 w-3.5 text-emerald-400" />
                Node Output Data
              </p>
              <pre className="max-h-44 overflow-auto rounded-xl border border-white/[0.07] bg-background/90 p-3 font-mono text-[11px] text-emerald-200/90">
                {selectedLog?.output_data
                  ? JSON.stringify(selectedLog.output_data, null, 2)
                  : activeExec?.error_message &&
                    stageStatuses[selectedStage] === "Failed"
                  ? JSON.stringify({ error: activeExec.error_message }, null, 2)
                  : "// Per-node output not streamed over webhook"}
              </pre>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function WorkflowPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-5">
          <Skeleton className="h-20 rounded-2xl" />
          <Skeleton className="h-[520px] rounded-2xl" />
        </div>
      }
    >
      <WorkflowMonitorContent />
    </Suspense>
  );
}
