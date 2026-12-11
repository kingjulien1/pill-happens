"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import styles from "./page-refresh.module.css";
import topbarStyles from "./page-topbar.module.css";
import { brandPockets } from "@/lib/design/brand-artwork";
import { useJournalState } from "@/providers/journal-provider";
import { useJournalWorkspace } from "@/providers/journal-drafts";
import {
  getBrandPullRelease,
  getBrandPullThresholds,
  updateBrandPull,
  type BrandPullState,
  type BrandPullThresholds,
} from "@/lib/navigation/brand-refresh";
import {
  beginPageRefresh,
  finishPageRefresh,
  getPageRefreshPhase,
  getServerPageRefreshPhase,
  restorePageRefreshScroll,
  subscribePageRefresh,
} from "@/lib/navigation/page-refresh-handoff";

import { notifyPageEntryReadiness } from "@/lib/navigation/page-entry-readiness";

type PageRefreshContext = {
  refreshPage: () => void;
  unavailable: boolean;
  reloading: boolean;
};
const Context = createContext<PageRefreshContext | null>(null);

export function PageRefreshProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data, error, busy } = useJournalState();
  const { ready } = useJournalWorkspace();
  const phase = useSyncExternalStore(
    subscribePageRefresh,
    getPageRefreshPhase,
    getServerPageRefreshPhase,
  );
  const entryReady = phase === "idle" && Boolean(error || (data && ready));
  useLayoutEffect(() => {
    notifyPageEntryReadiness();
  }, [entryReady]);

  useEffect(() => {
    if (phase !== "restoring" || (!error && !(data && ready))) return;
    // The draft workspace has its own two-frame scroll/focus restoration.
    // Let the page mount and the workspace finish before restoring the viewport.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        restorePageRefreshScroll();
        finishPageRefresh();
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [data, error, phase, ready]);

  const refreshPage = useCallback(() => {
    if (busy || getPageRefreshPhase() !== "idle") return;
    beginPageRefresh();
    window.location.reload();
  }, [busy]);

  const unavailable = busy || phase !== "idle";
  const reloading = phase === "reloading";
  return (
    <Context.Provider value={{ refreshPage, unavailable, reloading }}>
      <div
        data-page-refresh-content
        data-page-entry-ready={entryReady}
        aria-busy={phase !== "idle" || undefined}
      >
        {children}
      </div>
    </Context.Provider>
  );
}

export function usePageRefresh() {
  const context = useContext(Context);
  if (!context) throw new Error("Page refresh provider is missing.");
  return context;
}

type PullGesture = {
  pointer: number;
  x: number;
  y: number;
  state: BrandPullState;
  thresholds: BrandPullThresholds;
};

/** The tile stays still for every gesture. Direction and release thresholds
 * are shared with the navigation reducer, independently of visual feedback. */
export function CompactRefreshBrand() {
  const { refreshPage, unavailable } = usePageRefresh();
  const router = useRouter();
  const path = usePathname();
  const workspace = useJournalWorkspace();
  const hintId = useId();
  const gesture = useRef<PullGesture | null>(null);
  const handle = useRef<HTMLButtonElement>(null);
  const suppressClick = useRef(false);
  const [hint, setHint] = useState("");

  const endPull = useCallback((cancelled: boolean) => {
    const current = gesture.current;
    if (!current) return;
    gesture.current = null;
    suppressClick.current ||= cancelled || current.state.moved;
    if (handle.current?.hasPointerCapture(current.pointer))
      handle.current.releasePointerCapture(current.pointer);
    setHint("");
  }, []);

  useEffect(() => {
    const cancel = () => endPull(true);
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") cancel();
    };
    const hidden = () => {
      if (document.hidden) cancel();
    };
    const multiTouch = (event: TouchEvent) => {
      if (event.touches.length > 1) cancel();
    };
    window.addEventListener("blur", cancel);
    window.addEventListener("scroll", cancel, { passive: true });
    window.addEventListener("keydown", key);
    document.addEventListener("visibilitychange", hidden);
    document.addEventListener("touchstart", multiTouch, { passive: true });
    return () => {
      window.removeEventListener("blur", cancel);
      window.removeEventListener("scroll", cancel);
      window.removeEventListener("keydown", key);
      document.removeEventListener("visibilitychange", hidden);
      document.removeEventListener("touchstart", multiTouch);
      cancel();
    };
  }, [endPull, path, unavailable]);

  function sample(
    event: ReactPointerEvent<HTMLButtonElement>,
    current: PullGesture,
  ) {
    const update = (point: { clientX: number; clientY: number }) => {
      current.state = updateBrandPull(
        current.state,
        point.clientX - current.x,
        point.clientY - current.y,
        current.thresholds,
      );
    };
    for (const point of event.nativeEvent.getCoalescedEvents?.() ?? [])
      if (point.pointerId === current.pointer) update(point);
    update(event);
    suppressClick.current ||= current.state.moved;
  }

  function navigate(to: "/" | "/medications") {
    workspace.rememberDestination(to);
    router.push(to, { scroll: true });
  }

  return (
    <>
      <button
        ref={handle}
        type="button"
        className={`${styles.tile} ${topbarStyles.iconButton}`}
        data-slot="button"
        data-brand-refresh
        aria-label="Go to Today"
        title="Go to Today"
        aria-describedby={hintId}
        disabled={unavailable}
        onClick={(event) => {
          if (!suppressClick.current || event.detail === 0) navigate("/");
        }}
        onPointerDown={(event) => {
          if (!event.isPrimary || gesture.current) {
            endPull(true);
            return;
          }
          if (event.button !== 0 || unavailable) return;
          suppressClick.current = false;
          const viewport = window.visualViewport;
          gesture.current = {
            pointer: event.pointerId,
            x: event.clientX,
            y: event.clientY,
            thresholds: getBrandPullThresholds(
              event.clientX,
              event.clientY,
              viewport
                ? viewport.offsetLeft + viewport.width
                : window.innerWidth,
              viewport
                ? viewport.offsetTop + viewport.height
                : window.innerHeight,
            ),
            state: {
              moved: false,
              action: null,
              lockedAction: null,
              distance: 0,
            },
          };
          try {
            event.currentTarget.setPointerCapture(event.pointerId);
          } catch {
            endPull(true);
          }
        }}
        onPointerMove={(event) => {
          const current = gesture.current;
          if (!current || current.pointer !== event.pointerId) return;
          sample(event, current);
          const action = getBrandPullRelease(
            current.state,
            path,
            current.thresholds,
          );
          setHint(
            action === "refresh"
              ? "Release to refresh."
              : action === "medications"
                ? "Release to open Medications."
                : action === "home"
                  ? "Already on Medications."
                  : "",
          );
        }}
        onPointerUp={(event) => {
          const current = gesture.current;
          if (!current || current.pointer !== event.pointerId) return;
          sample(event, current);
          const action = getBrandPullRelease(
            current.state,
            path,
            current.thresholds,
          );
          endPull(false);
          if (unavailable) return;
          if (action === "refresh") refreshPage();
          if (action === "medications") navigate("/medications");
        }}
        onPointerCancel={() => endPull(true)}
        onLostPointerCapture={() => endPull(true)}
      >
        <span aria-hidden="true" className={topbarStyles.iconOverlays} />
        <svg
          data-brand-mark=""
          viewBox="0 0 128 128"
          aria-hidden="true"
          focusable="false"
        >
          {brandPockets.map(({ tone, path }) => (
            <path
              key={path}
              d={path}
              fill={tone === "sky" ? "#cca7f6" : "#ee79f9"}
            />
          ))}
        </svg>
      </button>
      <span className="sr-only" id={hintId}>
        Press to open Today. Pull down and release to refresh, or pull right and
        release to open Medications.
      </span>
      <span className="sr-only" role="status">
        {hint}
      </span>
    </>
  );
}
