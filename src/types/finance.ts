export interface PlanVsActualRow {
  name: string;
  actual: number;
  budget: number;
  pct: number | null;
}

export interface DashboardData {
  period_label: string;
  generated: string;
  months: string[];
  latest_month: string;
  latest_idx: number;
  revenue_by_month: number[];
  spending_by_month: number[];
  net_by_month: number[];
  ytd_revenue: number;
  ytd_spending: number;
  ytd_net: number;
  spending_by_category: Record<string, number>;
  spending_by_category_ytd: Record<string, number>;
  giving_breakdown: Record<string, number>;
  designated_ytd: Record<string, number>;
  designated_notes: Record<string, string>;
  plan_vs_actual: PlanVsActualRow[];
}

export type UploadResponse = DashboardData;
