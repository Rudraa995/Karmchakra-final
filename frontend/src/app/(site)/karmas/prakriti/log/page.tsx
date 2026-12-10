import type { Metadata } from "next";
import PlantTreeDashboard from "@/components/dashboard/plant-tree-dashboard";

export const metadata: Metadata = {
  title: "Prakriti Karma Dashboard | KarmChakra",
  description: "Plant trees, report environmental incidents and track your Prakriti Karma.",
};

export default function PrakritiLogPage() {
  return (
    <div className="prakriti-page">
      <PlantTreeDashboard />
    </div>
  );
}
