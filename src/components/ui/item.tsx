import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** The shadcn Item composition. Groups supply list semantics when their children
 * are records. Content, media and actions can also be used in a section header. */
export function ItemGroup({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      role="list"
      data-slot="item-group"
      className={cn("flex min-w-0 flex-col", className)}
      {...props}
    />
  );
}
export function Item({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      role="listitem"
      data-slot="item"
      className={cn("flex min-w-0 items-center", className)}
      {...props}
    />
  );
}
export function ItemContent({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="item-content"
      className={cn("flex min-w-0 flex-col", className)}
      {...props}
    />
  );
}
export function ItemTitle({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="item-title"
      className={cn("min-w-0 font-semibold", className)}
      {...props}
    />
  );
}
export function ItemDescription({ className, ...props }: ComponentProps<"p">) {
  return (
    <p
      data-slot="item-description"
      className={cn("min-w-0", className)}
      {...props}
    />
  );
}
export function ItemMedia(props: ComponentProps<"span">) {
  return <span data-slot="item-media" {...props} />;
}
export function ItemActions({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="item-actions"
      className={cn("flex items-center", className)}
      {...props}
    />
  );
}
