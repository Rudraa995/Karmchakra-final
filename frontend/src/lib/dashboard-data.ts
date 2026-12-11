"use client";

import { useCallback, useEffect, useState } from "react";
import { API_BASE_URL, cachedApiRequest, getToken } from "@/lib/api";
import { KARMA_DOMAINS } from "@/lib/karma";
import {
  normalizeStatus,
  type KarmaAction,
  type KarmaMetric,
  type OverviewData,
  type TrendPoint,
} from "@/lib/dashboard";

type ApiAction = {
  id: string;
  domain: string;
  title: string;
  date: string;
  mudra: number;
  status: string;
  detail?: string;
};

type ApiDomain = {
  slug: string;
  actions: number;
  mudra: number;
  verified: number;
  pending: number;
  rejected: number;
  updated_at: string | null;
  completion: number;
};

type ApiSeries = Record<"7" | "30" | "90", TrendPoint[]>;

type ApiSummary = {
  total_mudra: number;
  level: number;
  level_title: string;
  total_actions: number;
  progress: number;
  actions_this_month: number;
  verification: { verified: number; pending: number; rejected: number };
  domains: ApiDomain[];
  recent: ApiAction[];
  domain_actions: Record<string, ApiAction[]>;
  series: ApiSeries;
  domain_series: Record<string, ApiSeries>;
  monthly: { month: string; verified: number; pending: number }[];
};

function mapAction(action: ApiAction): KarmaAction {
  return {
    id: action.id,
    slug: action.domain,
    title: action.title,
    date: action.date,
    mudra: action.mudra,
    status: normalizeStatus(action.status),
    detail: action.detail,
  };
}

function mapSummary(summary: ApiSummary): OverviewData {
  const bySlug = new Map(summary.domains.map((domain) => [domain.slug, domain]));

  const metrics: KarmaMetric[] = KARMA_DOMAINS.map((domain) => {
    const stat = bySlug.get(domain.id);

    return {
      slug: domain.id,
      name: domain.name,
      shortName: domain.name.replace(" Karma", ""),
      subtitle: domain.subtitle,
      icon: domain.icon,
      tone: domain.tone,
      actions: stat?.actions ?? 0,
      mudra: stat?.mudra ?? 0,
      completion: stat?.completion ?? 0,
      verified: stat?.verified ?? 0,
      pending: stat?.pending ?? 0,
      rejected: stat?.rejected ?? 0,
      updatedAt: stat?.updated_at ?? "",
    };
  });

  const actionsByDomain = Object.fromEntries(
    Object.entries(summary.domain_actions ?? {}).map(([slug, actions]) => [
      slug,
      actions.map(mapAction),
    ]),
  ) as Record<string, KarmaAction[]>;

  return {
    totalMudra: summary.total_mudra,
    level: summary.level,
    levelTitle: summary.level_title,
    totalActions: summary.total_actions,
    progress: summary.progress,
    actionsThisMonth: summary.actions_this_month,
    series: summary.series,
    domainSeries: summary.domain_series,
    metrics,
    verification: summary.verification,
    monthly: summary.monthly,
    recent: summary.recent.map(mapAction),
    actionsByDomain,
  };
}

export function useDashboardSummary() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    const token = getToken();
    if (!token) {
      setError("Please log in to view your karma analytics.");
      setLoading(false);
      return;
    }

    try {
      const summary = await cachedApiRequest<ApiSummary>(
        `${API_BASE_URL}/api/dashboard/summary`,
        {
          method: "GET",
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
          },
        },
      );

      setData(mapSummary(summary));
    } catch (loadError) {
      setError((loadError as Error).message || "Could not load your karma data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return { data, loading, error, reload: load };
}
