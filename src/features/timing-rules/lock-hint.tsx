import { LockKeyhole, LockKeyholeOpen } from "lucide-react";
import { useLayoutEffect, useRef } from "react";
import { toLocalInput } from "@/lib/domain";
import {
  MedicationGlyph,
  MedicationTypeIcon,
} from "@/features/medications/medication-icon";
import { MedicationCategoryGlyph } from "@/features/medications/medication-category-glyph";
import { getMedicationOutlineIcon } from "@/features/medications/lib/medication-appearance";
import type { MedicationCategory } from "@/features/medications/lib/medication-categories";
import type { MedicationType } from "@/features/medications/lib/medication-types";
import { intervalText, type LockPreview } from "./timing-rules";
import styles from "./lock-hint.module.css";

type MessageProps = {
  preview: LockPreview;
  timezone: string;
  subjectName: string;
  medicationIcon?: string;
};

function LockMessage({
  preview,
  timezone,
  subjectName,
  medicationIcon,
}: MessageProps) {
  const { rule, prior, next, at, clears } = preview;
  const day = toLocalInput(new Date(at), timezone).slice(0, 10);
  function time(instant: number) {
    const local = toLocalInput(new Date(instant), timezone);
    return (
      <strong className={styles.interval}>
        {local.startsWith(day) ? local.slice(11) : local.replace("T", " ")}
      </strong>
    );
  }
  function duration(ms: number, highlight = false) {
    const minutes = Math.floor(ms / 60000);
    const label = ms > 0 && minutes === 0 ? "under 1m" : intervalText(minutes);
    return (
      <strong className={highlight ? styles.remaining : styles.interval}>
        {label}
      </strong>
    );
  }
  const subject = (
    <strong className={styles.subject}>
      <span className={styles.glyph} aria-hidden="true">
        {rule.scope === "category" ? (
          <MedicationCategoryGlyph
            category={rule.target as MedicationCategory}
            outline
          />
        ) : rule.scope === "type" ? (
          <MedicationTypeIcon type={rule.target as MedicationType} />
        ) : (
          <MedicationGlyph icon={getMedicationOutlineIcon(medicationIcon)} />
        )}
      </span>
      <span>{subjectName}</span>
    </strong>
  );
  return (
    <>
      {subject} has a maximum logging interval of{" "}
      {duration(rule.minutes * 60000)}.{" "}
      {prior && (
        <>
          The last{" "}
          {rule.scope !== "medication" && (
            <>
              <strong className={styles.interval}>
                {prior.entry.medicationName}
              </strong>{" "}
            </>
          )}
          intake was at {time(prior.at)}, {duration(at - prior.at)} before this
          entry.{" "}
        </>
      )}
      {prior && prior.clears > at && (
        <>Time left on the lock: {duration(prior.clears - at, true)}. </>
      )}
      {next && (
        <>
          The next intake at {time(next.at)} would be{" "}
          {duration(clears - next.at, true)} inside this lock.{" "}
        </>
      )}
      Saving this amount would set the lock to {duration(clears - at)}, until{" "}
      {time(clears)}.
    </>
  );
}

/** Both Lucide icons share the body and hinge. Move one continuous shackle
 * during the handoff, then return to the exact resting Lucide icon. */
function LockGlyph({ unlocked }: { unlocked: boolean }) {
  const stage = useRef<HTMLSpanElement>(null);
  const previous = useRef(unlocked);
  useLayoutEffect(() => {
    const node = stage.current;
    const wasOpen = previous.current;
    previous.current = unlocked;
    if (!node || wasOpen === unlocked) return;
    const prop = node.querySelector<SVGSVGElement>("[data-lock-prop]")!;
    const bar = prop.querySelector("path")!;
    // The full Lucide shackle is 3 + 5π + 3 units. The open arc ends at 150°.
    const shut = "22 32",
      open = "16.09 32";
    const resting = "translateY(0px) rotate(0deg) scale(1)";
    const raised = "translateY(-13px) rotate(0deg) scale(2.8)";
    // Continue from the visible pose if the user toggles again mid-stroke.
    const moving = node.hasAttribute("data-moving");
    const start = moving ? getComputedStyle(prop).transform : resting;
    const hinge = moving ? getComputedStyle(bar).transform : "none";
    const length = moving
      ? getComputedStyle(bar).strokeDasharray
      : wasOpen
        ? open
        : shut;
    for (const animation of node.getAnimations({ subtree: true }))
      animation.cancel();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      node.removeAttribute("data-moving");
      return;
    }
    node.setAttribute("data-moving", "");
    const duration = unlocked ? 2450 : 2250;
    const timing: KeyframeAnimationOptions = { duration, fill: "both" };
    const ease = "cubic-bezier(.36,0,.2,1)";
    const lift = prop.animate(
      [
        { transform: start, offset: 0, easing: ease },
        { transform: raised, offset: 0.28, easing: ease },
        {
          transform: unlocked
            ? "translateY(-14px) rotate(-5deg) scale(2.8)"
            : "translateY(-11px) rotate(2deg) scale(2.8)",
          offset: 0.57,
          easing: ease,
        },
        { transform: raised, offset: 0.74, easing: ease },
        { transform: resting, offset: 1 },
      ],
      timing,
    );
    const shackle = bar.animate(
      [
        { transform: hinge, strokeDasharray: length, offset: 0 },
        {
          transform: hinge,
          strokeDasharray: length,
          offset: 0.28,
          easing: ease,
        },
        {
          transform: unlocked
            ? "translateY(1px)"
            : "translateY(-2px) rotate(-7deg)",
          strokeDasharray: unlocked ? shut : open,
          offset: 0.4,
          easing: ease,
        },
        {
          transform: unlocked
            ? "translateY(-2px) rotate(-9deg)"
            : "translateY(-2px)",
          strokeDasharray: unlocked ? open : shut,
          offset: 0.55,
          easing: ease,
        },
        {
          transform: unlocked ? "rotate(-3deg)" : "translateY(.65px)",
          strokeDasharray: unlocked ? open : shut,
          offset: 0.67,
          easing: ease,
        },
        {
          transform: "none",
          strokeDasharray: unlocked ? open : shut,
          offset: 0.76,
        },
        {
          transform: "none",
          strokeDasharray: unlocked ? open : shut,
          offset: 1,
        },
      ],
      timing,
    );
    lift.onfinish = () => {
      node.removeAttribute("data-moving");
      lift.cancel();
      shackle.cancel();
    };
  }, [unlocked]);
  const Icon = unlocked ? LockKeyholeOpen : LockKeyhole;
  return (
    <span ref={stage} className={styles.stage} aria-hidden="true">
      <Icon />
      <LockKeyhole data-lock-prop="" />
    </span>
  );
}

export function LockHint({
  id,
  unlocked,
  disabled,
  onToggle,
  ...message
}: MessageProps & {
  id: string;
  unlocked: boolean;
  disabled: boolean;
  onToggle: () => void;
}) {
  const action = unlocked
    ? "Restore lock for this entry"
    : "Unlock for this entry";
  return (
    <div className={styles.hint} data-intake-lock-hint data-unlocked={unlocked}>
      <div role="tooltip" id={id} className={styles.surfaces}>
        <div className={styles.surface}>
          <LockMessage {...message} />
          <span className={styles.instruction} aria-live="polite">
            {unlocked
              ? "Unlocked for this entry. Tap the lock to switch back."
              : "Tap the lock to unlock this entry only."}
          </span>
        </div>
      </div>
      <button
        type="button"
        className={styles.badge}
        aria-label={action}
        aria-describedby={id}
        disabled={disabled}
        onClick={onToggle}
      >
        <LockGlyph unlocked={unlocked} />
      </button>
    </div>
  );
}
