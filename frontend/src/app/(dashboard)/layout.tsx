import type { Metadata } from "next";
import "@/styles/dashboard.css";
import DashboardShell from "@/components/dashboard/DashboardShell";

export const metadata: Metadata = {
  title: "Dashboard | KarmChakra",
  description: "Your Karma Mudrā, verified actions and Karma Guru guidance.",
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <DashboardShell>{children}</DashboardShell>;
}
