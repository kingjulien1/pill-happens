import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { GuidePage } from "@/features/guide/guide-page";
import { GuideOnboardingBoundary } from "@/features/guide/guide-onboarding";
import { authenticatedJournal } from "@/lib/server/auth";
import { journalRepository } from "@/lib/server/database";
import { journalNeedsGettingStarted } from "@/lib/server/guide-onboarding";

export const metadata: Metadata = { title: "Getting Started & Journal Guide" };

export default async function Page() {
  const journalId = await authenticatedJournal();
  if (!journalId) redirect("/login");
  const pending = await journalNeedsGettingStarted(
    journalRepository(),
    journalId,
  );
  return (
    <GuideOnboardingBoundary pending={pending}>
      <GuidePage />
    </GuideOnboardingBoundary>
  );
}
