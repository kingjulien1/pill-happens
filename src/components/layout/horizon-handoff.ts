import { BODY_SIZE, type BodyKind, type OrbitPose } from "./horizon-motion";

export const HANDOFF_EVENT = "pill:horizon-handoff";
const waiting = new Map<BodyKind, HTMLElement>();
let lifetime: AbortController | undefined;

export function clearHandoff() {
  for (const copy of waiting.values()) copy.remove();
  waiting.clear();
  lifetime?.abort();
  lifetime = undefined;
}

/** Keep the final artwork on screen if Today is still loading. These inert
 * stills own no canvas, animation clock, listeners or interaction surface. */
export function offerHandoff(actors: readonly HTMLElement[]) {
  clearHandoff();
  for (const actor of actors) {
    const kind = actor.dataset.sky as BodyKind;
    const rect = actor.getBoundingClientRect();
    const bridge = actor.cloneNode(true) as HTMLElement;
    bridge.removeAttribute("data-intro-orb");
    bridge.dataset.horizonBridge = kind;
    bridge.setAttribute("aria-hidden", "true");
    Object.assign(bridge.style, {
      position: "fixed",
      left: ((rect.left + rect.width / 2) / innerWidth) * 100 + "vw",
      top: ((rect.top + rect.height / 2) / innerHeight) * 100 + "dvh",
      width: BODY_SIZE + "px",
      height: BODY_SIZE + "px",
      translate: "-50% -50%",
      transform: "scale(" + rect.width / BODY_SIZE + ")",
      opacity: ".75",
      pointerEvents: "none",
      zIndex: "-1",
    });
    document.body.append(bridge);
    waiting.set(kind, bridge);
  }
  lifetime = new AbortController();
  const options = { signal: lifetime.signal };
  matchMedia("(prefers-reduced-motion: reduce)").addEventListener(
    "change",
    clearHandoff,
    options,
  );
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) clearHandoff();
    },
    options,
  );
  window.addEventListener("pagehide", clearHandoff, options);
  window.dispatchEvent(new Event(HANDOFF_EVENT));
}

export function takeHandoff(kind: BodyKind): OrbitPose | undefined {
  const bridge = waiting.get(kind);
  if (!bridge) return;
  const rect = bridge.getBoundingClientRect();
  bridge.remove();
  waiting.delete(kind);
  if (!waiting.size) clearHandoff();
  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
    scale: rect.width / BODY_SIZE,
  };
}
