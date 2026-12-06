"use client";

import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { ResponsiveModal } from "./responsive-modal";
import styles from "./themed-dialog.module.css";

/**
 * A responsive form dialog with the Morning/Evening Check-In background.
 * The glass, header, scrolling pane, close button and swipe handling all come
 * from the existing dialog. The paint stays on that surface while forms scroll.
 *
 * **Palette.** Pass a CSS Module class in `paletteClassName`. It can define
 * three ordinary CSS colors. With no palette the dialog uses the original
 * check-in colors. Omit an individual role to keep that role's default.
 *
 * - `--themed-dialog-highlight` lights the left corner at both ends (51%).
 * - `--themed-dialog-base` starts the diagonal field (57% color, 43% mauve).
 * - `--themed-dialog-shade` finishes the diagonal (63% color, 37% mauve).
 *
 * Tailwind v4 exposes its palette as CSS values such as
 * `var(--color-violet-500)`. Use those tokens, a CSS color literal, or a
 * `color-mix()` expression. A utility such as `bg-violet-500` paints the
 * element directly and cannot supply a gradient stop. Define a palette once
 * in a stylesheet and pass its class name even when form values change.
 *
 * **Geometry.** Set `--themed-dialog-edge-depth` (default 13rem) or
 * `--themed-dialog-highlight-width` (85%) in the same class. Both ends use
 * the same settings. `desktopWidth`, `maxHeight`, `swipeRegion`, header
 * options and the remaining ResponsiveModal props pass through unchanged.
 * `surfaceClassName` remains available for layout or other surface styles.
 *
 * @example
 * ```css
 * .ocean {
 *   --themed-dialog-highlight: var(--color-sky-500);
 *   --themed-dialog-base: var(--color-blue-950);
 *   --themed-dialog-shade: var(--color-indigo-900);
 * }
 * ```
 * ```tsx
 * <ThemedDialog paletteClassName={styles.ocean} open={open}
 *   onOpenChange={setOpen} title="Night recap" description="Review your readings.">
 *   {readings}
 * </ThemedDialog>
 * ```
 */
export function ThemedDialog({
  paletteClassName,
  surfaceClassName,
  ...props
}: ComponentProps<typeof ResponsiveModal> & { paletteClassName?: string }) {
  return (
    <ResponsiveModal
      {...props}
      surfaceClassName={cn(styles.themed, paletteClassName, surfaceClassName)}
    />
  );
}
