"use client";
import type { ReactNode } from "react";
import { CloudCheck } from "lucide-react";
import { formatDose } from "@/lib/domain";
import { ToastSymbol } from "./sonner";
import { NOTIFICATION_STATUS_REGISTRY } from "./notification-status-badge";
import type { JournalToastKind } from "./journal-toast";
import type { NoticeLock } from "./notification-lock-meta";
import type { NotificationPreviewRecord } from "./lib/notification-change-preview";

type Intake = Extract<NotificationPreviewRecord, { kind: "intake" }>;
export function notificationLock(intake?: Intake, fallback?: NoticeLock) {
  return intake?.lockedUntil
    ? {
        lockedUntil: intake.lockedUntil,
        timeZone: intake.timeZone,
        label:
          intake.lockLabel === "Opioid / Opiate"
            ? "Opiate"
            : intake.lockLabel || intake.name,
      }
    : fallback;
}

/** The live toast and historical receipt share the same face without sharing their lifecycles. */
export function NotificationFaceCopy({
  kind,
  variant,
  reversed = false,
  icon,
  heading,
  message,
  headingId,
  messageId,
  intake,
  updated,
}: {
  kind: JournalToastKind;
  variant?: "intake-saved" | "unchanged";
  reversed?: boolean;
  icon?: ReactNode;
  heading: ReactNode;
  message: ReactNode;
  headingId: string;
  messageId: string;
  intake?: Intake;
  updated?: boolean;
}) {
  const status =
    NOTIFICATION_STATUS_REGISTRY[variant === "unchanged" ? "unchanged" : kind];
  const success = kind === "success" && variant !== "unchanged";
  return (
    <span className="journal-notification-summary-content">
      <span className="journal-notification-art notice-tile" aria-hidden="true">
        {intake || variant === "intake-saved" ? (
          <CloudCheck />
        ) : (
          (icon ?? (
            <ToastSymbol kind={kind} variant={variant} reversed={reversed} />
          ))
        )}
        <span
          className="notice-status"
          data-status={variant === "unchanged" ? "unchanged" : kind}
        >
          <status.Icon />
        </span>
      </span>
      <span className="journal-notification-copy">
        <strong
          className="journal-toast-heading-text"
          id={headingId}
          title={typeof heading === "string" ? heading : undefined}
        >
          {intake && success ? (
            <>
              <b>{formatDose(intake.strengthMg * intake.quantity)} mg</b>
              {updated ? " intake updated for " : " recorded for "}
              <b>{intake.name}</b>.
            </>
          ) : (
            heading
          )}
        </strong>
        <span
          className="journal-notification-description"
          id={messageId}
          title={typeof message === "string" ? message : undefined}
        >
          {message}
        </span>
      </span>
    </span>
  );
}
