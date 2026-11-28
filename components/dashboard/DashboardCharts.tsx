"use client";

import { memo } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatCompactINR } from "@/lib/utils";
import type { DashboardChartsStats } from "@/types/analytics";

const CATEGORY_COLORS: Record<"HOT" | "WARM" | "COLD", string> = {
  HOT: "#EF4444",
  WARM: "#F59E0B",
  COLD: "#3B82F6",
};

const TOOLTIP_STYLE = {
  backgroundColor: "#191F2B",
  borderColor: "rgba(148,163,184,0.2)",
  borderRadius: "10px",
  color: "#F8FAFC",
  fontSize: "12px",
};

export const DashboardCharts = memo(function DashboardCharts({
  stats,
}: {
  stats: DashboardChartsStats;
}) {
  const pieData = stats.categoryDistribution.filter((d) => d.count > 0);
  const workflowOutcomes = [
    { name: "Completed", count: stats.workflowCompletedCount, fill: "#22C55E" },
    { name: "Failed", count: stats.workflowFailedCount, fill: "#EF4444" },
  ];

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Category Distribution */}
      <Card className="lg:col-span-4">
        <CardHeader>
          <CardTitle>Lead Category Distribution</CardTitle>
          <CardDescription>
            HOT, WARM, and COLD split returned by n8n
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="relative h-52 w-full">
            {pieData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                No classified leads yet
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="count"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={78}
                    paddingAngle={4}
                    stroke="rgba(11,13,18,0.9)"
                    strokeWidth={2}
                    isAnimationActive={false}
                  >
                    {pieData.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={CATEGORY_COLORS[entry.name]}
                      />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                </PieChart>
              </ResponsiveContainer>
            )}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-xl font-bold text-foreground">
                {stats.totalLeads}
              </span>
              <span className="text-[10px] text-muted-foreground">Leads</span>
            </div>
          </div>

          <div className="mt-2 grid grid-cols-3 gap-2 text-center">
            {stats.categoryDistribution.map((item) => (
              <div
                key={item.name}
                className="rounded-xl border border-white/[0.06] bg-elevated/50 py-2"
              >
                <p className="text-[10px] font-semibold text-muted-foreground">
                  {item.name}
                </p>
                <p className="text-sm font-bold text-foreground">
                  {item.count}
                </p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Lead Scores */}
      <Card className="lg:col-span-4">
        <CardHeader>
          <CardTitle>Lead Scores</CardTitle>
          <CardDescription>
            Score distribution (1–10) from n8n AI evaluation
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={stats.scoreDistribution}
                margin={{ top: 8, right: 8, left: -24, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(148,163,184,0.1)"
                  vertical={false}
                />
                <XAxis
                  dataKey="score"
                  stroke="#94A3B8"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  stroke="#94A3B8"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="count" name="Leads" radius={[5, 5, 0, 0]} isAnimationActive={false}>
                  {stats.scoreDistribution.map((entry) => {
                    const color =
                      entry.category === "HOT"
                        ? "#EF4444"
                        : entry.category === "WARM"
                        ? "#F59E0B"
                        : "#6366F1";
                    return <Cell key={entry.score} fill={color} />;
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Workflow Success & Failure Rates */}
      <Card className="lg:col-span-4">
        <CardHeader>
          <CardTitle>Workflow Success &amp; Failure Rates</CardTitle>
          <CardDescription>
            {stats.workflowSuccessRate !== null
              ? `${stats.workflowSuccessRate}% completion rate across finished runs`
              : "No finished workflow executions yet"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={workflowOutcomes}
                margin={{ top: 8, right: 8, left: -24, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(148,163,184,0.1)"
                  vertical={false}
                />
                <XAxis
                  dataKey="name"
                  stroke="#94A3B8"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  stroke="#94A3B8"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="count" name="Executions" radius={[6, 6, 0, 0]} isAnimationActive={false}>
                  {workflowOutcomes.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2 text-center">
            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 py-2">
              <p className="text-[10px] text-emerald-300">Completed</p>
              <p className="text-sm font-bold text-foreground">
                {stats.workflowCompletedCount}
              </p>
            </div>
            <div className="rounded-xl border border-red-500/20 bg-red-500/10 py-2">
              <p className="text-[10px] text-red-300">Failed</p>
              <p className="text-sm font-bold text-foreground">
                {stats.workflowFailedCount}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Leads Over Time */}
      <Card className="lg:col-span-6">
        <CardHeader>
          <CardTitle>Leads Over Time</CardTitle>
          <CardDescription>
            Daily inbound volume stacked by category
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={stats.leadsOverTime}
                margin={{ top: 8, right: 12, left: -24, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(148,163,184,0.1)"
                  vertical={false}
                />
                <XAxis
                  dataKey="date"
                  stroke="#94A3B8"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  stroke="#94A3B8"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Area
                  type="monotone"
                  dataKey="hot"
                  stackId="1"
                  stroke="#EF4444"
                  fill="#EF4444"
                  fillOpacity={0.35}
                  name="HOT"
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="warm"
                  stackId="1"
                  stroke="#F59E0B"
                  fill="#F59E0B"
                  fillOpacity={0.3}
                  name="WARM"
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="cold"
                  stackId="1"
                  stroke="#3B82F6"
                  fill="#3B82F6"
                  fillOpacity={0.25}
                  name="COLD"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Estimated Project Value & Pipeline Distribution */}
      <Card className="lg:col-span-6">
        <CardHeader>
          <CardTitle>Estimated Project Value &amp; Pipeline</CardTitle>
          <CardDescription>
            Midpoint value by n8n category and sales lifecycle stages
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={stats.estimatedProjectValueByCategory}
                margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(148,163,184,0.1)"
                  vertical={false}
                />
                <XAxis
                  dataKey="category"
                  stroke="#94A3B8"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="#94A3B8"
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => formatCompactINR(Number(v))}
                />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(v) => [formatCompactINR(Number(v)), "Est. Value"]}
                />
                <Bar dataKey="midpointValue" radius={[6, 6, 0, 0]} isAnimationActive={false}>
                  {stats.estimatedProjectValueByCategory.map((e) => (
                    <Cell key={e.category} fill={CATEGORY_COLORS[e.category]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-2">
            {stats.pipelineDistribution.map((p) => (
              <div
                key={p.stage}
                className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-elevated/45 px-3 py-2 text-xs"
              >
                <span className="text-slate-300">{p.stage}</span>
                <span className="font-mono font-semibold text-foreground">
                  {p.count}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
});
