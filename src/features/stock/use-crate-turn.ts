"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { gsap } from "gsap";
import poses from "./crate-poses.json";

const halfTurn = 16;
type Gesture = {
  id: number;
  x: number;
  y: number;
  width: number;
  start: number;
  anchor: number;
  axis?: "x" | "y";
};

/** A full-circle atlas lets either swipe direction cross the back seam. The row
 * stays in normal flow; only the actor's transform and the readouts' ink change. */
export function useCrateTurn(atlasUrl: string) {
  const track = useRef<HTMLDivElement>(null);
  const image = useRef<HTMLButtonElement>(null);
  const dial = useRef({ frame: 0 });
  const destination = useRef(0);
  const sheet = useRef({ url: "", ready: false });
  const tween = useRef<gsap.core.Tween | null>(null);
  const gesture = useRef<Gesture | null>(null);
  const skipClick = useRef(false);
  const [back, setBack] = useState(false);

  useEffect(
    () => () => {
      tween.current?.kill();
    },
    [],
  );
  function paint() {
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
  }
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
  function settle(target: number) {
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
  function turn(direction = 1) {
    prepareSheet();
    settle(destination.current + direction * halfTurn);
  }
  function press(e: PointerEvent<HTMLButtonElement>) {
    if (!e.isPrimary || e.button !== 0) return;
    skipClick.current = false;
    tween.current?.kill();
    gesture.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      width: e.currentTarget.offsetWidth,
      start: dial.current.frame,
      anchor: Math.round(dial.current.frame / halfTurn) * halfTurn,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent<HTMLButtonElement>) {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    const dx = e.clientX - g.x,
      dy = e.clientY - g.y;
    if (!g.axis && Math.max(Math.abs(dx), Math.abs(dy)) >= 8) {
      g.axis = Math.abs(dx) > Math.abs(dy) * 1.15 ? "x" : "y";
      skipClick.current = true;
      if (g.axis === "x") prepareSheet();
    }
    if (
      g.axis !== "x" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const fraction = Math.max(-1, Math.min(1, dx / (g.width * 0.66)));
    dial.current.frame = g.start + fraction * halfTurn;
    paint();
  }
  function release(e: PointerEvent<HTMLButtonElement>, cancelled = false) {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    gesture.current = null;
    if (cancelled) skipClick.current = true;
    if (g.axis !== "x") {
      if (dial.current.frame !== destination.current)
        settle(destination.current);
      return;
    }
    const distance = e.clientX - g.x;
    const commit =
      !cancelled && Math.abs(distance) >= Math.max(28, g.width * 0.18);
    settle(g.anchor + (commit ? Math.sign(distance) * halfTurn : 0));
  }
  return { track, image, back, turn, press, move, release, skipClick };
}
