import type { Metadata } from "next";
import KarmaGuruChat from "@/components/karmguru/karma-guru-chat";

export const metadata: Metadata = {
  title: "Karma Guru | KarmaChakra",
};

export default function KarmaGuruPage() {
  return <KarmaGuruChat />;
}
