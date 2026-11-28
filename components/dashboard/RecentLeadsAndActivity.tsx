"use client";

import { memo, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  Bot,
  CheckCircle2,
  Mail,
  RefreshCw,
  Send,
  Sparkles,
  UserPlus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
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
  ProcessingStatusBadge,
} from "@/components/ui/lead-badges";
import {
  formatBudgetDisplay,
  formatRelativeTime,
  formatShortDate,
} from "@/lib/utils";
import type { ActivityEvent, ActivityEventType, Lead } from "@/types/lead";

function getActivityIcon(type: ActivityEventType) {
  switch (type) {
    case "Lead submitted":
    case "New lead received":
      return {
        icon: UserPlus,
        cls: "bg-indigo-500/15 text-indigo-400 border-indigo-500/30",
      };
    case "Lead validated":
    case "Lead classified":
      return {
        icon: CheckCircle2,
        cls: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
      };
    case "Website analyzed":
      return {
        icon: Sparkles,
        cls: "bg-sky-500/15 text-sky-400 border-sky-500/30",
      };
    case "AI evaluation completed":
      return {
        icon: Bot,
        cls: "bg-purple-500/15 text-purple-400 border-purple-500/30",
      };
    case "Email sent":
      return {
        icon: Mail,
        cls: "bg-amber-500/15 text-amber-400 border-amber-500/30",
      };
    case "Telegram notification sent":
      return {
        icon: Send,
        cls: "bg-cyan-500/15 text-cyan-400 border-cyan-500/30",
      };
    case "Workflow error":
      return {
        icon: AlertTriangle,
        cls: "bg-red-500/15 text-red-400 border-red-500/30",
      };
  }
}

interface WidgetErrorProps {
  message: string;
  onRetry?: () => void;
}

function WidgetErrorState({ message, onRetry }: WidgetErrorProps) {
  return (
    <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
      <AlertCircle className="h-6 w-6 text-danger" />
      <p className="mt-2 text-xs font-medium text-foreground">{message}</p>
      {onRetry && (
        <Button
          variant="secondary"
          size="sm"
          onClick={onRetry}
          className="mt-3"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </Button>
      )}
    </div>
  );
}

export const RecentLeadsCard = memo(function RecentLeadsCard({
  leads,
  loading = false,
  error = null,
  onRetry,
}: {
  leads: Lead[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
}) {
  const router = useRouter();

  return (
    <Card className="xl:col-span-8">
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <div>
          <CardTitle>Recent Leads</CardTitle>
          <CardDescription>
            Click any lead to open its AI qualification analysis
          </CardDescription>
        </div>
        <Link
          href="/leads"
          className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-elevated/70 px-3 py-1.5 text-xs font-medium text-foreground transition hover:bg-elevated"
        >
          View all
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </CardHeader>
      <CardContent className="px-0 pb-2">
        {loading ? (
          <div className="space-y-2.5 px-5 py-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-11 rounded-xl" />
            ))}
          </div>
        ) : error ? (
          <WidgetErrorState message={error} onRetry={onRetry} />
        ) : leads.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground">
            No leads submitted yet. Submit a lead to trigger your n8n workflow.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-y border-white/[0.06] bg-elevated/40 text-[11px] uppercase tracking-wider text-muted-foreground">
                  <th className="px-5 py-3 font-medium">Name &amp; Company</th>
                  <th className="px-3 py-3 font-medium">Industry</th>
                  <th className="px-3 py-3 font-medium">Score</th>
                  <th className="px-3 py-3 font-medium">Category</th>
                  <th className="px-3 py-3 font-medium">Budget</th>
                  <th className="px-3 py-3 font-medium">Date</th>
                  <th className="px-5 py-3 font-medium">Processing</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {leads.map((lead) => (
                  <tr
                    key={lead.id}
                    onClick={() => router.push(`/leads/${lead.id}`)}
                    className="cursor-pointer transition-colors hover:bg-elevated/50"
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-foreground">
                          {lead.name}
                        </span>
                        <DemoBadge isDemo={lead.is_demo} />
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        {lead.company_name}
                      </p>
                    </td>
                    <td className="px-3 py-3.5 text-muted-foreground">
                      {lead.industry ?? "Not provided"}
                    </td>
                    <td className="px-3 py-3.5 font-mono font-semibold text-foreground">
                      {lead.processing_status === "Processing" ||
                      lead.processing_status === "Submitted"
                        ? "Pending"
                        : lead.score !== null
                        ? `${lead.score}/10`
                        : "—"}
                    </td>
                    <td className="px-3 py-3.5">
                      <LeadCategoryBadge category={lead.category} />
                    </td>
                    <td className="px-3 py-3.5 font-medium text-slate-200">
                      {formatBudgetDisplay(lead.budget)}
                    </td>
                    <td className="px-3 py-3.5 whitespace-nowrap text-muted-foreground">
                      {formatShortDate(lead.created_at)}
                    </td>
                    <td className="px-5 py-3.5">
                      <ProcessingStatusBadge status={lead.processing_status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
});

export const RecentActivityCard = memo(function RecentActivityCard({
  activities,
  loading = false,
  error = null,
  onRetry,
}: {
  activities: ActivityEvent[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
}) {
  return (
    <Card className="xl:col-span-4">
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Recent Activity</CardTitle>
          <CardDescription>
            Persisted workflow &amp; communication events
          </CardDescription>
        </div>
        <Link
          href="/activity"
          className="text-xs font-medium text-primary hover:underline"
        >
          Logs
        </Link>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-12 rounded-xl" />
            ))}
          </div>
        ) : error ? (
          <WidgetErrorState message={error} onRetry={onRetry} />
        ) : activities.length === 0 ? (
          <p className="py-10 text-center text-xs text-muted-foreground">
            No automation activity recorded yet.
          </p>
        ) : (
          <div className="space-y-4">
            {activities.map((ev) => {
              const { icon: Icon, cls } = getActivityIcon(ev.event_type);
              return (
                <div key={ev.id} className="flex gap-3">
                  <div
                    className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${cls}`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs font-semibold text-foreground">
                        {ev.title}
                      </p>
                      <span className="shrink-0 text-[10px] text-muted-foreground">
                        {formatRelativeTime(ev.created_at)}
                      </span>
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground">
                      {ev.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
});

export const RecentLeadsAndActivity = memo(function RecentLeadsAndActivity({
  leads,
  activities,
}: {
  leads: Lead[];
  activities: ActivityEvent[];
}): ReactNode {
  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
      <RecentLeadsCard leads={leads} />
      <RecentActivityCard activities={activities} />
    </div>
  );
});
