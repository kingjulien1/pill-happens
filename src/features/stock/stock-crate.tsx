"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from "react";
import { gsap } from "gsap";
import {
  ArrowUpRight,
  CircleHelp,
  PackageOpen,
  Rotate3d,
  TriangleAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import { formatDay, formatDose } from "@/lib/domain";
import { getMedicationType } from "@/features/medications/lib/medication-types";
import {
  dailyUsageText,
  isStockWarning,
  runwayText,
  type StockReading,
} from "./stock";
import { crateFill, stockAmount } from "./stockroom-readings";
import s from "./stock-page.module.css";

function shelfDate(day: string) {
  return formatDay(day, { weekday: undefined, month: "short", day: "numeric" });
}
function CrateSignal({
  row,
  warning,
}: {
  row: StockReading;
  warning: boolean;
}) {
  if (row.level === "empty")
    return (
      <Badge className={s.placard} data-signal="empty">
        <PackageOpen aria-hidden />
        Empty crate
      </Badge>
    );
  if (row.level === "recount")
    return (
      <Badge className={s.placard} data-signal="check">
        <CircleHelp aria-hidden />
        Recount
      </Badge>
    );
  if (warning)
    return (
      <Badge className={s.placard} data-signal="low">
        <TriangleAlert aria-hidden />
        {row.belowLead && row.remaining > row.record.threshold
          ? "Refill due"
          : "Low stock"}
      </Badge>
    );
  return null;
}

/** Each angle is a real view of the same model. Scrubbing one shared atlas keeps
 * dozens of bins interactive without creating a WebGL context for each of them. */
export function StockCrate({
  row,
  onManage,
}: {
  row: StockReading;
  onManage: () => void;
}) {
  const { med, record, forecast } = row;
  const fill = crateFill(row),
    stage = fill === null ? 0 : Math.ceil(fill * 6);
  const [back, setBack] = useState(false),
    [armed, setArmed] = useState(false);
  const image = useRef<HTMLSpanElement>(null),
    pose = useRef({ frame: 0 });
  const armTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const gesture = useRef<{
    id: number;
    x: number;
    y: number;
    armed: boolean;
  } | null>(null);
  const skipClick = useRef(false);
  const warning = !med.archived && isStockWarning(row);
  const unit = getMedicationType(med.form),
    remaining = Math.max(0, row.remaining);
  const aboveSeven = fill !== null && remaining > 7;
  const supply =
    row.level === "recount"
      ? "Recount for estimate"
      : forecast.average === 0 && remaining > 0
        ? "No recent usage"
        : runwayText(forecast.daysLeft);
  useEffect(() => {
    const paint = () => {
      const n = Math.round(pose.current.frame);
      image.current?.style.setProperty(
        "background-position",
        `${((n % 4) * 100) / 3}% ${(Math.floor(n / 4) * 100) / 3}%`,
      );
    };
    const target = back ? 12 : 0;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      pose.current.frame = target;
      paint();
      return;
    }
    if (pose.current.frame === target) {
      paint();
      return;
    }
    const timeline = gsap
      .timeline()
      .to(pose.current, {
        frame: target,
        duration: 0.52,
        ease: "power2.inOut",
        onUpdate: paint,
      });
    return () => {
      timeline.kill();
    };
  }, [back]);
  useEffect(
    () => () => {
      if (armTimer.current !== null) clearTimeout(armTimer.current);
    },
    [],
  );
  function clearHold() {
    if (armTimer.current !== null) clearTimeout(armTimer.current);
    armTimer.current = null;
    gesture.current = null;
    setArmed(false);
  }
  function press(e: PointerEvent<HTMLButtonElement>) {
    if (!e.isPrimary || e.button !== 0) return;
    skipClick.current = false;
    gesture.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      armed: false,
    };
    armTimer.current = setTimeout(() => {
      if (gesture.current) {
        gesture.current.armed = true;
        setArmed(true);
      }
    }, 380);
  }
  function move(e: PointerEvent<HTMLButtonElement>) {
    const g = gesture.current;
    if (g && Math.hypot(e.clientX - g.x, e.clientY - g.y) > 11) {
      skipClick.current = true;
      clearHold();
    }
  }
  function release(e: PointerEvent<HTMLButtonElement>) {
    if (gesture.current?.id === e.pointerId && gesture.current.armed) {
      skipClick.current = true;
      setBack((b) => !b);
    }
    clearHold();
  }
  const reason =
    warning && row.level === "low"
      ? row.belowLead && row.remaining > record.threshold
        ? `${record.leadDays}-day refill lead`
        : `Warning at ${stockAmount(record.threshold, med)}`
      : null;
  const turnText = back ? "View front" : "Turn crate";
  return (
    <Item
      className={s.crate}
      data-level={row.level}
      data-armed={armed || undefined}
      aria-label={`${med.name} stock crate`}
    >
      <ItemContent className={s.crateDeck}>
        <Button
          variant="ghost"
          className={s.turnSurface}
          aria-label={`${turnText} for ${med.name}`}
          aria-pressed={back}
          onPointerDown={press}
          onPointerMove={move}
          onPointerUp={release}
          onPointerLeave={clearHold}
          onPointerCancel={() => {
            skipClick.current = true;
            clearHold();
          }}
          onContextMenu={(e) => e.preventDefault()}
          onClick={(e) => {
            if (e.detail === 0 || !skipClick.current) setBack((b) => !b);
            skipClick.current = false;
          }}
        >
          <ItemMedia
            ref={image}
            aria-hidden="true"
            className={s.crateImage}
            data-unknown={fill === null || undefined}
            style={
              {
                "--crate-image": `url('/stockroom/crate-${stage}.webp')`,
              } as CSSProperties
            }
          />
          <Rotate3d className={s.turnGlyph} aria-hidden />
        </Button>
        <ItemContent className={s.labelPlate}>
          <ItemActions className={s.prep}>
            {formatDose(med.strengthMg)} mg · {unit.label}
            {med.archived ? " · Benched" : ""}
            {aboveSeven && (
              <Badge
                className={s.beacon}
                data-warning={warning || undefined}
                aria-label="Above seven units on hand"
                title="Above seven units on hand"
              />
            )}
          </ItemActions>
          <ItemTitle className={s.medName} role="heading" aria-level={3}>
            {med.name}
          </ItemTitle>
          {!back ? (
            <>
              <ItemTitle className={s.onHand}>
                {fill === null ? "Count needed" : stockAmount(remaining, med)}
              </ItemTitle>
              <ItemDescription className={s.subline}>
                {supply}
                {forecast.daysLeft !== null && forecast.daysLeft > 0
                  ? " left"
                  : ""}
                {reason && ` · ${reason}`}
              </ItemDescription>
              <CrateSignal row={row} warning={warning} />
            </>
          ) : (
            <ItemContent className={s.manifest}>
              <ItemDescription>
                Counted {formatDose(record.counted)} · Received{" "}
                {formatDose(record.received)}
              </ItemDescription>
              <ItemDescription>
                Logged since count · {stockAmount(row.logged, med)}
              </ItemDescription>
              <ItemDescription>
                {record.location ||
                  dailyUsageText(forecast.average, unit.units)}
                {record.refillOn && ` · Refill ${shelfDate(record.refillOn)}`}
              </ItemDescription>
            </ItemContent>
          )}
        </ItemContent>
      </ItemContent>
      <ItemActions className={s.crateFoot}>
        <Button
          variant="ghost"
          className={s.smallAction}
          aria-label={`${turnText} for ${med.name}, details`}
          aria-pressed={back}
          onClick={() => setBack((b) => !b)}
        >
          <Rotate3d aria-hidden />
          {turnText}
        </Button>
        <Button
          variant="ghost"
          className={s.smallAction}
          onClick={onManage}
          aria-label={`Manage stock for ${med.name}`}
        >
          Manage stock <ArrowUpRight aria-hidden />
        </Button>
      </ItemActions>
    </Item>
  );
}
