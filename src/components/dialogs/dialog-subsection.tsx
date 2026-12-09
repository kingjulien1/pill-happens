import type { ReactNode } from "react";
import styles from "./dialog-subsection.module.css";

type DialogSubsectionHeaderProps = {
  caption?: ReactNode;
  context?: ReactNode;
  contextSeparator?: ReactNode;
  detail?: ReactNode;
  action?: ReactNode;
  headingId?: string;
  description?: ReactNode;
};

export function DialogSubsectionHeader({
  caption,
  context,
  contextSeparator = "/",
  detail,
  action,
  headingId,
  description,
}: DialogSubsectionHeaderProps) {
  return (
    <div className={styles.header} data-has-action={action ? "" : undefined}>
      <div className={styles.caption}>
        <div className={styles.labelRow}>
          {headingId ? (
            <h3 id={headingId} className={styles.title}>
              {caption}
            </h3>
          ) : (
            <strong className={styles.title}>{caption}</strong>
          )}
          {context && (
            <span className={styles.contextGroup}>
              <span aria-hidden="true">{contextSeparator}</span>
              <span className={styles.context}>{context}</span>
            </span>
          )}
        </div>
        {detail != null && <span className={styles.detail}>{detail}</span>}
      </div>
      {action && <div className={styles.action}>{action}</div>}
      {description && <p className={styles.description}>{description}</p>}
    </div>
  );
}

export function DialogSubsection({
  children,
  recap = false,
  customHeader,
  beforeHeader,
  footer,
  ...header
}: DialogSubsectionHeaderProps & {
  children: ReactNode;
  recap?: boolean;
  customHeader?: ReactNode;
  beforeHeader?: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className={styles.section} data-recap={recap || undefined}>
      {beforeHeader}
      {customHeader !== undefined ? (
        <div className={styles.customHeader}>{customHeader}</div>
      ) : (
        <DialogSubsectionHeader {...header} />
      )}
      <div className={styles.frame}>
        {children}
        <span className={styles.glow} aria-hidden="true" />
      </div>
      {footer}
    </div>
  );
}

// Existing callers share the same implementation while migrating their names.
export const CheckInSection = DialogSubsection;
export const CheckInSectionHeader = DialogSubsectionHeader;
