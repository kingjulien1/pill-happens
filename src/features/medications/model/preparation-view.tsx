"use client";
import {
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type CSSProperties,
} from "react";
import { Pause, Play, RotateCcw, Rotate3D } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useReducedMotion } from "@/hooks/use-media-query";
import { formatDose, type Medication } from "@/lib/domain";
import { getMedicationType } from "../lib/medication-types";
import { getMedicationColor } from "../lib/medication-appearance";
import { MedicationFormGlyph } from "../medication-form-glyph";
import { MedicationGlyph } from "../medication-icon";
import type { mountPreparation } from "./preparation-scene";
import s from "./preparation-view.module.css";

export function PreparationView({ med }: { med: Medication }) {
  const canvas = useRef<HTMLCanvasElement>(null),
    scene = useRef<ReturnType<typeof mountPreparation> | null>(null);
  const reduced = useReducedMotion();
  const [paused, setPaused] = useState(false),
    [ready, setReady] = useState(false);
  const drag = useRef<{
    id: number;
    x: number;
    y: number;
    t: number;
    vx: number;
    vy: number;
  } | null>(null);
  const motion = useRef({ paused, reduced });
  useEffect(() => {
    motion.current = { paused, reduced };
    scene.current?.motion(paused, reduced);
  }, [paused, reduced]);
  const { color, icon, iconRotation, form } = med;
  useEffect(() => {
    const el = canvas.current!;
    let cancelled = false,
      visible = false,
      pending = false,
      failed = false;
    function visibility() {
      scene.current?.visible(visible && !document.hidden);
    }
    function release() {
      scene.current?.dispose();
      scene.current = null;
    }
    async function init() {
      if (
        cancelled ||
        !visible ||
        document.hidden ||
        pending ||
        failed ||
        scene.current
      )
        return;
      pending = true;
      try {
        const { mountPreparation } = await import("./preparation-scene");
        if (cancelled) return;
        const { paused, reduced } = motion.current;
        scene.current = mountPreparation(
          el,
          { color, icon, iconRotation, form },
          paused || reduced,
        );
        scene.current.motion(paused, reduced);
        visibility();
        setReady(true);
      } catch {
        if (!cancelled) {
          failed = true;
          release();
          setReady(false);
        }
      } finally {
        pending = false;
      }
    }
    function onVisibility() {
      visibility();
      void init();
    }
    function lost(e: Event) {
      e.preventDefault();
      failed = true;
      release();
      setReady(false);
    }
    function restore() {
      failed = false;
      void init();
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      onVisibility();
    });
    observer.observe(el);
    document.addEventListener("visibilitychange", onVisibility);
    el.addEventListener("webglcontextlost", lost);
    el.addEventListener("webglcontextrestored", restore);
    return () => {
      cancelled = true;
      observer.disconnect();
      el.removeEventListener("webglcontextlost", lost);
      el.removeEventListener("webglcontextrestored", restore);
      document.removeEventListener("visibilitychange", onVisibility);
      release();
    };
  }, [color, icon, iconRotation, form]);
  function release(e: PointerEvent<HTMLCanvasElement>) {
    const from = drag.current;
    if (!from || e.pointerId !== from.id) return;
    const coast = e.type === "pointerup" && e.timeStamp - from.t < 90;
    scene.current?.end(coast ? from.vx : 0, coast ? from.vy : 0);
    drag.current = null;
  }
  return (
    <section
      className={s.view}
      aria-label="Preparation illustration"
      data-model-ready={ready || undefined}
      style={
        { "--model-color": getMedicationColor(color).hex } as CSSProperties
      }
    >
      <div className={s.stage}>
        {!ready && (
          <span aria-hidden className={s.fallback}>
            {icon ? (
              <MedicationGlyph icon={icon} />
            ) : (
              <MedicationFormGlyph form={form} />
            )}
          </span>
        )}
        <canvas
          ref={canvas}
          aria-label={
            "Rotate illustration of " + med.name + " using arrow keys"
          }
          tabIndex={ready ? 0 : -1}
          onKeyDown={(e) => {
            const turns: Record<string, [number, number]> = {
              ArrowLeft: [-24, 0],
              ArrowRight: [24, 0],
              ArrowUp: [0, -24],
              ArrowDown: [0, 24],
            };
            if (turns[e.key]) {
              e.preventDefault();
              scene.current?.move(...turns[e.key]);
            }
          }}
          onPointerDown={(e) => {
            if (!ready || !e.isPrimary || e.button !== 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            scene.current?.begin();
            drag.current = {
              id: e.pointerId,
              x: e.clientX,
              y: e.clientY,
              t: e.timeStamp,
              vx: 0,
              vy: 0,
            };
          }}
          onPointerMove={(e) => {
            const from = drag.current;
            if (!from || from.id !== e.pointerId) return;
            const dx = e.clientX - from.x,
              dy = e.clientY - from.y,
              dt = Math.max(12, e.timeStamp - from.t);
            scene.current?.move(dx, dy);
            drag.current = {
              ...from,
              x: e.clientX,
              y: e.clientY,
              t: e.timeStamp,
              vx: (1000 * dx) / dt,
              vy: (1000 * dy) / dt,
            };
          }}
          onPointerUp={release}
          onPointerCancel={release}
          onLostPointerCapture={release}
        />
      </div>
      <div className={s.caption}>
        <div>
          <strong>{formatDose(med.strengthMg)} mg</strong>
          <small> / {getMedicationType(form).unit}</small>
          <p>
            {med.archived ? "Benched" : "In rotation"} <span>·</span>{" "}
            {ready ? "Drag to turn" : "Preparation illustration"}
          </p>
        </div>
        {ready && (
          <div className={s.actions}>
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              aria-label="Turn preparation"
              onClick={() => scene.current?.move(32, 0)}
            >
              <Rotate3D />
            </Button>
            {!reduced && (
              <Button
                type="button"
                size="icon-sm"
                variant="ghost"
                aria-label={paused ? "Resume rotation" : "Pause rotation"}
                onClick={() => setPaused((v) => !v)}
              >
                {paused ? <Play /> : <Pause />}
              </Button>
            )}
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              aria-label="Reset model angle"
              onClick={() => scene.current?.reset()}
            >
              <RotateCcw />
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
