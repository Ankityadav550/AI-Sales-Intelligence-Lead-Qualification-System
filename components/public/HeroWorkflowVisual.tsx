"use client";

import { Bot, CheckCircle2, Database, GitBranch, Globe, Sparkles, Workflow } from "lucide-react";

const PIPELINE_STEPS = [
  {
    icon: Globe,
    title: "Inbound Request & Web Context",
    detail: "Captures inquiry fields and enriches company domain context",
    tag: "Trigger",
    accent: "text-sky-300 border-sky-500/30 bg-sky-500/10",
  },
  {
    icon: Bot,
    title: "AI Evaluation Agent",
    detail: "Analyzes operational fit, scope clarity, and automation potential",
    tag: "LLM Agent",
    accent: "text-indigo-300 border-indigo-500/30 bg-indigo-500/15",
  },
  {
    icon: GitBranch,
    title: "Intelligent Routing Engine",
    detail: "Routes tasks across priority tracks, CRM records, and notifications",
    tag: "n8n Flow",
    accent: "text-violet-300 border-violet-500/30 bg-violet-500/15",
  },
  {
    icon: Database,
    title: "CRM Sync & Team Action",
    detail: "Delivers structured briefs and automated customer follow-ups",
    tag: "Synced",
    accent: "text-emerald-300 border-emerald-500/30 bg-emerald-500/10",
  },
] as const;

export function HeroWorkflowVisual() {
  return (
    <div
      className="relative mx-auto w-full max-w-2xl lg:ml-auto lg:max-w-[660px]"
      aria-label="Illustration of an AI automation workflow architecture"
    >
      {/* Subtle architectural aura */}
      <div className="pointer-events-none absolute -inset-5 rounded-3xl bg-gradient-to-tr from-indigo-500/15 via-violet-500/10 to-sky-500/10 blur-2xl" />

      <div className="relative overflow-hidden rounded-2xl border border-white/[0.1] bg-[#10141E]/95 p-5 shadow-2xl backdrop-blur-md sm:p-6 lg:p-7">
        {/* Header Bar */}
        <div className="flex items-center justify-between border-b border-white/[0.07] pb-4">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-indigo-500/30 bg-indigo-500/15 text-indigo-300">
              <Workflow className="h-4 w-4" />
            </span>
            <div>
              <p className="text-xs font-semibold text-foreground sm:text-sm">
                Autonomous Automation Blueprint
              </p>
              <p className="text-[11px] text-muted-foreground">
                Event-driven agent orchestration
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-medium text-emerald-300 sm:text-[11px]">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
            Active Pipeline
          </span>
        </div>

        {/* Connected Workflow Nodes */}
        <div className="relative mt-5 space-y-3.5">
          {PIPELINE_STEPS.map((node, index) => {
            const Icon = node.icon;
            return (
              <div key={node.title} className="relative">
                {index < PIPELINE_STEPS.length - 1 && (
                  <div
                    aria-hidden="true"
                    className="absolute left-6 top-14 h-4 w-px bg-gradient-to-b from-indigo-400/50 to-violet-400/20"
                  />
                )}
                <div className="group flex items-start gap-3.5 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5 transition-colors hover:border-indigo-400/35 hover:bg-white/[0.04] sm:p-4">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${node.accent}`}
                  >
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs font-semibold text-foreground sm:text-sm">
                        {node.title}
                      </p>
                      <span className="shrink-0 rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] text-slate-300">
                        {node.tag}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {node.detail}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Architectural Footer Strip */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-[#0B0E16] px-4 py-3 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5 text-slate-300">
            <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
            Human-in-the-loop guardrails
          </span>
          <span className="inline-flex items-center gap-1.5 text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" />
            API &amp; CRM Ready
          </span>
        </div>
      </div>
    </div>
  );
}
