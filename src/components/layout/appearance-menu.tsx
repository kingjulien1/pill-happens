"use client";

import { useId } from "react";
import { Check, Monitor, MoonStar, Sun } from "lucide-react";
import { useAppearance } from "@/providers/appearance-provider";
import { SaveStatusLine } from "@/components/dialogs/save-status-line";
import { ResponsiveModal } from "@/components/dialogs/responsive-modal";
import styles from "./appearance-menu.module.css";

const options = [
  { value: "light", label: "Light", Icon: Sun },
  { value: "dark", label: "Dark", Icon: MoonStar },
  { value: "system", label: "Device", Icon: Monitor },
] as const;

function ReadingLight({
  mode,
  automatic,
}: {
  mode: "light" | "dark";
  automatic: boolean;
}) {
  const phase = useId();
  return (
    <svg
      viewBox="0 0 84 84"
      className={styles.light}
      data-mode={automatic ? "system" : mode}
      data-resolved={mode}
      aria-hidden="true"
    >
      <defs>
        <mask id={phase}>
          <circle cx="42" cy="42" r="15" fill="white" />
          <circle
            className={styles.shadow}
            cx="51"
            cy="35"
            r="14"
            fill="black"
          />
        </mask>
      </defs>
      <g transform="rotate(-32 42 42)" fill="none" stroke="currentColor">
        <ellipse
          cx="42"
          cy="42"
          rx="37"
          ry="25"
          strokeDasharray="99 7 28 62"
          opacity=".54"
        />
        <path d="M5 42a37 25 0 0 1 11-18" opacity=".9" />
      </g>
      <circle
        cx="42"
        cy="42"
        r="15"
        fill="currentColor"
        mask={`url(#${phase})`}
      />
      <g
        className={styles.rays}
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      >
        {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
          <path
            key={angle}
            d="M42 20v-3"
            transform={`rotate(${angle} 42 42)`}
          />
        ))}
      </g>
      <g fill="currentColor" className={styles.satellites}>
        <path d="m18 59 1.1 3.9L23 64l-3.9 1.1L18 69l-1.1-3.9L13 64l3.9-1.1Z" />
        <path d="m72 44 .7 2.3 2.3.7-2.3.7L72 50l-.7-2.3L69 47l2.3-.7Z" />
      </g>
      <path
        className={styles.star}
        d="m66 13 1.6 5.4L73 20l-5.4 1.6L66 27l-1.6-5.4L59 20l5.4-1.6Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function AppearanceDialog({
  open,
  onClose,
  onClosed,
}: {
  open: boolean;
  onClose: () => void;
  onClosed: () => void;
}) {
  const { preference, resolved, setPreference, persisted } = useAppearance();
  const group = useId();
  const device = preference === "system";
  const palette = resolved === "dark" ? "Deep plum" : "Soft lilac";
  return (
    <ResponsiveModal
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      onOpenChangeComplete={(next) => {
        if (!next) onClosed();
      }}
      surfaceClassName={styles.surface}
      title="Appearance"
      description="Choose your journal’s color mode."
      showFooterNavigation={false}
    >
      <div data-appearance-menu className={styles.body}>
        <div className={styles.panel} data-preview={resolved}>
          <div className={styles.summary}>
            <ReadingLight mode={resolved} automatic={device} />
            <div aria-live="polite" aria-atomic="true">
              <strong>{palette}</strong>
              <p>
                {device ? "Follows your device" : `${resolved === "dark" ? "Dark" : "Light"} mode`}
              </p>
            </div>
          </div>
          <fieldset className={styles.choices}>
            <legend className="sr-only">Color mode</legend>
            {options.map(({ value, label, Icon }) => (
              <label
                key={value}
                className={styles.choice}
                data-active={preference === value}
                data-appearance-option={value}
              >
                <input
                  type="radio"
                  name={group}
                  value={value}
                  checked={preference === value}
                  onChange={() => setPreference(value)}
                />
                <Icon className={styles.optionIcon} aria-hidden="true" />
                <span>{label}</span>
                {preference === value && (
                  <Check className={styles.check} aria-hidden="true" />
                )}
              </label>
            ))}
          </fieldset>
        </div>
        <footer className={styles.footer}>
          <button type="button" className={styles.done} onClick={onClose}>
            <Check size={16} strokeWidth={2.5} aria-hidden="true" />
            Done
          </button>
          <SaveStatusLine
            text={persisted ? "Saved on this device" : "This visit only"}
            tone={persisted ? "normal" : "warning"}
          />
        </footer>
      </div>
    </ResponsiveModal>
  );
}
