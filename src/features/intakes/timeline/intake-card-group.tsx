"use client";

import { IntakeStackSlot, useStackMeasurement } from "@/features/intakes/timeline/intake-stack-slot";
import { useReducedMotion } from "@/hooks/use-media-query";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { ChevronDown } from "lucide-react";
import { JOURNAL_REFERENCE_REVEAL_EVENT } from "@/features/journal/lib/journal-reference-navigation";
import { useIntakeGroupSurface } from "./use-intake-group-surface";
import {
  IntakeCardMenu,
  useCardHold,
  type IntakeReview,
} from "./intake-card-menu";
import menuStyles from "./intake-card-menu.module.css";
import { doseMg, formatDose } from "@/lib/domain";
import { IntakeCard } from "./intake-card";
import { settleIntakeGroupEntrance } from "./intake-timeline-entrance";
import { useIntakeStackGroupControl } from "./intake-stack-controller";
import { usePersistentIntakeStackView } from "@/providers/journal-drafts";
import { toLocalInput, type Intake, type Medication } from "@/lib/domain";
import type { IntakeGroup } from "../lib/intake-groups";
import { getMedicationClasses } from "@/features/medications/lib/medication-classification";
import entranceStyles from "./intake-group-entrance.module.css";
import spacingStyles from "./intake-group-spacing.module.css";
import surfaceStyles from "./intake-group-surface.module.css";
import { INTAKE_GROUP_ENTRANCE_MS } from "../lib/intake-group-entrance";
import {
  EMPTY_INTAKE_STACK_VIEW,
  INTAKE_GROUP_SPACING_PX,
  foldIntakeStack,
  layoutIntakeStacks,
  normalizeIntakeStackView,
  showIntakeStackChildren,
  type IntakeStackFace,
  type IntakeStackStage,
  type IntakeStackView,
} from "../lib/intake-stack-layout";

type StackDisplay = {
  view: IntakeStackView;
  from: IntakeStackView;
  stage: IntakeStackStage;
  moving: boolean;
  serial: number;
};

function initialDisplay(view = EMPTY_INTAKE_STACK_VIEW): StackDisplay {
  return {
    view,
    from: view,
    stage: "idle",
    moving: false,
    serial: 0,
  };
}

function settleDisplay(current: StackDisplay): StackDisplay {
  const view = current.view;
  return {
    ...current,
    view,
    from: view,
    moving: false,
    stage: "idle",
    serial: current.serial + 1,
  };
}

function StackSlot({
  entry,
  medication,
  face,
  day,
  timeZone,
  collapsed,
  count,
  controls,
  onActivate,
  onAction,
  onNaturalHeight,
}: {
  entry: Intake;
  medication?: Medication;
  face: IntakeStackFace;
  day: string;
  timeZone: string;
  collapsed: boolean;
  count: number;
  controls: string;
  onActivate: () => void;
  onAction?: (review?: IntakeReview) => void;
  onNaturalHeight: (id: string, height: number) => void;
}) {
  const measure = useStackMeasurement(entry.id, ".intake-card-content", onNaturalHeight);

  const exposed = face.head || face.expanded;
  const hold = useCardHold(Boolean(onAction) && exposed && !face.hidden);
  const time = toLocalInput(entry.takenAt, timeZone).slice(11);
  return (
    <IntakeStackSlot face={face} collapsed={!face.expanded} hidePreview={!onAction}>
      <div
        ref={measure}
        className={`intake-stack-measure ${menuStyles.hold}`}
        data-hold={hold.phase}
        {...hold.handlers}
        data-intake-entrance={onAction ? entry.id : undefined}
        data-entrance-parent={face.headId}
        data-entrance-exposed={exposed}
        data-entrance-preview={!exposed && !face.hidden}
      >
        <IntakeCard
          entry={entry}
          medication={medication}
          day={day}
          timeZone={timeZone}
          disabled={face.hidden}
          shineEligible={exposed}
          showBorderLabels={exposed && !face.hidden}
          showcase={!onAction}
          onEdit={onAction || (collapsed && face.head) ? onActivate : undefined}
          actionLabel={
            collapsed && (onAction || face.head)
              ? `Reveal all ${count} intakes in this group; ${entry.medicationName} at ${time}`
              : undefined
          }
          controls={collapsed ? controls : undefined}
          expanded={collapsed ? false : undefined}
        />
      </div>
      {onAction && <IntakeCardMenu
        anchor={measure}
        entryId={entry.id}
        name={entry.medicationName}
        summary={`${time} · ${formatDose(doseMg(entry))} mg`}
        open={hold.phase === "open"}
        close={hold.close}
        choose={onAction}
      />}
    </IntakeStackSlot>
  );
}

/** Include change callouts in the draft slot's measured height. */
function ReceiptHead({ face, content, onHeight }: {
  face: IntakeStackFace;
  content: ReactNode;
  onHeight: (id: string, height: number) => void;
}) {
  const ref = useStackMeasurement(face.id, "[data-receipt-head]", onHeight);
  return (
    <IntakeStackSlot face={face} collapsed={!face.expanded}>
      <div ref={ref}><div data-receipt-head>{content}</div></div>
    </IntakeStackSlot>
  );
}

type GroupProps = {
  group: IntakeGroup;
  medications: Medication[];
  day: string;
  timeZone: string;
  receiptHead?: ReactNode;
  expandedHeadGap?: number;
  uniformWidth?: boolean;
  onEdit?: (entry: Intake, review?: IntakeReview) => void;
};

/** Read-only receipts can also mount in the global toaster, outside the journal workspace. */
export function IntakeCardGroup(props: GroupProps) {
  return props.onEdit ? <JournalGroup {...props} /> : <Group {...props} />;
}

function JournalGroup(props: GroupProps) {
  const remembered = usePersistentIntakeStackView(props.day, props.group.entries);
  return <Group {...props} remembered={remembered} />;
}

function Group({ group, medications, day, timeZone, receiptHead, expandedHeadGap, uniformWidth, onEdit, remembered }: GroupProps & {
  remembered?: ReturnType<typeof usePersistentIntakeStackView>;
}) {
  const [display, setDisplay] = useState(() => initialDisplay(remembered?.view));
  const [announcement, setAnnouncement] = useState("");
  const [naturalHeights, setNaturalHeights] = useState<Record<string, number>>(
    {},
  );
  const reduced = useReducedMotion();
  const cardsId = useId();
  const cards = useRef<HTMLDivElement>(null);
  const view = normalizeIntakeStackView(
    group.entries,
    !remembered || display.moving ? display.view : remembered.view,
  );
  const layout = layoutIntakeStacks({
    entries: group.entries,
    heights: naturalHeights,
    expandedHeadGap,
    uniformWidth,
    view,
    from: display.from,
    stage: display.moving ? display.stage : "idle",
  });
  const range = useMemo(() => {
    if (group.entries.length < 2) return;
    let first = group.entries[0], last = first;
    for (const entry of group.entries) {
      if (Date.parse(entry.takenAt) < Date.parse(first.takenAt)) first = entry;
      if (Date.parse(entry.takenAt) > Date.parse(last.takenAt)) last = entry;
    }
    return [first.takenAt, last.takenAt];
  }, [group.entries]);
  const count = group.entries.length;
  const grouped = count > 1;
  const open = view.expanded.length > 0;
  const collapsed = grouped && !open;
  const { groupRef, labelRef } = useIntakeGroupSurface(grouped);
  const onNaturalHeight = useCallback((id: string, height: number) => {
    if (!Number.isFinite(height) || height <= 0) return;
    setNaturalHeights((previous) =>
      previous[id] === height ? previous : { ...previous, [id]: height },
    );
  }, []);

  useEffect(() => {
    if (!display.moving) return;
    const serial = display.serial;
    const timer = setTimeout(
      () => {
        setDisplay((current) => {
          if (current.serial !== serial) return current;
          return settleDisplay(current);
        });
      },
      reduced ? 0 : layout.duration + 60,
    );
    return () => clearTimeout(timer);
  }, [display.moving, display.serial, layout.duration, reduced]);

  useEffect(() => {
    const settleHidden = () => {
      if (document.hidden)
        setDisplay((current) =>
          current.moving ? settleDisplay(current) : current,
        );
    };
    document.addEventListener("visibilitychange", settleHidden);
    return () => document.removeEventListener("visibilitychange", settleHidden);
  }, []);

  const applyOpen = (showing: boolean, bulk: boolean) => {
    if (cards.current) settleIntakeGroupEntrance(cards.current);
    const from = view;
    const target = showing
      ? showIntakeStackChildren(group.entries, from)
      : foldIntakeStack(group.entries, from);
    setDisplay((current) => ({
      view: target,
      from: reduced ? target : from,
      stage: reduced ? "idle" : showing ? "open" : "close",
      moving: !reduced,
      serial: current.serial + 1,
    }));
    // Store final intent immediately, without saving animation frames or timers.
    remembered?.saveView(target);
    if (!bulk)
      setAnnouncement(
        showing
          ? `All ${count} intakes shown.${onEdit ? " Select an intake to edit." : ""}`
          : `${count} intakes folded together.`,
      );
  };
  const changeOpen = useIntakeStackGroupControl({
    day,
    id: group.id,
    controls: cardsId,
    enabled: grouped && !!onEdit,
    open,
    onChange: applyOpen,
  });

  useEffect(() => {
    const revealReference = (event: Event) => {
      if (!(event instanceof CustomEvent) || !grouped || open) return;
      const id = event.detail?.id;
      if (
        typeof id === "string" &&
        group.entries.some((entry) => entry.id === id)
      )
        changeOpen(true);
    };
    if (!onEdit) return;
    document.addEventListener(JOURNAL_REFERENCE_REVEAL_EVENT, revealReference);
    return () =>
      document.removeEventListener(
        JOURNAL_REFERENCE_REVEAL_EVENT,
        revealReference,
      );
  }, [group.entries, grouped, open, changeOpen, onEdit]);

  const activate = (entry: Intake) => {
    if (collapsed) {
      changeOpen(true);
      return;
    }
    setDisplay((current) =>
      current.moving ? settleDisplay(current) : current,
    );
    onEdit?.(entry);
  };

  const classes = getMedicationClasses({
    isBenzodiazepine: group.entries.some((entry) =>
      medications.some(
        (medication) =>
          medication.id === entry.medicationId &&
          medication.isBenzodiazepine === true,
      ),
    ),
    isOpioid: group.entries.some((entry) =>
      medications.some(
        (medication) =>
          medication.id === entry.medicationId && medication.isOpioid === true,
      ),
    ),
  });
  const classificationContext = classes.length
    ? `, includes medications marked as ${classes.join(" and ")}`
    : "";

  return (
    <div
      ref={groupRef}
      className={`intake-group ${entranceStyles.group} ${spacingStyles.base} ${spacingStyles.group} ${surfaceStyles.group}`}
      style={
        grouped
          ? ({
              "--intake-group-space": `${INTAKE_GROUP_SPACING_PX}px`,
              "--group-frame-duration": `${INTAKE_GROUP_ENTRANCE_MS}ms`,
            } as CSSProperties)
          : undefined
      }
      onClick={(event) => {
        const target = event.target;
        if (
          collapsed &&
          target instanceof Element &&
          !target.closest("button, a, input, select, textarea, [role=button]")
        )
          changeOpen(true);
      }}
      data-intake-group={group.id}
      data-group-size={count}
      data-grouped={grouped}
      data-group-entry-state={grouped && onEdit ? "pending" : undefined}
      data-expanded={open}
      data-stack-moving={display.moving}
      data-stack-head-count={view.heads.length}
      data-stack-folding={display.moving && display.stage === "close"}
      data-stack-stage={display.stage}
      data-contains-benzodiazepine={
        classes.includes("benzodiazepine") || undefined
      }
      data-contains-opioid={classes.includes("opioid") || undefined}
    >
      {grouped && (
        <div
          className={`intake-group-glass ${entranceStyles.surface}`}
          aria-hidden="true"
        />
      )}
      <div
        id={cardsId}
        ref={cards}
        className="intake-group-cards"
        role="list"
        aria-label="Intake entries"
        style={
          {
            height: `${layout.height}px`,
            "--stack-layout-duration": `${layout.duration}ms`,
            "--stack-height-delay": `${layout.heightDelay}ms`,
            "--stack-height-duration": `${layout.heightDuration}ms`,
          } as CSSProperties
        }
      >
        {group.entries.map((entry, index) => {
          const face = layout.frames[index];
          if (index === 0 && receiptHead) {
            return <ReceiptHead key={entry.id} face={face} content={receiptHead} onHeight={onNaturalHeight} />;
          }
          return (
            <StackSlot
              key={entry.id}
              entry={entry}
              medication={medications.find(
                (item) => item.id === entry.medicationId,
              )}
              face={face}
              day={day}
              timeZone={timeZone}
              collapsed={collapsed}
              count={count}
              controls={cardsId}
              onActivate={() => activate(entry)}
              onAction={onEdit ? (review) => onEdit(entry, review) : undefined}
              onNaturalHeight={onNaturalHeight}
            />
          );
        })}
      </div>
      {grouped && (
        <>
          <div
            className={`intake-group-footer ${entranceStyles.control}`}
            data-intake-group-entrance-part="control"
          >
            {range && <div className={spacingStyles.timeRange} aria-label="Time range">
              {range.map((stamp, i) => <time key={i} dateTime={stamp}><span className="sr-only">{i ? "Latest" : "Earliest"} intake </span>{toLocalInput(stamp, timeZone).slice(11)}</time>)}
            </div>}
            <button
              type="button"
              className="intake-group-toggle"
              aria-expanded={open}
              aria-controls={cardsId}
              aria-label={`${open ? "Collapse" : "Reveal"} ${count} intakes${onEdit ? " grouped by consecutive gaps of 13 minutes or less" : " in this day’s preview"}${classificationContext}`}
              onClick={(event) => {
                const showing = !open;
                changeOpen(showing);
                if (onEdit && showing && event.detail === 0) {
                  requestAnimationFrame(() => {
                    cards.current
                      ?.querySelector<HTMLButtonElement>(
                        "[data-intake-card-action]",
                      )
                      ?.focus({ preventScroll: true });
                  });
                }
              }}
            >
              <span ref={labelRef} className="intake-group-label">
                <span
                  className={`intake-group-chevron-frame ${entranceStyles.chevron}`}
                  aria-hidden="true"
                >
                  <ChevronDown
                    strokeWidth={3.25}
                    className="intake-group-chevron"
                  />
                </span>
                <span className="intake-group-copy" aria-hidden="true">
                  {open ? "Collapse" : "Reveal"} <strong>{count}</strong>{" "}
                  intakes
                </span>
                <span
                  className={`intake-group-chevron-frame ${entranceStyles.chevron}`}
                  aria-hidden="true"
                >
                  <ChevronDown
                    strokeWidth={3.25}
                    className="intake-group-chevron"
                  />
                </span>
              </span>
            </button>
          </div>
          <span className="sr-only" role="status">
            {announcement}
          </span>
        </>
      )}
    </div>
  );
}
