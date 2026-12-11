import type { ReactNode } from "react";
import {
  ActionIcon,
  type ActionIconName,
} from "@/components/icons/action-icon";
import { guideHeadingId } from "../lib/guide-outline";
import styles from "../developer-guide.module.css";

export function Section({
  id,
  number,
  title,
  context,
  icon,
  children,
}: {
  id: string;
  number: string;
  title: string;
  context: string;
  icon: ActionIconName;
  children: ReactNode;
}) {
  return (
    <section id={id} className={styles.section} aria-labelledby={`${id}-title`}>
      <div className={styles.sectionHeading}>
        <h2
          id={`${id}-title`}
          data-guide-outline-level="1"
          data-guide-outline-label={title}
          data-guide-outline-target={id}
        >
          <ActionIcon name={icon} className="size-[18px]" />
          {title}
        </h2>
        <span>
          <b>{number}</b> / {context}
        </span>
      </div>
      {children}
    </section>
  );
}

export function ExternalLink({
  href,
  children,
  className = styles.textLink,
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className={className}
      data-card-entry={className === styles.resourceLink || undefined}
    >
      {children}
      <ActionIcon name="external" className="size-3.5" />
    </a>
  );
}

export function Detail({
  title,
  context,
  children,
  open = false,
}: {
  title: string;
  context?: string;
  children: ReactNode;
  open?: boolean;
}) {
  return (
    <details
      id={guideHeadingId("developer-detail", title)}
      className={styles.detail}
      open={open}
      data-guide-outline-anchor
      data-card-entry
    >
      <summary
        data-guide-outline-level="2"
        data-guide-outline-label={title}
        data-guide-outline-target={guideHeadingId("developer-detail", title)}
      >
        <span>{title}</span>
        {context && <small>{context}</small>}
        <ActionIcon name="expand" className={styles.detailCaret} />
      </summary>
      <div className={styles.detailBody}>{children}</div>
    </details>
  );
}
