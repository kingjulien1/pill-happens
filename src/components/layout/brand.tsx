import Link from "next/link";
import type { ComponentProps, ReactNode, Ref } from "react";
import { BRAND_LOBES, BRAND_VIEW_BOX } from "@/lib/design/brand-artwork";
import { cn } from "@/lib/utils";
import { getBrandThemeStyle } from "@/lib/design/action-button-system";

export function BrandMark({
  className,
  ref,
}: {
  className?: string;
  ref?: Ref<HTMLSpanElement>;
}) {
  return (
    <span
      ref={ref}
      aria-hidden="true"
      data-brand-mark
      className={cn("brand-mark size-6 shrink-0", className)}
    >
      <svg viewBox={BRAND_VIEW_BOX} className="brand-knot" focusable="false">
        {BRAND_LOBES.map(({ corner, ink, path }) => (
          <path key={corner} fill={ink} d={path} />
        ))}
      </svg>
    </span>
  );
}

export function Brand({
  className,
  style,
  ...props
}: Omit<ComponentProps<typeof Link>, "href" | "children">) {
  return (
    <Link
      href="/"
      aria-label="Pill happens home"
      className={cn(
        "brand-lockup inline-flex h-11 items-center justify-center",
        className,
      )}
      style={{ ...getBrandThemeStyle(), ...style }}
      {...props}
    >
      <span aria-hidden="true" className="brand-corona">
        <span className="brand-corona-track" />
      </span>
      <BrandFace />
    </Link>
  );
}

/** Shared artwork only: the caller provides link or button semantics. */
export function BrandFace({
  className,
  children,
}: {
  className?: string;
  children?: ReactNode;
}) {
  return (
    <span
      style={getBrandThemeStyle()}
      className={cn(
        "brand-bar inline-flex h-9 min-w-34 items-center justify-center gap-2 px-4",
        className,
      )}
    >
      <BrandMark />
      <span className="text-xs font-[550] leading-none tracking-[-.015em]">
        pill happens
      </span>
      {children}
    </span>
  );
}
