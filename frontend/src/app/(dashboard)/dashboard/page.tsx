"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Activity,
  Coins,
  Trophy,
} from "lucide-react";
import dynamic from "next/dynamic";
const AnalyticsChart = dynamic(() => import("@/components/dashboard/AnalyticsChart"), { ssr: false });
import EmptyState from "@/components/dashboard/EmptyState";
import KarmaCard from "@/components/dashboard/KarmaCard";
import ProgressRing from "@/components/dashboard/ProgressRing";
import Skeleton from "@/components/dashboard/Skeleton";
import StatCard from "@/components/dashboard/StatCard";
import DailyGuidance from "@/components/dashboard/DailyGuidance";
import RecentActivity from "@/components/dashboard/RecentActivity";
import { useDashboardUser } from "@/components/dashboard/DashboardUserContext";
import {
  DASHBOARD_RANGES,
  formatDate,
  formatNumber,
  getRangeLabel,
  type DashboardRange,
} from "@/lib/dashboard";
import { useDashboardSummary } from "@/lib/dashboard-data";

function OverviewLoading() {
  return (
    <>
      <div className="dash-page-head">
        <div>
          <h1>Overview</h1>
          <p>Your karma analytics, verification health and daily guidance in one place.</p>
        </div>
      </div>
      <div className="dash-grid dash-grid--stats">
        {[0, 1, 2, 3].map((item) => (
          <div className="dash-card" key={item}>
            <Skeleton width="45%" height="10px" />
            <div style={{ height: 18 }} />
            <Skeleton width="60%" height="34px" />
            <div style={{ height: 18 }} />
            <Skeleton width="80%" height="10px" />
          </div>
        ))}
      </div>
    </>
  );
}

export default function DashboardOverviewPage() {
  useDashboardUser();
  const { data, loading, error, reload } = useDashboardSummary();
  const [range, setRange] = useState<DashboardRange>(30);

  if (loading) return <OverviewLoading />;
  if (!data) {
    return (
      <>
        <div className="dash-page-head">
          <div>
            <h1>Overview</h1>
            <p>Your karma analytics, verification health and daily guidance in one place.</p>
          </div>
        </div>
        <div className="dash-card">
          <EmptyState title="Could not load dashboard" description={error || "Please try again."} action={<button type="button" className="dash-btn dash-btn--primary dash-btn--sm" onClick={() => void reload()}>Try again</button>} />
        </div>
      </>
    );
  }

  const chartData = data.series[String(range) as "7" | "30" | "90"];
  const rangeMudra = chartData.reduce((sum, point) => sum + point.mudra, 0);

  return (
    <>
      <div className="dash-page-head">
        <div>
          <h1>Overview</h1>
          <p>Your karma analytics, verification health and daily guidance in one place.</p>
        </div>
        <span className="dash-demo-chip">Live data</span>
      </div>

      {/* Row 1: stats */}
      <div className="dash-grid dash-grid--stats">
        <StatCard label="Total Karma Mudra" value={formatNumber(data.totalMudra)} icon={<Coins size={19} />} footer={`${formatNumber(data.actionsThisMonth)} ${data.actionsThisMonth === 1 ? "action" : "actions"} this month`} />
        <StatCard label="Level" value={`Level ${data.level}`} icon={<Trophy size={19} />} footer={`${data.levelTitle} · ${formatNumber(1000 - (data.totalMudra % 1000))} Mudra to next level`} />
        <StatCard label="Total Actions" value={formatNumber(data.totalActions)} icon={<Activity size={19} />} footer={`${formatNumber(data.verification.verified)} verified actions`} />
        <StatCard label="Journey Progress" ring={data.progress} ringLabel={`${data.progress}%`} ringCaption="to next level" footer="Keep your daily karma rhythm" />
      </div>

      {/* Row 2: Karma Analytics + Daily Guidance */}
      <div className="dash-grid dash-grid--2">
        <section className="dash-card dash-card--hover">
          <div className="dash-card-head">
            <div>
              <h2 className="dash-card-title">Karma Analytics</h2>
              <p className="dash-card-sub">{getRangeLabel(range)}</p>
            </div>
            <div className="dash-segment" role="group" aria-label="Analytics range">
              {DASHBOARD_RANGES.map((option) => (
                <button key={option} type="button" className={range === option ? "active" : ""} onClick={() => setRange(option)}>
                  {option}D
                </button>
              ))}
            </div>
          </div>
          <AnalyticsChart data={chartData} />
          <div className="dash-legend">
            <div className="dash-legend-item">
              <span className="dash-legend-dot" style={{ background: "var(--gold-light)" }} />
              Mudra earned
              <span className="dash-legend-value">{formatNumber(rangeMudra)}</span>
            </div>
            <div className="dash-legend-item">
              <span className="dash-legend-dot" style={{ background: "var(--gold)" }} />
              Avg / bucket
              <span className="dash-legend-value">{formatNumber(Math.round(rangeMudra / Math.max(1, chartData.length)))}</span>
            </div>
          </div>
        </section>
        <DailyGuidance />
      </div>

      {/* Row 3: 6 Karma Sections + Recent Activity */}
      <div className="dash-grid dash-grid--2">
        <section className="dash-card dash-card--hover">
          <div className="dash-card-head">
            <div>
              <h2 className="dash-card-title">Your 6 Karma Sections</h2>
              <p className="dash-card-sub">Tap a path to open its detail</p>
            </div>
          </div>
          <div className="dash-karma-list">
            {data.metrics.map((metric) => (
              <KarmaCard key={metric.slug} metric={metric} />
            ))}
          </div>
        </section>
        <RecentActivity />
      </div>


    </>
  );
}