import {
  AlertTriangle,
  Clock,
  Flame,
  Loader2,
  Snowflake,
  Sun,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type {
  LeadCategory,
  LeadStatus,
  NodeExecutionStatus,
  ProcessingStatus,
} from "@/types/lead";

export function LeadCategoryBadge({
  category,
  size = "sm",
}: {
  category: LeadCategory | null | undefined;
  size?: "sm" | "md";
}) {
  const padding = size === "md" ? "px-3 py-1 text-xs" : "px-2.5 py-0.5 text-[11px]";

  if (category === "HOT") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-full border border-red-500/40 bg-gradient-to-r from-red-500/20 to-orange-500/20 font-semibold tracking-wide text-red-300 shadow-glow-hot",
          padding
        )}
      >
        <Flame className="h-3 w-3 text-orange-400" />
        HOT
      </span>
    );
  }
  if (category === "WARM") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-500/15 font-semibold tracking-wide text-amber-300",
          padding
        )}
      >
        <Sun className="h-3 w-3 text-amber-400" />
        WARM
      </span>
    );
  }
  if (category === "COLD") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-full border border-blue-500/30 bg-blue-500/12 font-semibold tracking-wide text-blue-300",
          padding
        )}
      >
        <Snowflake className="h-3 w-3 text-blue-400" />
        COLD
      </span>
    );
  }
  if (category === "INVALID") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-full border border-rose-500/35 bg-rose-500/15 font-semibold tracking-wide text-rose-300",
          padding
        )}
      >
        <AlertTriangle className="h-3 w-3" />
        INVALID
      </span>
    );
  }
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border border-white/10 bg-elevated font-medium text-muted-foreground",
        padding
      )}
    >
      Pending
    </span>
  );
}

const PROCESSING_STYLES: Record<ProcessingStatus, string> = {
  Submitted: "border-slate-500/30 bg-slate-500/12 text-slate-300",
  Processing: "border-indigo-500/40 bg-indigo-500/15 text-indigo-300",
  Completed: "border-emerald-500/35 bg-emerald-500/15 text-emerald-300",
  Failed: "border-red-500/40 bg-red-500/15 text-red-300",
};

export function ProcessingStatusBadge({
  status,
}: {
  status: ProcessingStatus;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
        PROCESSING_STYLES[status]
      )}
    >
      {status === "Processing" && <Loader2 className="h-3 w-3 animate-spin" />}
      {status === "Completed" && <CheckCircle2 className="h-3 w-3" />}
      {status === "Failed" && <XCircle className="h-3 w-3" />}
      {status === "Submitted" && <Clock className="h-3 w-3" />}
      {status}
    </span>
  );
}

const STATUS_STYLES: Record<LeadStatus, string> = {
  New: "border-indigo-500/30 bg-indigo-500/12 text-indigo-300",
  Contacted: "border-sky-500/30 bg-sky-500/12 text-sky-300",
  "Meeting Scheduled": "border-purple-500/30 bg-purple-500/15 text-purple-300",
  "Proposal Sent": "border-amber-500/30 bg-amber-500/15 text-amber-300",
  Converted: "border-emerald-500/35 bg-emerald-500/15 text-emerald-300",
  Lost: "border-slate-500/30 bg-slate-500/12 text-slate-400",
};

export function LeadStatusBadge({ status }: { status: LeadStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
        STATUS_STYLES[status]
      )}
    >
      {status}
    </span>
  );
}

const WF_STYLES: Record<NodeExecutionStatus, string> = {
  Waiting: "border-slate-500/30 bg-slate-500/12 text-slate-300",
  Running: "border-indigo-500/40 bg-indigo-500/15 text-indigo-300 animate-pulse",
  Completed: "border-emerald-500/35 bg-emerald-500/15 text-emerald-300",
  Failed: "border-red-500/40 bg-red-500/15 text-red-300",
  Skipped: "border-slate-600/30 bg-slate-700/20 text-slate-400",
};

export function WorkflowStatusBadge({
  status,
}: {
  status: NodeExecutionStatus;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
        WF_STYLES[status]
      )}
    >
      {status}
    </span>
  );
}

export function DemoBadge({ isDemo }: { isDemo: boolean }) {
  if (!isDemo) return null;
  return (
    <span className="inline-flex items-center rounded-md border border-violet-500/30 bg-violet-500/12 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-violet-300">
      Demo
    </span>
  );
}
