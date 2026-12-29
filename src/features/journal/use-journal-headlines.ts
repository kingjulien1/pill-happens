"use client";
import { useEffect, useState, type RefObject } from "react";

/** Generate for visible writing only, at most four saved pages per call and one
 * request at a time. The server owns the revision check and durable cache. */
export function useJournalHeadlines(
  root: RefObject<HTMLElement | null>,
  enabled: boolean,
) {
  const [titles, setTitles] = useState<
    Record<string, { revision: string; title: string }>
  >({});
  useEffect(() => {
    const canvas = root.current;
    if (!canvas || !enabled) return;
    let disposed = false,
      running = false;
    const queue = new Map<string, string>();
    const controller = new AbortController();
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const retry = new Set<string>();
    const attempted = new Set<string>();
    async function drain() {
      if (disposed || running || !queue.size) return;
      running = true;
      const batch = [...queue]
        .slice(0, 4)
        .map(([day, revision]) => ({ day, revision }));
      for (const { day, revision } of batch) {
        queue.delete(day);
        attempted.add(day + revision);
      }
      try {
        const res = await fetch("/api/journal/headlines", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pages: batch }),
          cache: "no-store",
          signal: AbortSignal.any([
            controller.signal,
            AbortSignal.timeout(40_000),
          ]),
        });
        if (!res.ok) return;
        const result = (await res.json()) as {
          titles: Record<string, string>;
          pending: string[];
        };
        if (disposed) return;
        const fresh: typeof titles = {};
        for (const { day, revision } of batch) {
          const title = result.titles?.[day];
          if (typeof title === "string" && title)
            fresh[day] = { title, revision };
          else if (result.pending?.includes(day) && !retry.has(day)) {
            retry.add(day);
            timers.add(
              setTimeout(() => {
                queue.set(day, revision);
                void drain();
              }, 32_000),
            );
          }
        }
        if (Object.keys(fresh).length)
          setTitles((prev) => ({ ...prev, ...fresh }));
      } catch {
        /* The authored heading or date stays usable offline. */
      } finally {
        if (disposed)
          for (const { day, revision } of batch)
            attempted.delete(day + revision);
        running = false;
        if (!disposed) void drain();
      }
    }
    const observer = new IntersectionObserver(
      (items) => {
        for (const item of items) {
          if (!item.isIntersecting) continue;
          const day = (item.target as HTMLElement).dataset.headlineDay!;
          const revision = (item.target as HTMLElement).dataset
            .headlineRevision;
          if (revision && !attempted.has(day + revision))
            queue.set(day, revision);
          observer.unobserve(item.target);
        }
        void drain();
      },
      { rootMargin: "80px" },
    );
    const observe = (node: Element) => {
      if (node.matches("[data-headline-day]")) observer.observe(node);
      else
        node
          .querySelectorAll("[data-headline-day]")
          .forEach((el) => observer.observe(el));
    };
    observe(canvas);
    const changes = new MutationObserver((records) => {
      for (const record of records) {
        if (record.type === "attributes") observe(record.target as Element);
        else
          record.addedNodes.forEach((node) => {
            if (node instanceof Element) observe(node);
          });
      }
    });
    changes.observe(canvas, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["data-headline-revision"],
    });
    return () => {
      disposed = true;
      controller.abort();
      observer.disconnect();
      changes.disconnect();
      timers.forEach(clearTimeout);
    };
  }, [root, enabled]);
  return titles;
}
