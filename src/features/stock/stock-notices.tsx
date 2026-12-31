"use client";
import { usePathname } from "next/navigation";
import { recordRecent } from "@/features/notifications/lib/recent-notifications";
import { useEffect, useRef } from "react";
import { formatDose, type AppData } from "@/lib/domain";
import { toast } from "@/features/notifications/journal-toast";
import { getMedicationType } from "@/features/medications/lib/medication-types";
import {
  isStockWarning,
  stockList,
  stockWarningBand,
  stockWarningTitle,
} from "./stock";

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
  const pathname = usePathname();
  const memory = useRef(new Map<string, Record<string, string>>());
  const storageAvailable = useRef(true);
  useEffect(() => {
    if (!data || !now) return;
    const key = "ph.stock-notices.v1." + scope;
    let previous = memory.current.get(key) ?? {};
    try {
      if (storageAvailable.current)
        previous = JSON.parse(localStorage.getItem(key) || "{}") ?? {};
    } catch {
      storageAvailable.current = false;
    }
    const next: Record<string, string> = {};
    for (const row of data.stock?.length
      ? stockList(data, now.getTime())
      : []) {
      if (!isStockWarning(row)) continue;
      const { med, record, remaining, level } = row;
      const signature = record.countedAt + ":" + stockWarningBand(row);
      next[med.id] = signature;
      if (previous[med.id] === signature) continue;
      const unit = getMedicationType(med.form);
      const label =
        level === "recount"
          ? "Strength or unit changed · recount stock"
          : stockWarningTitle(row);
      const message =
        level === "recount"
          ? "Update your physical count for this preparation."
          : formatDose(Math.max(0, remaining)) +
            " " +
            (remaining === 1 ? unit.unit : unit.units) +
            " remaining";
      const heading = med.name + " · " + label;
      const details = {
        links: [
          {
            label: "Manage stock",
            href: "/medications/" + encodeURIComponent(med.id) + "#stock",
          },
        ],
      };
      // The affected crate already displays its own stock alert. Keep its journal history
      // receipt without stacking a second, transient presentation over the same crate.
      if (pathname === "/stock") {
        const createdAt = Date.now();
        recordRecent(
          {
            key: JSON.stringify(["stock", med.id, signature, createdAt]),
            createdAt,
            kind: "warning",
            heading,
            message,
            details,
          },
          scope,
        );
      } else {
        toast.warning(message, { journalScope: scope, heading, details });
      }
    }
    memory.current.set(key, next);
    if (JSON.stringify(previous) !== JSON.stringify(next)) {
      try {
        if (storageAvailable.current)
          localStorage.setItem(key, JSON.stringify(next));
      } catch {
        storageAvailable.current = false;
      }
    }
  }, [scope, data, now, pathname]);
  return null;
}
