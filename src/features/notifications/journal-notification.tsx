"use client";

import {
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from "react";
import {
  ArrowUpRight,
  BookOpenText,
  CalendarDays,
  Check,
  CheckCheck,
  CloudCheck,
  Maximize2,
  LoaderCircle,
  Minimize2,
  Moon,
  PillBottle,
  Target,
  RotateCcw,
  X,
} from "lucide-react";
import Link from "next/link";
import type { Action, ExternalToast } from "sonner";
import {
  NOTIFICATION_COLLAPSE_EVENT,
  ToastSymbol,
  useNotificationStack,
  type NotificationCollapseDetail,
} from "./sonner";
import { NotificationPullIndicator } from "./notification-pull-indicator";
import { useNotificationPull } from "./use-notification-pull";
import { formatDose } from "@/lib/domain";
import { NotificationLockMeta, type NoticeLock } from "./notification-lock-meta";
import { receiptGoalHref, type ReceiptGoalScope } from "@/features/goals/lib/receipt-goal-check-in";
import triggerStyles from "@/components/buttons/check-in-trigger.module.css";
import { NotificationChangePreview } from "./notification-change-preview";
import type { NotificationChangePreview as NotificationChangePreviewData } from "./lib/notification-change-preview";
import type { JournalToastKind } from "./journal-toast";
import {
  NOTIFICATION_EXIT_TIMING,
  NOTIFICATION_UPDATE_EXIT_TIMING,
  NotificationClock,
  settleNotificationUndo,
  type NotificationExitReason,
  type NotificationId,
} from "./lib/journal-notification-lifecycle";
import { NOTIFICATION_STATUS_REGISTRY } from "./notification-status-badge";
import { tactileFeedback } from "@/lib/tactile-feedback";
import { Button } from "@/components/ui/button";
import { notificationVisibilityAfterBatch } from "./lib/notification-admission";

import {
  nextNotificationWake,
  NOTIFICATION_CHECKPOINT_INTERVAL,
} from "./lib/notification-scheduling";

export type JournalNotificationDetails = {
  /** Display-only snapshots of the actual affected records, never live editors. */
  preview?: NotificationChangePreviewData;
  lock?: NoticeLock;
  goalCheckIn?: ReceiptGoalScope & { day: string; label: string };
  paragraphs?: ReactNode[];
  facts?: { label: ReactNode; value: ReactNode }[];
  links?: { label: string; href: string }[];
  footer?: ReactNode;
};

export type JournalNotificationUndo = {
  label?: string;
  pendingLabel?: string;
  successLabel?: string;
  onUndo: () => Promise<void> | void;
  /** Original server expiry; stored only in the current journal namespace. */
  receipt?: { token: string; expiresAt: string };
};

export type JournalNotificationProps = {
  id: NotificationId;
  nativeHostId?: string;
  createdAt: number;
  kind: JournalToastKind;
  heading: ReactNode;
  message: ReactNode;
  duration: number;
  readingClock?: NotificationClock;
  onCheckpoint?: () => void;
  onUndoPending?: (pending: boolean) => void;
  details?: JournalNotificationDetails;
  undo?: JournalNotificationUndo;
  variant?: "intake-saved" | "unchanged";
  icon?: ReactNode;
  dismissible: boolean;
  action?: ExternalToast["action"];
  cancel?: ExternalToast["cancel"];
  actionButtonStyle?: CSSProperties;
  cancelButtonStyle?: CSSProperties;
  registerExit: (
    exit: (reason: NotificationExitReason) => void,
    cancel: () => void,
  ) => () => void;
  onRequestDismiss: (reason: NotificationExitReason) => void;
  onExitComplete: (reason: NotificationExitReason) => void;
  isCurrent: () => boolean;
  onDetachedUndoFailure: (error: unknown) => void;
};

function linkPresentation(href: string, label: string) {
  if (/^\/medications(?:[/?#]|$)/.test(href))
    return { Icon: PillBottle, caption: "Medication" };
  if (/^\/history\//.test(href)) {
    if (/[?&]intake=/.test(href))
      return { Icon: BookOpenText, caption: "Entry" };
    if (/[?&]checkin=/.test(href)) return { Icon: Moon, caption: "Check-In" };
    return { Icon: CalendarDays, caption: "Day" };
  }
  if (/^\/history(?:[?#]|$)/.test(href))
    return { Icon: CalendarDays, caption: "Past Days" };
  if (/^\/goals(?:[/?#]|$)/.test(href))
    return { Icon: Target, caption: "Goals" };
  if (/^\/(?:developer-guide|guide)(?:[/?#]|$)/.test(href))
    return { Icon: BookOpenText, caption: "Guide" };
  if (href === "/" || /^\/journal(?:[/?#]|$)/.test(href))
    return { Icon: BookOpenText, caption: href === "/" ? "Today" : "Journal" };
  return { Icon: ArrowUpRight, caption: label };
}

function isAction(value: ExternalToast["action"]): value is Action {
  return Boolean(
    value &&
    typeof value === "object" &&
    !isValidElement(value) &&
    "onClick" in value,
  );
}

/** Content owns reading and exit choreography; the native Sonner li owns stacking/swipes. */
export function JournalNotification({
  id,
  nativeHostId,
  createdAt,
  kind,
  heading,
  message,
  duration,
  readingClock: suppliedClock,
  onCheckpoint,
  onUndoPending,
  details,
  undo,
  variant,
  icon,
  dismissible,
  action,
  cancel,
  actionButtonStyle,
  cancelButtonStyle,
  registerExit,
  onRequestDismiss,
  onExitComplete,
  isCurrent,
  onDetachedUndoFailure,
}: JournalNotificationProps) {
  const root = useRef<HTMLDivElement>(null);
  const pullIndicator = useRef<HTMLSpanElement>(null);
  const progress = useRef<HTMLSpanElement>(null);
  const [initialReading] = useState(() =>
    (suppliedClock ?? new NotificationClock(duration)).snapshot(),
  );
  const [seconds, setSeconds] = useState(() =>
    Math.ceil(initialReading.timeUntilComplete / 1000),
  );
  const lastTactileSecond = useRef<number | null>(null);
  const clock = useRef<NotificationClock | null>(null);
  const refreshClock = useRef<() => void>(() => {});
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const alive = useRef(false);
  const leaving = useRef(false);
  const expandedRef = useRef(false);
  const heldPointers = useRef(
    new Map<
      number,
      { x: number; y: number; startedAt: number; target: Element | null }
    >(),
  );
  const suppressClick = useRef(false);
  // Individual native clicks may arrive before the last touch has released.
  const heldGesture = useRef(false);
  const pauseReasons = useRef(new Set<string>());
  const [expanded, setExpanded] = useState(false);
  const [phase, setPhase] = useState("idle");
  const [reversed, setReversed] = useState(false);
  const [undoState, setUndoState] = useState<"ready" | "pending" | "done">(
    "ready",
  );
  const [undoError, setUndoError] = useState("");
  const detailsId = useId();
  const headingId = useId();
  const messageId = useId();
  const stack = useNotificationStack();
  const needsStackReveal = stack.count > 1 && !stack.expanded;

  useLayoutEffect(() => {
    // StrictMode can retire a native host before its custom child ever mounts.
    // Fence that late child before paint as well as hiding already-mounted ones.
    if (isCurrent() || !root.current) return;
    root.current.style.visibility = "hidden";
    root.current.inert = true;
  }, [isCurrent]);

  useLayoutEffect(() => {
    const card = root.current;
    const details = document.getElementById(detailsId);
    if (!expanded || !card || !details || stack.expanded) return;
    const measure = () => {
      const top =
        details.getBoundingClientRect().top -
        (window.visualViewport?.offsetTop ?? 0);
      card.style.setProperty("--details-viewport-top", `${top}px`);
    };
    measure();
    const observer = new ResizeObserver(measure);
    const header = card.querySelector(".journal-notification-header");
    if (header) observer.observe(header);
    window.addEventListener("resize", measure);
    window.visualViewport?.addEventListener("resize", measure);
    card.addEventListener("transitionend", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
      window.visualViewport?.removeEventListener("resize", measure);
      card.removeEventListener("transitionend", measure);
    };
  }, [expanded, detailsId, stack.expanded]);

  const pause = useCallback((reason: string, value: boolean) => {
    if (value) pauseReasons.current.add(reason);
    else pauseReasons.current.delete(reason);
    clock.current?.pause(reason, value);
    refreshClock.current();
  }, []);

  const blurHeldFocus = useCallback(() => {
    const focused = document.activeElement;
    if (
      focused instanceof HTMLElement &&
      root.current?.contains(focused) &&
      !focused.matches(":focus-visible")
    )
      focused.blur();
  }, []);

  const cancelNativeSwipe = useCallback((pointerId = -1) => {
    const host = root.current?.closest<HTMLElement>("[data-sonner-toast]");
    if (
      !host ||
      host.dataset.removed === "true" ||
      host.dataset.swipeOut === "true"
    )
      return;
    // Sonner has drag-end cleanup but no pointer-cancel handler. End the drag
    // without sending a pointer-up through the toast's swipe-to-dismiss path.
    host.style.setProperty("--swipe-amount-x", "0px");
    host.style.setProperty("--swipe-amount-y", "0px");
    host.dispatchEvent(new Event("dragend", { bubbles: true }));
    host
      .closest("[data-sonner-toaster]")
      ?.dispatchEvent(
        new PointerEvent("pointerup", { bubbles: true, pointerId }),
      );
  }, []);

  const releasePointer = useCallback(
    (
      event: Pick<PointerEvent, "pointerId" | "clientX" | "clientY" | "type">,
    ) => {
      const start = heldPointers.current.get(event.pointerId);
      if (!start) return;
      const heldOrMoved =
        event.type === "pointercancel" ||
        Math.hypot(event.clientX - start.x, event.clientY - start.y) > 8 ||
        performance.now() - start.startedAt >= 350;
      if (heldOrMoved) {
        heldGesture.current = true;
        suppressClick.current = true;
      }
      heldPointers.current.delete(event.pointerId);
      pause("pointer", heldPointers.current.size > 0);
      if (heldGesture.current && heldPointers.current.size === 0) {
        suppressClick.current = true;
        blurHeldFocus();
      }
      if (event.type === "pointercancel" && heldPointers.current.size === 0)
        cancelNativeSwipe(event.pointerId);
    },
    [pause, blurHeldFocus, cancelNativeSwipe],
  );

  const clearPointers = useCallback(() => {
    const hadPointers = heldPointers.current.size > 0;
    if (hadPointers) {
      heldGesture.current = true;
      suppressClick.current = true;
      blurHeldFocus();
      for (const [pointerId, held] of heldPointers.current) {
        try {
          if (held.target?.hasPointerCapture(pointerId))
            held.target.releasePointerCapture(pointerId);
        } catch {
          // The captured element may have detached during an interrupted gesture.
        }
      }
    }
    heldPointers.current.clear();
    pause("pointer", false);
    if (hadPointers) cancelNativeSwipe();
  }, [pause, blurHeldFocus, cancelNativeSwipe]);

  useEffect(() => {
    alive.current = true;
    leaving.current = false;
    const element = root.current;
    const outer = element?.closest<HTMLElement>("[data-sonner-toast]");
    if (!element) return;
    const readingClock = suppliedClock ?? new NotificationClock(duration);
    clock.current = readingClock;
    for (const reason of pauseReasons.current) readingClock.pause(reason, true);
    const setPause = (reason: string, value: boolean) => {
      if (value) pauseReasons.current.add(reason);
      else pauseReasons.current.delete(reason);
      readingClock.pause(reason, value);
    };
    let timer: ReturnType<typeof setTimeout> | undefined;
    let lastCheckpoint = -Infinity;
    let paintedProgress = -1;
    let disposed = false;
    let inViewport = false;
    let fullyVisible = false;
    let readyToRead = false;
    let entered = false;
    const visibleHeader = element.querySelector(".journal-notification-header");
    const flag = (name: string, value: string | boolean) => {
      const next = String(value);
      if (element.dataset[name] !== next) element.dataset[name] = next;
    };
    const tick = () => {
      clearTimeout(timer);
      if (disposed) return;
      const snapshot = readingClock.snapshot();
      const hidden = element.dataset.motionPaused === "true";
      flag("paused", snapshot.paused);
      flag("countdownComplete", snapshot.complete);
      flag(
        "progressPhase",
        snapshot.complete
          ? "complete"
          : snapshot.timeUntilComplete <= 3_000
            ? "final"
            : snapshot.progress > 0.6
              ? "start"
              : "middle",
      );
      // The progress rail is the only continuously changing paint. Scaling it
      // avoids layout and keeps inherited card variables out of the hot path.
      const bar = progress.current;
      if (!hidden && bar) {
        if (paintedProgress !== snapshot.progress) {
          bar.style.transform = `scaleX(${snapshot.progress})`;
          paintedProgress = snapshot.progress;
        }
      }
      const secondsLeft = Math.ceil(snapshot.timeUntilComplete / 1000);
      setSeconds(secondsLeft);
      if (
        readyToRead &&
        !hidden &&
        !snapshot.paused &&
        secondsLeft >= 1 &&
        secondsLeft <= 3 &&
        lastTactileSecond.current !== secondsLeft
      ) {
        lastTactileSecond.current = secondsLeft;
        tactileFeedback("countdown");
      }
      const now = performance.now();
      if (
        Number.isFinite(duration) &&
        now - lastCheckpoint >= NOTIFICATION_CHECKPOINT_INTERVAL
      ) {
        lastCheckpoint = now;
        onCheckpoint?.();
      }
      if (snapshot.complete && !leaving.current && isCurrent()) {
        leaving.current = true;
        onRequestDismiss("timeout");
      }
      const delay = nextNotificationWake(snapshot, !hidden);
      if (delay !== null && !leaving.current) timer = setTimeout(tick, delay);
    };
    const syncNative = () => {
      if (disposed) return;
      flag(
        "motionPaused",
        !inViewport ||
          document.hidden ||
          (outer?.dataset.front === "false" &&
            outer?.dataset.expanded === "false") ||
          outer?.dataset.mounted === "false" ||
          outer?.dataset.visible === "false",
      );
      setPause("hidden", document.hidden);
      if (document.hidden) clearPointers();
      // Clipped cards spend no reading time; only the latest complete view
      // from the observer batch can resume the monotonic countdown.
      if (!entered && outer?.dataset.mounted === "true")
        entered = Number(getComputedStyle(outer).opacity) >= 0.999;
      readyToRead =
        fullyVisible &&
        entered &&
        !document.hidden &&
        !outer?.hasAttribute("data-notification-recalling");
      flag("fullyVisible", fullyVisible);
      flag("readingVisible", readyToRead);
      setPause(
        "not-visible",
        !readyToRead || outer?.dataset.visible === "false",
      );
      setPause("unmounted", outer?.dataset.mounted !== "true");
      if (outer?.dataset.removed === "true") {
        setPause("removed", true);
        setReversed(true);
      }
      tick();
    };
    const observer = new MutationObserver(syncNative);
    if (outer)
      observer.observe(outer, {
        attributes: true,
        attributeFilter: [
          "data-notification-recalling",
          "data-front",
          "data-expanded",
          "data-mounted",
          "data-visible",
          "data-removed",
        ],
      });
    const intersection = new IntersectionObserver(
      (entries) => {
        if (disposed) return;
        // A rapid insertion can deliver several positions for the same card
        // together. Consume the entire batch; its last position is authoritative.
        const next = notificationVisibilityAfterBatch(
          { fullyVisible, headerVisible: inViewport },
          entries,
          element,
          visibleHeader ?? undefined,
        );
        fullyVisible = next.fullyVisible;
        inViewport = next.headerVisible;
        syncNative();
      },
      { threshold: [0, 1] },
    );
    intersection.observe(element);
    if (visibleHeader) intersection.observe(visibleHeader);
    const enteredFrame = (event: TransitionEvent) => {
      if (event.target === outer && event.propertyName === "opacity")
        syncNative();
    };
    outer?.addEventListener("transitionend", enteredFrame);
    outer?.addEventListener("transitioncancel", enteredFrame);
    document.addEventListener("visibilitychange", syncNative);
    window.addEventListener("pointerup", releasePointer);
    window.addEventListener("pointercancel", releasePointer);
    window.addEventListener("blur", clearPointers);
    refreshClock.current = tick;
    syncNative();
    return () => {
      alive.current = false;
      observer.disconnect();
      intersection.disconnect();
      outer?.removeEventListener("transitionend", enteredFrame);
      outer?.removeEventListener("transitioncancel", enteredFrame);
      document.removeEventListener("visibilitychange", syncNative);
      window.removeEventListener("pointerup", releasePointer);
      window.removeEventListener("pointercancel", releasePointer);
      window.removeEventListener("blur", clearPointers);
      disposed = true;
      clearTimeout(timer);
      if (refreshClock.current === tick) refreshClock.current = () => {};
      for (const timer of timers.current) clearTimeout(timer);
      timers.current = [];
      clock.current = null;
    };
  }, [
    duration,
    suppliedClock,
    onCheckpoint,
    isCurrent,
    onRequestDismiss,
    releasePointer,
    clearPointers,
  ]);

  useEffect(() => {
    let removeAnimationEnd = () => {};
    const clear = () => {
      removeAnimationEnd();
      removeAnimationEnd = () => {};
      for (const timer of timers.current) clearTimeout(timer);
      timers.current = [];
    };
    const later = (callback: () => void, delay: number) => {
      timers.current.push(
        setTimeout(() => {
          if (alive.current && isCurrent()) callback();
        }, delay),
      );
    };
    const detach = registerExit((reason) => {
      clear();
      leaving.current = true;
      pauseReasons.current.add("leaving");
      clock.current?.pause("leaving", true);
      const reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      const hadDetails = expandedRef.current;
      expandedRef.current = false;
      setExpanded(false);
      setPhase(hadDetails ? "collapsing" : "anticipate");
      const beginExit = () => {
        const card = root.current;
        const bounds = card?.getBoundingClientRect();
        if (kind === "update" && reason === "action") {
          if (bounds && card) {
            card.style.setProperty(
              "--notification-update-exit-x",
              `${Math.max(window.innerWidth - bounds.left + 96, bounds.width + 160)}px`,
            );
            card.style.setProperty(
              "--notification-update-exit-y",
              `${-Math.min(200, Math.max(80, bounds.height * 1.4))}px`,
            );
            card.style.setProperty(
              "--notification-update-exit-duration",
              `${NOTIFICATION_UPDATE_EXIT_TIMING.launch}ms`,
            );
          }
          let completed = false;
          const complete = () => {
            if (completed) return;
            completed = true;
            clear();
            if (alive.current && isCurrent()) onExitComplete(reason);
          };
          const onAnimationEnd = (event: AnimationEvent) => {
            if (
              event.target === card &&
              event.animationName === "journal-notification-update-launch"
            )
              complete();
          };
          if (!reduced && card) {
            card.addEventListener("animationend", onAnimationEnd);
            removeAnimationEnd = () =>
              card.removeEventListener("animationend", onAnimationEnd);
          }
          let extendedForPaint = false;
          const fallback = () => {
            const launch = card
              ?.getAnimations()
              .find(
                (animation) =>
                  "animationName" in animation &&
                  animation.animationName ===
                    "journal-notification-update-launch",
              );
            const elapsed = launch?.currentTime;
            // A busy collapse can defer the first painted frame. Allow one
            // bounded extension rather than cutting off an active launch.
            if (
              !reduced &&
              !extendedForPaint &&
              !document.hidden &&
              launch?.playState === "running" &&
              typeof elapsed === "number" &&
              elapsed < NOTIFICATION_UPDATE_EXIT_TIMING.launch
            ) {
              extendedForPaint = true;
              later(
                complete,
                Math.ceil(NOTIFICATION_UPDATE_EXIT_TIMING.launch - elapsed) +
                  NOTIFICATION_UPDATE_EXIT_TIMING.fallbackGrace,
              );
              return;
            }
            complete();
          };
          setPhase("update-launch");
          later(
            fallback,
            reduced
              ? NOTIFICATION_UPDATE_EXIT_TIMING.reducedDepart
              : NOTIFICATION_UPDATE_EXIT_TIMING.launch +
                  NOTIFICATION_UPDATE_EXIT_TIMING.fallbackGrace,
          );
          return;
        }
        if (bounds)
          root.current?.style.setProperty(
            "--notification-exit-y",
            `${-Math.max(bounds.bottom + 64, bounds.height + 96)}px`,
          );
        setPhase("anticipate");
        // The complete artwork leaves with the card. Native swipes still own
        // their separate reverse; starting it here hid the icon too early.
        later(
          () => {
            setPhase("depart");
            later(
              () => onExitComplete(reason),
              reduced
                ? NOTIFICATION_EXIT_TIMING.reducedDepart
                : NOTIFICATION_EXIT_TIMING.depart,
            );
          },
          reduced ? 0 : NOTIFICATION_EXIT_TIMING.anticipate,
        );
      };
      if (hadDetails)
        later(beginExit, reduced ? 0 : NOTIFICATION_EXIT_TIMING.collapse);
      else beginExit();
    }, clear);
    return () => {
      clear();
      detach();
    };
  }, [isCurrent, kind, onExitComplete, registerExit]);

  const closeDetails = useCallback(() => {
    if (phase !== "idle" || leaving.current || !expandedRef.current) return;
    root.current
      ?.querySelector<HTMLButtonElement>(".journal-notification-summary")
      ?.focus({ preventScroll: true });
    expandedRef.current = false;
    pause("expanded", false);
    setExpanded(false);
  }, [phase, pause]);

  useEffect(() => {
    const collapseFromBackdrop = (event: Event) => {
      const target = (event as CustomEvent<NotificationCollapseDetail>).detail
        ?.target;
      if (!target || target === root.current) closeDetails();
    };
    window.addEventListener(NOTIFICATION_COLLAPSE_EVENT, collapseFromBackdrop);
    return () =>
      window.removeEventListener(
        NOTIFICATION_COLLAPSE_EVENT,
        collapseFromBackdrop,
      );
  }, [closeDetails]);

  const toggle = () => {
    if (phase !== "idle" || suppressClick.current) return;
    const next = !expandedRef.current;
    expandedRef.current = next;
    pause("expanded", next);
    setExpanded(next);
  };

  useNotificationPull({
    root,
    indicator: pullIndicator,
    enabled: phase === "idle" && undoState !== "pending",
    expanded,
    canStart: (event) => {
      const card = root.current;
      const host = card?.closest<HTMLElement>("[data-sonner-toast]");
      if (
        !isCurrent() ||
        leaving.current ||
        card?.closest('[inert],[aria-hidden="true"]') ||
        (!stack.expanded && host?.dataset.front === "false")
      )
        return false;
      // A list keeps native touch scrolling over its text. The artwork
      // remains a small pull handle; a single card accepts its whole summary.
      // An expanded header also accepts the closing pull; its body stays native.
      return (
        event.type !== "pointerdown" ||
        event.pointerType !== "touch" ||
        expandedRef.current ||
        stack.count <= 1 ||
        !stack.expanded ||
        Boolean(
          event.target instanceof Element &&
          event.target.closest(".journal-notification-art"),
        )
      );
    },
    onExpand: () => {
      if (
        !isCurrent() ||
        leaving.current ||
        phase !== "idle" ||
        expandedRef.current
      )
        return false;
      if (needsStackReveal) stack.reveal();
      expandedRef.current = true;
      pause("expanded", true);
      setExpanded(true);
      return true;
    },
    onCollapse: () => {
      if (
        !isCurrent() ||
        leaving.current ||
        phase !== "idle" ||
        !expandedRef.current
      )
        return false;
      closeDetails();
      return true;
    },
    consumeClick: () => {
      suppressClick.current = true;
      heldGesture.current = true;
    },
    pause: (value) => pause("pull", value),
    resetNative: cancelNativeSwipe,
  });

  const runUndo = async (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    if (!undo || undoState !== "ready" || leaving.current) return;
    pause("undo", true);
    setUndoError("");
    // Native disabled buttons relinquish focus. Keep keyboard focus in this
    // notification before either Undo control enters its pending state.
    if (
      document.activeElement instanceof HTMLElement &&
      document.activeElement.matches(
        "[data-undo-state]",
      ) &&
      root.current?.contains(document.activeElement)
    )
      root.current
        .querySelector<HTMLButtonElement>(".journal-notification-summary")
        ?.focus({ preventScroll: true });
    setUndoState("pending");
    onUndoPending?.(true);
    try {
      await settleNotificationUndo({
        undo: undo.onUndo,
        isCurrent: () => alive.current && isCurrent() && !leaving.current,
        onSuccess: () => {
          // Undo is available while collapsed; its success beat must outlive
          // even a reading clock that was nearly finished before the click.
          pause("undo-complete", true);
          setUndoState("done");
          timers.current.push(
            setTimeout(() => {
              if (alive.current && isCurrent()) onRequestDismiss("action");
            }, 450),
          );
        },
        onFailure: (error) => {
          tactileFeedback("error");
          setUndoState("ready");
          onUndoPending?.(false);
          setUndoError(
            error instanceof Error
              ? error.message
              : "Couldn’t undo that change. Please try again.",
          );
          expandedRef.current = true;
          pause("expanded", true);
          setExpanded(true);
        },
        onDetachedFailure: onDetachedUndoFailure,
      });
    } finally {
      if (alive.current) pause("undo", false);
    }
  };

  const collapseDetails = (event: MouseEvent<HTMLElement>) => {
    event.stopPropagation();
    closeDetails();
  };

  const dismissFromFooter = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    if (phase !== "idle" || leaving.current) return;
    const wasExpanded = expandedRef.current;
    closeDetails();
    timers.current.push(
      setTimeout(
        () => {
          if (alive.current && isCurrent()) onRequestDismiss("dismiss");
        },
        wasExpanded ? 150 : 0,
      ),
    );
  };

  const followRelatedLink = (event: MouseEvent<HTMLAnchorElement>) => {
    event.stopPropagation();
    if (
      !event.defaultPrevented &&
      event.button === 0 &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.altKey &&
      !event.shiftKey
    )
      collapseDetails(event);
  };

  const renderAction = (
    value: ExternalToast["action"],
    cancelAction = false,
  ) => {
    if (!isAction(value)) return value;
    return (
      <Button
        variant={cancelAction ? "ghost" : "default"}
        size="sm"
        type="button"
        className={`journal-notification-action${cancelAction ? " journal-notification-cancel" : ""} h-auto`}
        style={
          cancelAction
            ? cancelButtonStyle
            : (actionButtonStyle ?? value.actionButtonStyle)
        }
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => {
          event.stopPropagation();
          if (leaving.current || (cancelAction && !dismissible)) return;
          value.onClick(event);
          if (cancelAction || !event.defaultPrevented)
            onRequestDismiss(cancelAction ? "cancel" : "action");
        }}
      >
        {value.label}
        {!cancelAction && <ArrowUpRight size={12} aria-hidden="true" />}
      </Button>
    );
  };

  const status =
    NOTIFICATION_STATUS_REGISTRY[variant === "unchanged" ? "unchanged" : kind];
  const undoLabel =
    undoState === "done"
      ? "Change undone"
      : undoState === "pending"
        ? "Undoing change"
        : (undo?.label ?? "Undo change");
  const after = details?.preview?.after;
  const intake = after?.kind === "intake" ? after : undefined;
  const lock = intake?.lockedUntil ? {
    lockedUntil: intake.lockedUntil, timeZone: intake.timeZone,
    label: intake.lockLabel === "Opioid / Opiate" ? "Opiate" : intake.lockLabel || intake.name,
  } : details?.lock;
  const issued = new Date(createdAt);
  const clockLabel = issued.toLocaleTimeString("en-GB", {
    hour: "2-digit", minute: "2-digit", timeZone: intake?.timeZone ?? lock?.timeZone,
  });
  const goal = details?.goalCheckIn;
  const primaryAction = isAction(action) ? action : undefined;
  const primaryLabel = kind === "update" ? "Apply update" :
    typeof primaryAction?.label === "string" ? primaryAction.label : "Open action";
  const hasDetails = Boolean(goal || details?.preview || details?.links?.length || details?.paragraphs?.length ||
    details?.facts?.length || details?.footer || cancel || action);
  const success = kind === "success" && variant !== "unchanged";
  function primaryControl(footer = false) {
    const className = footer ? "notice-footer-button" : "notice-tile notice-icon";
    let label: string;
    let Icon;
    let onClick: (event: MouseEvent<HTMLButtonElement>) => void;
    let disabled = phase !== "idle";
    if (undo) {
      label = undoLabel;
      Icon = undoState === "pending" ? LoaderCircle : undoState === "done" ? Check : RotateCcw;
      onClick = runUndo;
      disabled ||= undoState !== "ready";
    } else if (primaryAction) {
      label = primaryLabel;
      Icon = kind === "update" ? CheckCheck : ArrowUpRight;
      onClick = (event) => {
        event.stopPropagation();
        primaryAction.onClick(event);
        if (!event.defaultPrevented) onRequestDismiss("action");
      };
    } else if (hasDetails) {
      label = expanded ? "Collapse details" : "Show details";
      Icon = expanded ? Minimize2 : Maximize2;
      onClick = toggle;
    } else if (dismissible) {
      label = "Dismiss notification";
      Icon = X;
      onClick = dismissFromFooter;
    } else return null;
    const controlsDetails = !undo && !primaryAction && hasDetails;
    return (
      <Button
        type="button" variant="ghost" size="icon" className={className}
        title={label} aria-label={footer && controlsDetails ? "Collapse notification details" : label}
        aria-controls={controlsDetails ? detailsId : undefined}
        aria-expanded={controlsDetails ? expanded : undefined}
        disabled={disabled} data-undo-state={undo ? undoState : undefined} onClick={onClick}
      >
        <Icon aria-hidden="true" />
        {footer && (controlsDetails ? "Collapse" : label)}
      </Button>
    );
  }
  return (
    <div
      ref={root}
      className="journal-notification"
      data-notification-surface
      data-notification-id={id}
      data-notification-host-id={nativeHostId}
      data-intake-created={intake && success && !details?.preview?.before || undefined}
      data-kind={kind}
      data-variant={variant}
      data-expanded={expanded}
      data-phase={phase}
      data-icon-state={reversed ? "reverse" : "forward"}
      data-paused="true"
      data-motion-paused="true"
      data-timer-mode={Number.isFinite(duration) ? "countdown" : "indefinite"}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse" && window.matchMedia("(min-width: 768px) and (hover: hover) and (pointer: fine)").matches) pause("hover", true);
      }}
      onPointerLeave={() => pause("hover", false)}
      onPointerDownCapture={(event) => {
        if (undoState === "pending") event.stopPropagation();
        heldGesture.current = heldPointers.current.size > 0;
        suppressClick.current = heldGesture.current;
        heldPointers.current.set(event.pointerId, {
          x: event.clientX,
          y: event.clientY,
          startedAt: performance.now(),
          target: event.target instanceof Element ? event.target : null,
        });
        pause("pointer", true);
      }}
      onPointerUpCapture={releasePointer}
      onPointerCancelCapture={releasePointer}
      onClickCapture={(event) => {
        if (suppressClick.current) {
          event.preventDefault();
          event.stopPropagation();
          suppressClick.current = false;
          return;
        }
        // Consume the reveal click before it reaches a summary, Undo or link.
        // Sonner's native hover fan and this explicit reveal are independent of
        // the details panel, so one activation cannot open both at once.
        if (phase === "idle" && needsStackReveal) {
          event.preventDefault();
          event.stopPropagation();
          stack.reveal();
        }
      }}
      onFocusCapture={() => pause("focus", true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          pause("focus", false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ")
          suppressClick.current = false;
        if (event.key !== "Escape" || event.defaultPrevented) return;
        event.preventDefault();
        event.stopPropagation();
        if (event.repeat) return;
        if (expandedRef.current) {
          closeDetails();
          return;
        }
        if (dismissible && phase === "idle" && undoState !== "pending") {
          onRequestDismiss("dismiss");
          return;
        }
        if (stack.expanded && stack.count > 1) stack.collapse();
      }}
    >
      <div className="notice-meta">
        <span className="sr-only" id={headingId + "-status"}>{status.label}</span>
        <div className="notice-stamps">
          <time className="notice-stamp" dateTime={issued.toISOString()}>{clockLabel}</time>
          {lock && <NotificationLockMeta {...lock} />}
        </div>
        {Number.isFinite(seconds) && (
          <span className="notice-time" role="timer" aria-live="off">
            <span className="notice-meta-label" aria-hidden="true">Seconds left</span>
            <b>{seconds}</b><span className="sr-only"> seconds remaining</span>
          </span>
        )}
      </div>
      {Number.isFinite(seconds) && (
        <div className="notice-rail" aria-hidden="true">
          <span
            ref={progress}
            style={{ transform: `scaleX(${initialReading.progress})` }}
          />
        </div>
      )}
      <NotificationPullIndicator ref={pullIndicator} expanded={expanded} />
      <div className="notice-content">
        <div className="journal-notification-header">
          <button
            type="button"
            className="journal-notification-summary"
            aria-expanded={expanded}
            aria-controls={detailsId}
            aria-labelledby={headingId + "-status " + headingId}
            aria-describedby={messageId}
            onClick={toggle}
          >
            <span className="journal-notification-summary-content">
              <span className="journal-notification-art notice-tile" aria-hidden="true">
                {intake || variant === "intake-saved" ? <CloudCheck /> : icon ?? (
                  <ToastSymbol
                    kind={kind}
                    variant={variant}
                    reversed={reversed}
                  />
                )}
                <span className="notice-status" data-status={variant === "unchanged" ? "unchanged" : kind}>
                  <status.Icon />
                </span>
              </span>
              <span className="journal-notification-copy">
                <strong className="journal-toast-heading-text" id={headingId} title={typeof heading === "string" ? heading : undefined}>
                  {intake && success ? <>
                    <b>{formatDose(intake.strengthMg * intake.quantity)} mg</b>
                    {details?.preview?.before ? " intake updated for " : " recorded for "}
                    <b>{intake.name}</b>.
                  </> : heading}
                </strong>
                <span className="journal-notification-description" id={messageId} title={typeof message === "string" ? message : undefined}>
                  {message}
                </span>
              </span>
            </span>
          </button>
          <div className="notice-tools">{primaryControl()}</div>
        </div>
        {undoError && (
          <p className="notice-error" role="alert">
            {undoError}
          </p>
        )}
        <div
          className="journal-notification-details"
          id={detailsId}
          role={expanded ? "dialog" : "region"}
          aria-modal={expanded || undefined}
          aria-labelledby={headingId}
          aria-hidden={!expanded}
          inert={!expanded}
          tabIndex={-1}
          onPointerDown={(event) => event.stopPropagation()}
        >
          <div className="journal-notification-details-inner">
            {expanded && (
              <div className="notice-details">
                {details?.preview && (
                  <NotificationChangePreview preview={details.preview} groupReview={!!goal && goal.scope !== "medication"} />
                )}
                {details?.paragraphs?.map((paragraph, index) => <p className="notice-foot-copy" key={index}>{paragraph}</p>)}
                {!!details?.facts?.length && <dl className="notice-facts">{details.facts.map(({ label, value }, index) => <div key={index}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>}
                {goal && (
                  <Link
                    className={triggerStyles.trigger + " notice-goal"}
                    href={receiptGoalHref(goal.day, goal)}
                    onClick={followRelatedLink}
                  >
                    <Target aria-hidden="true" />
                    <strong>Open Goal Check-In</strong>
                    <span className={triggerStyles.summary} title={goal.label}>{goal.label}</span>
                    <ArrowUpRight aria-hidden="true" />
                  </Link>
                )}
                <div className="notice-links">
                  {primaryControl(true)}
                  {details?.links?.map((link) => {
                    const { Icon } = linkPresentation(link.href, link.label);
                    return (
                      <a
                        key={link.href}
                        href={link.href}
                        onClick={followRelatedLink}
                      >
                        <Icon aria-hidden="true" />
                        {link.label}
                      </a>
                    );
                  })}
                  {renderAction(cancel, true)}
                  {(undo || !primaryAction) && renderAction(action)}
                  {(undo || primaryAction || !hasDetails) && <Button
                    variant="ghost"
                    size="icon"
                    className="notice-footer-button"
                    aria-label="Collapse notification details"
                    onClick={collapseDetails}
                  >
                    <Minimize2 />
                    Collapse
                  </Button>}
                </div>
                {details?.footer && <p className="notice-foot-copy">{details.footer}</p>}
                <p className="notice-footnote">{Number.isFinite(duration) ? "Countdown paused while you read." : "Notification details"}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
