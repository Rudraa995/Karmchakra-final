type SkeletonProps = {
  width?: string;
  height?: string;
  radius?: string;
  className?: string;
};

export default function Skeleton({
  width = "100%",
  height = "14px",
  radius = "8px",
  className = "",
}: SkeletonProps) {
  return (
    <div
      className={`dash-skeleton${className ? ` ${className}` : ""}`}
      style={{ width, height, borderRadius: radius }}
      aria-hidden="true"
    />
  );
}
