import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";

/** The same compact icon-and-caption controls used under expanded notices. */
export function NoticeActionRail({
  className,
  ...props
}: ComponentProps<"div">) {
  return <div {...props} className={cn("notice-links", className)} />;
}
export function NoticeFooterButton({
  className,
  ...props
}: ComponentProps<typeof Button>) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      {...props}
      className={cn("notice-footer-button", className)}
    />
  );
}
