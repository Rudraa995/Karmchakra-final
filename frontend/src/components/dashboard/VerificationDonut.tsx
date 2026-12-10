"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { formatNumber } from "@/lib/dashboard";

type VerificationDonutProps = {
  verified: number;
  pending: number;
  rejected: number;
  showLegend?: boolean;
  height?: number;
};

const LEGEND = [
  { key: "verified", label: "Verified", color: "var(--status-verified)" },
  { key: "pending", label: "Pending", color: "var(--status-pending)" },
  { key: "rejected", label: "Rejected", color: "var(--status-rejected)" },
] as const;

function DonutTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number }>;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="dash-chart-tooltip">
      <strong>{payload[0].name}</strong>
      <span>{formatNumber(payload[0].value ?? 0)} actions</span>
    </div>
  );
}

export default function VerificationDonut({
  verified,
  pending,
  rejected,
  showLegend = true,
  height = 210,
}: VerificationDonutProps) {
  const total = verified + pending + rejected;
  const data = [
    { name: "Verified", value: verified },
    { name: "Pending", value: pending },
    { name: "Rejected", value: rejected },
  ];

  return (
    <div>
      <div className="dash-donut-wrap" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius="62%"
              outerRadius="88%"
              paddingAngle={3}
              stroke="none"
              startAngle={90}
              endAngle={-270}
              isAnimationActive={false}
            >
              <Cell fill="var(--status-verified)" />
              <Cell fill="var(--status-pending)" />
              <Cell fill="var(--status-rejected)" />
            </Pie>
            <Tooltip content={<DonutTooltip />} />
          </PieChart>
        </ResponsiveContainer>

        <div className="dash-donut-center">
          <strong>{formatNumber(total)}</strong>
          <span>Total actions</span>
        </div>
      </div>

      {showLegend ? (
        <div className="dash-legend">
          {LEGEND.map((item) => (
            <div className="dash-legend-item" key={item.key}>
              <span className="dash-legend-dot" style={{ background: item.color }} />
              {item.label}
              <span className="dash-legend-value">
                {formatNumber(
                  item.key === "verified" ? verified : item.key === "pending" ? pending : rejected,
                )}
              </span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
