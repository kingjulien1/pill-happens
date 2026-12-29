"use client";
import { useEffect, useRef } from "react";
import { formatDose, type AppData } from "@/lib/domain";
import { toast } from "@/features/notifications/journal-toast";
import { getMedicationType } from "@/features/medications/lib/medication-types";
import { stockList } from "./stock";

/** One in-app warning per shortage level. Recovering stock rearms the notice. */
export function StockNotices({
  data,
  scope,
  now,
}: {
  data: AppData | null;
  scope: string;
  now: Date | null;
}) {
  const memory = useRef<Record<string, string>>({});
  const storageAvailable = useRef(true);
  useEffect(() => {
    if (!data || !now) return;
    const key = "ph.stock-notices.v1." + scope;
    let previous = memory.current;
    try {
      if (storageAvailable.current)
        previous = JSON.parse(localStorage.getItem(key) || "{}") ?? {};
    } catch {
      storageAvailable.current = false;
    }
    const next: Record<string, string> = {};
    for (const { med, record, remaining, level } of data.stock?.length
      ? stockList(data, now.getTime())
      : []) {
      if (!record.warnings || level === "ready") continue;
      const signature = record.countedAt + ":" + level;
      next[med.id] = signature;
      if (previous[med.id] === signature) continue;
      const unit = getMedicationType(med.form);
      const label =
        level === "recount"
          ? "Strength or unit changed · recount stock"
          : level === "empty"
            ? "Out of stock"
            : "Low stock";
      toast.warning(
        level === "recount"
          ? "Update your physical count for this preparation."
          : formatDose(Math.max(0, remaining)) +
              " " +
              (remaining === 1 ? unit.unit : unit.units) +
              " remaining",
        {
          journalScope: scope,
          heading: med.name + " · " + label,
          details: {
            links: [
              {
                label: "Manage stock",
                href: "/medications/" + encodeURIComponent(med.id) + "#stock",
              },
            ],
          },
        },
      );
    }
    memory.current = next;
    if (JSON.stringify(previous) !== JSON.stringify(next)) {
      try {
        if (storageAvailable.current)
          localStorage.setItem(key, JSON.stringify(next));
      } catch {
        storageAvailable.current = false;
      }
    }
  }, [scope, data, now]);
  return null;
}
