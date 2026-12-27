"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
  useState,
  type CSSProperties,
} from "react";
import { Toaster as Sonner, useSonner, type ToasterProps } from "sonner";
import {
  CircleAlert,
  CircleEqual,
  CircleCheck,
  ClipboardCheck,
  Lightbulb,
  LoaderCircle,
  Rocket,
  TriangleAlert,
} from "lucide-react";
import { bindDialogFeedback } from "@/lib/tactile-feedback";
import { cn } from "@/lib/utils";
import { useNotificationModal } from "./use-notification-modal";
import { NOTIFICATION_DEFAULT_DURATION } from "./lib/journal-notification-lifecycle";
import {
  NOTIFICATION_MAX_ACTIVE,
  NOTIFICATION_STACK_GAP,
  NOTIFICATION_STACK_CHANGE_EVENT,
  getNotificationQueueSnapshot,
  getServerNotificationQueueSnapshot,
  subscribeNotificationQueue,
  releaseNotificationHost,
  retiringNotificationHosts,
} from "./lib/notification-admission";

import "./sonner.css";
import "./notification-face.css";

type ToastSymbolKind =
  "success" | "error" | "info" | "warning" | "loading" | "update";

export const NOTIFICATION_COLLAPSE_EVENT =
  "pill-happens:collapse-notification-details";

export type NotificationCollapseDetail = { target: HTMLElement };

const symbols = {
  success: CircleCheck,
  error: CircleAlert,
  info: Lightbulb,
  warning: TriangleAlert,
  loading: LoaderCircle,
  update: Rocket,
  unchanged: CircleEqual,
  "intake-saved": ClipboardCheck,
};

/** The status silhouette and its motion share one ink on a stationary tile. */
export function ToastSymbol({
  kind,
  variant,
  reversed = false,
}: {
  kind: ToastSymbolKind;
  variant?: "intake-saved" | "unchanged";
  reversed?: boolean;
}) {
  const Icon = symbols[variant ?? kind];
  return (
    <span className="journal-notice-symbol" data-toast-symbol={kind}
      data-toast-variant={variant} data-toast-reversed={reversed} aria-hidden="true">
      <Icon size={28} strokeWidth={2.5} />
    </span>
  );
}

const statusIcons = {
  success: <ToastSymbol key="success" kind="success" />,
  error: <ToastSymbol key="error" kind="error" />,
  info: <ToastSymbol key="info" kind="info" />,
  warning: <ToastSymbol key="warning" kind="warning" />,
  loading: <ToastSymbol key="loading" kind="loading" />,
};

/** One continuously visible list; each card owns its details independently. */
const NotificationStackContext = createContext({
  expanded: false,
  count: 0,
  reveal: () => {},
  collapse: () => {},
});

export const useNotificationStack = () => useContext(NotificationStackContext);

function focusNotificationFront(region: HTMLDivElement | null) {
  const active = document.activeElement;
  if (!(active instanceof HTMLElement) || !region?.contains(active)) return;
  const current = active.closest<HTMLElement>("[data-sonner-toast]");
  if (!current) return;
  const front = [
    ...region.querySelectorAll<HTMLElement>(
      '[data-sonner-toast]:not([data-removed="true"], [data-notification-retired="true"], [data-notification-recalling])',
    ),
  ].sort((a, b) => Number(a.style.order) - Number(b.style.order))[0];
  if (front === current) return;
  const target = front?.querySelector<HTMLElement>(
    ".journal-notification-summary, button:not(:disabled), a[href]",
  );
  (target ?? front)?.focus({ preventScroll: true });
}

/** The shadcn Sonner adapter, themed through the app's existing appearance owner. */
export function Toaster({
  className,
  style,
  icons,
  toastOptions,
  visibleToasts: _visibleToasts,
  expand: _expand,
  gap: _gap,
  swipeDirections = ["left", "right", "top"],
  ...props
}: ToasterProps) {
  void _visibleToasts;
  void _expand;
  void _gap;
  const region = useRef<HTMLDivElement>(null);
  const { toasts } = useSonner();
  const count = toasts.filter(
    (entry) =>
      !entry.delete &&
      (props.id ? entry.toasterId === props.id : !entry.toasterId),
  ).length;
  const queue = useSyncExternalStore(
    subscribeNotificationQueue,
    getNotificationQueueSnapshot,
    getServerNotificationQueueSnapshot,
  );
  useEffect(bindDialogFeedback, []);
  // The wash surrounds the visible stack, including expanded receipt heights.
  useLayoutEffect(() => {
    const wrapper = region.current;
    const list = wrapper?.querySelector<HTMLElement>("[data-sonner-toaster]");
    if (!count || !wrapper || !list) return;
    const measure = () => {
      const box = list.getBoundingClientRect();
      list.toggleAttribute("data-can-scroll", list.scrollHeight > list.clientHeight + 1);
      const cards = list.querySelectorAll<HTMLElement>(".journal-notification");
      const edgeHeight = Math.max(cards[0]?.offsetHeight ?? 80, cards[cards.length - 1]?.offsetHeight ?? 80);
      wrapper.style.setProperty("--notice-wash-reach", Math.ceil(Math.min(window.innerHeight * 0.42, Math.max(155, edgeHeight * 1.65))) + "px");
      wrapper.style.setProperty("--notice-list-height", box.height + "px");
      wrapper.style.setProperty("--notice-list-top", box.top + "px");
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    window.visualViewport?.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.visualViewport?.removeEventListener("resize", measure);
    };
  }, [count]);
  const outsidePointers = useRef(new Set<number>());
  const [held, setHeld] = useState(false);
  useLayoutEffect(() => {
    const element = region.current;
    if (!element) return;
    let frame = 0;
    let previous = "";
    const sync = () => {
      frame = 0;
      const viewport = window.visualViewport;
      const values = [
        viewport?.offsetTop ?? 0,
        viewport?.offsetLeft ?? 0,
        viewport?.width ?? innerWidth,
        viewport?.height ?? innerHeight,
      ];
      const key = values.join(":");
      if (key === previous) return;
      previous = key;
      ["top", "left", "width", "height"].forEach((name, i) =>
        element.style.setProperty(
          `--notification-view-${name}`,
          `${values[i]}px`,
        ),
      );
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(sync);
    };
    sync();
    window.addEventListener("resize", schedule, { passive: true });
    window.visualViewport?.addEventListener("resize", schedule, {
      passive: true,
    });
    window.visualViewport?.addEventListener("scroll", schedule, {
      passive: true,
    });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", schedule);
      window.visualViewport?.removeEventListener("resize", schedule);
      window.visualViewport?.removeEventListener("scroll", schedule);
    };
  }, []);
  const modalOpen = useNotificationModal(region, false, held);
  const outsideRelease = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const collapse = useCallback(
    () => window.dispatchEvent(new Event(NOTIFICATION_COLLAPSE_EVENT)),
    [],
  );
  const stack = useMemo(
    () => ({ expanded: true, count, reveal: () => {}, collapse }),
    [count, collapse],
  );
  const collapseOutside = () => {
    clearTimeout(outsideRelease.current);
    outsideRelease.current = setTimeout(() => {
      collapse();
      setHeld(false);
    }, 0);
  };
  useEffect(() => () => clearTimeout(outsideRelease.current), []);

  useEffect(() => {
    if (!count) return;
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      const element = region.current;
      if (!element) return;
      const focused = document.activeElement?.closest<HTMLElement>(
        ".journal-notification",
      );
      const focusedCard = focused && element.contains(focused) ? focused : null;
      if (focusedCard?.dataset.expanded === "false") return;
      const opened =
        focusedCard ??
        [
          ...element.querySelectorAll<HTMLElement>(
            '.journal-notification[data-expanded="true"][data-phase="idle"]',
          ),
        ].find((card) => !card.closest('[inert], [aria-hidden="true"]'));
      if (!opened) return;
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat)
        window.dispatchEvent(
          new CustomEvent<NotificationCollapseDetail>(
            NOTIFICATION_COLLAPSE_EVENT,
            { detail: { target: opened } },
          ),
        );
    };
    window.addEventListener("keydown", escape, true);
    return () => window.removeEventListener("keydown", escape, true);
  }, [count]);

  useEffect(() => {
    const element = region.current;
    if (!element) return;
    let anchor: {
      list: HTMLElement;
      host: HTMLElement;
      top: number;
      scroll: number;
    } | null = null;
    const capturePosition = () => {
      const list = element.querySelector<HTMLElement>("[data-sonner-toaster]");
      if (!list || list.scrollTop < 1) {
        anchor = null;
        return;
      }
      const top = list.getBoundingClientRect().top;
      const host = [...list.children].find(
        (node): node is HTMLElement =>
          node instanceof HTMLElement &&
          node.matches(
            '[data-sonner-toast]:not([data-removed="true"]):not([data-notification-retired="true"])',
          ) &&
          node.getBoundingClientRect().bottom > top,
      );
      anchor = host
        ? {
            list,
            host,
            top: host.getBoundingClientRect().top,
            scroll: list.scrollTop,
          }
        : null;
    };
    const restorePosition = () => {
      const saved = anchor;
      anchor = null;
      if (
        !saved?.host.isConnected ||
        saved.host.dataset.notificationRetired === "true" ||
        Math.abs(saved.list.scrollTop - saved.scroll) > 1
      )
        return;
      saved.list.scrollTop +=
        saved.host.getBoundingClientRect().top - saved.top;
    };
    window.addEventListener(NOTIFICATION_STACK_CHANGE_EVENT, capturePosition);
    const syncHost = (host: HTMLElement) => {
      const hidden =
        host.dataset.visible === "false" ||
        host.dataset.removed === "true" ||
        host.dataset.notificationRetired === "true";
      if (hidden && host.contains(document.activeElement))
        focusNotificationFront(element);
      if (host.inert !== hidden) host.inert = hidden;
    };
    const sync = () =>
      element
        .querySelectorAll<HTMLElement>("[data-sonner-toast]")
        .forEach(syncHost);
    const observer = new MutationObserver((records) => {
      if (
        records.some(
          (record) =>
            (record.type === "childList" &&
              record.target instanceof HTMLElement &&
              record.target.matches("[data-sonner-toaster]")) ||
            record.attributeName === "data-notification-retired",
        )
      )
        restorePosition();
      for (const record of records) {
        for (const removed of record.removedNodes) {
          if (!(removed instanceof HTMLElement)) continue;
          const nodes = [
            removed,
            ...removed.querySelectorAll<HTMLElement>(
              "[data-notification-host-id]",
            ),
          ];
          for (const node of nodes) {
            const id = node.dataset.notificationHostId;
            if (id && !element.contains(node)) releaseNotificationHost(id);
          }
        }
      }
      if (records.some((record) => record.type === "childList")) sync();
      else
        for (const record of records)
          if (
            record.target instanceof HTMLElement &&
            record.target.matches("[data-sonner-toast]")
          )
            syncHost(record.target);
    });
    observer.observe(element, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: [
        "data-visible",
        "data-removed",
        "data-notification-retired",
      ],
    });
    sync();
    return () => {
      observer.disconnect();
      window.removeEventListener(
        NOTIFICATION_STACK_CHANGE_EVENT,
        capturePosition,
      );
      // An entire toaster can leave during logout/navigation without delivering
      // another observed child removal. Do not strand those retired slots.
      queueMicrotask(() => {
        const present = new Set(
          [
            ...document.querySelectorAll<HTMLElement>(
              "[data-notification-host-id]",
            ),
          ].map((node) => node.dataset.notificationHostId),
        );
        for (const id of retiringNotificationHosts())
          if (!present.has(id)) releaseNotificationHost(id);
      });
    };
  }, []);

  useEffect(() => {
    region.current
      ?.querySelectorAll<HTMLElement>("[data-sonner-toaster]")
      .forEach((list) => {
        list.dataset.notificationWaiting = String(queue.waiting);
      });
  }, [queue.waiting, count]);

  return (
    <NotificationStackContext.Provider value={stack}>
      <div
        ref={region}
        style={{ display: "contents" }}
        data-notification-stack-expanded="true"
        data-notification-stack-count={count}
        data-notification-modal={modalOpen}
        onPointerCancelCapture={(event) => {
          const host =
            event.target instanceof Element
              ? event.target.closest<HTMLElement>("[data-sonner-toast]")
              : null;
          if (
            !host ||
            host.dataset.removed === "true" ||
            host.dataset.swipeOut === "true"
          )
            return;
          host.style.setProperty("--swipe-amount-x", "0px");
          host.style.setProperty("--swipe-amount-y", "0px");
          host.dispatchEvent(new Event("dragend", { bubbles: true }));
          host.closest("[data-sonner-toaster]")?.dispatchEvent(
            new PointerEvent("pointerup", {
              bubbles: true,
              pointerId: event.pointerId,
            }),
          );
        }}
      >
        {count > 0 && <div className="journal-notice-wash" aria-hidden="true" />}
        <div
          className="journal-notification-backdrop"
          aria-hidden="true"
          onPointerDown={(event) => {
            event.preventDefault();
            event.stopPropagation();
            clearTimeout(outsideRelease.current);
            outsidePointers.current.add(event.pointerId);
            setHeld(true);
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerUp={(event) => {
            event.preventDefault();
            event.stopPropagation();
            outsidePointers.current.delete(event.pointerId);
            if (!outsidePointers.current.size) collapseOutside();
          }}
          onPointerCancel={(event) => {
            event.stopPropagation();
            outsidePointers.current.delete(event.pointerId);
            if (!outsidePointers.current.size) collapseOutside();
          }}
          onLostPointerCapture={(event) => {
            if (
              outsidePointers.current.delete(event.pointerId) &&
              !outsidePointers.current.size
            )
              collapseOutside();
          }}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
          }}
        />
        <Sonner
          position="top-center"
          duration={NOTIFICATION_DEFAULT_DURATION}
          offset={{
            top: "max(22px, calc(env(safe-area-inset-top, 0px) + 12px))",
          }}
          mobileOffset={{
            top: "max(18px, calc(env(safe-area-inset-top, 0px) + 12px))",
            left: 16,
            right: 16,
          }}
          {...props}
          containerAriaLabel={
            queue.waiting
              ? `Journal notifications, ${count} in the stack, ${queue.waiting} waiting`
              : (props.containerAriaLabel ?? "Journal notifications")
          }
          expand={true}
          gap={NOTIFICATION_STACK_GAP}
          visibleToasts={NOTIFICATION_MAX_ACTIVE}
          swipeDirections={swipeDirections.filter(direction => direction !== "bottom")}
          closeButton={false}
          className={cn(
            "toaster group journal-toaster journal-toaster-scroll",
            className,
          )}
          icons={{ ...statusIcons, ...icons }}
          style={
            {
              "--width":
                "min(460px, calc(var(--notification-view-width, 100vw) - 32px))",
              ...style,
            } as CSSProperties
          }
          toastOptions={{
            ...toastOptions,
            closeButton: false,
            closeButtonAriaLabel:
              toastOptions?.closeButtonAriaLabel ?? "Dismiss notification",
            classNames: {
              ...toastOptions?.classNames,
              toast: cn("journal-toast", toastOptions?.classNames?.toast),
            },
          }}
        />
      </div>
    </NotificationStackContext.Provider>
  );
}
