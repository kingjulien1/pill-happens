"use client";

import { useId, type ComponentProps, type CSSProperties } from "react";
import { Button } from "@base-ui/react/button";
import { ArrowRight, Heart, LoaderCircle } from "lucide-react";
import { mixAppColors, type AppThemeHex } from "@/lib/app-theme";
import { intakeLaunchFace, intakeLaunchInk } from "@/lib/design/today-control-paint";
import { cn } from "@/lib/utils";
import styles from "./secondary-intake-button.module.css";

type SecondaryIntakeButtonProps = ComponentProps<typeof Button> & {
  face?: AppThemeHex;
  detail?: string;
  pending?: boolean;
};

const defaultFace = intakeLaunchFace([]);

function rimHighlights(id: string) {
  // Keep the two accents in place across hydration and changes to the draft.
  let seed = 2166136261;
  for (const character of id) {
    seed = Math.imul(seed ^ character.charCodeAt(0), 16777619) >>> 0;
  }
  return {
    "--rim-top-x": `${12 + (seed % 47)}px`,
    "--rim-top-y": `${(seed >>> 8) % 8}px`,
    "--rim-bottom-x": `${12 + ((seed >>> 12) % 47)}px`,
    "--rim-bottom-y": `${(seed >>> 24) % 8}px`,
  };
}

export function SecondaryIntakeButton({
  children,
  detail,
  face = defaultFace,
  pending = false,
  disabled,
  className,
  style,
  type = "button",
  "aria-describedby": describedBy,
  "aria-busy": busy,
  ...props
}: SecondaryIntakeButtonProps) {
  const id = useId();
  const surface = mixAppColors(face, "#312843", 0.84);
  const { secondary: ink } = intakeLaunchInk(surface);
  const paint = {
    ...rimHighlights(id),
    "--secondary-face": surface,
    "--secondary-ink": ink,
  } as CSSProperties;
  const showDetail = !!detail && !pending;

  return (
    <Button
      {...props}
      type={type}
      disabled={disabled || pending}
      aria-busy={pending || busy}
      aria-labelledby={
        props["aria-labelledby"] ?? (props["aria-label"] ? undefined : id)
      }
      aria-describedby={
        [showDetail && id + "-detail", describedBy].filter(Boolean).join(" ") ||
        undefined
      }
      data-dialog-primary-button
      className={
        typeof className === "function"
          ? (state) => cn(styles.button, className(state))
          : cn(styles.button, className)
      }
      style={
        typeof style === "function"
          ? (state) => ({ ...paint, ...style(state) })
          : { ...paint, ...style }
      }
    >
      <span className={styles.copy}>
        <span className={styles.glyph} aria-hidden="true">
          {pending ? (
            <LoaderCircle className={styles.spinner} />
          ) : (
            <Heart className={styles.heart} />
          )}
        </span>
        <span className={styles.label} id={id}>
          {children}
        </span>
        {showDetail && (
          <span className={styles.detail} id={id + "-detail"}>
            {detail}
          </span>
        )}
      </span>
      <ArrowRight className={styles.arrow} aria-hidden="true" />
    </Button>
  );
}
