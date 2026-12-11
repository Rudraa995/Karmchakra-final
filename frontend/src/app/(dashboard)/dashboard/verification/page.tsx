"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import ActionsTable from "@/components/dashboard/ActionsTable";
import EmptyState from "@/components/dashboard/EmptyState";
import KarmaIcon from "@/components/karma-icon";
import Skeleton from "@/components/dashboard/Skeleton";
import StatusBadge from "@/components/dashboard/StatusBadge";
import VerificationDonut from "@/components/dashboard/VerificationDonut";
import { formatNumber } from "@/lib/dashboard";
import { useDashboardSummary } from "@/lib/dashboard-data";

type BarPayload = {
  name?: string;
  value?: number;
  color?: string;
  dataKey?: string | number;
};

function MonthlyTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: BarPayload[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="dash-chart-tooltip">
      <strong>{label}</strong>
      {payload.map((item) => (
        <div key={String(item.dataKey)} style={{ color: item.color }}>
          {item.name}: {formatNumber(item.value ?? 0)}
        </div>
      ))}
    </div>
  );
}

export default function VerificationPage() {
  const { data, loading, error, reload } = useDashboardSummary();

  if (loading) {
    return (
      <>
        <div className="dash-page-head">
          <div>
            <h1>Karma Verification</h1>
            <p>Track verified, pending and rejected actions across every karma section.</p>
          </div>
        </div>
        <div className="dash-grid dash-grid--2-even">
          <div className="dash-card">
            <Skeleton width="40%" height="20px" />
            <div style={{ height: 14 }} />
            <Skeleton width="100%" height="240px" radius="14px" />
          </div>
          <div className="dash-card">
            <Skeleton width="45%" height="20px" />
            <div style={{ height: 14 }} />
            <Skeleton width="100%" height="240px" radius="14px" />
          </div>
        </div>
      </>
    );
  }

  if (!data) {
    return (
      <>
        <div className="dash-page-head">
          <div>
            <h1>Karma Verification</h1>
            <p>Track verified, pending and rejected actions across every karma section.</p>
          </div>
        </div>
        <div className="dash-card">
          <EmptyState
            title="Could not load verification data"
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

  const total = data.totalActions;

  return (
    <>
      <div className="dash-page-head">
        <div>
          <h1>Karma Verification</h1>
          <p>Track verified, pending and rejected actions across every karma section.</p>
        </div>
        <span className="dash-demo-chip">Live data</span>
      </div>

      <div className="dash-grid dash-grid--2-even">
        <section className="dash-card dash-card--hover">
          <div className="dash-card-head">
            <div>
              <h2 className="dash-card-title">Verification Split</h2>
              <p className="dash-card-sub">All recorded karma actions</p>
            </div>
          </div>
          <VerificationDonut
            verified={data.verification.verified}
            pending={data.verification.pending}
            rejected={data.verification.rejected}
            height={240}
          />
        </section>

        <section className="dash-card dash-card--hover">
          <div className="dash-card-head">
            <div>
              <h2 className="dash-card-title">Month over Month</h2>
              <p className="dash-card-sub">Verified vs pending actions</p>
            </div>
          </div>
          <div className="dash-chart dash-chart--tall">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.monthly} barGap={6} margin={{ top: 8, right: 6, left: -18, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--dash-border)" strokeDasharray="3 7" />
                <XAxis
                  dataKey="month"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "var(--dash-faint)", fontSize: 10 }}
                  tickMargin={10}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "var(--dash-faint)", fontSize: 10 }}
                  width={46}
                  allowDecimals={false}
                />
                <Tooltip content={<MonthlyTooltip />} cursor={{ fill: "rgba(255, 214, 10, 0.05)" }} />
                <Bar
                  dataKey="verified"
                  name="Verified"
                  fill="var(--gold-light)"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={16}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="pending"
                  name="Pending"
                  fill="var(--gold)"
                  fillOpacity={0.45}
                  radius={[6, 6, 0, 0]}
                  maxBarSize={16}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="dash-legend">
            <div className="dash-legend-item">
              <span className="dash-legend-dot" style={{ background: "var(--gold-light)" }} />
              Verified
            </div>
            <div className="dash-legend-item">
              <span className="dash-legend-dot" style={{ background: "var(--gold)", opacity: 0.6 }} />
              Pending
            </div>
          </div>
        </section>
      </div>

      <section className="dash-card dash-card--hover">
        <div className="dash-card-head">
          <div>
            <h2 className="dash-card-title">Per-Karma Breakdown</h2>
            <p className="dash-card-sub">Verification health by karma section</p>
          </div>
        </div>

        <div className="dash-stack">
          {data.metrics.map((metric) => {
            const verifiedPct = Math.round((metric.verified / Math.max(1, metric.actions)) * 100);
            return (
              <div key={metric.slug} className={`tone-${metric.tone}`}>
                <div className="dash-inline" style={{ justifyContent: "space-between" }}>
                  <span className="dash-karma-mini-name">
                    <span className="dash-karma-mini-icon">
                      <KarmaIcon icon={metric.icon} size={15} />
                    </span>
                    <span>{metric.name}</span>
                  </span>
                  <span className="dash-faint" style={{ fontSize: 10.5 }}>
                    {formatNumber(metric.verified)} verified · {formatNumber(metric.pending)} pending ·{" "}
                    {formatNumber(metric.rejected)} rejected
                  </span>
                </div>
                <div className="dash-inline" style={{ marginTop: 7 }}>
                  <div className="dash-mini-bar" style={{ flex: 1 }}>
                    <i style={{ width: `${Math.min(100, verifiedPct)}%` }} />
                  </div>
                  <span
                    className="dash-faint"
                    style={{ fontSize: 10.5, minWidth: 34, textAlign: "right" }}
                  >
                    {verifiedPct}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="dash-card dash-card--hover">
        <div className="dash-card-head">
          <div>
            <h2 className="dash-card-title">Recent Verification Activity</h2>
            <p className="dash-card-sub">Latest {Math.min(8, total)} recorded karma actions</p>
          </div>
        </div>
        <ActionsTable actions={data.recent} showKarma />
        <div className="dash-inline" style={{ marginTop: 10 }}>
          <StatusBadge status="verified" />
          <StatusBadge status="pending" />
          <StatusBadge status="rejected" />
        </div>
      </section>
    </>
  );
}
