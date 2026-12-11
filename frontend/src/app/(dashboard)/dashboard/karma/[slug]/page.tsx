"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { Activity, Coins, Plus, ShieldCheck, Target } from "lucide-react";
import ActionsTable from "@/components/dashboard/ActionsTable";
import AnalyticsChart from "@/components/dashboard/AnalyticsChart";
import EmptyState from "@/components/dashboard/EmptyState";
import Skeleton from "@/components/dashboard/Skeleton";
import StatCard from "@/components/dashboard/StatCard";
import {
  DASHBOARD_RANGES,
  formatNumber,
  getKarmaTheme,
  getRangeLabel,
  type DashboardRange,
} from "@/lib/dashboard";
import { useDashboardSummary } from "@/lib/dashboard-data";
import KarmaIcon from "@/components/karma-icon";

export default function DashboardKarmaDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = String(params.slug ?? "");
  const [range, setRange] = useState<DashboardRange>(30);
  const { data, loading, error, reload } = useDashboardSummary();

  const theme = getKarmaTheme(slug);

  if (loading) {
    return (
      <>
        <Link href="/dashboard" className="dash-back">← Dashboard overview</Link>
        <div className="dash-page-head">
          <div>
            <h1>Loading karma…</h1>
            <p>Fetching your real karma actions.</p>
          </div>
        </div>
        <div className="dash-card">
          <Skeleton width="40%" height="32px" />
          <div style={{ height: 16 }} />
          <Skeleton width="100%" height="220px" radius="14px" />
        </div>
      </>
    );
  }

  if (!data) {
    return (
      <>
        <Link href="/dashboard" className="dash-back">← Dashboard overview</Link>
        <div className="dash-card">
          <EmptyState
            title="Could not load this karma"
            description={error || "Please try again."}
            action={
              <button type="button" className="dash-btn dash-btn--primary dash-btn--sm" onClick={() => void reload()}>
                Try again
              </button>
            }
          />
        </div>
      </>
    );
  }

  const metric = data.metrics.find((item) => item.slug === slug);
  const actions = data.actionsByDomain[slug] ?? [];
  const series =
    data.domainSeries[slug]?.[String(range) as "7" | "30" | "90"] ??
    data.series[String(range) as "7" | "30" | "90"];

  if (!metric) {
    return (
      <>
        <div className="dash-page-head">
          <div>
            <Link href="/dashboard" className="dash-back">
              ← Dashboard overview
            </Link>
            <h1>Karma not found</h1>
            <p>That karma section does not exist. Choose one of your six karmas from the sidebar.</p>
          </div>
        </div>
        <div className="dash-card">
          <EmptyState
            title="Unknown karma section"
            description="The link may be out of date. Return to the overview to continue."
            action={
              <Link href="/dashboard" className="dash-btn dash-btn--primary dash-btn--sm">
                Back to overview
              </Link>
            }
          />
        </div>
      </>
    );
  }

  return (
    <>
      <Link href="/dashboard" className="dash-back">
        ← Dashboard overview
      </Link>

      <div className="dash-page-head">
        <div className={`dash-karma-head tone-${theme.tone}`}>
          <span className="dash-karma-icon" aria-hidden="true">
            <KarmaIcon icon={theme.icon} size={30} />
          </span>
          <div className="dash-karma-head-copy">
            <span className="dash-demo-chip">{theme.subtitle}</span>
            <h1 style={{ marginTop: 6 }}>{theme.name}</h1>
            <p>{theme.description}</p>
          </div>
        </div>

        <Link href={`/karmas/${slug}/log`} className="dash-btn dash-btn--primary">
          <Plus size={16} />
          Submit new karma
        </Link>
      </div>

      <div className="dash-grid dash-grid--stats">
        <StatCard
          label="Total Actions"
          value={formatNumber(metric.actions)}
          icon={<Activity size={19} />}
          footer="In this karma section"
        />
        <StatCard
          label="Karma Mudrā"
          value={formatNumber(metric.mudra)}
          icon={<Coins size={19} />}
          footer="Earned from this karma"
        />
        <StatCard
          label="Completion"
          value={`${metric.completion}%`}
          icon={<Target size={19} />}
          footer="Towards this domain goal"
        />
        <StatCard
          label="Verified"
          value={formatNumber(metric.verified)}
          icon={<ShieldCheck size={19} />}
          footer={`${formatNumber(metric.pending)} pending · ${formatNumber(metric.rejected)} rejected`}
        />
      </div>

      <section className="dash-card dash-card--hover">
        <div className="dash-card-head">
          <div>
            <h2 className="dash-card-title">Activity</h2>
            <p className="dash-card-sub">{getRangeLabel(range)}</p>
          </div>
          <div className="dash-segment" role="group" aria-label="Activity range">
            {DASHBOARD_RANGES.map((option) => (
              <button
                type="button"
                key={option}
                className={range === option ? "active" : ""}
                onClick={() => setRange(option)}
              >
                {option}D
              </button>
            ))}
          </div>
        </div>
        <AnalyticsChart data={series} heightClass="dash-chart--tall" />
      </section>

      <section className="dash-card dash-card--hover">
        <div className="dash-card-head">
          <div>
            <h2 className="dash-card-title">Recent Actions</h2>
            <p className="dash-card-sub">Latest records for {theme.name}</p>
          </div>
          <Link href={`/karmas/${slug}/log`} className="dash-link">
            Log another
          </Link>
        </div>

        <ActionsTable
          actions={actions}
          emptyTitle="No actions in this karma yet"
          emptyDescription="Submit your first action and it will appear here after verification."
          emptyAction={
            <Link href={`/karmas/${slug}/log`} className="dash-btn dash-btn--primary dash-btn--sm">
              Submit new karma
            </Link>
          }
        />
      </section>
    </>
  );
}
