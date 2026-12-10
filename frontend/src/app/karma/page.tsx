import { redirect } from "next/navigation";

export default async function LegacyKarmaPage({
  searchParams,
}: {
  searchParams: Promise<{ domain?: string }>;
}) {
  const { domain } = await searchParams;
  redirect(`/dashboard/karma/${domain || "prakriti"}`);
}
