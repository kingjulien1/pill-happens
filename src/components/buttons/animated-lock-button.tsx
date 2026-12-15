"use client";

import { LockKeyhole, LockKeyholeOpen } from "lucide-react";
import { useLayoutEffect, useRef, type ComponentProps } from "react";
import styles from "./animated-lock-button.module.css";

/** Both Lucide icons share the body and hinge. Move one continuous shackle
 * during the handoff, then return to the exact resting Lucide icon. */
export function AnimatedLockButton({
  unlocked,
  onClick,
  ...props
}: ComponentProps<"button"> & { unlocked: boolean }) {
  const stage = useRef<HTMLSpanElement>(null);
  const clicked = useRef(false);
  const previous = useRef(unlocked);
  useLayoutEffect(() => {
    const node = stage.current;
    const wasOpen = previous.current;
    previous.current = unlocked;
    if (!node || wasOpen === unlocked) return;
    const trace = node.querySelector<SVGCircleElement>(
      "[data-lock-trace] circle",
    )!;
    const prop = node.querySelector<SVGSVGElement>("[data-lock-prop]")!;
    const bar = prop.querySelector("path")!;
    // The full Lucide shackle is 3 + 5π + 3 units. The open arc ends at 150°.
    const shut = "22 32",
      open = "16.09 32";
    const resting = "translateY(0px) rotate(0deg) scale(1)";
    const raised = "translateY(-13px) rotate(0deg) scale(2.8)";
    // Continue from the visible pose if the user toggles again mid-stroke.
    const moving = node.hasAttribute("data-moving");
    const start = moving ? getComputedStyle(node).transform : resting;
    const hinge = moving ? getComputedStyle(bar).transform : "none";
    const length = moving
      ? getComputedStyle(bar).strokeDasharray
      : wasOpen
        ? open
        : shut;
    for (const animation of node.getAnimations({ subtree: true }))
      animation.cancel();
    const initiated = clicked.current;
    clicked.current = false;
    node.toggleAttribute("data-traced", initiated);
    if (!initiated || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      node.removeAttribute("data-moving");
      return;
    }
    node.setAttribute("data-moving", "");
    const duration = (unlocked ? 1420 : 1280) * 1.2;
    const timing: KeyframeAnimationOptions = { duration, fill: "both" };
    const ease = "cubic-bezier(.36,0,.2,1)";
    const lift = node.animate(
      [
        { transform: start, offset: 0, easing: ease },
        {
          transform: unlocked
            ? "translateY(1px) rotate(4deg) scale(1.13,.97)"
            : "translateY(-4px) rotate(-8deg) scale(1.38)",
          offset: 0.1,
          easing: ease,
        },
        { transform: raised, offset: 0.31, easing: ease },
        {
          transform: unlocked
            ? "translate(-2px,-17px) rotate(-12deg) scale(2.65,2.88)"
            : "translateY(-9px) rotate(4deg) scale(2.90,2.52)",
          offset: 0.53,
          easing: ease,
        },
        {
          transform: unlocked
            ? "translate(1px,-13px) rotate(5deg) scale(2.7)"
            : "translateY(-14px) rotate(-3deg) scale(2.65,2.8)",
          offset: 0.65,
          easing: ease,
        },
        {
          transform: "translateY(1px) scale(1.06,.94)",
          offset: 0.88,
          easing: ease,
        },
        { transform: resting, offset: 1 },
      ],
      timing,
    );
    const shackle = bar.animate(
      [
        { transform: hinge, strokeDasharray: length, offset: 0 },
        {
          transform: hinge,
          strokeDasharray: length,
          offset: 0.28,
          easing: ease,
        },
        {
          transform: unlocked
            ? "translateY(1px)"
            : "translateY(-2px) rotate(-7deg)",
          strokeDasharray: unlocked ? shut : open,
          offset: 0.4,
          easing: ease,
        },
        {
          transform: unlocked
            ? "translateY(-2.2px) rotate(-17deg)"
            : "translateY(-2px)",
          strokeDasharray: unlocked ? open : shut,
          offset: 0.55,
          easing: ease,
        },
        {
          transform: unlocked ? "rotate(4deg)" : "translateY(.85px)",
          strokeDasharray: unlocked ? open : shut,
          offset: 0.67,
          easing: ease,
        },
        {
          transform: "none",
          strokeDasharray: unlocked ? open : shut,
          offset: 0.76,
        },
        {
          transform: "none",
          strokeDasharray: unlocked ? open : shut,
          offset: 1,
        },
      ],
      timing,
    );
    const sweep = trace.animate(
      [{ strokeDashoffset: "1" }, { strokeDashoffset: "0" }],
      { ...timing, easing: "linear" },
    );
    lift.onfinish = () => {
      node.removeAttribute("data-moving");
      lift.cancel();
      shackle.cancel();
      sweep.cancel();
    };
  }, [unlocked]);
  const Icon = unlocked ? LockKeyholeOpen : LockKeyhole;
  return (
    <button
      {...props}
      type="button"
      onClick={(event) => {
        // Only a direct activation animates. Restored pins and typed times settle silently.
        clicked.current = true;
        onClick?.(event);
        queueMicrotask(() => {
          clicked.current = false;
        });
      }}
    >
      <span ref={stage} className={styles.stage} aria-hidden="true">
        <Icon />
        <LockKeyhole data-lock-prop="" />
        <svg
          className={styles.trace}
          data-lock-trace=""
          viewBox="0 0 100 100"
          fill="none"
        >
          <circle
            cx="50"
            cy="50"
            r="47.5"
            pathLength="1"
            stroke="currentColor"
            strokeWidth="5"
            strokeDasharray="1"
          />
        </svg>
      </span>
    </button>
  );
}
