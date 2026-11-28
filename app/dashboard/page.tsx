"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  AlertCircle,
  FlaskConical,
  Inbox,
  Plus,
  RefreshCw,
  Wifi,
} from "lucide-react";
import { KpiGrid } from "@/components/dashboard/KpiGrid";
import {
  RecentActivityCard,
  RecentLeadsCard,
} from "@/components/dashboard/RecentLeadsAndActivity";
import {
  useDataRevision,
  useTriggerDashboardRefresh,
  useWorkflowConnection,
} from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { DashboardChartsStats, DashboardSummaryStats } from "@/types/analytics";
import type { ActivityEvent, Lead } from "@/types/lead";

const DashboardCharts = dynamic(
  () =>
    import("@/components/dashboard/DashboardCharts").then(
      (mod) => mod.DashboardCharts
    ),
  {
    ssr: false,
    loading: () => (
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Skeleton className="h-72 rounded-2xl lg:col-span-4" />
        <Skeleton className="h-72 rounded-2xl lg:col-span-4" />
        <Skeleton className="h-72 rounded-2xl lg:col-span-4" />
        <Skeleton className="h-72 rounded-2xl lg:col-span-6" />
        <Skeleton className="h-72 rounded-2xl lg:col-span-6" />
      </div>
    ),
  }
);

function DashboardKpiWidget({ dataRevision }: { dataRevision: number }) {
  const [summary, setSummary] = useState<DashboardSummaryStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSummary = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/dashboard/summary", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load KPI summary.");
      const data = (await res.json()) as DashboardSummaryStats;
      setSummary(data);
    } catch (err) {
      if (!silent) {
        setError(err instanceof Error ? err.message : "Failed to load KPIs.");
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSummary(summary !== null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataRevision, loadSummary]);

  const hasProcessing = (summary?.leadsProcessing ?? 0) > 0;

  useEffect(() => {
    if (!hasProcessing) return;
    const timer = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      void loadSummary(true);
    }, 3000);
    return () => clearInterval(timer);
  }, [hasProcessing, loadSummary]);

  if (loading && !summary) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
        {Array.from({ length: 7 }).map((_, i) => (
          <Skeleton key={i} className="h-28 rounded-2xl" />
        ))}
      </div>
    );
  }

  if (error && !summary) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-red-500/20 bg-surface p-8 text-center">
        <AlertCircle className="h-6 w-6 text-danger" />
        <p className="mt-2 text-xs font-semibold text-foreground">{error}</p>
        <Button
          onClick={() => void loadSummary(false)}
          variant="secondary"
          size="sm"
          className="mt-3"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry KPIs
        </Button>
      </div>
    );
  }

  if (!summary) return null;
  return <KpiGrid stats={summary} />;
}

function DashboardChartsWidget({ dataRevision }: { dataRevision: number }) {
  const [charts, setCharts] = useState<DashboardChartsStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadCharts = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/dashboard/charts", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load analytics charts.");
      const data = (await res.json()) as DashboardChartsStats;
      setCharts(data);
    } catch (err) {
      if (!silent) {
        setError(err instanceof Error ? err.message : "Failed to load charts.");
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCharts(charts !== null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataRevision, loadCharts]);

  if (loading && !charts) {
    return (
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Skeleton className="h-72 rounded-2xl lg:col-span-4" />
        <Skeleton className="h-72 rounded-2xl lg:col-span-4" />
        <Skeleton className="h-72 rounded-2xl lg:col-span-4" />
      </div>
    );
  }

  if (error && !charts) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-red-500/20 bg-surface p-8 text-center">
        <AlertCircle className="h-6 w-6 text-danger" />
        <p className="mt-2 text-xs font-semibold text-foreground">{error}</p>
        <Button
          onClick={() => void loadCharts(false)}
          variant="secondary"
          size="sm"
          className="mt-3"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry Charts
        </Button>
      </div>
    );
  }

  if (!charts) return null;

  if (charts.totalLeads === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-white/[0.08] bg-surface p-14 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-elevated text-primary">
          <Inbox className="h-6 w-6" />
        </div>
        <h3 className="mt-4 text-base font-semibold text-foreground">
          No real leads processed yet
        </h3>
        <p className="mt-1 max-w-md text-xs text-muted-foreground">
          Submit your first prospect to execute the AI Sales Intelligence
          workflow and populate live analytics.
        </p>
        <Button asChild className="mt-5">
          <Link href="/analyze">
            <Plus className="h-4 w-4" />
            Submit First Lead to n8n
          </Link>
        </Button>
      </div>
    );
  }

  return <DashboardCharts stats={charts} />;
}

function DashboardRecentLeadsWidget({ dataRevision }: { dataRevision: number }) {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadRecentLeads = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/leads?page=1&pageSize=6", {
        cache: "no-store",
      });
      if (!res.ok) throw new Error("Failed to load recent leads.");
      const json = (await res.json()) as { items?: Lead[] };
      setLeads(json.items ?? []);
    } catch (err) {
      if (!silent) {
        setError(
          err instanceof Error ? err.message : "Failed to load recent leads."
        );
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRecentLeads(leads.length > 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataRevision, loadRecentLeads]);

  return (
    <RecentLeadsCard
      leads={leads}
      loading={loading && leads.length === 0}
      error={error}
      onRetry={() => void loadRecentLeads(false)}
    />
  );
}

function DashboardRecentActivityWidget({
  dataRevision,
}: {
  dataRevision: number;
}) {
  const [activities, setActivities] = useState<ActivityEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadActivities = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/activity?limit=10", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load recent activity.");
      const json = (await res.json()) as { activities?: ActivityEvent[] };
      setActivities(json.activities ?? []);
    } catch (err) {
      if (!silent) {
        setError(
          err instanceof Error ? err.message : "Failed to load activity."
        );
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadActivities(activities.length > 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataRevision, loadActivities]);

  return (
    <RecentActivityCard
      activities={activities}
      loading={loading && activities.length === 0}
      error={error}
      onRetry={() => void loadActivities(false)}
    />
  );
}

export default function DashboardPage() {
  const dataRevision = useDataRevision();
  const triggerRefresh = useTriggerDashboardRefresh();
  const connectionInfo = useWorkflowConnection();
  const isDemo = connectionInfo?.status === "demo";

  return (
    <div className="space-y-6">
      {/* Top Banner renders immediately */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-white/[0.08] bg-gradient-to-r from-surface via-surface to-indigo-950/30 p-5 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold text-foreground">
              AI Sales Intelligence Command Center
            </h2>
            {isDemo ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-violet-500/30 bg-violet-500/15 px-2.5 py-0.5 text-[11px] font-medium text-violet-300">
                <FlaskConical className="h-3 w-3" />
                Demo Mode (n8n Not Connected)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                <Wifi className="h-3 w-3" />
                Live n8n Workflow Connected
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {isDemo
              ? "Connect N8N_WEBHOOK_URL to run against your live n8n AI workflow exclusively."
              : "All KPIs and charts below are calculated strictly from real n8n workflow executions persisted in your database."}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button variant="outline" size="sm" onClick={triggerRefresh}>
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
          <Button asChild size="sm">
            <Link href="/analyze">
              <Plus className="h-3.5 w-3.5" />
              Qualify New Lead
            </Link>
          </Button>
        </div>
      </div>

      {/* Independent KPI Section */}
      <DashboardKpiWidget dataRevision={dataRevision} />

      {/* Independent Charts Section */}
      <DashboardChartsWidget dataRevision={dataRevision} />

      {/* Independent Recent Leads + Recent Activity Widgets */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <DashboardRecentLeadsWidget dataRevision={dataRevision} />
        <DashboardRecentActivityWidget dataRevision={dataRevision} />
      </div>
    </div>
  );
}
