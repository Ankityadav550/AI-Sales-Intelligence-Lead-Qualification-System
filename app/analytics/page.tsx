"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Activity,
  AlertCircle,
  BrainCircuit,
  FlaskConical,
  Inbox,
  RefreshCw,
  ShieldCheck,
  Target,
  TrendingUp,
  Wifi,
} from "lucide-react";
import { useDataRevision } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { AnalyticsData } from "@/types/analytics";

const AnalyticsChartsGrid = dynamic(
  () =>
    import("@/components/analytics/AnalyticsChartsGrid").then(
      (mod) => mod.AnalyticsChartsGrid
    ),
  {
    ssr: false,
    loading: () => (
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Skeleton className="h-80 rounded-2xl" />
        <Skeleton className="h-80 rounded-2xl" />
        <Skeleton className="h-80 rounded-2xl" />
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    ),
  }
);

export default function AnalyticsPage() {
  const dataRevision = useDataRevision();
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAnalytics = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/analytics", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load analytics.");
      const json = (await res.json()) as AnalyticsData;
      setData(json);
    } catch (err) {
      if (!silent) {
        setError(err instanceof Error ? err.message : "Error loading analytics.");
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAnalytics(data !== null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataRevision, loadAnalytics]);

  const hasRunning = (data?.workflowMetrics.running ?? 0) > 0;

  useEffect(() => {
    if (!hasRunning) return;
    const timer = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      void loadAnalytics(true);
    }, 3000);
    return () => clearInterval(timer);
  }, [hasRunning, loadAnalytics]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-white/[0.08] bg-surface p-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-semibold text-foreground">
              Pipeline &amp; AI Performance Analytics
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Loading computed analytics from persisted database records...
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-2xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Skeleton className="h-72 rounded-2xl" />
          <Skeleton className="h-72 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-red-500/20 bg-surface p-10 text-center">
        <AlertCircle className="h-8 w-8 text-danger" />
        <p className="mt-2 text-sm font-medium text-foreground">
          {error ?? "Unable to compute analytics"}
        </p>
        <Button onClick={() => void loadAnalytics(false)} variant="secondary" className="mt-4">
          <RefreshCw className="h-4 w-4" /> Retry
        </Button>
      </div>
    );
  }

  const aiStats = [
    {
      label: "Average Score",
      value:
        data.aiPerformance.averageScore !== null
          ? `${data.aiPerformance.averageScore}/10`
          : "—",
      icon: Target,
      color: "text-indigo-400",
    },
    {
      label: "Avg AI Confidence",
      value:
        data.aiPerformance.averageConfidence !== null
          ? `${data.aiPerformance.averageConfidence}%`
          : "—",
      icon: BrainCircuit,
      color: "text-purple-400",
    },
    {
      label: "HOT Lead Share",
      value:
        data.aiPerformance.hotLeadPercentage !== null
          ? `${data.aiPerformance.hotLeadPercentage}%`
          : "—",
      icon: TrendingUp,
      color: "text-orange-400",
    },
    {
      label: "Website Analysis Rate",
      value:
        data.aiPerformance.websiteAnalysisSuccessRate !== null
          ? `${data.aiPerformance.websiteAnalysisSuccessRate}%`
          : "—",
      icon: ShieldCheck,
      color: "text-emerald-400",
    },
    {
      label: "Workflow Success Rate",
      value:
        data.workflowMetrics.successRate !== null
          ? `${data.workflowMetrics.successRate}%`
          : "—",
      icon: Activity,
      color: "text-sky-400",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-white/[0.08] bg-surface p-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-foreground">
              Pipeline &amp; AI Performance Analytics
            </h2>
            {data.mode === "demo" ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-violet-500/30 bg-violet-500/15 px-2.5 py-0.5 text-[11px] font-medium text-violet-300">
                <FlaskConical className="h-3 w-3" />
                Demo Data Only
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                <Wifi className="h-3 w-3" />
                Live n8n Data ({data.totalLeads} leads)
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Calculated strictly from persisted database records ({data.aiPerformance.totalEvaluated} evaluated leads).
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void loadAnalytics(false)}>
          <RefreshCw className="h-3.5 w-3.5" />
          Recalculate
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {aiStats.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label}>
              <CardContent className="flex items-center justify-between p-4">
                <div>
                  <p className="text-[11px] font-medium text-muted-foreground">
                    {item.label}
                  </p>
                  <p className="mt-1 text-2xl font-bold text-foreground">
                    {item.value}
                  </p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-elevated/80">
                  <Icon className={`h-5 w-5 ${item.color}`} />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {data.totalLeads === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-white/[0.08] bg-surface p-14 text-center">
          <Inbox className="h-9 w-9 text-primary/80" />
          <p className="mt-3 text-sm font-semibold text-foreground">
            No real leads to chart yet
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Submit a lead through the intake form to run n8n and generate live analytics.
          </p>
          <Button asChild className="mt-4">
            <Link href="/analyze">Submit First Lead</Link>
          </Button>
        </div>
      ) : (
        <>
          <AnalyticsChartsGrid data={data} />

          <div className="rounded-2xl border border-white/[0.08] bg-surface shadow-card">
            <div className="flex flex-col space-y-1.5 p-5 pb-3">
              <h3 className="text-base font-semibold leading-none tracking-tight text-foreground">
                Conversion Pipeline
              </h3>
              <p className="text-xs text-muted-foreground">
                Sales lifecycle progression from New to Converted
              </p>
            </div>
            <div className="p-5 pt-0">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                {data.conversionPipeline.map((stage, idx) => (
                  <div
                    key={stage.stage}
                    className="rounded-xl border border-white/[0.08] bg-elevated/60 p-4"
                  >
                    <p className="text-[11px] font-medium text-muted-foreground">
                      Stage {idx + 1}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-foreground">
                      {stage.stage}
                    </p>
                    <p className="mt-2 text-2xl font-bold text-primary">
                      {stage.count}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
