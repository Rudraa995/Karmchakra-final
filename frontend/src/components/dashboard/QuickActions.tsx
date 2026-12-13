"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { MessageSquare, Plus, ShieldCheck, User } from "lucide-react";

const ACTIONS = [
  { label: "Submit new karma", href: "/dashboard/karma/prakriti", icon: Plus },
  { label: "Open Chatbot", href: "/dashboard/karma-guru", icon: MessageSquare },
  { label: "View Profile", href: "/dashboard/settings", icon: User },
  { label: "Verify actions", href: "/dashboard/verification", icon: ShieldCheck },
];

export default function QuickActions() {
  return (
    <section className="dash-card dash-card--hover">
      <div className="dash-card-head">
        <div>
          <h2 className="dash-card-title">Quick Actions</h2>
          <p className="dash-card-sub">Jump to common tasks</p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {ACTIONS.map((a, i) => {
          const Icon = a.icon;
          return (
            <motion.div
              key={a.label}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
            >
              <Link
                href={a.href}
                className="flex flex-col items-center gap-2 rounded-xl border border-gold/20 bg-[#0d0704]/60 p-4 text-center transition hover:border-gold/40 hover:bg-gold/5"
              >
                <Icon size={20} style={{ color: "var(--gold-light)" }} />
                <span className="text-xs font-medium text-cream">{a.label}</span>
              </Link>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}