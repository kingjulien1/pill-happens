"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import { MoveRight } from "lucide-react";
import {
  MedicationPreview,
  type IntakeDetailDecoration,
} from "@/features/notifications/notification-medication-preview";
import {
  intakeReceiptChanges,
  type IntakeReceiptChange,
  type IntakeReceiptField,
} from "../lib/intake-receipt-changes";
import type { IntakeSnapshot } from "../lib/intake-update-preview";
import styles from "./intake-receipt-card.module.css";

type Side = "top" | "bottom";
const sideOf = (field: IntakeReceiptField): Side =>
  field === "amount" ? "bottom" : "top";

function ChangeTip({
  change,
  id,
}: {
  change: IntakeReceiptChange;
  id: string;
}) {
  const tip = useRef<HTMLDivElement>(null);
  const { field, before, after } = change;
  // The card clips its artwork. Keep the bubble in flow outside that clip,
  // but anchor its pointer to the actual field, even when the bubble hits an edge.
  useLayoutEffect(() => {
    const bubble = tip.current;
    const root = bubble?.parentElement;
    const trigger = root?.querySelector<HTMLElement>(
      `[data-intake-change="${field}"]`,
    );
    if (!root || !bubble || !trigger) return;
    const place = () => {
      const area = root.getBoundingClientRect();
      if (!area.width) return;
      const scale = root.clientWidth / area.width;
      const box = trigger.getBoundingClientRect();
      const anchor = (box.left + box.width / 2 - area.left) * scale;
      const width = bubble.getBoundingClientRect().width * scale;
      const start = Math.max(
        0,
        Math.min(anchor - width / 2, root.clientWidth - width),
      );
      bubble.style.left = `${start}px`;
      bubble.style.setProperty("--pointer", `${anchor - start}px`);
    };
    place();
    const observer = new ResizeObserver(place);
    for (const element of [
      root,
      bubble,
      ...root.querySelectorAll(
        "[data-intake-change], [data-intake-heading] > *",
      ),
    ]) {
      observer.observe(element);
    }
    return () => observer.disconnect();
  }, [field, before, after]);

  const [oldClock, oldDay] = before.split(" · ");
  const [newClock, newDay] = after.split(" · ");
  const sharedDay = field === "time" && oldDay && oldDay === newDay;
  return (
    <div
      ref={tip}
      id={id}
      role="tooltip"
      className={styles.tip}
      data-change-callout={field}
      data-side={sideOf(field)}
    >
      <span className={styles.previous}>
        <span>{sharedDay ? oldClock : before}</span>
        <MoveRight aria-hidden="true" strokeWidth={2 * (1 + 1 / 2.4)} />
      </span>
      <span className="sr-only">to</span>
      <strong>{sharedDay ? newClock : after}</strong>
    </div>
  );
}

export function IntakeReceiptCard({
  before,
  after,
  medicationChanged,
  showcase = false,
}: {
  before?: IntakeSnapshot;
  after: IntakeSnapshot;
  medicationChanged?: boolean;
  showcase?: boolean;
}) {
  const id = useId();
  const [selected, setSelected] = useState<
    Partial<Record<Side, IntakeReceiptField>>
  >({});
  const changes = before
    ? intakeReceiptChanges(before, after, medicationChanged)
    : [];
  if (!changes.length) return <MedicationPreview showcase={showcase} record={after} />;
  const active = (side: Side) =>
    changes.find(({ field }) => field === selected[side]) ??
    changes.find(({ field }) => sideOf(field) === side);
  const tipId = (field: IntakeReceiptField) => `${id}-${field}`;
  function decorate(
    field: IntakeReceiptField,
  ): IntakeDetailDecoration | undefined {
    const change = changes.find((item) => item.field === field);
    if (!change) return;
    const side = sideOf(field);
    const open = active(side)?.field === field;
    const select = () =>
      setSelected((previous) => ({ ...previous, [side]: field }));
    return {
      role: "button",
      tabIndex: 0,
      className: styles.changed,
      "data-intake-change": field,
      "aria-label": `${change.label}: ${change.after}`,
      "aria-expanded": open,
      "aria-describedby": open ? tipId(field) : undefined,
      onClick: select,
      onKeyDown: (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          select();
        }
      },
    };
  }
  function tooltip(side: Side) {
    const change = active(side);
    return change && <ChangeTip change={change} id={tipId(change.field)} />;
  }
  return (
    <div className={styles.stage} data-intake-change-stage>
      {tooltip("top")}
      <MedicationPreview showcase={showcase} record={after} decorate={decorate} />
      {tooltip("bottom")}
    </div>
  );
}
