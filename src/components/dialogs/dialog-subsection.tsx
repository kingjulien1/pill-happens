import { compactText } from "@/lib/compact-text";
import { cloneElement, isValidElement, type ReactNode } from "react";
import styles from "./dialog-subsection.module.css";

type DialogSubsectionHeaderProps = {
  abbreviate?: boolean;
  caption?: ReactNode;
  context?: ReactNode;
  contextSeparator?: ReactNode;
  detail?: ReactNode;
  action?: ReactNode;
  headingId?: string;
  description?: ReactNode;
};

/** Preserve markup and full accessible labels when shortening subsection copy. */
function compactCopy(content: ReactNode): ReactNode {
  if (typeof content === "string") return compactText(content);
  if (Array.isArray(content)) {
    const parts = content.map(compactCopy);
    return parts.some((part, index) => part !== content[index]) ? parts : content;
  }
  if (isValidElement<{ children?: ReactNode }>(content) && typeof content.type === "string") {
    const children = compactCopy(content.props.children);
    if (children !== content.props.children) return cloneElement(content, { children });
  }
  return content;
}

export function DialogSubsectionHeader({
  abbreviate = true,
  caption,
  context,
  contextSeparator = "/",
  detail,
  action,
  headingId,
  description,
}: DialogSubsectionHeaderProps) {
  const display = abbreviate ? compactCopy : (content: ReactNode) => content;
  return (
    <div className={styles.header} data-has-action={action ? "" : undefined}>
      <div className={styles.caption}>
        <div className={styles.labelRow}>
          {headingId ? (
            <h3 id={headingId} className={styles.title}>
              {display(caption)}
            </h3>
          ) : (
            <strong className={styles.title}>{display(caption)}</strong>
          )}
          {context && (
            <span className={styles.contextGroup}>
              <span aria-hidden="true">{contextSeparator}</span>
              <span className={styles.context}>{display(context)}</span>
            </span>
          )}
        </div>
        {detail != null && <span className={styles.detail}>{display(detail)}</span>}
      </div>
      {action && <div className={styles.action}>{action}</div>}
      {description && <p className={styles.description}>{display(description)}</p>}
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
      {header.abbreviate === false ? footer : compactCopy(footer)}
    </div>
  );
}

// Existing callers share the same implementation while migrating their names.
export const CheckInSection = DialogSubsection;
export const CheckInSectionHeader = DialogSubsectionHeader;
