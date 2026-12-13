"use client";

import { motion } from "motion/react";

const WEEK = [true, true, false, true, true, true, false];
const HEATMAP = Array.from({ length: 12 * 7 }, (_, i) => (i % 5 === 0 ? 0 : (i % 3) + 1));

export default function StreakCard() {
  const current = 5;
  const longest = 12;
  return (
    <section className="dash-card dash-card--hover">
      <div className="dash-card-head">
        <div>
          <h2 className="dash-card-title">Streak</h2>
          <p className="dash-card-sub">Keep your daily karma rhythm</p>
        </div>
      </div>
      <div className="flex items-end gap-6">
        <div>
          <div className="text-3xl font-bold text-cream">{current}</div>
          <div className="text-xs text-muted-beige">current streak</div>
        </div>
        <div>
          <div className="text-xl font-semibold text-gold">{longest}</div>
          <div className="text-xs text-muted-beige">longest</div>
        </div>
      </div>
      <div className="mt-4 flex gap-1.5">
        {WEEK.map((on, i) => (
          <motion.span
            key={i}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: i * 0.05 }}
            className={`h-3 w-3 rounded-full ${on ? "bg-gold" : "bg-[#0d0704] border border-gold/30"}`}
          />
        ))}
      </div>
      <div className="mt-4 grid grid-cols-12 gap-0.5">
        {HEATMAP.map((v, i) => (
          <span
            key={i}
            className="aspect-square rounded-sm"
            style={{ background: v === 0 ? "#0d0704" : `rgba(217,162,27,${0.2 + v * 0.25})` }}
          />
        ))}
      </div>
    </section>
  );
}