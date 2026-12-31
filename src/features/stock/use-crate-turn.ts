"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type MouseEvent,
} from "react";
import { gsap } from "gsap";
import poses from "./crate-poses.json";

const halfTurn = 16;
type Gesture = {
  id: number;
  x: number;
  y: number;
  width: number;
  start: number;
  axis?: "x" | "y";
};

/** A full-circle atlas lets either swipe direction cross the back seam. The row
 * stays in normal flow; only the actor's transform and the readouts' ink change. */
export function useCrateTurn(atlasUrl: string, storageKey: string) {
  // A signed half-turn is the back, a signed full turn the front. Retain the
  // last swipe direction so the one-tap affordance continues the same motion.
  const [rest] = useState(() => {
    try {
      const pose = Number(localStorage.getItem(storageKey));
      return [16, -16, 32, -32].includes(pose) ? pose : 0;
    } catch {
      return 0;
    }
  });
  const lastDirection = useRef(Math.sign(rest) || 1);
  const track = useRef<HTMLDivElement>(null);
  const image = useRef<HTMLButtonElement>(null);
  const dial = useRef({ frame: rest });
  const destination = useRef(rest);
  const sheet = useRef({ url: "", ready: false });
  const tween = useRef<gsap.core.Tween | null>(null);
  const gesture = useRef<Gesture | null>(null);
  const skipClick = useRef(false);
  const [back, setBack] = useState(Math.abs(rest) === halfTurn);

  useEffect(
    () => () => {
      tween.current?.kill();
    },
    [],
  );
  const paint = useCallback(() => {
    const actor = image.current,
      row = track.current;
    if (!actor || !row) return;
    const turn = ((dial.current.frame % 32) + 32) % 32;
    // Resting shelves use two small stills. Decode a rotation sheet only when
    // someone turns that crate; slow/offline loads retain a correctly labelled face.
    const moving =
      turn % halfTurn !== 0 &&
      sheet.current.url === atlasUrl &&
      sheet.current.ready;
    actor.toggleAttribute("data-spinning", moving);
    const n = moving
      ? Math.round(turn) % 32
      : (Math.round(turn / halfTurn) % 2) * halfTurn;
    actor.style.setProperty("--poster-angle", n === halfTurn ? "100%" : "0%");
    const p = poses[n];
    const travel = (1 - Math.cos((turn * Math.PI) / halfTurn)) / 2;
    row.style.setProperty("--travel", String(travel));
    actor.style.setProperty(
      "--angle",
      `${((n % 8) * 100) / 7}% ${(Math.floor(n / 8) * 100) / 3}%`,
    );
    actor.style.setProperty("--tag-x", p.x + "%");
    actor.style.setProperty("--tag-y", p.y + "%");
    actor.style.setProperty("--project", `matrix(${p.matrix.join(",")},0,0)`);
    actor.dataset.face = p.front ? "front" : "back";
    // Project the instrument plates onto the visible face's baseline. Limit
    // foreshortening near edge-on, where the readout is already fading away.
    const slope = Math.atan2(p.matrix[1], p.matrix[0]);
    row.style.setProperty(
      "--plate-skew",
      Math.max(-0.15, Math.min(0.15, slope)) + "rad",
    );
    row.style.setProperty("--plate-scale", String(Math.max(0.91, p.matrix[0])));
  }, [atlasUrl]);
  useLayoutEffect(paint, [paint]);
  function prepareSheet() {
    if (
      sheet.current.url === atlasUrl ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const pending = { url: atlasUrl, ready: false };
    sheet.current = pending;
    const resource = new Image();
    resource.src = atlasUrl;
    void resource
      .decode()
      .then(() => {
        if (sheet.current === pending) {
          pending.ready = true;
          paint();
        }
      })
      .catch(() => {
        if (sheet.current === pending)
          sheet.current = { url: "", ready: false };
      });
  }
  function settle(target: number, direction = 0) {
    if (direction) {
      lastDirection.current = direction;
      const isBack = Math.abs(target / halfTurn) % 2 === 1;
      try {
        localStorage.setItem(
          storageKey,
          String(direction * (isBack ? halfTurn : 2 * halfTurn)),
        );
      } catch {
        /* The crate remains interactive without local storage. */
      }
    }
    destination.current = target;
    setBack(Math.abs(target / halfTurn) % 2 === 1);
    tween.current?.kill();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      dial.current.frame = target;
      paint();
    } else {
      tween.current = gsap.to(dial.current, {
        frame: target,
        duration: 0.46,
        ease: "power2.out",
        onUpdate: paint,
      });
    }
  }
  function turn(direction = lastDirection.current) {
    prepareSheet();
    settle(destination.current + direction * halfTurn, direction);
  }
  function press(e: PointerEvent<HTMLDivElement>) {
    if (!e.isPrimary || e.button !== 0) return;
    skipClick.current = false;
    gesture.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      width: image.current?.offsetWidth || e.currentTarget.offsetWidth,
      start: dial.current.frame,
    };
    // Capture on the original button for taps. Events still bubble to the
    // stationary row even when the artwork moves away from the finger.
    const target =
      e.target instanceof Element ? e.target.closest("button") : null;
    (target ?? e.currentTarget).setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    const dx = e.clientX - g.x,
      dy = Math.abs(e.clientY - g.y);
    if (!g.axis) {
      if (Math.abs(dx) >= 5 && Math.abs(dx) >= dy * 0.95) {
        g.axis = "x";
        tween.current?.kill();
        g.start = dial.current.frame;
        prepareSheet();
      } else if (dy >= 10 && dy > Math.abs(dx) * 1.5) {
        g.axis = "y";
      }
      if (g.axis) skipClick.current = true;
    }
    if (
      g.axis !== "x" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const fraction = Math.max(-1, Math.min(1, dx / (g.width * 0.42)));
    dial.current.frame = g.start + fraction * halfTurn;
    paint();
  }
  function release(e: PointerEvent<HTMLDivElement>, cancelled = false) {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    gesture.current = null;
    const dx = e.clientX - g.x,
      dy = Math.abs(e.clientY - g.y);
    // Some mobile browsers coalesce the entire swipe into the up event.
    const horizontal =
      g.axis === "x" || (!g.axis && Math.abs(dx) >= dy && Math.abs(dx) >= 6);
    if (cancelled || horizontal || dy >= 10) skipClick.current = true;
    if (!horizontal) return;
    // A short thumb movement must work just as well when the browser is busy
    // delivering touch events as it does on a high-refresh-rate screen.
    const threshold = e.pointerType === "touch" ? 14 : 26;
    if (!cancelled && Math.abs(dx) >= threshold) {
      // An interrupted turn begins from the face under the finger.
      const nearestFace = Math.round(g.start / halfTurn);
      const direction = Math.sign(dx);
      prepareSheet();
      settle((nearestFace + direction) * halfTurn, direction);
    } else {
      settle(destination.current);
    }
  }
  function guardClick(e: MouseEvent<HTMLDivElement>) {
    if (skipClick.current && e.detail !== 0) {
      e.preventDefault();
      e.stopPropagation();
    }
  }
  return { track, image, back, turn, press, move, release, guardClick };
}
