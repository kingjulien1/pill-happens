import { gsap } from "gsap";
import { LIFTOFF, SPLASH, STORY_SECONDS } from "./tablet-flight";

/** One seekable score. The boot clock can shorten playback after late hydration
 * and can release immediately on skip, pagehide or a motion preference change. */
export function tabletTimeline(stage: HTMLElement) {
  const lips = stage.querySelectorAll("[data-mouth]"),
    ripple = stage.querySelector("[data-ripple]");
  const timeline = gsap
    .timeline({ paused: true })
    .addLabel("wake", 0.45)
    .addLabel("brace", 1.9)
    .addLabel("dive", LIFTOFF)
    .addLabel("contact", SPLASH)
    .addLabel("handoff", STORY_SECONDS - 0.55)
    .fromTo(
      lips,
      { yPercent: 44, scaleY: 0.3, opacity: 0 },
      {
        yPercent: 0,
        scaleY: 1,
        opacity: 1,
        duration: 0.64,
        ease: "power3.out",
      },
      "dive",
    )
    .to(lips, { scaleY: 0.91, duration: 0.12, ease: "sine.in" }, "contact")
    .to(lips, { scaleY: 1, duration: 0.31, ease: "sine.out" }, "contact+=0.12")
    .fromTo(
      ripple,
      { scale: 0.18, opacity: 0 },
      { scale: 1.04, opacity: 0.75, duration: 0.14, ease: "sine.out" },
      "contact-=0.02",
    )
    .to(
      ripple,
      { scale: 1.68, opacity: 0, duration: 0.45, ease: "power1.out" },
      "contact+=0.12",
    );
  return {
    seek: (seconds: number) => timeline.time(seconds, true),
    dispose: () => timeline.kill(),
  };
}
