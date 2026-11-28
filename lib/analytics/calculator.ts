import {
  formatCompactINR,
  parseBudgetNumber,
  parseProjectValueRange,
} from "@/lib/utils";
import type { AnalyticsData, DashboardStats } from "@/types/analytics";
import type { ActivityEvent, Lead, LeadStatus } from "@/types/lead";
import type { WorkflowExecution } from "@/types/workflow";

export function calculateDashboardStats(
  leads: Lead[],
  activities: ActivityEvent[],
  executions: WorkflowExecution[],
  mode: "n8n" | "demo"
): DashboardStats {
  const totalLeads = leads.length;
  const hotLeads = leads.filter((l) => l.category === "HOT").length;
  const warmLeads = leads.filter((l) => l.category === "WARM").length;
  const coldLeads = leads.filter((l) => l.category === "COLD").length;
  const leadsProcessing = leads.filter(
    (l) => l.processing_status === "Processing" || l.processing_status === "Submitted"
  ).length;
  const leadsFailed = leads.filter((l) => l.processing_status === "Failed").length;

  const scoredLeads = leads.filter((l) => typeof l.score === "number");
  const averageScore =
    scoredLeads.length > 0
      ? Number(
          (
            scoredLeads.reduce((sum, l) => sum + (l.score ?? 0), 0) /
            scoredLeads.length
          ).toFixed(1)
        )
      : null;

  const qualifiedCount = hotLeads + warmLeads;
  const classifiedCount = hotLeads + warmLeads + coldLeads;
  const conversionPotentialPercent =
    classifiedCount > 0 ? Math.round((qualifiedCount / classifiedCount) * 100) : 0;

  const estimatedPipelineValueRaw = leads
    .filter((l) => l.category === "HOT" || l.category === "WARM")
    .reduce(
      (sum, l) => sum + parseProjectValueRange(l.estimated_project_value).midpoint,
      0
    );

  const safeDivisor = Math.max(1, classifiedCount);
  const categoryDistribution: DashboardStats["categoryDistribution"] = [
    {
      name: "HOT",
      count: hotLeads,
      percentage: classifiedCount > 0 ? Math.round((hotLeads / safeDivisor) * 100) : 0,
    },
    {
      name: "WARM",
      count: warmLeads,
      percentage: classifiedCount > 0 ? Math.round((warmLeads / safeDivisor) * 100) : 0,
    },
    {
      name: "COLD",
      count: coldLeads,
      percentage: classifiedCount > 0 ? Math.round((coldLeads / safeDivisor) * 100) : 0,
    },
  ];

  const scoreDistribution: DashboardStats["scoreDistribution"] = Array.from(
    { length: 10 },
    (_, i) => {
      const scoreVal = i + 1;
      const count = scoredLeads.filter(
        (l) => Math.round(l.score ?? 0) === scoreVal
      ).length;
      const category = scoreVal >= 9 ? "HOT" : scoreVal >= 7 ? "WARM" : "COLD";
      return {
        score: String(scoreVal),
        count,
        category,
      };
    }
  );

  // Leads over time
  const dateMap = new Map<
    string,
    { date: string; total: number; hot: number; warm: number; cold: number }
  >();
  for (const l of leads) {
    const dayKey = new Date(l.created_at).toISOString().slice(0, 10);
    const entry = dateMap.get(dayKey) ?? {
      date: dayKey,
      total: 0,
      hot: 0,
      warm: 0,
      cold: 0,
    };
    entry.total += 1;
    if (l.category === "HOT") entry.hot += 1;
    else if (l.category === "WARM") entry.warm += 1;
    else if (l.category === "COLD") entry.cold += 1;
    dateMap.set(dayKey, entry);
  }
  const leadsOverTime = Array.from(dateMap.values()).sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  const pipelineStages: LeadStatus[] = [
    "New",
    "Contacted",
    "Meeting Scheduled",
    "Proposal Sent",
    "Converted",
    "Lost",
  ];
  const pipelineDistribution = pipelineStages.map((stage) => ({
    stage,
    count: leads.filter((l) => l.lead_status === stage).length,
  }));

  const estimatedProjectValueByCategory: DashboardStats["estimatedProjectValueByCategory"] =
    (["HOT", "WARM", "COLD"] as const).map((cat) => {
      const matching = leads.filter((l) => l.category === cat);
      const midpointValue = matching.reduce(
        (sum, l) => sum + parseProjectValueRange(l.estimated_project_value).midpoint,
        0
      );
      return {
        category: cat,
        midpointValue,
        leadCount: matching.length,
      };
    });

  const workflowCompletedCount = executions.filter(
    (e) => e.status === "Completed"
  ).length;
  const workflowFailedCount = executions.filter(
    (e) => e.status === "Failed"
  ).length;
  const finishedExecs = workflowCompletedCount + workflowFailedCount;
  const workflowSuccessRate =
    finishedExecs > 0
      ? Math.round((workflowCompletedCount / finishedExecs) * 100)
      : null;

  return {
    mode,
    totalLeads,
    hotLeads,
    warmLeads,
    coldLeads,
    leadsProcessing,
    leadsFailed,
    averageScore,
    conversionPotentialPercent,
    estimatedPipelineValueDisplay: formatCompactINR(estimatedPipelineValueRaw),
    estimatedPipelineValueRaw,
    workflowSuccessRate,
    workflowCompletedCount,
    workflowFailedCount,
    categoryDistribution,
    scoreDistribution,
    leadsOverTime,
    pipelineDistribution,
    estimatedProjectValueByCategory,
    recentLeads: leads.slice(0, 6),
    recentActivity: activities.slice(0, 10),
  };
}

export function calculateAnalyticsData(
  leads: Lead[],
  executions: WorkflowExecution[],
  mode: "n8n" | "demo"
): AnalyticsData {
  const total = leads.length;
  const scoreRanges = [
    { range: "1-2", min: 0, max: 2.49 },
    { range: "3-4", min: 2.5, max: 4.49 },
    { range: "5-6", min: 4.5, max: 6.49 },
    { range: "7-8", min: 6.5, max: 8.49 },
    { range: "9-10", min: 8.5, max: 10 },
  ];

  const scoreDistribution = scoreRanges.map((r) => ({
    range: r.range,
    count: leads.filter(
      (l) => typeof l.score === "number" && l.score >= r.min && l.score <= r.max
    ).length,
  }));

  const hotCount = leads.filter((l) => l.category === "HOT").length;
  const warmCount = leads.filter((l) => l.category === "WARM").length;
  const coldCount = leads.filter((l) => l.category === "COLD").length;
  const classified = hotCount + warmCount + coldCount;
  const safeDivisor = Math.max(1, classified);

  const categoryDistribution: AnalyticsData["categoryDistribution"] = [
    {
      category: "HOT",
      count: hotCount,
      percentage: classified > 0 ? Math.round((hotCount / safeDivisor) * 100) : 0,
    },
    {
      category: "WARM",
      count: warmCount,
      percentage: classified > 0 ? Math.round((warmCount / safeDivisor) * 100) : 0,
    },
    {
      category: "COLD",
      count: coldCount,
      percentage: classified > 0 ? Math.round((coldCount / safeDivisor) * 100) : 0,
    },
  ];

  const dateMap = new Map<
    string,
    { date: string; total: number; hot: number; warm: number; cold: number }
  >();

  for (const lead of leads) {
    const dayKey = new Date(lead.created_at).toISOString().slice(0, 10);
    const entry = dateMap.get(dayKey) ?? {
      date: dayKey,
      total: 0,
      hot: 0,
      warm: 0,
      cold: 0,
    };
    entry.total += 1;
    if (lead.category === "HOT") entry.hot += 1;
    else if (lead.category === "WARM") entry.warm += 1;
    else if (lead.category === "COLD") entry.cold += 1;
    dateMap.set(dayKey, entry);
  }

  const acquisitionTrend = Array.from(dateMap.values()).sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  const budgetTiers = [
    { tier: "< ₹50K", match: (n: number) => n > 0 && n < 50_000 },
    { tier: "₹50K - ₹1.5L", match: (n: number) => n >= 50_000 && n < 150_000 },
    { tier: "₹1.5L - ₹3L", match: (n: number) => n >= 150_000 && n < 300_000 },
    { tier: "₹3L+", match: (n: number) => n >= 300_000 },
  ];

  const budgetDistribution = budgetTiers.map((t) => ({
    tier: t.tier,
    count: leads.filter((l) => t.match(parseBudgetNumber(l.budget))).length,
  }));

  const categories: Array<"HOT" | "WARM" | "COLD"> = ["HOT", "WARM", "COLD"];
  const potentialRevenue = categories.map((cat) => {
    const matching = leads.filter((l) => l.category === cat);
    let minValue = 0;
    let maxValue = 0;
    let midpointValue = 0;
    for (const l of matching) {
      const parsed = parseProjectValueRange(l.estimated_project_value);
      minValue += parsed.min;
      maxValue += parsed.max;
      midpointValue += parsed.midpoint;
    }
    return {
      category: cat,
      minValue,
      maxValue,
      midpointValue,
      leadCount: matching.length,
    };
  });

  const pipelineStages: LeadStatus[] = [
    "New",
    "Contacted",
    "Meeting Scheduled",
    "Proposal Sent",
    "Converted",
  ];
  const conversionPipeline = pipelineStages.map((stage) => ({
    stage,
    count: leads.filter((l) => l.lead_status === stage).length,
  }));

  const completedExecs = executions.filter((e) => e.status === "Completed").length;
  const failedExecs = executions.filter((e) => e.status === "Failed").length;
  const runningExecs = executions.filter(
    (e) => e.status === "Running" || e.status === "Waiting"
  ).length;
  const finishedExecs = completedExecs + failedExecs;

  const evaluated = leads.filter((l) => typeof l.score === "number");
  const averageScore =
    evaluated.length > 0
      ? Number(
          (
            evaluated.reduce((s, l) => s + (l.score ?? 0), 0) / evaluated.length
          ).toFixed(1)
        )
      : null;

  const withConfidence = leads.filter((l) => typeof l.confidence === "number");
  const averageConfidence =
    withConfidence.length > 0
      ? Math.round(
          (withConfidence.reduce((s, l) => s + (l.confidence ?? 0), 0) /
            withConfidence.length) *
            100
        )
      : null;

  const hotLeadPercentage =
    evaluated.length > 0
      ? Math.round((hotCount / evaluated.length) * 100)
      : null;

  const websiteSuccessCount = leads.filter(
    (l) => Boolean(l.company_summary && l.company_summary.trim().length > 0)
  ).length;
  const websiteAnalysisSuccessRate =
    total > 0 ? Math.round((websiteSuccessCount / total) * 100) : null;

  const qualificationRate =
    evaluated.length > 0
      ? Math.round(((hotCount + warmCount) / evaluated.length) * 100)
      : null;

  return {
    mode,
    totalLeads: total,
    scoreDistribution,
    categoryDistribution,
    acquisitionTrend,
    budgetDistribution,
    potentialRevenue,
    conversionPipeline,
    workflowMetrics: {
      completed: completedExecs,
      failed: failedExecs,
      running: runningExecs,
      successRate:
        finishedExecs > 0
          ? Math.round((completedExecs / finishedExecs) * 100)
          : null,
    },
    aiPerformance: {
      averageScore,
      averageConfidence,
      hotLeadPercentage,
      websiteAnalysisSuccessRate,
      qualificationRate,
      totalEvaluated: evaluated.length,
    },
  };
}
