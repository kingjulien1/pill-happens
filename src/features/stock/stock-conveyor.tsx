"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { ItemContent, ItemMedia } from "@/components/ui/item";
import { cratePigment } from "./stockroom-readings";
import type { StockReading } from "./stock";
import s from "./stock-conveyor.module.css";

/** Two identical trains meet off-camera. At constant pitch the belt speed stays
 * independent of the number of tracked preparations. No per-frame JS or GPU scene. */
export function StockConveyor({ rows }: { rows: StockReading[] }) {
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = stage.current!;
    const observer = new IntersectionObserver(([entry]) => {
      node.dataset.moving = String(entry.isIntersecting);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const copies = rows.length ? Math.ceil(12 / rows.length) : 0;
  const train = Array.from({ length: copies }, () => rows).flat();
  return (
    <ItemContent ref={stage} className={s.yard} aria-hidden="true">
      <ItemMedia className={s.line}>
        <ItemMedia className={s.rollers} />
        {train.length > 0 && (
          <ItemMedia
            className={s.train}
            style={{ "--journey": train.length * 5 + "s" } as CSSProperties}
          >
            {[0, 1].map((copy) => (
              <ItemMedia className={s.half} key={copy}>
                {train.map((row, i) => (
                  <ItemMedia
                    className={s.slot}
                    key={i}
                    style={
                      {
                        "--pigment": cratePigment(row.med) + "deg",
                        "--delay": -(i % 7) * 0.63 + "s",
                      } as CSSProperties
                    }
                  >
                    <ItemMedia className={s.bin}>
                      <ItemMedia className={s.floor} />
                      <ItemMedia className={s.load} />
                      <ItemMedia className={s.end} />
                      <ItemMedia className={s.wall}>
                        <ItemMedia className={s.label}>
                          {row.med.name}
                        </ItemMedia>
                      </ItemMedia>
                    </ItemMedia>
                  </ItemMedia>
                ))}
              </ItemMedia>
            ))}
          </ItemMedia>
        )}
      </ItemMedia>
    </ItemContent>
  );
}
