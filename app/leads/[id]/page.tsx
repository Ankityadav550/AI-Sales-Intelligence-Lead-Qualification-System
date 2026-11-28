"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Loader2,
  RefreshCw,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { useDataRevision } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import type { Lead, LeadStatus } from "@/types/lead";
import type { WorkflowExecution } from "@/types/workflow";

const LeadAnalysisView = dynamic(
  () =>
    import("@/components/analysis/LeadAnalysisView").then(
      (mod) => mod.LeadAnalysisView
    ),
  {
    loading: () => (
      <div className="space-y-5">
        <Skeleton className="h-44 rounded-2xl" />
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Skeleton className="h-56 rounded-2xl" />
          <Skeleton className="h-56 rounded-2xl" />
        </div>
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    ),
  }
);

export default function LeadDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const leadId = params.id;

  const dataRevision = useDataRevision();
  const [lead, setLead] = useState<Lead | null>(null);
  const [execution, setExecution] = useState<WorkflowExecution | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadDetail = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/leads/${leadId}`, { cache: "no-store" });
      if (res.status === 404) throw new Error("Lead record not found.");
      if (!res.ok) throw new Error("Failed to fetch lead intelligence.");
      const data = (await res.json()) as {
        lead: Lead;
        execution: WorkflowExecution | null;
      };
      setLead(data.lead);
      setExecution(data.execution);
    } catch (err) {
      if (!silent) {
        setError(err instanceof Error ? err.message : "Failed to load lead.");
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [leadId]);

  useEffect(() => {
    void loadDetail(lead !== null && dataRevision > 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadDetail, dataRevision]);

  const leadProcessingStatus = lead?.processing_status;
  const activeLeadId = lead?.id;

  // Poll /api/leads/[id]/status while lead is Processing
  useEffect(() => {
    if (
      !activeLeadId ||
      (leadProcessingStatus !== "Processing" &&
        leadProcessingStatus !== "Submitted")
    ) {
      return;
    }

    const timer = setInterval(async () => {
      if (typeof document !== "undefined" && document.hidden) return;
      try {
        const res = await fetch(`/api/leads/${activeLeadId}/status`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const statusData = (await res.json()) as {
          processing_status: Lead["processing_status"];
        };
        if (
          statusData.processing_status === "Completed" ||
          statusData.processing_status === "Failed"
        ) {
          void loadDetail();
        }
      } catch {
        // Ignore transient poll error
      }
    }, 2500);

    return () => clearInterval(timer);
  }, [activeLeadId, leadProcessingStatus, loadDetail]);

  const handleStatusChange = async (newStatus: LeadStatus) => {
    if (!lead) return;
    setUpdatingStatus(true);
    try {
      const res = await fetch(`/api/leads/${lead.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lead_status: newStatus }),
      });
      if (!res.ok) throw new Error("Failed to update status.");
      const json = (await res.json()) as { lead: Lead };
      setLead(json.lead);
      toast.success(`Sales lifecycle status updated to ${newStatus}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed");
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleRetry = async () => {
    if (!lead) return;
    setRetrying(true);
    try {
      const res = await fetch(`/api/leads/${lead.id}/retry`, {
        method: "POST",
      });
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(body.error ?? "Retry failed.");
      }
      toast.success("Workflow retry triggered.");
      await loadDetail();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Retry failed");
      await loadDetail();
    } finally {
      setRetrying(false);
    }
  };

  const handleDelete = async () => {
    if (!lead) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/leads/${lead.id}`, { method: "DELETE" });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error ?? "Failed to delete lead.");
      }
      toast.success("Lead deleted");
      router.push("/leads");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed");
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/leads">
              <ArrowLeft className="h-4 w-4" />
              Back to Leads
            </Link>
          </Button>
        </div>
        <Skeleton className="h-44 rounded-2xl" />
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Skeleton className="h-56 rounded-2xl" />
          <Skeleton className="h-56 rounded-2xl" />
        </div>
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }

  if (error || !lead) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-red-500/20 bg-surface p-12 text-center">
        <AlertCircle className="h-8 w-8 text-danger" />
        <p className="mt-3 text-sm font-semibold text-foreground">
          {error ?? "Lead not found"}
        </p>
        <div className="mt-4 flex gap-3">
          <Button variant="outline" asChild>
            <Link href="/leads">Back to Leads</Link>
          </Button>
          <Button variant="secondary" onClick={() => void loadDetail(false)}>
            <RefreshCw className="h-4 w-4" /> Retry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/leads">
            <ArrowLeft className="h-4 w-4" />
            Back to Leads
          </Link>
        </Button>

        <div className="flex items-center gap-2">
          {lead.processing_status === "Failed" && !lead.is_demo && (
            <Button
              variant="secondary"
              size="sm"
              onClick={handleRetry}
              disabled={retrying}
            >
              <RotateCcw
                className={`h-3.5 w-3.5 ${retrying ? "animate-spin" : ""}`}
              />
              {retrying ? "Retrying..." : "Retry Workflow"}
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={() => void loadDetail(false)}>
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={() => setConfirmDeleteOpen(true)}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete Lead
          </Button>
        </div>
      </div>

      {(lead.processing_status === "Processing" ||
        lead.processing_status === "Submitted") && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-indigo-500/35 bg-indigo-500/12 px-5 py-3.5 text-xs text-indigo-200">
          <div className="flex items-center gap-2.5">
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
            <span>
              <strong>AI analysis in progress</strong> — waiting for your n8n
              workflow to finish website research and scoring.
            </span>
          </div>
          <span className="font-mono text-[11px] opacity-80">Auto-polling</span>
        </div>
      )}

      {lead.processing_status === "Failed" && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-red-500/35 bg-red-500/12 px-5 py-3.5 text-xs text-red-200 sm:flex-row sm:items-center">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
            <div>
              <p className="font-semibold">Workflow Execution Failed</p>
              <p className="mt-0.5 text-red-200/85">
                {execution?.error_message ??
                  "The n8n workflow failed to return a valid AI evaluation. Lead data has been preserved."}
              </p>
            </div>
          </div>
          {!lead.is_demo && (
            <Button
              size="sm"
              variant="secondary"
              onClick={handleRetry}
              disabled={retrying}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Retry Workflow
            </Button>
          )}
        </div>
      )}

      <LeadAnalysisView
        lead={lead}
        execution={execution}
        onStatusChange={handleStatusChange}
        updatingStatus={updatingStatus}
      />

      <Dialog open={confirmDeleteOpen} onOpenChange={setConfirmDeleteOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete Lead Record?</DialogTitle>
            <DialogDescription>
              This permanently removes {lead.name} ({lead.company_name}) along
              with its workflow logs and email activity.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-5 flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => setConfirmDeleteOpen(false)}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting ? "Deleting..." : "Confirm Delete"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
