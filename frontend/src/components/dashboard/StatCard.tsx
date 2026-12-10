import type { ReactNode } from "react";
import ProgressRing from "./ProgressRing";

type StatCardProps = {
  label: string;
  value?: string;
  suffix?: string;
  icon?: ReactNode;
  footer?: ReactNode;
  ring?: number;
  ringLabel?: string;
  ringCaption?: string;
};

export default function StatCard({
  label,
  value,
  suffix,
  icon,
  footer,
  ring,
  ringLabel,
  ringCaption,
}: StatCardProps) {
  if (typeof ring === "number") {
    return (
      <article className="dash-card dash-card--hover dash-stat dash-stat--ring">
        <p className="dash-stat-label">{label}</p>
        <ProgressRing value={ring} label={ringLabel} caption={ringCaption} size={112} />
        {footer ? <div className="dash-stat-foot">{footer}</div> : null}
      </article>
    );
  }

  return (
    <article className="dash-card dash-card--hover dash-stat">
      <div className="dash-stat-top">
        <p className="dash-stat-label">{label}</p>
        {icon ? <span className="dash-stat-icon">{icon}</span> : null}
      </div>
      <div className="dash-stat-value">
        {value}
        {suffix ? <small>{suffix}</small> : null}
      </div>
      {footer ? <div className="dash-stat-foot">{footer}</div> : null}
    </article>
  );
}
