"use client";

import { memo } from "react";
import {
  Flame,
  Gauge,
  Loader2,
  Snowflake,
  Sparkles,
  Sun,
  TrendingUp,
  Users,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { DashboardSummaryStats } from "@/types/analytics";

export const KpiGrid = memo(function KpiGrid({
  stats,
}: {
  stats: DashboardSummaryStats;
}) {
  const cards = [
    {
      title: "Total Leads",
      value: String(stats.totalLeads),
      subtext:
        stats.mode === "demo"
          ? "Demo dataset only"
          : "Persisted real n8n leads",
      icon: Users,
      accentClass: "text-indigo-400 bg-indigo-500/15 border-indigo-500/30",
    },
    {
      title: "HOT Leads",
      value: String(stats.hotLeads),
      subtext: "Classified HOT by n8n",
      icon: Flame,
      accentClass:
        "text-orange-400 bg-gradient-to-br from-red-500/20 to-orange-500/15 border-red-500/35",
    },
    {
      title: "WARM Leads",
      value: String(stats.warmLeads),
      subtext: "Classified WARM by n8n",
      icon: Sun,
      accentClass: "text-amber-400 bg-amber-500/15 border-amber-500/30",
    },
    {
      title: "COLD Leads",
      value: String(stats.coldLeads),
      subtext: "Classified COLD by n8n",
      icon: Snowflake,
      accentClass: "text-blue-400 bg-blue-500/15 border-blue-500/30",
    },
    {
      title: "Leads Processing",
      value: String(stats.leadsProcessing),
      subtext:
        stats.leadsFailed > 0
          ? `${stats.leadsFailed} failed execution(s)`
          : "Active n8n queue",
      icon: Loader2,
      accentClass: "text-sky-400 bg-sky-500/15 border-sky-500/30",
    },
    {
      title: "Average AI Score",
      value: stats.averageScore !== null ? `${stats.averageScore}/10` : "—",
      subtext: "Computed from n8n scores",
      icon: Gauge,
      accentClass: "text-purple-400 bg-purple-500/15 border-purple-500/30",
    },
    {
      title: "Estimated Pipeline Value",
      value: stats.estimatedPipelineValueDisplay,
      subtext: `${stats.conversionPotentialPercent}% HOT+WARM share`,
      icon: TrendingUp,
      accentClass: "text-emerald-400 bg-emerald-500/15 border-emerald-500/30",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div key={card.title}>
            <Card className="h-full hover:border-white/15">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-medium text-muted-foreground">
                      {card.title}
                    </p>
                    <p className="mt-1.5 text-xl font-bold tracking-tight text-foreground">
                      {card.value}
                    </p>
                  </div>
                  <div
                    className={cn(
                      "flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border",
                      card.accentClass
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-4 w-4",
                        card.title === "Leads Processing" &&
                          stats.leadsProcessing > 0 &&
                          "animate-spin"
                      )}
                    />
                  </div>
                </div>
                <p className="mt-3 flex items-center gap-1 truncate text-[10px] text-muted-foreground">
                  <Sparkles className="h-2.5 w-2.5 shrink-0 text-primary/70" />
                  <span className="truncate">{card.subtext}</span>
                </p>
              </CardContent>
            </Card>
          </div>
        );
      })}
    </div>
  );
});
