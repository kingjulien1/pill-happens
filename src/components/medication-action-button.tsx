"use client";

import type { ComponentProps } from "react";
import { LoaderCircle, PillBottle } from "lucide-react";
import { ActionIcon } from "@/components/action-icon";
import { TodayActionButton } from "@/components/today-action-button";
import {
  getIntakeActionThemeStyle,
  INTAKE_ACTION_GEOMETRY,
} from "@/lib/action-button-system";
import { SecondaryIntakeButton } from "@/components/secondary-intake-button";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Matching library and form actions, with a clear direction on either end. */
type MedicationActionProps =
  | ({ intent: "add" } & Omit<ComponentProps<typeof Button>, "children">)
  | ({ intent: "save" } & Omit<
      ComponentProps<typeof SecondaryIntakeButton>,
      "children" | "icon"
    >);

export function MedicationActionButton(action: MedicationActionProps) {
  if (action.intent === "add") {
    const {
      intent,
      pending = false,
      className,
      disabled,
      style,
      ...props
    } = action;
    const geometry = {
      ...getIntakeActionThemeStyle(),
      height: INTAKE_ACTION_GEOMETRY.height,
      minHeight: INTAKE_ACTION_GEOMETRY.height,
    };
    return (
      <TodayActionButton
        {...props}
        surface="solid"
        radius={INTAKE_ACTION_GEOMETRY.radius}
        disabled={disabled || pending}
        pending={pending}
        className={
          typeof className === "function"
            ? (state) =>
                cn("intake-primary-cta w-full max-w-full", className(state))
            : cn("intake-primary-cta w-full max-w-full", className)
        }
        style={
          typeof style === "function"
            ? (state) => ({ ...geometry, ...style(state) })
            : { ...geometry, ...style }
        }
        data-medication-add-action={intent === "add"}
      >
        <span className="intake-primary-row">
          <span className="intake-primary-copy">
            <span className="intake-primary-label">
              <span className="intake-log-symbol" aria-hidden="true">
                {pending ? (
                  <LoaderCircle
                    className="intake-log-symbol-pill motion-safe:animate-spin"
                    strokeWidth={2.5}
                    aria-hidden="true"
                    focusable="false"
                  />
                ) : (
                  <ActionIcon
                    name="pencilSparkles"
                    className="intake-log-symbol-pill"
                  />
                )}
              </span>
              {pending ? "Saving…" : "Add Medication"}
            </span>
            {!pending && (
              <>
                <span className="intake-primary-dot" aria-hidden="true">
                  ·
                </span>
                <span className="intake-primary-aside">Set up</span>
              </>
            )}
          </span>
          <ActionIcon name="next" className="intake-primary-next" />
        </span>
      </TodayActionButton>
    );
  }

  const { intent, ...props } = action;
  return (
    <SecondaryIntakeButton
      {...props}
      icon={<PillBottle />}
      data-medication-action={intent}
    >
      {props.pending ? "Saving…" : "Save Medication"}
    </SecondaryIntakeButton>
  );
}
