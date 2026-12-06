import {
  ActionIcon,
  type ActionIconName,
} from "@/components/icons/action-icon";
import { PageEmptyState } from "./page-heading";

export function EmptyState({
  icon,
  title,
  children,
}: {
  icon: ActionIconName;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <PageEmptyState
      icon={<ActionIcon name={icon} weight="duotone" />}
      title={title}
    >
      {children}
    </PageEmptyState>
  );
}
