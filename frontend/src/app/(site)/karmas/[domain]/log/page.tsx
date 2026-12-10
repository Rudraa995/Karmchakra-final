import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import ActivityDashboard from "@/components/dashboard/activity-dashboard";
import JeevaDashboard from "@/components/dashboard/jeeva-dashboard";
import { getActivityDashboard } from "@/lib/activity-config";
import { getKarmaDomain } from "@/lib/karma";

type PageProps = { params: Promise<{ domain: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { domain } = await params;
  const karma = getKarmaDomain(domain);
  return { title: `Log ${karma?.name ?? "Karma"} — KarmChakra` };
}

export default async function KarmaLogPage({ params }: PageProps) {
  const { domain } = await params;

  if (domain === "prakriti") {
    redirect("/karmas/prakriti/log");
  }

  const karma = getKarmaDomain(domain);
  if (!karma) notFound();

  if (domain === "jeeva") {
    return <JeevaDashboard />;
  }

  const config = getActivityDashboard(domain);
  if (!config) notFound();

  return <ActivityDashboard config={config} />;
}
