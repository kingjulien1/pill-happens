"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type SyntheticEvent } from "react";
import { useJournal } from "@/components/journal-provider";
import { CompactRefreshBrand, usePageRefresh } from "@/components/page-refresh";
import { NotificationRecallTrigger } from "@/components/ui/notification-recall-trigger";
import { HeaderNavigation } from "@/components/header-navigation";
import { dayKey, formatDay } from "@/lib/domain";
import {
  getPageEntryReadiness,
  subscribePageEntryReadiness,
} from "@/lib/page-entry-readiness";
import topbarStyles from "./page-topbar.module.css";

/** An interacted control stays settled even after its menu closes or focus leaves. */
function settleTopbarControl(event: SyntheticEvent<HTMLElement>) {
  if (!(event.target instanceof Element)) return;
  const control = event.target.closest<HTMLElement>("[data-topbar-entry]");
  if (control && event.currentTarget.contains(control)) {
    control.dataset.topbarSettled = "true";
    control.dataset.brandEntryInterrupted = "true";
  }
}

function finishTopbarControl(event: SyntheticEvent<HTMLElement>) {
  if (
    event.target instanceof HTMLElement &&
    event.target.hasAttribute("data-topbar-entry") &&
    event.currentTarget.contains(event.target)
  )
    event.target.dataset.topbarSettled = "true";
}

export function JournalTopbar() {
  const topbar = useRef<HTMLElement>(null);
  const path = usePathname();
  const [entrance] = useState(() => (path === "/" ? "today" : "shared"));
  const { data, now } = useJournal();
  const today =
    path === "/" && data && now ? dayKey(now, data.settings.timezone) : null;
  const { reloading } = usePageRefresh();
  useEffect(() => {
    const header = topbar.current;
    const page = document.scrollingElement;
    if (!header || !page) return;

    // Ignore rubber-band overscroll at either end of the page.
    const scrollPosition = () =>
      Math.max(
        0,
        Math.min(window.scrollY, page.scrollHeight - page.clientHeight),
      );
    let anchor = scrollPosition();
    let hidden = anchor > 4;
    header.toggleAttribute("data-controls-hidden", hidden);

    const onScroll = () => {
      const position = scrollPosition();
      // Measure from the last turning point so even a slow reversal reveals the buttons.
      anchor = hidden ? Math.max(anchor, position) : Math.min(anchor, position);
      if (position !== 0 && Math.abs(position - anchor) < 4) return;
      const nextHidden = position > anchor;
      if (nextHidden !== hidden) {
        hidden = nextHidden;
        header.toggleAttribute("data-controls-hidden", hidden);
      }
      anchor = position;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [path]);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const settle = () => {
      if (!reduced.matches && !document.hidden) return;
      topbar.current
        ?.querySelectorAll<HTMLElement>("[data-topbar-entry]")
        .forEach((control) => {
          control.dataset.brandEntryInterrupted = "true";
          control.dataset.topbarSettled = "true";
        });
    };
    settle();
    const adoptFinished = () => {
      if (!getPageEntryReadiness()) return;
      // A server-rendered entrance can finish before hydration attaches its handler.
      topbar.current
        ?.querySelectorAll<HTMLElement>("[data-topbar-entry]")
        .forEach((control) => {
          if (
            typeof control.getAnimations === "function" &&
            control.getAnimations().length === 0
          )
            control.dataset.topbarSettled = "true";
        });
    };
    const unsubscribeEntry = subscribePageEntryReadiness(adoptFinished);
    adoptFinished();
    reduced.addEventListener("change", settle);
    document.addEventListener("visibilitychange", settle);
    return () => {
      unsubscribeEntry();
      reduced.removeEventListener("change", settle);
      document.removeEventListener("visibilitychange", settle);
    };
  }, []);
  return (
    <>
      <header
        ref={topbar}
        inert={reloading}
        className={`${topbarStyles.header} ${path === "/" ? topbarStyles.todayHeader : ""}`}
        data-page-topbar
        data-today-topbar={path === "/" || undefined}
        data-topbar-entrance={entrance}
        onPointerDownCapture={settleTopbarControl}
        onFocusCapture={settleTopbarControl}
        onAnimationEndCapture={finishTopbarControl}
      >
        <NotificationRecallTrigger />
        <div className={topbarStyles.leftControls} data-header-left-controls>
          <div className={topbarStyles.control} data-topbar-entry="0">
            <CompactRefreshBrand />
          </div>
        </div>
        {path === "/" && (
          <div className={topbarStyles.todayCalendar}>
            {today && (
              <time
                dateTime={today}
                aria-label={formatDay(today, { year: "numeric" })}
                data-today-header-date
              >
                <span className={topbarStyles.weekday} data-today-weekday>
                  {formatDay(today, {
                    weekday: "long",
                    month: undefined,
                    day: undefined,
                  })}
                </span>
                <span className={topbarStyles.calendarDate}>
                  {formatDay(today, {
                    weekday: undefined,
                    month: "short",
                    day: "numeric",
                  })}
                </span>
              </time>
            )}
          </div>
        )}
        <div className={topbarStyles.rightControls} data-header-right-controls>
          <nav
            aria-label="Main navigation"
            className={topbarStyles.control}
            data-topbar-entry="1"
          >
            <HeaderNavigation />
          </nav>
        </div>
      </header>
      <div
        className={topbarStyles.separator}
        data-page-topbar-separator
        aria-hidden="true"
      />
    </>
  );
}
