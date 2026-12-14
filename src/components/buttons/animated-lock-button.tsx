"use client";

import { LockKeyhole, LockKeyholeOpen } from "lucide-react";
import { useLayoutEffect, useRef, type ComponentProps } from "react";
import styles from "./animated-lock-button.module.css";

/** Both Lucide icons share the body and hinge. Move one continuous shackle
 * during the handoff, then return to the exact resting Lucide icon. */
export function AnimatedLockButton({
  unlocked,
  children,
  ...props
}: ComponentProps<"button"> & { unlocked: boolean }) {
  const stage = useRef<HTMLSpanElement>(null);
  const previous = useRef(unlocked);
  useLayoutEffect(() => {
    const node = stage.current;
    const wasOpen = previous.current;
    previous.current = unlocked;
    if (!node || wasOpen === unlocked) return;
    const prop = node.querySelector<SVGSVGElement>("[data-lock-prop]")!;
    const bar = prop.querySelector("path")!;
    // The full Lucide shackle is 3 + 5π + 3 units. The open arc ends at 150°.
    const shut = "22 32",
      open = "16.09 32";
    const resting = "translateY(0px) rotate(0deg) scale(1)";
    const raised = "translateY(-13px) rotate(0deg) scale(2.8)";
    // Continue from the visible pose if the user toggles again mid-stroke.
    const moving = node.hasAttribute("data-moving");
    const start = moving ? getComputedStyle(prop).transform : resting;
    const hinge = moving ? getComputedStyle(bar).transform : "none";
    const length = moving
      ? getComputedStyle(bar).strokeDasharray
      : wasOpen
        ? open
        : shut;
    for (const animation of node.getAnimations({ subtree: true }))
      animation.cancel();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      node.removeAttribute("data-moving");
      return;
    }
    node.setAttribute("data-moving", "");
    const duration = unlocked ? 1420 : 1280;
    const timing: KeyframeAnimationOptions = { duration, fill: "both" };
    const ease = "cubic-bezier(.36,0,.2,1)";
    const lift = prop.animate(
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
    // Release sends a ripple out from the hinge. The catch draws it inward.
    const ring = node.querySelector<HTMLElement>("[data-lock-ring]")!;
    ring.animate(
      [
        {
          opacity: 0,
          transform: unlocked ? "scale(.65)" : "scale(1.8)",
          offset: 0,
        },
        {
          opacity: 0,
          transform: unlocked ? "scale(.65)" : "scale(1.8)",
          offset: 0.38,
        },
        {
          opacity: 0.68,
          transform: unlocked ? "scale(1.04)" : "scale(1.32)",
          offset: 0.55,
          easing: ease,
        },
        {
          opacity: 0,
          transform: unlocked ? "scale(1.9)" : "scale(.81)",
          offset: 0.79,
        },
        { opacity: 0, offset: 1 },
      ],
      { duration },
    );
    lift.onfinish = () => {
      node.removeAttribute("data-moving");
      lift.cancel();
      shackle.cancel();
    };
  }, [unlocked]);
  const Icon = unlocked ? LockKeyholeOpen : LockKeyhole;
  return (
    <button {...props} type="button">
      {children}
      <span ref={stage} className={styles.stage} aria-hidden="true">
        <Icon />
        <LockKeyhole data-lock-prop="" />
        <span data-lock-ring="" />
      </span>
    </button>
  );
}
