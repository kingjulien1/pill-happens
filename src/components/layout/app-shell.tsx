"use client";

import { usePathname } from "next/navigation";
import { ActionIcon } from "@/components/icons/action-icon";
import { useJournalState } from "@/providers/journal-provider";
import { Button } from "@/components/ui/button";
import { usePageRefresh } from "./page-refresh";
import { useJournalWorkspace } from "@/providers/journal-drafts";
import { CardEntrySequence } from "@/components/motion/card-entry-sequence";
import { JournalFieldReferences } from "@/features/journal/journal-field-references";
import { JournalReferenceArrival } from "@/features/journal/journal-reference-arrival";
import { SharedSleepImageReceiver } from "@/features/check-ins/sleep/shared-sleep-image-receiver";
import { JournalIndex } from "./journal-index";
import layoutStyles from "./page-layout.module.css";
import guideStyles from "@/features/guide/guide-shell.module.css";

export function AppShell({
  children,
  topbar,
}: {
  children: React.ReactNode;
  topbar: React.ReactNode;
}) {
  const path = usePathname();
  const intakePage =
    path === "/" || /^\/history\/\d{4}-\d{2}-\d{2}$/.test(path);
  const guidePage = path === "/guide" || path === "/developer-guide";
  const dockedPage = path === "/" || path === "/medications";
  const { data, error, refresh } = useJournalState();
  const { ready } = useJournalWorkspace();
  const { reloading } = usePageRefresh();
  return (
    <div
      className={
        guidePage
          ? guideStyles.shell
          : `${layoutStyles.shell} ${intakePage ? layoutStyles.timeline : ""} ${dockedPage ? "with-intake-dock" : ""}`
      }
      data-guide-shell={guidePage || undefined}
      data-page-layout={
        guidePage ? "guide" : intakePage ? "timeline" : "collection"
      }
    >
      <SharedSleepImageReceiver />
      <a className={layoutStyles.skip} href="#main">Skip to content</a>
      {topbar}
      <JournalIndex path={path} />
      <main id="main" tabIndex={-1} className="flex min-w-0 flex-1 flex-col">
        {error && !reloading && (
          <div
            role="alert"
            className={
              data
                ? "surface mb-4 flex items-center gap-3 rounded-2xl px-4 py-3"
                : "surface rounded-3xl p-8 text-center"
            }
          >
            <p className="text-sm text-muted-foreground">{error}</p>
            <Button
              variant="outline"
              className={
                data
                  ? "h-10 shrink-0 gap-2 px-3 text-xs"
                  : "mt-5 h-11 gap-2 px-5"
              }
              onClick={() => void refresh()}
            >
              <ActionIcon name="retry" />
              Try again
            </Button>
          </div>
        )}
        {(reloading || (!data && !error) || (data && !ready)) && (
          <div
            role="status"
            className="canvas-copy flex min-h-64 flex-1 items-center justify-center gap-2 text-sm"
          >
            <ActionIcon name="loading" className="motion-safe:animate-spin" />
            {data && !ready && !reloading
              ? "Restoring your last screen…"
              : "Opening your space…"}
          </div>
        )}
        {data && ready && (
          <CardEntrySequence
            hidden={reloading}
            key={path}
            className={`min-w-0 flex-1 ${intakePage ? "" : "page-enter"} ${path === "/" ? "flex flex-col" : ""}`}
          >
            <JournalReferenceArrival />
            <JournalFieldReferences />
            {children}
          </CardEntrySequence>
        )}
      </main>
    </div>
  );
}
