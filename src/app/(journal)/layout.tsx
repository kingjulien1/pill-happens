import { redirect } from "next/navigation";
import { createHash } from "node:crypto";
import { configurationReady, authenticatedJournal } from "@/lib/server/auth";
import { JournalProvider } from "@/providers/journal-provider";
import { JournalTopbar } from "@/components/layout/journal-topbar";
import { AppShell } from "@/components/layout/app-shell";
import { PageRefreshProvider } from "@/components/layout/page-refresh";
import { JournalDraftProvider } from "@/providers/journal-drafts";
export const dynamic = "force-dynamic";
export default async function JournalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const journalId = configurationReady() ? await authenticatedJournal() : null;
  if (!journalId) redirect("/login");
  const scope = createHash("sha256")
    .update(`pill-workspace-v1:${journalId}`)
    .digest("hex");
  return (
    <JournalProvider key={scope} notificationScope={scope}>
      <JournalDraftProvider key={scope} scope={scope}>
        <PageRefreshProvider>
          <AppShell topbar={<JournalTopbar />}>{children}</AppShell>
        </PageRefreshProvider>
      </JournalDraftProvider>
    </JournalProvider>
  );
}
