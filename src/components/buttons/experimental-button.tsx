"use client";

import { useId } from "react";
import { ArrowRight, Sprout } from "lucide-react";
import { BrandingOutlined } from "@/components/icons/branding-outlined";
import { useVisibleMotion } from "@/hooks/use-visible-motion";
import { IntakeHeart } from "./intake-heart";
import styles from "./experimental-button.module.css";

export function ExperimentalButton({
  todayCount,
  onClick,
}: {
  todayCount: number;
  onClick: () => void;
}) {
  const id = useId();
  const ref = useVisibleMotion<HTMLButtonElement>(true);
  return (
    <button
      ref={ref}
      type="button"
      className={styles.button}
      data-intake-launch
      aria-labelledby={id}
      aria-describedby={id + "-count"}
      aria-haspopup="dialog"
      onClick={onClick}
    >
      <span className={styles.copy}>
        <strong id={id} className={styles.title}>
          <BrandingOutlined size={25} />
          Lil’ Log
        </strong>
        <span className={styles.note} id={id + "-count"}>
          <Sprout className={styles.sprout} aria-hidden="true" />
          <span>we’re at {todayCount} so far, logged with care</span>
          <IntakeHeart />
        </span>
      </span>
      <ArrowRight className={styles.arrow} aria-hidden="true" />
    </button>
  );
}
