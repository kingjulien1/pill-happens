"use client";

import { createMediaQueryHook } from "@/hooks/use-media-query";

import { useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useIntakeDock } from "@/features/intakes/use-intake-dock";

const useMobileDock = createMediaQueryHook("(max-width: 767px)");

/** One measured mobile dock and fade stack for prominent page actions. */
export function PageActionDock({
  children,
  label,
}: {
  children: ReactNode;
  label: string;
}) {
  const dock = useRef<HTMLDivElement>(null);
  const mobile = useMobileDock();
  useIntakeDock(dock, mobile);

  if (mobile)
    return createPortal(
      <div
        ref={dock}
        className="intake-dock"
        role="region"
        aria-label={label}
        data-page-action-dock
      >
        <div className="intake-dock-inner">{children}</div>
      </div>,
      document.body,
    );

  return (
    <div className="intake-action-desktop page-action-desktop">{children}</div>
  );
}
