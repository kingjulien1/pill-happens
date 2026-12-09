import Link from "next/link";
import { useId, type ComponentProps, type ReactNode, type Ref } from "react";
import { BrandArtwork } from "@/lib/design/brand-artwork";
import { cn } from "@/lib/utils";
import { getBrandThemeStyle } from "@/lib/design/action-button-system";

export function BrandMark({
  className,
  ref,
  shimmer = false,
}: {
  className?: string;
  shimmer?: boolean;
  ref?: Ref<HTMLSpanElement>;
}) {
  const id = useId();
  return (
    <span
      ref={ref}
      aria-hidden="true"
      data-brand-mark
      className={cn("brand-mark size-6 shrink-0", className)}
    >
      <BrandArtwork idPrefix={`brand-${id}`} className="brand-knot" shimmer={shimmer} />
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
