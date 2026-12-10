"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Activity,
  Coins,
  ShieldCheck,
  Trophy,
} from "lucide-react";
import AnalyticsChart from "@/components/dashboard/AnalyticsChart";
import ChatWidget from "@/components/dashboard/ChatWidget";
import EmptyState from "@/components/dashboard/EmptyState";
import KarmaCard from "@/components/dashboard/KarmaCard";
import ProgressRing from "@/components/dashboard/ProgressRing";
import Skeleton from "@/components/dashboard/Skeleton";
import StatCard from "@/components/dashboard/StatCard";
import VerificationDonut from "@/components/dashboard/VerificationDonut";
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
      <div className="dash-grid dash-grid--2">
        <div className="dash-card">
          <Skeleton width="35%" height="20px" />
          <div style={{ height: 14 }} />
          <Skeleton width="100%" height="220px" radius="14px" />
        </div>
        <div className="dash-card">
          <Skeleton width="45%" height="20px" />
          <div style={{ height: 14 }} />
          <Skeleton width="100%" height="220px" radius="14px" />
        </div>
      </div>
    </>
  );
}

export default function DashboardOverviewPage() {
  useDashboardUser();
  const { data, loading, error, reload } = useDashboardSummary();
  const [range, setRange] = useState<DashboardRange>(30);
  const [selectedSlug, setSelectedSlug] = useState("prakriti");

  if (loading) {
    return <OverviewLoading />;
  }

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
          <EmptyState
            title="Could not load your karma data"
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

  const selected = data.metrics.find((metric) => metric.slug === selectedSlug) ?? data.metrics[0];
  const chartData = data.series[String(range) as "7" | "30" | "90"];
  const rangeMudra = chartData.reduce((sum, point) => sum + point.mudra, 0);
  const trendMax = Math.max(...data.monthly.map((month) => month.verified), 1);

  return (
    <>
      <div className="dash-page-head">
        <div>
          <h1>Overview</h1>
          <p>Your karma analytics, verification health and daily guidance in one place.</p>
        </div>
        <span className="dash-demo-chip">Live data</span>
      </div>

      <div className="dash-grid dash-grid--stats">
        <StatCard
          label="Total Karma Mudrā"
          value={formatNumber(data.totalMudra)}
          icon={<Coins size={19} />}
          footer={`${formatNumber(data.actionsThisMonth)} ${
            data.actionsThisMonth === 1 ? "action" : "actions"
          } this month`}
        />
        <StatCard
          label="Level"
          value={`Level ${data.level}`}
          icon={<Trophy size={19} />}
          footer={`${data.levelTitle} · ${formatNumber(1000 - (data.totalMudra % 1000))} Mudrā to next level`}
        />
        <StatCard
          label="Total Actions"
          value={formatNumber(data.totalActions)}
          icon={<Activity size={19} />}
          footer={`${formatNumber(data.verification.verified)} verified actions`}
        />
        <StatCard
          label="Journey Progress"
          ring={data.progress}
          ringLabel={`${data.progress}%`}
          ringCaption="to next level"
          footer="Keep your daily karma rhythm"
        />
      </div>

      <div className="dash-grid dash-grid--3">
        <section className="dash-card dash-card--hover">
          <div className="dash-card-head">
            <div>
              <h2 className="dash-card-title">Karma Analytics</h2>
              <p className="dash-card-sub">{getRangeLabel(range)}</p>
            </div>
            <div className="dash-segment" role="group" aria-label="Analytics range">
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

          <AnalyticsChart data={chartData} />

          <div className="dash-legend">
            <div className="dash-legend-item">
              <span className="dash-legend-dot" style={{ background: "var(--gold-light)" }} />
              Mudrā earned
              <span className="dash-legend-value">{formatNumber(rangeMudra)}</span>
            </div>
            <div className="dash-legend-item">
              <span className="dash-legend-dot" style={{ background: "var(--gold)" }} />
              Avg / bucket
              <span className="dash-legend-value">
                {formatNumber(Math.round(rangeMudra / Math.max(1, chartData.length)))}
              </span>
            </div>
          </div>
        </section>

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

        <section className="dash-card dash-card--hover dash-summary">
          <div className="dash-card-head" style={{ width: "100%" }}>
            <div>
              <h2 className="dash-card-title">Selected Karma</h2>
              <p className="dash-card-sub">{selected?.subtitle}</p>
            </div>
            <ShieldCheck size={17} style={{ color: "var(--gold-light)" }} />
          </div>

          <select
            className="dash-select"
            value={selectedSlug}
            onChange={(event) => setSelectedSlug(event.target.value)}
            aria-label="Select a karma section"
          >
            {data.metrics.map((metric) => (
              <option key={metric.slug} value={metric.slug}>
                {metric.name}
              </option>
            ))}
          </select>

          {selected ? (
            <>
              <ProgressRing
                value={selected.completion}
                size={148}
                label={`${selected.completion}%`}
                caption="completion"
                className="dash-summary-ring"
              />
              <div className="dash-summary-meta">
                <span>
                  Actions <strong>{formatNumber(selected.actions)}</strong>
                </span>
                <span>
                  Last updated <strong>{formatDate(selected.updatedAt)}</strong>
                </span>
              </div>
              <Link href={`/dashboard/karma/${selected.slug}`} className="dash-btn dash-btn--ghost dash-btn--sm">
                View Details
              </Link>
            </>
          ) : null}
        </section>
      </div>

      <div className="dash-grid dash-grid--2">
        <section className="dash-card dash-card--hover">
          <div className="dash-card-head">
            <div>
              <h2 className="dash-card-title">Verification Analytics</h2>
              <p className="dash-card-sub">Verified · Pending · Rejected</p>
            </div>
            <Link href="/dashboard/verification" className="dash-link">
              View Report
            </Link>
          </div>

          <div className="dash-inline" style={{ alignItems: "flex-start", gap: 22 }}>
            <div style={{ flex: "1 1 220px", minWidth: 0 }}>
              <VerificationDonut
                verified={data.verification.verified}
                pending={data.verification.pending}
                rejected={data.verification.rejected}
                height={190}
              />
            </div>
            <div style={{ flex: "0 1 150px", minWidth: 120 }}>
              <p className="dash-card-sub" style={{ marginBottom: 5 }}>
                Monthly trend
              </p>
              <div className="dash-trend-bars" aria-label="Verified actions trend">
                {data.monthly.map((month) => (
                  <i
                    key={month.month}
                    style={{ height: `${Math.max(8, (month.verified / trendMax) * 100)}%` }}
                    title={`${month.month}: ${month.verified} verified`}
                  />
                ))}
              </div>
              <div className="dash-inline" style={{ justifyContent: "space-between", marginTop: 6 }}>
                <span className="dash-faint" style={{ fontSize: 9 }}>
                  {data.monthly[0]?.month}
                </span>
                <span className="dash-faint" style={{ fontSize: 9 }}>
                  {data.monthly[data.monthly.length - 1]?.month}
                </span>
              </div>
            </div>
          </div>
        </section>

        <ChatWidget mode="mini" />
      </div>
    </>
  );
}
