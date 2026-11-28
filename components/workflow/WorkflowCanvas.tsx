"use client";

import "@xyflow/react/dist/style.css";
import { memo, useCallback, useMemo } from "react";
import {
  Background,
  Controls,
  Handle,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Database,
  FileSearch,
  Gauge,
  GitFork,
  Globe,
  Inbox,
  Loader2,
  Mail,
  SearchCheck,
  Send,
  ShieldCheck,
  Sparkles,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { WORKFLOW_NODES_META } from "@/lib/workflow/stages";
import type { NodeExecutionStatus } from "@/types/lead";
import type { WorkflowStageId } from "@/types/workflow";

function getStageIcon(id: WorkflowStageId) {
  switch (id) {
    case "lead_submitted":
      return Inbox;
    case "validation":
      return ShieldCheck;
    case "invalid_storage":
      return AlertTriangle;
    case "invalid_email":
      return Mail;
    case "company_research":
      return Globe;
    case "website_analysis":
      return SearchCheck;
    case "information_extraction":
      return FileSearch;
    case "ai_lead_evaluation":
      return Bot;
    case "lead_scoring":
      return Gauge;
    case "lead_routing":
      return GitFork;
    case "storage":
      return Database;
    case "email_communication":
      return Mail;
    case "notification":
      return Send;
    case "completed":
      return Sparkles;
  }
}

interface CustomNodeData extends Record<string, unknown> {
  stageId: WorkflowStageId;
  stageNumber: string;
  label: string;
  status: NodeExecutionStatus;
  duration: number | null;
  selected: boolean;
}

const WorkflowStageNode = memo(function WorkflowStageNode({
  data,
}: NodeProps<Node<CustomNodeData>>) {
  const Icon = getStageIcon(data.stageId);
  const status = data.status;

  const borderStyle =
    status === "Completed"
      ? "border-emerald-500/55 bg-emerald-950/25 shadow-[0_0_20px_-6px_rgba(34,197,94,0.4)]"
      : status === "Running"
      ? "border-primary bg-indigo-950/40 shadow-[0_0_24px_-4px_rgba(99,102,241,0.65)] ring-2 ring-primary/40 animate-pulse"
      : status === "Failed"
      ? "border-red-500/60 bg-red-950/30 shadow-[0_0_20px_-6px_rgba(239,68,68,0.5)]"
      : status === "Skipped"
      ? "border-slate-700/60 bg-surface/60 opacity-55"
      : "border-white/12 bg-surface/95";

  return (
    <div
      className={cn(
        "w-48 rounded-xl border px-3.5 py-3 text-left transition-all duration-200 hover:border-white/30",
        borderStyle,
        data.selected && "ring-2 ring-accent"
      )}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-2.5 !w-2.5 !border-background !bg-slate-400"
      />
      <Handle
        type="target"
        id="top"
        position={Position.Top}
        className="!h-2 !w-2 !border-background !bg-slate-500"
      />

      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          {data.stageNumber}
        </span>
        {status === "Completed" ? (
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
        ) : status === "Running" ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
        ) : status === "Failed" ? (
          <XCircle className="h-3.5 w-3.5 text-red-400" />
        ) : (
          <span className="h-2 w-2 rounded-full bg-slate-600" />
        )}
      </div>

      <div className="mt-1.5 flex items-center gap-2">
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-elevated text-slate-200">
          <Icon className="h-3.5 w-3.5" />
        </div>
        <p className="truncate text-xs font-semibold text-foreground">
          {data.label}
        </p>
      </div>

      <div className="mt-2 flex items-center justify-between text-[10px] text-muted-foreground">
        <span>{status}</span>
        {data.duration !== null && (
          <span className="font-mono text-slate-300">{data.duration}ms</span>
        )}
      </div>

      <Handle
        type="source"
        position={Position.Right}
        className="!h-2.5 !w-2.5 !border-background !bg-slate-400"
      />
      <Handle
        type="source"
        id="bottom"
        position={Position.Bottom}
        className="!h-2 !w-2 !border-background !bg-amber-400"
      />
    </div>
  );
});

const nodeTypes = {
  workflowStage: WorkflowStageNode,
};

interface WorkflowCanvasProps {
  stageStatuses: Record<WorkflowStageId, NodeExecutionStatus>;
  stageDurations: Partial<Record<WorkflowStageId, number | null>>;
  selectedStage: WorkflowStageId;
  onSelectStage: (stage: WorkflowStageId) => void;
}

export const WorkflowCanvas = memo(function WorkflowCanvas({
  stageStatuses,
  stageDurations,
  selectedStage,
  onSelectStage,
}: WorkflowCanvasProps) {
  const nodes: Array<Node<CustomNodeData>> = useMemo(
    () =>
      WORKFLOW_NODES_META.map((meta) => ({
        id: meta.id,
        type: "workflowStage",
        position: meta.position,
        data: {
          stageId: meta.id,
          stageNumber: meta.stageNumber,
          label: meta.label,
          status: stageStatuses[meta.id] ?? "Waiting",
          duration: stageDurations[meta.id] ?? null,
          selected: selectedStage === meta.id,
        },
      })),
    [stageStatuses, stageDurations, selectedStage]
  );

  const edges: Edge[] = useMemo(() => {
    const mainPairs: Array<[WorkflowStageId, WorkflowStageId, string?]> = [
      ["lead_submitted", "validation"],
      ["validation", "company_research", "Valid Lead"],
      ["company_research", "website_analysis"],
      ["website_analysis", "information_extraction"],
      ["information_extraction", "ai_lead_evaluation"],
      ["ai_lead_evaluation", "lead_scoring"],
      ["lead_scoring", "lead_routing"],
      ["lead_routing", "storage", "HOT / WARM / COLD"],
      ["storage", "email_communication"],
      ["email_communication", "notification"],
      ["notification", "completed"],
    ];

    const list: Edge[] = mainPairs.map(([source, target, label]) => {
      const sourceDone = stageStatuses[source] === "Completed";
      const targetRunning = stageStatuses[target] === "Running";
      const targetDone = stageStatuses[target] === "Completed";
      const targetFailed = stageStatuses[target] === "Failed";

      const stroke = targetFailed
        ? "#EF4444"
        : targetRunning
        ? "#6366F1"
        : sourceDone && targetDone
        ? "#22C55E"
        : "rgba(148,163,184,0.35)";

      return {
        id: `${source}->${target}`,
        source,
        target,
        label,
        animated: targetRunning || (sourceDone && stageStatuses[target] === "Waiting"),
        style: { stroke, strokeWidth: 2 },
        labelStyle: { fill: "#94A3B8", fontSize: 10 },
        labelBgStyle: { fill: "#0B0D12", fillOpacity: 0.85 },
      };
    });

    const invalidActive =
      stageStatuses.invalid_storage !== "Skipped" &&
      stageStatuses.invalid_storage !== "Waiting";

    list.push({
      id: "validation->invalid_storage",
      source: "validation",
      sourceHandle: "bottom",
      target: "invalid_storage",
      targetHandle: "top",
      label: "Invalid Lead",
      animated: stageStatuses.invalid_storage === "Running",
      style: {
        stroke: invalidActive ? "#F59E0B" : "rgba(148,163,184,0.22)",
        strokeWidth: 1.75,
        strokeDasharray: "5 5",
      },
      labelStyle: { fill: "#F59E0B", fontSize: 10 },
      labelBgStyle: { fill: "#0B0D12", fillOpacity: 0.85 },
    });

    list.push({
      id: "invalid_storage->invalid_email",
      source: "invalid_storage",
      target: "invalid_email",
      animated: stageStatuses.invalid_email === "Running",
      style: {
        stroke: invalidActive ? "#F59E0B" : "rgba(148,163,184,0.22)",
        strokeWidth: 1.75,
        strokeDasharray: "5 5",
      },
    });

    return list;
  }, [stageStatuses]);

  const handleNodeClick = useCallback(
    (_: unknown, node: Node) => onSelectStage(node.id as WorkflowStageId),
    [onSelectStage]
  );

  return (
    <div className="h-[520px] w-full overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0B0D12]">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodeClick={handleNodeClick}
        fitView
        fitViewOptions={{ padding: 0.16 }}
        minZoom={0.3}
        maxZoom={1.5}
        proOptions={{ hideAttribution: true }}
      >
        <Background color="rgba(148,163,184,0.12)" gap={20} size={1} />
        <Controls showInteractive={false} />
      </ReactFlow>
    </div>
  );
});
