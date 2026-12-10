import type { Metadata } from "next";
import ActivityDashboard from "@/components/dashboard/activity-dashboard";
import SiteFooter from "@/components/site-footer";
import { getActivityDashboard } from "@/lib/activity-config";

export const metadata: Metadata = {
  title: "Seva Karma — KarmChakra",
  description: "Log acts of selfless service and turn them into Karma Mudrā.",
};

export default function SevaPage() {
  const config = getActivityDashboard("seva");
  if (!config) return null;

  return (
    <>
      <ActivityDashboard config={config} />
      <SiteFooter />
    </>
  );
}
