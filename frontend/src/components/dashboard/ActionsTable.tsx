import Link from "next/link";
import type { KarmaAction } from "@/lib/dashboard";
import KarmaIcon from "@/components/karma-icon";
import { formatDate, formatNumber, getKarmaTheme } from "@/lib/dashboard";
import EmptyState from "./EmptyState";
import StatusBadge from "./StatusBadge";

type ActionsTableProps = {
  actions: KarmaAction[];
  showKarma?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: React.ReactNode;
};

export default function ActionsTable({
  actions,
  showKarma = false,
  emptyTitle = "No karma actions yet",
  emptyDescription = "Your verified actions will appear here as you record them.",
  emptyAction,
}: ActionsTableProps) {
  if (!actions.length) {
    return (
      <EmptyState
        icon={<KarmaIcon icon="sprout" size={20} />}
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
      />
    );
  }

  return (
    <div className="dash-table-wrap">
      <table className="dash-table">
        <thead>
          <tr>
            {showKarma ? <th>Karma</th> : null}
            <th>Action</th>
            <th>Date</th>
            <th>Mudrā</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {actions.map((item) => {
            const theme = getKarmaTheme(item.slug);
            return (
              <tr key={item.id}>
                {showKarma ? (
                  <td>
                    <Link
                      href={`/dashboard/karma/${item.slug}`}
                      className={`dash-karma-mini-name tone-${theme.tone}`}
                      style={{ textDecoration: "none" }}
                    >
                      <span className="dash-karma-mini-icon">
                        <KarmaIcon icon={theme.icon} size={15} />
                      </span>
                      <span>{theme.name.replace(" Karma", "")}</span>
                    </Link>
                  </td>
                ) : null}
                <td>
                  <span className="dash-table-title">{item.title}</span>
                  {item.detail ? (
                    <div className="dash-faint" style={{ fontSize: 10.5, marginTop: 2 }}>
                      {item.detail}
                    </div>
                  ) : null}
                </td>
                <td className="dash-table-mono">{formatDate(item.date)}</td>
                <td className="dash-table-mono" style={{ color: "var(--gold-light)", fontWeight: 600 }}>
                  +{formatNumber(item.mudra)}
                </td>
                <td>
                  <StatusBadge status={item.status} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
