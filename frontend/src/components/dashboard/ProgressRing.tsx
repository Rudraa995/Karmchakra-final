"use client";

import { useId } from "react";

type ProgressRingProps = {
  value: number;
  size?: number;
  stroke?: number;
  label?: string;
  caption?: string;
  className?: string;
  tone?: "gold" | "verified";
};

export default function ProgressRing({
  value,
  size = 108,
  stroke = 8,
  label,
  caption,
  className = "",
  tone = "gold",
}: ProgressRingProps) {
  const gradientId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const clamped = Math.max(0, Math.min(100, value));
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped / 100);
  const color = tone === "verified" ? "var(--status-verified)" : "var(--gold-light)";

  return (
    <div className={`dash-ring ${className}`} style={{ width: size, height: size }}>
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--gold)" />
            <stop offset="100%" stopColor={color} />
          </linearGradient>
        </defs>
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke="rgba(217, 152, 18, 0.14)"
          strokeWidth={stroke}
        />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 0.8s ease" }}
        />
      </svg>
      <div className="dash-ring-center">
        <span className="dash-ring-value">{label ?? `${Math.round(clamped)}%`}</span>
        {caption ? <span className="dash-ring-caption">{caption}</span> : null}
      </div>
    </div>
  );
}
