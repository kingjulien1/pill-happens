import type { ReactNode, Ref } from "react";
import { cn } from "@/lib/utils";
import { DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { JournalDialogSubheading } from "./journal-dialog-subheading";
import styles from "./responsive-modal.module.css";

/** Accessible title, optional context/detail line and description. Forms that
 * own their first separator keep it there; standalone headers can opt in. */
export function ResponsiveDialogHeader({
  title,
  icon,
  context,
  detail,
  description,
  actions,
  variant,
  separator = false,
  className,
  titleRef,
}: {
  title: ReactNode;
  icon?: ReactNode;
  context?: ReactNode;
  detail?: ReactNode;
  description: ReactNode;
  actions?: ReactNode;
  variant?: "medication" | "check-in" | "intake";
  separator?: boolean;
  className?: string;
  titleRef?: Ref<HTMLHeadingElement>;
}) {
  const checkIn = variant === "check-in" || variant === "intake";
  return (
    <header
      data-slot="dialog-header"
      data-header-variant={variant}
      className={cn(styles.header, className)}
    >
      <div
        className={cn(
          styles.headingRow,
          checkIn && styles.checkInHeader,
          icon && styles.withIcon,
        )}
        data-modal-header
      >
        {icon && (
          <div className={styles.headingIcon} data-header-artwork aria-hidden="true">
            {icon}
          </div>
        )}
        <div className={styles.headingCopy}>
          <DialogTitle ref={titleRef} tabIndex={-1} className={styles.title}>
            {title}
          </DialogTitle>
        </div>
        {actions && <div className={styles.headerActions}>{actions}</div>}
        {context != null && (
          <p className={cn(styles.context, styles.fullContext)}>
            {detail != null ? (
              <JournalDialogSubheading title={context} detail={detail} />
            ) : (
              context
            )}
          </p>
        )}
        {description != null && (
          <DialogDescription className={styles.description}>
            {description}
          </DialogDescription>
        )}
      </div>
      {separator && <hr className={styles.headerDivider} />}
    </header>
  );
}
