"use client";

import {
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type HTMLAttributes,
  type RefObject,
} from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "@base-ui/react/menu";
import {
  BookOpenText,
  ArrowRight,
  ArrowUpRight,
  ArrowUpToLine,
  Hourglass,
  NotebookPen,
  PanelsTopLeft,
  PillBottle,
  Sparkles,
  Telescope,
  TimerReset,
  X,
  Sun,
  Moon,
  CloudDownload,
  BugPlay,
  Braces,
} from "lucide-react";
import {
  ResponsiveDialog,
  ResponsiveDialogSurface,
} from "@/components/dialogs/responsive-dialog";
import { AppearanceDialog } from "./appearance-menu";
import { CurrentPageMark, TodayMark } from "./navigation-card-marks";
import marks from "./navigation-card-marks.module.css";
import { NavigationMenuMark } from "./navigation-menu-mark";
import { useJournal } from "@/providers/journal-provider";
import { useJournalWorkspace } from "@/providers/journal-drafts";
import { goalPlanKey } from "@/features/goals/lib/goal-target";
import { dayIntakes, dayKey, formatDay, goalForDay } from "@/lib/domain";
import {
  checkInForDay,
  journalDays,
} from "@/features/check-ins/lib/daily-check-in";
import { journalLibraryEntries } from "@/features/journal/lib/journal-library";
import { cn } from "@/lib/utils";
import styles from "./navigation-panel.module.css";
import menuStyles from "./header-menus.module.css";
import { DialogCornerClose } from "@/components/dialogs/dialog-corner-close";
import closeStyles from "@/components/dialogs/dialog-close.module.css";
import footerStyles from "@/components/dialogs/dialog-footer-navigation.module.css";
import topbarStyles from "./page-topbar.module.css";
import { Button } from "@/components/ui/button";
import {
  DrawerDescription,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";

const library = [
  {
    href: "/journal",
    page: "journal",
    label: "Journal",
    icon: NotebookPen,
    hint: "Writing and reflections",
  },
  {
    href: "/history",
    page: "history",
    label: "Past Days",
    icon: Hourglass,
    hint: "Daily timelines",
  },
  {
    href: "/guide#start",
    page: "guide",
    label: "Getting started",
    icon: BookOpenText,
    hint: "A walkthrough of your first journal day",
  },
] as const;

const tracking = [
  {
    href: "/medications",
    page: "medications",
    label: "Medications",
    icon: PillBottle,
    hint: "Strengths and forms",
  },
  {
    href: "/goals",
    page: "goals",
    label: "Goals",
    icon: Telescope,
    hint: "Your daily limits",
  },
  {
    href: "/timing-rules",
    page: "timing-rules",
    label: "Timing rules",
    icon: TimerReset,
    hint: "Intervals between logs",
  },
  {
    href: "/streaks",
    page: "streaks",
    label: "Streaks",
    icon: Sparkles,
    hint: "Milestones and momentum",
  },
] as const;

const cardGroups = [
  { title: "Library", section: "daily", links: library },
  { title: "Tracking", section: "tracking", links: tracking },
] as const;

function amount(value: number) {
  return <b className={styles.amount}>{value.toLocaleString("en")}</b>;
}

function countCaption(value: number, singular: string, plural = singular) {
  return (
    <>
      {amount(value)} {value === 1 ? singular : plural}
    </>
  );
}

const desktopQuery = "(min-width: 768px)";
const desktopSnapshot = () => window.matchMedia(desktopQuery).matches;
const serverSnapshot = () => false;
const atBackupSection = () => window.location.hash === "#history";
function subscribeToGuideHash(notify: () => void) {
  window.addEventListener("hashchange", notify);
  return () => window.removeEventListener("hashchange", notify);
}

export function HeaderNavigation({ className }: { className?: string }) {
  const pathname = usePathname();
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const restoreAfterResize = useRef(false);
  const subscribeLayout = useCallback((listener: () => void) => {
    const query = window.matchMedia(desktopQuery);
    const change = () => {
      const focused = document.activeElement;
      restoreAfterResize.current = Boolean(
        focused &&
        (focused === triggerRef.current ||
          document.querySelector("[data-navigation-menu]")?.contains(focused) ||
          document
            .querySelector("[data-appearance-menu]")
            ?.closest("[data-dialog-surface]")
            ?.contains(focused)),
      );
      listener();
    };
    query.addEventListener("change", change);
    return () => query.removeEventListener("change", change);
  }, []);
  const desktop = useSyncExternalStore(
    subscribeLayout,
    desktopSnapshot,
    serverSnapshot,
  );
  // The old popup resolves finalFocus before the replacement trigger mounts.
  useLayoutEffect(() => {
    if (!restoreAfterResize.current) return;
    restoreAfterResize.current = false;
    triggerRef.current?.focus({ preventScroll: true });
  }, [desktop]);
  return (
    <NavigationMenu
      key={desktop ? "menu" : "dialog"}
      pathname={pathname}
      mobile={!desktop}
      className={className}
      triggerRef={triggerRef}
    />
  );
}

/** Native links in the modal; menu semantics and typeahead on desktop. */
function NavigationLink({
  mobile,
  label,
  href,
  external = false,
  prefetch,
  onNavigate,
  onFollow,
  children,
  ...props
}: Omit<HTMLAttributes<HTMLAnchorElement>, "onClick"> & {
  mobile: boolean;
  label: string;
  href: string;
  external?: boolean;
  prefetch?: false;
  onNavigate?: () => void;
  onFollow: () => void;
}) {
  const follow = () => {
    onNavigate?.();
    onFollow();
  };
  const host = external ? (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onFollow}
    />
  ) : (
    <Link href={href} prefetch={prefetch} onNavigate={follow} />
  );
  if (!mobile)
    return (
      <Menu.LinkItem render={host} label={label} closeOnClick {...props}>
        {children}
      </Menu.LinkItem>
    );
  return external ? (
    <a
      {...props}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onFollow}
    >
      {children}
    </a>
  ) : (
    <Link {...props} href={href} prefetch={prefetch} onNavigate={follow}>
      {children}
    </Link>
  );
}

function NavigationContents({
  mobile,
  pathname,
  followLink,
  closeNavigation,
  appearanceTrigger,
  showAppearance,
}: {
  mobile: boolean;
  pathname: string;
  followLink: () => void;
  closeNavigation: () => void;
  appearanceTrigger: RefObject<HTMLButtonElement | null>;
  showAppearance: () => void;
}) {
  const scrollArea = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const scroll = scrollArea.current;
    const menu = scroll?.closest<HTMLElement>("[data-navigation-menu]");
    const todayLink = scroll?.querySelector<HTMLElement>('[data-page="today"]');
    const helpLabel = scroll?.querySelector<HTMLElement>(
      "[data-navigation-help-label]",
    );
    if (!scroll || !menu || !todayLink || !helpLabel) return;

    // Layout offsets ignore the drawer's swipe transform and the cards' entry animation.
    function centerInMenu(item: HTMLElement, scrollTop: number) {
      let center = item.offsetHeight / 2 - scrollTop;
      for (
        let node: HTMLElement | null = item;
        node && node !== menu;
        node = node.offsetParent as HTMLElement | null
      ) {
        center += node.offsetTop;
      }
      return center;
    }
    const updateFades = () => {
      const top = centerInMenu(todayLink, scroll.scrollTop);
      const bottom = centerInMenu(helpLabel, scroll.scrollTop);
      menu.style.setProperty("--nav-today-center", `${top}px`);
      menu.style.setProperty("--nav-help-center", `${bottom}px`);
    };
    updateFades();
    const observer = new ResizeObserver(updateFades);
    observer.observe(menu);
    observer.observe(scroll);
    observer.observe(todayLink);
    observer.observe(helpLabel);
    for (const section of scroll.children) observer.observe(section);
    scroll.addEventListener("scroll", updateFades, { passive: true });
    return () => {
      observer.disconnect();
      scroll.removeEventListener("scroll", updateFades);
    };
  }, []);
  const goToTop = () => {
    scrollArea.current?.scrollTo({
      top: 0,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
    if (mobile)
      heading.current
        ?.querySelector<HTMLElement>("[data-navigation-title]")
        ?.focus({ preventScroll: true });
  };
  const { data, now } = useJournal();
  const workspace = useJournalWorkspace();
  const backups = useSyncExternalStore(
    subscribeToGuideHash,
    atBackupSection,
    serverSnapshot,
  );
  const today = data && now ? dayKey(now, data.settings.timezone) : null;
  const summaries = useMemo(() => {
    if (!data || !today) return null;
    const active = data.medications.filter(
      (medication) => !medication.archived,
    );
    const history = journalDays(
      data.intakes,
      data.dailyCheckIns,
      data.settings.timezone,
    ).filter((day) => day < today);
    const pages = journalLibraryEntries(data.dailyCheckIns);
    const words = pages.reduce((sum, entry) => sum + entry.words, 0);
    const archived = data.medications.length - active.length;
    const activeIds = new Set(active.map((medication) => medication.id));
    const eligibleGoals = data.goals.filter(
      (g) => g.category || activeIds.has(g.medicationId),
    );
    const upcoming = eligibleGoals.filter(
      (g) =>
        g.startsOn > today &&
        goalForDay(data, goalPlanKey(g), g.startsOn)?.id === g.id,
    ).length;
    const checkIns = (["morning", "evening"] as const).filter((period) =>
      checkInForDay(data.dailyCheckIns, today, period),
    ).length;
    return {
      intakes: dayIntakes(data, today).length,
      checkIns,
      "timing-rules": {
        count: countCaption(data.timingRules?.length ?? 0, "rule", "rules"),
        detail: "Logging intervals",
      },
      journal: {
        count: countCaption(pages.length, "page", "pages"),
        detail: countCaption(words, "word", "words"),
      },
      history: {
        count: countCaption(history.length, "day", "days"),
        detail:
          history[0] && `Last ${formatDay(history[0], { weekday: undefined })}`,
      },
      medications: {
        count: countCaption(active.length, "in rotation"),
        detail: countCaption(archived, "benched"),
      },
      goals: {
        count: countCaption(
          eligibleGoals.filter(
            (g) => goalForDay(data, goalPlanKey(g), today)?.id === g.id,
          ).length,
          "active goal",
          "active goals",
        ),
        detail: countCaption(upcoming, "upcoming"),
      },
    };
  }, [data, today]);
  const appearanceProps = {
    ref: appearanceTrigger,
    className: cn(closeStyles.control, menuStyles.appearanceTrigger),
    onClick: showAppearance,
    "aria-label": "Choose color mode",
    title: "Choose color mode",
    "aria-haspopup": "dialog" as const,
    "data-appearance-trigger": "",
  };
  const lightSwitch = (
    <>
      <Sun className={menuStyles.lightIcon} strokeWidth={2.5} />
      <Moon className={menuStyles.darkIcon} strokeWidth={2.5} />
    </>
  );
  const backupDownload = (
    <a
      className={styles.download}
      href="/api/export"
      download
      aria-label="Download JSON backup"
    >
      Download JSON
    </a>
  );
  const toolLinks = (
    <>
      <NavigationLink
        mobile={mobile}
        href="/guide#history"
        prefetch={false}
        label="Backups and Export"
        aria-label="Read about backups and export"
        aria-current={pathname === "/guide" && backups ? "location" : undefined}
        title="Backups and Export"
        onFollow={followLink}
        className={styles.footerLink}
        data-navigation-backups
      >
        <span className={styles.toolFace}>
          <CloudDownload aria-hidden="true" strokeWidth={2} />
        </span>
        <span>Backups</span>
      </NavigationLink>
      <NavigationLink
        mobile={mobile}
        href="https://github.com/kingjulien1/pill-happens/issues/new?template=bug_report.yml"
        external
        label="Report a Bug"
        aria-label="Report a Bug (opens in a new tab)"
        title="Report a Bug"
        onFollow={followLink}
        className={styles.footerLink}
        data-navigation-report-bug
      >
        <span className={styles.toolFace}>
          <BugPlay aria-hidden="true" strokeWidth={2} />
        </span>
        <span>Report bug</span>
      </NavigationLink>
      <NavigationLink
        mobile={mobile}
        href="/developer-guide"
        prefetch={false}
        label="Developer Guide"
        aria-label="Developer Guide"
        title="Developer Guide"
        onFollow={followLink}
        aria-current={pathname === "/developer-guide" ? "page" : undefined}
        className={styles.footerLink}
        data-navigation-developer-guide
      >
        <span className={styles.toolFace}>
          <Braces aria-hidden="true" strokeWidth={2} />
        </span>
        <span>Dev guide</span>
      </NavigationLink>
    </>
  );
  const Title = mobile ? DrawerTitle : "p";
  const Description = mobile ? DrawerDescription : "p";
  const Group = mobile ? "section" : Menu.Group;
  return (
    <>
      <div ref={heading} className={styles.masthead} data-navigation-masthead>
        <Title data-navigation-title tabIndex={-1} className={styles.title}>
          <span>Journal index</span>
          <span className={styles.titleAside}>
            <span aria-hidden="true">·</span> Explore
          </span>
        </Title>
        <div
          className={closeStyles.actions}
          role="group"
          aria-label="Navigation controls"
          data-navigation-header-actions
        >
          {mobile ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              {...appearanceProps}
            >
              {lightSwitch}
            </Button>
          ) : (
            <Menu.Item
              render={<Button type="button" variant="ghost" size="icon" />}
              nativeButton
              closeOnClick={false}
              label="Choose color mode"
              {...appearanceProps}
            >
              {lightSwitch}
            </Menu.Item>
          )}
          {!mobile && (
            <Menu.Item
              render={<DialogCornerClose />}
              nativeButton
              closeOnClick
              label="Close navigation"
              aria-label="Close navigation"
              title="Close navigation"
              data-navigation-close
            />
          )}
        </div>
        <Description className={styles.subtitle}>
          Find today’s logs and past journal entries in <strong>Library</strong>
          . Open <strong>Tracking</strong> for medications, timing rules, and
          goals.
        </Description>
      </div>
      <div
        ref={scrollArea}
        className={styles.scrollArea}
        data-navigation-scroll
        data-dialog-scroll
      >
        {cardGroups.map(({ title, section, links }) => (
          <Group
            key={section}
            aria-label={title}
            data-navigation-section={section}
          >
            <div className={styles.sectionLabel} aria-hidden="true">
              {title}
            </div>
            <div className={styles.directory}>
              {section === "daily" && (
                <NavigationLink
                  mobile={mobile}
                  href="/"
                  label="Today"
                  onFollow={followLink}
                  aria-current={pathname === "/" ? "page" : undefined}
                  className={styles.today}
                  data-navigation-link
                  data-page="today"
                  data-active={pathname === "/"}
                >
                  <span className={styles.tabIcon} aria-hidden="true">
                    <TodayMark />
                  </span>
                  <span className={styles.rowCopy}>
                    <span className={styles.todayTitle}>
                      <strong>Today</strong>
                      {today && (
                        <>
                          <span
                            className={styles.dateSeparator}
                            aria-hidden="true"
                          >
                            ·
                          </span>
                          <time dateTime={today}>{formatDay(today)}</time>
                        </>
                      )}
                    </span>
                    <span className={styles.entryDetail}>
                      <span>
                        {summaries
                          ? countCaption(summaries.intakes, "intake", "intakes")
                          : "Intakes"}
                      </span>
                      <span>
                        {summaries ? (
                          <>
                            {amount(summaries.checkIns)} of {amount(2)}{" "}
                            check-ins
                          </>
                        ) : (
                          "Daily check-ins"
                        )}
                      </span>
                    </span>
                  </span>
                  <span className={styles.todayArrow} aria-hidden="true">
                    {pathname === "/" ? (
                      <CurrentPageMark />
                    ) : (
                      <ArrowRight className={marks.forward} />
                    )}
                  </span>
                </NavigationLink>
              )}
              {links.map(({ href, label, page, icon: Icon, hint }) => {
                const active =
                  page === "guide"
                    ? pathname === "/guide" && !backups
                    : pathname === href || pathname.startsWith(`${href}/`);
                const summary =
                  page === "streaks" || page === "guide"
                    ? undefined
                    : summaries?.[page];
                return (
                  <NavigationLink
                    key={href}
                    prefetch={page === "guide" ? false : undefined}
                    mobile={mobile}
                    href={href}
                    label={label}
                    onFollow={followLink}
                    onNavigate={
                      page === "journal"
                        ? () => workspace.rememberDestination(href)
                        : undefined
                    }
                    aria-current={active ? "page" : undefined}
                    data-active={active}
                    data-page={page}
                    data-navigation-link
                    className={styles.entry}
                  >
                    <span className={styles.tabIcon} aria-hidden="true">
                      <Icon className={marks[page]} strokeWidth={1.8}>
                        {page === "history" && (
                          <circle
                            className={marks.sand}
                            cx="12"
                            cy="12"
                            r=".8"
                            fill="currentColor"
                            stroke="none"
                          />
                        )}
                      </Icon>
                    </span>
                    <span className={styles.rowCopy}>
                      <strong>{label}</strong>
                      <span className={styles.entryDetail}>
                        <span>{summary?.count ?? hint}</span>
                        {summary?.detail && <span>{summary.detail}</span>}
                      </span>
                    </span>
                    {active ? (
                      <CurrentPageMark className={styles.direction} />
                    ) : (
                      <ArrowUpRight
                        aria-hidden="true"
                        className={cn(styles.direction, marks.diagonal)}
                      />
                    )}
                  </NavigationLink>
                );
              })}
            </div>
          </Group>
        ))}
        <Group
          aria-label="Help and tools"
          data-navigation-section="resources"
          data-navigation-footer
        >
          <div
            className={styles.sectionLabel}
            aria-hidden="true"
            data-navigation-help-label
          >
            Help and tools
          </div>
          <div className={styles.backupRow}>
            <span>Keep a copy of your journal</span>
            {mobile ? (
              backupDownload
            ) : (
              <Menu.LinkItem
                render={backupDownload}
                label="Download JSON backup"
                closeOnClick={false}
              />
            )}
          </div>
          <div className={styles.footerControls} data-dialog-footer-navigation>
            {mobile ? (
              <>
                <button
                  type="button"
                  className={cn(
                    footerStyles.labeledControl,
                    footerStyles.control,
                    footerStyles.close,
                  )}
                  onClick={closeNavigation}
                  aria-label="Close navigation"
                >
                  <span className={footerStyles.face} aria-hidden="true">
                    <PanelsTopLeft className={footerStyles.window} />
                    <X className={footerStyles.cross} />
                  </span>
                  <span>Close</span>
                </button>
                {toolLinks}
                <button
                  type="button"
                  className={cn(
                    footerStyles.labeledControl,
                    footerStyles.control,
                    footerStyles.top,
                  )}
                  onClick={goToTop}
                  aria-label="Back to top"
                >
                  <span className={footerStyles.face} aria-hidden="true">
                    <ArrowUpToLine className={footerStyles.arrow} />
                  </span>
                  <span>To Top</span>
                </button>
              </>
            ) : (
              <>
                <Menu.Item
                  render={<button type="button" />}
                  nativeButton
                  className={cn(
                    footerStyles.labeledControl,
                    footerStyles.control,
                    footerStyles.close,
                  )}
                  label="Close navigation"
                  aria-label="Close navigation"
                  onClick={closeNavigation}
                >
                  <span className={footerStyles.face} aria-hidden="true">
                    <PanelsTopLeft className={footerStyles.window} />
                    <X className={footerStyles.cross} />
                  </span>
                  <span>Close</span>
                </Menu.Item>
                {toolLinks}
                <Menu.Item
                  render={<button type="button" />}
                  nativeButton
                  className={cn(
                    footerStyles.labeledControl,
                    footerStyles.control,
                    footerStyles.top,
                  )}
                  label="Back to top"
                  aria-label="Back to top"
                  closeOnClick={false}
                  onClick={goToTop}
                >
                  <span className={footerStyles.face} aria-hidden="true">
                    <ArrowUpToLine className={footerStyles.arrow} />
                  </span>
                  <span>To Top</span>
                </Menu.Item>
              </>
            )}
          </div>
          <p className={styles.footerNote}>
            {mobile
              ? "Backups explains the export file. Report bug opens GitHub in a new tab."
              : "Use the arrow keys to browse, or type the first letters of a page. Escape closes the index."}
          </p>
        </Group>
      </div>
    </>
  );
}

function NavigationMenu({
  pathname,
  mobile,
  className,
  triggerRef,
}: {
  pathname: string;
  mobile: boolean;
  className?: string;
  triggerRef: RefObject<HTMLButtonElement | null>;
}) {
  const [open, setOpen] = useState(false);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const switching = useRef(false);
  const restoring = useRef(false);
  const appearanceTrigger = useRef<HTMLButtonElement>(null);
  const showAppearance = () => {
    switching.current = true;
    setOpen(false);
    setAppearanceOpen(true);
  };
  const restoreNavigation = () => {
    if (!switching.current) return;
    switching.current = false;
    restoring.current = true;
    setOpen(true);
  };
  const focusAppearance = (opened: boolean) => {
    if (opened && restoring.current) {
      restoring.current = false;
      appearanceTrigger.current?.focus({ preventScroll: true });
    }
  };
  const followingLink = useRef(false);
  const previousPath = useRef(pathname);
  useLayoutEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    followingLink.current = true;
    switching.current = false;
    restoring.current = false;
    setOpen(false);
    setAppearanceOpen(false);
  }, [pathname]);
  const followLink = () => {
    followingLink.current = true;
    setOpen(false);
  };
  const returnFocus = () =>
    !switching.current &&
    !followingLink.current &&
    triggerRef.current?.isConnected
      ? triggerRef.current
      : false;
  const changeOpen = (next: boolean) => {
    if (next) followingLink.current = false;
    setOpen(next);
  };
  const contents = (
    <NavigationContents
      mobile={mobile}
      pathname={pathname}
      followLink={followLink}
      closeNavigation={() => {
        followingLink.current = false;
        setOpen(false);
      }}
      showAppearance={showAppearance}
      appearanceTrigger={appearanceTrigger}
    />
  );
  const triggerProps = {
    ref: triggerRef,
    "aria-label": "Open navigation",
    className: cn(topbarStyles.iconButton, className),
    "data-navigation-trigger": "",
  };
  const triggerContent = (
    <>
      <span aria-hidden="true" className={topbarStyles.iconOverlays} />
      <NavigationMenuMark open={open} />
    </>
  );
  return (
    <>
      {mobile ? (
        <ResponsiveDialog
          open={open}
          onOpenChange={changeOpen}
          onOpenChangeComplete={focusAppearance}
        >
          <DrawerTrigger
            {...triggerProps}
            render={<Button variant="ghost" size="icon" type="button" />}
          >
            {triggerContent}
          </DrawerTrigger>
          <ResponsiveDialogSurface
            closeLabel="Close navigation"
            finalFocus={returnFocus}
            className={cn(styles.popup, styles.navigation, styles.mobileDialog)}
            data-navigation-menu
            data-navigation-layout="dialog"
          >
            <nav className={styles.navigationBody} aria-label="Main navigation">
              {contents}
            </nav>
          </ResponsiveDialogSurface>
        </ResponsiveDialog>
      ) : (
        <Menu.Root
          open={open}
          onOpenChange={changeOpen}
          onOpenChangeComplete={focusAppearance}
          modal={false}
        >
          <Menu.Trigger
            {...triggerProps}
            render={<Button variant="ghost" size="icon" type="button" />}
          >
            {triggerContent}
          </Menu.Trigger>
          <Menu.Portal>
            <Menu.Positioner
              side="bottom"
              align="end"
              sideOffset={10}
              collisionPadding={12}
              className={styles.positioner}
            >
              <Menu.Popup
                finalFocus={returnFocus}
                aria-label="Main navigation"
                className={cn(styles.popup, styles.navigation)}
                data-navigation-menu
                data-navigation-layout="menu"
              >
                {contents}
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
      )}
      <AppearanceDialog
        open={appearanceOpen}
        onClose={() => setAppearanceOpen(false)}
        onClosed={restoreNavigation}
      />
    </>
  );
}
