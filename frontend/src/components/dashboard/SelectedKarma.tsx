"use client";

import { useState } from "react";
import { motion } from "motion/react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { useDashboardSummary } from "@/lib/dashboard-data";
import { formatNumber } from "@/lib/dashboard";
import ProgressRing from "./ProgressRing";

export default function SelectedKarma() {
  const { data } = useDashboardSummary();
  const metrics = data?.domains ?? [];
  const [selectedSlug, setSelectedSlug] = useState(metrics[0]?.slug ?? "prakriti");
  const selected = metrics.find((m) => m.slug === selectedSlug) ?? metrics[0];

  return (
    <section className="dash-card dash-card--hover">
      <div className="dash-card-head" style={{ width: "100%" }}>
        <div>
          <h2 className="dash-card-title">Selected Karma</h2>
          <p className="dash-card-sub">{selected?.subtitle ?? "Pick a section"}</p>
        </div>
        <ShieldCheck size={17} style={{ color: "var(--gold-light)" }} />
      </div>

      <div className="flex flex-wrap gap-2">
        {metrics.map((m) => (
          <button
            key={m.slug}
            type="button"
            onClick={() => setSelectedSlug(m.slug)}
            className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
              selectedSlug === m.slug
                ? "border-gold bg-gold/15 text-gold"
                : "border-gold/20 text-muted-beige hover:border-gold/40 hover:text-cream"
            }`}
          >
            {m.slug}
          </button>
        ))}
      </div>

      {selected ? (
        <>
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start" style={{ marginTop: 16 }}>
            <ProgressRing value={selected.completion} size={120} label={`${selected.completion}%`} caption="completion" className="dash-summary-ring" />
            <div className="dash-summary-meta">
              <span>Actions <strong>{formatNumber(selected.actions)}</strong></span>
              <span>Mudra <strong>{formatNumber(selected.mudra)}</strong></span>
              <span>Verified <strong>{selected.verified}</strong></span>
            </div>
          </div>
          <Link href={`/dashboard/karma/${selected.slug}`} className="dash-btn dash-btn--ghost dash-btn--sm" style={{ marginTop: 12 }}>
            View Details
          </Link>
        </>
      ) : null}
    </section>
  );
}