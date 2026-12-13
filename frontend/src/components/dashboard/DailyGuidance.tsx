"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { MessageSquare, RefreshCw } from "lucide-react";
import Link from "next/link";

const QUOTES = [
  { shloka: "कर्मण्येवाधिकारस्ते मा फलेषु कदाचन।", meaning: "You have the right to act, not to the fruits of action." },
  { shloka: "योगः कर्मसु कौशलम्।", meaning: "Yoga is skill in action." },
  { shloka: "सत्यं वद, धर्मं चर।", meaning: "Speak truth, walk the path of righteousness." },
];

const CHECKLIST = ["Plant or water a sapling", "Feed a stray animal", "Help someone learn something new"];

export default function DailyGuidance() {
  const [idx, setIdx] = useState(0);
  const q = QUOTES[idx % QUOTES.length];
  return (
    <section className="dash-card dash-card--hover">
      <div className="dash-card-head">
        <div>
          <h2 className="dash-card-title">Daily Guidance</h2>
          <p className="dash-card-sub">Today's karma suggestion</p>
        </div>
        <button
          type="button"
          onClick={() => setIdx((i) => (i + 1) % QUOTES.length)}
          className="dash-icon-btn"
          aria-label="Refresh quote"
        >
          <RefreshCw size={15} />
        </button>
      </div>
      <motion.div
        key={idx}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="space-y-3"
      >
        <p className="font-serif text-lg text-gold">{q.shloka}</p>
        <p className="text-sm text-muted-beige">{q.meaning}</p>
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-beige">Do this today</p>
          {CHECKLIST.map((c, i) => (
            <div key={i} className="flex items-center gap-2 text-sm text-cream">
              <span className="h-1.5 w-1.5 rounded-full bg-gold" />
              {c}
            </div>
          ))}
        </div>
      </motion.div>
      <Link href="/dashboard/karma-guru" className="dash-btn dash-btn--primary dash-btn--sm" style={{ marginTop: 14 }}>
        <MessageSquare size={14} />
        Ask Karma Guru
      </Link>
    </section>
  );
}