import type { ActivityEvent, Lead, LeadCategory, LeadStatus } from "./lead";

export interface DashboardStats {
  mode: "n8n" | "demo";
  totalLeads: number;
  hotLeads: number;
  warmLeads: number;
  coldLeads: number;
  leadsProcessing: number;
  leadsFailed: number;
  averageScore: number | null;
  conversionPotentialPercent: number;
  estimatedPipelineValueDisplay: string;
  estimatedPipelineValueRaw: number;
  workflowSuccessRate: number | null;
  workflowCompletedCount: number;
  workflowFailedCount: number;
  categoryDistribution: Array<{
    name: "HOT" | "WARM" | "COLD";
    count: number;
    percentage: number;
  }>;
  scoreDistribution: Array<{
    score: string;
    count: number;
    category: LeadCategory | "MIXED";
  }>;
  leadsOverTime: Array<{
    date: string;
    total: number;
    hot: number;
    warm: number;
    cold: number;
  }>;
  pipelineDistribution: Array<{
    stage: LeadStatus;
    count: number;
  }>;
  estimatedProjectValueByCategory: Array<{
    category: "HOT" | "WARM" | "COLD";
    midpointValue: number;
    leadCount: number;
  }>;
  recentLeads: Lead[];
  recentActivity: ActivityEvent[];
}

export type DashboardSummaryStats = Pick<
  DashboardStats,
  | "mode"
  | "totalLeads"
  | "hotLeads"
  | "warmLeads"
  | "coldLeads"
  | "leadsProcessing"
  | "leadsFailed"
  | "averageScore"
  | "conversionPotentialPercent"
  | "estimatedPipelineValueDisplay"
  | "estimatedPipelineValueRaw"
>;

export type DashboardChartsStats = Pick<
  DashboardStats,
  | "mode"
  | "totalLeads"
  | "workflowSuccessRate"
  | "workflowCompletedCount"
  | "workflowFailedCount"
  | "categoryDistribution"
  | "scoreDistribution"
  | "leadsOverTime"
  | "pipelineDistribution"
  | "estimatedProjectValueByCategory"
>;

export interface AnalyticsData {
  mode: "n8n" | "demo";
  totalLeads: number;
  scoreDistribution: Array<{
    range: string;
    count: number;
  }>;
  categoryDistribution: Array<{
    category: "HOT" | "WARM" | "COLD";
    count: number;
    percentage: number;
  }>;
  acquisitionTrend: Array<{
    date: string;
    total: number;
    hot: number;
    warm: number;
    cold: number;
  }>;
  budgetDistribution: Array<{
    tier: string;
    count: number;
  }>;
  potentialRevenue: Array<{
    category: "HOT" | "WARM" | "COLD";
    minValue: number;
    maxValue: number;
    midpointValue: number;
    leadCount: number;
  }>;
  conversionPipeline: Array<{
    stage: LeadStatus;
    count: number;
  }>;
  workflowMetrics: {
    completed: number;
    failed: number;
    running: number;
    successRate: number | null;
  };
  aiPerformance: {
    averageScore: number | null;
    averageConfidence: number | null;
    hotLeadPercentage: number | null;
    websiteAnalysisSuccessRate: number | null;
    qualificationRate: number | null;
    totalEvaluated: number;
  };
}
