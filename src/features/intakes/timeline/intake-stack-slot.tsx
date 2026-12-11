"use client";

import {
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type ReactNode,
} from "react";
import type { IntakeStackFace } from "../lib/intake-stack-layout";

/** Report the unscaled face height used by both week stacks and intake stacks.
 * The measured element can be inside an interaction wrapper, depending on the caller.
 */
export function useStackMeasurement(
  id: string,
  selector: string,
  onHeight: (id: string, height: number) => void,
) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const face = ref.current?.querySelector<HTMLElement>(selector);
    if (!face) return;
    const measure = () => onHeight(id, face.offsetHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(face);
    return () => observer.disconnect();
  }, [id, selector, onHeight]);
  return ref;
}

/** Apply stack geometry to a single list item. History links behind the head
 * are inaccessible while collapsed. Intake previews support revealing the stack.
 */
export function IntakeStackSlot({
  face,
  collapsed,
  hidePreview = false,
  children,
}: {
  face: IntakeStackFace;
  collapsed: boolean;
  hidePreview?: boolean;
  children: ReactNode;
}) {
  const rear = collapsed && !face.head;
  return (
    <div
      className="intake-stack-slot"
      role="listitem"
      data-stack-depth={face.depth}
      data-stack-order={face.order}
      data-stack-head={face.head}
      data-stack-head-id={face.headId}
      data-stack-rear={!face.head}
      data-stack-collapsed={rear}
      data-stack-hidden={face.hidden}
      aria-hidden={face.hidden || (hidePreview && rear) || undefined}
      style={
        {
          "--stack-y": `${face.y}px`,
          "--stack-scale": face.scale,
          "--stack-face-height": `${face.height}px`,
          "--stack-delay": `${face.delay}ms`,
          "--stack-layer": face.layer,
        } as CSSProperties
      }
    >
      {children}
    </div>
  );
}
