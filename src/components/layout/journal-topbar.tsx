"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type SyntheticEvent } from "react";
import { useJournal } from "@/providers/journal-provider";
import { CompactRefreshBrand, usePageRefresh } from "./page-refresh";
import { NotificationRecallTrigger } from "@/features/notifications/notification-recall-trigger";
import { HeaderNavigation } from "./header-navigation";
import { dayKey, formatDay } from "@/lib/domain";
import {
  getPageEntryReadiness,
  subscribePageEntryReadiness,
} from "@/lib/navigation/page-entry-readiness";
import topbarStyles from "./page-topbar.module.css";

const collectionTitles: Record<string, string> = {
  "/medications": "Medications", "/goals": "Goals", "/journal": "Journal",
  "/notifications": "Notifications", "/stock": "Inventory",
  "/events": "Event Journal",
  "/history": "History", "/substances": "Active Substances", "/timing-rules": "Timing Rules",
};

const scrollPixelsPerControlPixel = 2.7;

/** An interacted control stays settled even after its menu closes or focus leaves. */
function settleTopbarControl(event: SyntheticEvent<HTMLElement>) {
  if (!(event.target instanceof Element)) return;
  const control = event.target.closest<HTMLElement>("[data-topbar-entry]");
  if (control && event.currentTarget.contains(control)) {
    control.dataset.topbarSettled = "true";
    control.dataset.glyphEntryInterrupted = "true";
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
    const control = header?.querySelector<HTMLElement>("[data-topbar-entry]");
    if (!header || !page || !control) return;

    // Ignore rubber-band overscroll at either end of the page.
    const scrollPosition = () =>
      Math.max(
        0,
        Math.min(window.scrollY, page.scrollHeight - page.clientHeight),
      );
    // Measure the resting frame, independently of its scroll or entrance transforms.
    const travelDistance = () =>
      parseFloat(getComputedStyle(control).top) + control.offsetHeight;
    let travel = travelDistance();
    let previousY = 0;
    let offset = 0;

    const setOffset = (next: number) => {
      if (next === offset) return;
      offset = next;
      header.style.setProperty("--topbar-scroll-y", `${-offset}px`);
    };
    const onScroll = () => {
      const position = scrollPosition();
      const delta = position - previousY;
      previousY = position;
      // Discard travel beyond either end so reversing anywhere responds immediately.
      const next = offset + delta / scrollPixelsPerControlPixel;
      setOffset(position === 0 ? 0 : Math.max(0, Math.min(travel, next)));
    };
    const onResize = () => {
      const wasHidden = offset === travel;
      travel = travelDistance();
      setOffset(wasHidden ? travel : Math.min(offset, travel));
      onScroll();
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      header.style.removeProperty("--topbar-scroll-y");
    };
  }, [path]);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const settle = () => {
      if (!reduced.matches && !document.hidden) return;
      topbar.current
        ?.querySelectorAll<HTMLElement>("[data-topbar-entry]")
        .forEach((control) => {
          control.dataset.glyphEntryInterrupted = "true";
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
        {collectionTitles[path] && <h1 className={topbarStyles.collectionTitle}>{collectionTitles[path]}</h1>}
        <div className={topbarStyles.leftControls} data-header-left-controls>
          <div className={topbarStyles.control} data-topbar-entry="0" data-topbar-settled data-glyph-entry-interrupted>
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
                    month: "long",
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
