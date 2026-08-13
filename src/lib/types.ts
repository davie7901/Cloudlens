export interface BillingRow {
  date: string; // YYYY-MM-DD
  service: string;
  usageType: string;
  region: string;
  resourceId: string;
  usageAmount: number;
  cost: number;
}

export interface ServicePeriodCost {
  service: string;
  usageType: string;
  region: string;
  cost: number;
}

export interface ChangeDriver {
  service: string;
  usageType: string;
  region: string;
  previousCost: number;
  currentCost: number;
  delta: number;
  pctChange: number | null; // null when previous is 0 (new cost)
  kind: 'new' | 'increase' | 'decrease' | 'removed';
}

export interface Recommendation {
  id: string;
  title: string;
  description: string;
  estimatedMonthlySavings: number;
  risk: 'low' | 'medium' | 'high';
  effort: 'low' | 'medium' | 'high';
  steps: string[];
  category: string;
}

export interface AnalysisResult {
  periods: string[]; // sorted YYYY-MM
  totalsByPeriod: Record<string, number>;
  currentPeriod: string;
  previousPeriod: string | null;
  currentTotal: number;
  previousTotal: number;
  drivers: ChangeDriver[];
  recommendations: Recommendation[];
  narrative: string[];
  serviceTotals: { service: string; cost: number }[];
  dailyTotals: { date: string; cost: number }[];
}
