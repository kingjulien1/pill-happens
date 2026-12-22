"use client";

import { WebHaptics } from "web-haptics";

let device: WebHaptics | undefined;
let lastPulse = -Infinity;
let lastError = -Infinity;
let lastSubmit = -Infinity;

/** Use one actuator for the workspace. Overlapping countdowns share a tap and
 * validation from multiple fields produces one error pattern per interaction. */
export function tactileFeedback(kind: "countdown" | "submit" | "error") {
  if (
    typeof document === "undefined" ||
    document.hidden ||
    !window.matchMedia("(any-pointer: coarse)").matches
  )
    return;
  const now = performance.now();
  if (kind === "countdown" && now - lastPulse < 240) return;
  if (kind === "error" && now - lastError < 300) return;
  if (kind === "submit" && now - lastSubmit < 250) return;
  if (kind === "submit") lastSubmit = now;
  lastPulse = now;
  if (kind === "error") lastError = now;
  device ??= new WebHaptics();
  void device
    .trigger(
      kind === "countdown"
        ? "selection"
        : kind === "submit"
          ? "success"
          : "error",
    )
    .catch(() => {});
}

/** Native submit includes Enter and external form buttons. Invalid events do
 * not bubble, so validation is observed in capture alongside submissions. */
export function bindDialogFeedback() {
  const cue = (event: Event) => {
    if (
      event.target instanceof Element &&
      event.target.closest('[role="dialog"], [role="alertdialog"], dialog')
    )
      tactileFeedback(event.type === "invalid" ? "error" : "submit");
  };
  document.addEventListener("submit", cue, true);
  document.addEventListener("invalid", cue, true);
  return () => {
    document.removeEventListener("submit", cue, true);
    document.removeEventListener("invalid", cue, true);
  };
}
