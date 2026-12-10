import Skeleton from "@/components/dashboard/Skeleton";

export default function DashboardLoading() {
  return (
    <div aria-busy="true" aria-label="Loading dashboard">
      <div style={{ display: "flex", justifyContent: "space-between", gap: 16, marginBottom: 20 }}>
        <div style={{ display: "grid", gap: 8 }}>
          <Skeleton width="180px" height="28px" />
          <Skeleton width="320px" height="12px" />
        </div>
        <Skeleton width="108px" height="22px" radius="999px" />
      </div>

      <div className="dash-grid dash-grid--stats" style={{ marginBottom: 18 }}>
        {[0, 1, 2, 3].map((index) => (
          <div className="dash-card" key={index}>
            <Skeleton width="45%" height="10px" />
            <div style={{ height: 18 }} />
            <Skeleton width="65%" height="34px" />
            <div style={{ height: 18 }} />
            <Skeleton width="80%" height="10px" />
          </div>
        ))}
      </div>

      <div className="dash-grid dash-grid--2" style={{ marginBottom: 18 }}>
        <div className="dash-card">
          <Skeleton width="35%" height="20px" />
          <div style={{ height: 14 }} />
          <Skeleton width="100%" height="240px" radius="14px" />
        </div>
        <div className="dash-card">
          <Skeleton width="45%" height="20px" />
          <div style={{ height: 14 }} />
          <Skeleton width="100%" height="240px" radius="14px" />
        </div>
      </div>
    </div>
  );
}
