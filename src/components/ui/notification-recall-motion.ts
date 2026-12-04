/** A recall reveals the bottom of the real card in its eventual stack slot. */
export function createNotificationRecallMotion() {
  let slot: HTMLDivElement | null = null;
  let host: HTMLElement | null = null;
  let progress = 0;
  let phase: "pull" | "launch" | "withdraw" | "done" = "pull";
  let animation: Animation | undefined;
  let onWithdraw: (() => void) | undefined;

  const paint = () => {
    const card = slot?.firstElementChild;
    if (!slot || !(card instanceof HTMLElement) || phase === "done") return;
    if (host) host.dataset.notificationRecalling = phase;
    slot.dataset.recallPhase = phase;
    slot.inert = true;
    const height = card.offsetHeight;
    // The first two thirds of travel uncover roughly a third of the card.
    const peek = height * 0.41 * (1 - (1 - progress) ** 1.45);
    slot.style.height = `${peek}px`;
    if (phase === "pull") return;
    const withdrawing = phase === "withdraw";
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const frames: Keyframe[] =
      withdrawing || reduced
        ? [{ height: `${peek}px` }, { height: `${withdrawing ? 0 : height}px` }]
        : [
            { height: `${peek}px`, offset: 0, easing: "ease-out" },
            {
              height: `${peek * 0.8}px`,
              offset: 0.14,
              easing: "cubic-bezier(.36,0,.2,1)",
            },
            {
              height: `${height * 1.25}px`,
              offset: 0.49,
              easing: "cubic-bezier(.32,0,.35,1)",
            },
            {
              height: `${height * 0.93}px`,
              offset: 0.69,
              easing: "ease-in-out",
            },
            { height: `${height * 1.022}px`, offset: 0.85, easing: "ease-out" },
            { height: `${height}px`, offset: 1 },
          ];
    animation = slot.animate(frames, {
      duration: reduced ? 90 : withdrawing ? 170 : 710,
      fill: "both",
      easing: withdrawing ? "ease-out" : "linear",
    });
    animation.onfinish = () => {
      if (withdrawing) onWithdraw?.();
      phase = "done";
      if (slot) {
        delete slot.dataset.recallPhase;
        slot.style.removeProperty("height");
        slot.inert = false;
      }
      if (host) delete host.dataset.notificationRecalling;
      animation?.cancel();
    };
  };

  return {
    attach(node: HTMLDivElement | null) {
      animation?.cancel();
      if (host) delete host.dataset.notificationRecalling;
      slot = node;
      host = node?.closest<HTMLElement>("[data-sonner-toast]") ?? null;
      paint();
    },
    pull(value: number) {
      if (phase !== "pull" || progress === value) return;
      progress = Math.max(0, Math.min(1, value));
      paint();
    },
    launch() {
      if (phase !== "pull") return;
      progress = 1;
      phase = "launch";
      paint();
    },
    withdraw(finished: () => void) {
      if (phase !== "pull") return;
      phase = "withdraw";
      onWithdraw = finished;
      if (slot) paint();
      else finished();
    },
  };
}
