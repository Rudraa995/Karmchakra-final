// ==========================================================================
// Dashboard shared types + presentation helpers.
// Live data is loaded from /api/dashboard/summary (see lib/dashboard-data.ts).
// ==========================================================================

import { KARMA_DOMAINS } from "./karma";

export type KarmaSlug = string;

export type ActionStatus = "verified" | "pending" | "rejected";

export type KarmaAction = {
  id: string;
  slug: KarmaSlug;
  title: string;
  date: string;
  mudra: number;
  status: ActionStatus;
  detail?: string;
};

export type KarmaMetric = {
  slug: KarmaSlug;
  name: string;
  shortName: string;
  subtitle: string;
  icon: string;
  tone: string;
  actions: number;
  mudra: number;
  completion: number;
  verified: number;
  pending: number;
  rejected: number;
  updatedAt: string;
};

export type TrendPoint = {
  label: string;
  mudra: number;
  actions: number;
};

export type MonthlyPoint = {
  month: string;
  verified: number;
  pending: number;
};

export type OverviewData = {
  totalMudra: number;
  level: number;
  levelTitle: string;
  totalActions: number;
  progress: number;
  actionsThisMonth: number;
  series: Record<"7" | "30" | "90", TrendPoint[]>;
  domainSeries: Record<string, Record<"7" | "30" | "90", TrendPoint[]>>;
  metrics: KarmaMetric[];
  verification: {
    verified: number;
    pending: number;
    rejected: number;
  };
  monthly: MonthlyPoint[];
  recent: KarmaAction[];
  actionsByDomain: Record<KarmaSlug, KarmaAction[]>;
};

export const DASHBOARD_RANGES = [7, 30, 90] as const;
export type DashboardRange = (typeof DASHBOARD_RANGES)[number];

export const STATUS_CLASS: Record<ActionStatus, string> = {
  verified: "dash-status--verified",
  pending: "dash-status--pending",
  rejected: "dash-status--rejected",
};

export function normalizeStatus(status?: string | null): ActionStatus {
  const value = String(status || "pending").toLowerCase();
  if (value.includes("verified") || value === "approved" || value === "completed") {
    return "verified";
  }
  if (value.includes("reject") || value === "failed") {
    return "rejected";
  }
  return "pending";
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-IN").format(Math.max(0, Math.round(value)));
}

export function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatMonth(value: string): string {
  return value;
}

export function getKarmaTheme(slug: string) {
  return KARMA_DOMAINS.find((domain) => domain.id === slug) ?? KARMA_DOMAINS[0];
}

export function getRangeLabel(range: DashboardRange): string {
  return range === 7 ? "Last 7 days" : range === 30 ? "Last 30 days" : "Last 90 days";
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "K";
  return (parts[0][0] + (parts[1]?.[0] ?? "")).toUpperCase();
}
