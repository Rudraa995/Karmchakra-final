import { redirect } from "next/navigation";
import { KARMA_DOMAINS } from "@/lib/karma";

export default async function LegacyKarmaPage({
  searchParams,
}: {
  searchParams: Promise<{ domain?: string }>;
}) {
  const { domain } = await searchParams;
  const valid = KARMA_DOMAINS.some((item) => item.id === domain);
  redirect(`/dashboard/karma/${valid ? domain : "prakriti"}`);
}
