"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { Lock, Trophy } from "lucide-react";

const BADGES = [
  { name: "First Karma", unlocked: true, how: "Submit your first karma action." },
  { name: "7-Day Streak", unlocked: true, how: "Submit karma 7 days in a row." },
  { name: "Verified Hero", unlocked: false, how: "Get 5 actions AI-verified." },
  { name: "Level 2", unlocked: false, how: "Reach 1,000 Mudra." },
  { name: "Tree Planter", unlocked: true, how: "Plant 10 trees." },
  { name: "Animal Friend", unlocked: false, how: "Feed 20 animals." },
];

export default function AchievementsGrid() {
  const [hover, setHover] = useState<number | null>(null);
  return (
    <section className="dash-card dash-card--hover">
      <div className="dash-card-head">
        <div>
          <h2 className="dash-card-title">Achievements</h2>
          <p className="dash-card-sub">Badges you've earned</p>
        </div>
        <Trophy size={17} style={{ color: "var(--gold-light)" }} />
      </div>
      <div className="grid grid-cols-3 gap-3">
        {BADGES.map((b, i) => (
          <motion.div
            key={b.name}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.04 }}
            className="relative flex flex-col items-center gap-1.5 rounded-xl border border-gold/20 bg-[#0d0704]/60 p-3 text-center"
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
          >
            <div className={`flex h-10 w-10 items-center justify-center rounded-full ${b.unlocked ? "bg-gradient-to-br from-gold to-gold-light text-[#0d0704]" : "bg-[#1c0f08] text-muted-beige/50"}`}>
              {b.unlocked ? <Trophy size={18} /> : <Lock size={16} />}
            </div>
            <div className={`text-xs font-medium ${b.unlocked ? "text-cream" : "text-muted-beige/60"}`}>{b.name}</div>
            {hover === i && (
              <div className="absolute -top-2 left-1/2 z-10 w-40 -translate-x-1/2 -translate-y-full rounded-lg border border-gold/30 bg-[#1c0f08] px-2 py-1.5 text-[10px] text-muted-beige shadow-lg">
                {b.how}
              </div>
            )}
          </motion.div>
        ))}
      </div>
    </section>
  );
}