"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { Activity, ArrowRight } from "lucide-react";

type Item = { icon: string; title: string; time: string; status: "verified" | "pending" | "rejected" };

const MOCK: Item[] = [
  { icon: "sprout", title: "Planted a Neem tree", time: "2h ago", status: "verified" },
  { icon: "paw", title: "Fed stray dogs", time: "1d ago", status: "pending" },
  { icon: "book-open", title: "Taught underprivileged child", time: "2d ago", status: "verified" },
  { icon: "shield", title: "Community safety watch", time: "3d ago", status: "rejected" },
  { icon: "heart-pulse", title: "Blood donation", time: "5d ago", status: "verified" },
];

const statusColor: Record<Item["status"], string> = {
  verified: "var(--status-verified)",
  pending: "var(--status-pending)",
  rejected: "var(--status-rejected)",
};

export default function RecentActivity({ items = MOCK }: { items?: Item[] }) {
  if (!items.length) {
    return (
      <section className="dash-card dash-card--hover">
        <div className="dash-card-head">
          <div>
            <h2 className="dash-card-title">Recent Activity</h2>
            <p className="dash-card-sub">Your latest actions</p>
          </div>
        </div>
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <Activity size={32} style={{ color: "var(--gold-light)", opacity: 0.5 }} />
          <p className="mt-3 text-sm text-muted-beige">No actions yet.</p>
          <Link href="/dashboard/karma/prakriti" className="dash-btn dash-btn--primary dash-btn--sm" style={{ marginTop: 12 }}>
            Submit your first karma
          </Link>
        </div>
      </section>
    );
  }
  return (
    <section className="dash-card dash-card--hover">
      <div className="dash-card-head">
        <div>
          <h2 className="dash-card-title">Recent Activity</h2>
          <p className="dash-card-sub">Your latest actions</p>
        </div>
        <Link href="/dashboard" className="dash-link">View all</Link>
      </div>
      <div className="space-y-3">
        {items.map((item, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.04 }}
            className="flex items-center gap-3"
          >
            <span className="dash-karma-mini-icon" style={{ width: 32, height: 32, fontSize: 14 }}>
              {item.icon.charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium text-cream truncate">{item.title}</div>
              <div className="text-xs text-muted-beige">{item.time}</div>
            </div>
            <span className="dash-status-badge" style={{ color: statusColor[item.status], borderColor: statusColor[item.status] }}>
              {item.status}
            </span>
          </motion.div>
        ))}
      </div>
    </section>
  );
}