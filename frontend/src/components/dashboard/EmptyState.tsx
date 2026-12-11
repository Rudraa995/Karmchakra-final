import type { ReactNode } from "react";
import KarmaIcon from "@/components/karma-icon";

type EmptyStateProps = {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
};

export default function EmptyState({ icon = <KarmaIcon icon="sprout" size={20} />, title, description, action }: EmptyStateProps) {
  return (
    <div className="dash-empty">
      <div className="dash-empty-icon" aria-hidden="true">
        {icon}
      </div>
      <h3>{title}</h3>
      {description ? <p>{description}</p> : null}
      {action ? <div style={{ marginTop: 10 }}>{action}</div> : null}
    </div>
  );
}
