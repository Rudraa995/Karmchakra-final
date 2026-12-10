"use client";

import { useId } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { TrendPoint } from "@/lib/dashboard";
import { formatNumber } from "@/lib/dashboard";

type AnalyticsChartProps = {
  data: TrendPoint[];
  heightClass?: string;
};

type TooltipPayload = {
  value?: number;
  payload?: TrendPoint;
};

function GoldTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: TooltipPayload[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  const point = payload[0]?.payload;
  const value = point?.mudra ?? payload[0]?.value ?? 0;
  const actions = point?.actions ?? 0;

  return (
    <div className="dash-chart-tooltip">
      <strong>{formatNumber(value)} Mudrā</strong>
      <span>{label}</span>
      <div style={{ color: "var(--dash-faint)", marginTop: 2 }}>
        {actions} {actions === 1 ? "action" : "actions"}
      </div>
    </div>
  );
}

export default function AnalyticsChart({ data, heightClass = "" }: AnalyticsChartProps) {
  const gradientId = `goldFill-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;

  return (
    <div className={`dash-chart${heightClass ? ` ${heightClass}` : ""}`}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--gold-light)" stopOpacity={0.34} />
              <stop offset="55%" stopColor="var(--gold)" stopOpacity={0.12} />
              <stop offset="100%" stopColor="var(--gold)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid
            vertical={false}
            stroke="var(--dash-border)"
            strokeDasharray="3 7"
          />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tick={{ fill: "var(--dash-faint)", fontSize: 10 }}
            tickMargin={10}
            minTickGap={16}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fill: "var(--dash-faint)", fontSize: 10 }}
            width={46}
            tickFormatter={(value: number) => formatNumber(value)}
          />
          <Tooltip content={<GoldTooltip />} cursor={{ stroke: "var(--dash-border-strong)" }} />
          <Area
            type="monotone"
            dataKey="mudra"
            name="Mudrā"
            stroke="var(--gold-light)"
            strokeWidth={2.4}
            fill={`url(#${gradientId})`}
            isAnimationActive={false}
            activeDot={{
              r: 4,
              fill: "var(--gold-light)",
              stroke: "var(--bg)",
              strokeWidth: 2,
            }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
