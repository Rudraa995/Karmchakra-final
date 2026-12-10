import { STATUS_CLASS, normalizeStatus } from "@/lib/dashboard";

type StatusBadgeProps = {
  status?: string | null;
  className?: string;
};

export default function StatusBadge({ status, className = "" }: StatusBadgeProps) {
  const normalized = normalizeStatus(status);
  const label = normalized.charAt(0).toUpperCase() + normalized.slice(1);

  return (
    <span className={`dash-status ${STATUS_CLASS[normalized]}${className ? ` ${className}` : ""}`}>
      {label}
    </span>
  );
}
