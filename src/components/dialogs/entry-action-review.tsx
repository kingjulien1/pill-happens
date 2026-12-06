import type { ComponentProps } from "react";
import { CornerUpLeft, ReceiptText, Scissors, Undo2 } from "lucide-react";
import { doseMg, formatDose, type Intake } from "@/lib/domain";
import styles from "./entry-action-review.module.css";

function ReviewArtwork() {
  return (
    <svg
      className={styles.art}
      viewBox="0 0 132 94"
      fill="none"
      aria-hidden="true"
      focusable="false"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <ellipse cx="68" cy="83" rx="46" ry="3" fill="var(--review-shadow)" />
      <g transform="rotate(7 70 48)">
        <g className={styles.paperFeed}>
          <path
            d="M48 13h42v43H48z"
            fill="#ffeadb"
            stroke="#71364d"
            strokeWidth="1.7"
          />
          <path
            d="M55 22h17m-17 5h28m-28 6h23m-23 6h28"
            stroke="#ba8189"
            strokeWidth="1.6"
          />
          <path d="M78 20h5" stroke="#a34765" strokeWidth="2" />
        </g>
        <g
          className={styles.strips}
          fill="#ffd0cb"
          stroke="#875261"
          strokeWidth="1.2"
        >
          <path d="M49 58h6l-2 21-4-2zm10 0h6l1 24-6-1zm10 0h6l-1 18-4 2zm10 0h6l3 22-6-2z" />
        </g>
        <path
          d="m34 43 9-7h53l7 7v16l-7 6H37l-3-3Z"
          fill="#a34268"
          stroke="#643149"
          strokeWidth="1.7"
        />
        <path
          d="M34 43h69l-7 7H37z"
          fill="#ffb0bf"
          stroke="#643149"
          strokeWidth="1.6"
        />
        <path d="M46 41h42" stroke="#512b44" strokeWidth="3.5" />
        <path d="M43 56h33" stroke="#ffc5d0" strokeWidth="2" />
        <circle cx="88" cy="56" r="2.4" fill="#ffd7a4" />
      </g>
      <path
        className={styles.crumbs}
        d="m25 41-5-3m8-3-2-5m80 37 5 2"
        stroke="#ec97ad"
        strokeWidth="2.4"
      />
    </svg>
  );
}

export function ReviewTitle() {
  return (
    <span className={styles.title}>
      <span>
        Delete this <em>intake?</em>
      </span>
      <ReviewArtwork />
    </span>
  );
}

export function ReviewDetails({
  intake,
  timezone,
}: {
  intake: Intake;
  timezone: string;
}) {
  return (
    <>
      <section className={styles.paper} aria-label="Intake to delete">
        <div className={styles.paperMain}>
          <p className={styles.paperLabel}>
            <ReceiptText size={15} aria-hidden="true" /> Saved intake
          </p>
          <h3>{intake.medicationName}</h3>
          <time dateTime={intake.takenAt}>
            {new Intl.DateTimeFormat("en-GB", {
              timeZone: timezone,
              weekday: "short",
              day: "numeric",
              month: "short",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            }).format(new Date(intake.takenAt))}
          </time>
        </div>
        <div className={styles.stub}>
          <span>Dose</span>
          <b>
            {formatDose(doseMg(intake))} <small>mg</small>
          </b>
        </div>
      </section>
      <div className={styles.recovery}>
        <Undo2 size={18} aria-hidden="true" />
        <div>
          <strong>Want it back?</strong>
          <p>
            Choose <b>Undo</b> in the notification to restore this dose, its
            time and any saved note.
          </p>
        </div>
      </div>
    </>
  );
}

export function ReviewButton({
  action,
  children,
  ...props
}: ComponentProps<"button"> & { action: "delete" | "keep" }) {
  const Icon = action === "keep" ? CornerUpLeft : Scissors;
  return (
    <button
      type="button"
      className={action === "keep" ? styles.keep : styles.confirm}
      {...props}
    >
      <Icon size={17} strokeWidth={2.1} aria-hidden="true" />
      {children}
    </button>
  );
}
