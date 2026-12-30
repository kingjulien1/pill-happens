"use client";
import type { ReactNode } from "react";
import { currentCategoryLabel } from "@/features/medications/lib/medication-categories";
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
        label: intake.lockLabel && intake.lockLabel !== intake.name ? currentCategoryLabel(intake.lockLabel) : intake.name,
      }
    : fallback && { ...fallback, label: currentCategoryLabel(fallback.label) };
}

type FaceIdentity = {
  kind: JournalToastKind;
  variant?: "intake-saved" | "unchanged";
  reversed?: boolean;
  icon?: ReactNode;
  intake?: Intake;
};

/** A history receipt keeps the same identifying glyph as its live notification. */
export function NotificationArt({
  kind,
  variant,
  reversed = false,
  icon,
  intake,
  badge = true,
}: FaceIdentity & { badge?: boolean }) {
  const statusKey = variant === "unchanged" ? "unchanged" : kind;
  const StatusIcon = NOTIFICATION_STATUS_REGISTRY[statusKey].Icon;
  return (
    <span className="journal-notification-art notice-tile" aria-hidden="true">
      {intake || variant === "intake-saved" ? (
        <CloudCheck />
      ) : (
        (icon ?? (
          <ToastSymbol kind={kind} variant={variant} reversed={reversed} />
        ))
      )}
      {badge && (
        <span className="notice-status" data-status={statusKey}>
          <StatusIcon />
        </span>
      )}
    </span>
  );
}

export function NotificationHeading({
  kind,
  variant,
  intake,
  updated,
  heading,
}: FaceIdentity & { updated?: boolean; heading: ReactNode }) {
  return intake && kind === "success" && variant !== "unchanged" ? (
    <>
      <b>{formatDose(intake.strengthMg * intake.quantity)} mg</b>
      {updated ? " intake updated for " : " recorded for "}
      <b>{intake.name}</b>.
    </>
  ) : (
    <>{heading}</>
  );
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
  return (
    <span className="journal-notification-summary-content">
      <NotificationArt {...{ kind, variant, reversed, icon, intake }} />
      <span className="journal-notification-copy">
        <strong
          className="journal-toast-heading-text"
          id={headingId}
          title={typeof heading === "string" ? heading : undefined}
        >
          <NotificationHeading
            {...{ kind, variant, intake, updated, heading }}
          />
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
