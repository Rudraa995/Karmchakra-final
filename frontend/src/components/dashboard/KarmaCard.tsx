import Link from "next/link";
import type { KarmaMetric } from "@/lib/dashboard";
import KarmaIcon from "@/components/karma-icon";

type KarmaCardProps = {
  metric: KarmaMetric;
};

export default function KarmaCard({ metric }: KarmaCardProps) {
  return (
    <Link
      href={`/dashboard/karma/${metric.slug}`}
      className={`dash-karma-mini tone-${metric.tone}`}
      title={`Open ${metric.name}`}
    >
      <div className="dash-karma-mini-top">
        <span className="dash-karma-mini-name">
          <span className="dash-karma-mini-icon">
            <KarmaIcon icon={metric.icon} size={15} />
          </span>
          <span>{metric.shortName}</span>
        </span>
      </div>
      <div className="dash-karma-mini-bottom">
        <div className="dash-mini-bar">
          <i style={{ width: `${Math.min(100, Math.max(0, metric.completion))}%` }} />
        </div>
        <span className="dash-karma-mini-pct">{metric.completion}%</span>
      </div>
    </Link>
  );
}
