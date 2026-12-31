"use client";

import {
  useEffect,
  useId,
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
  Timer,
  TriangleAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Item,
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
import poses from "./crate-poses.json";
import s from "./stock-crate.module.css";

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
  const descriptionId = useId();
  const image = useRef<HTMLButtonElement>(null),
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
      const n = Math.round(pose.current.frame),
        actor = image.current;
      if (!actor) return;
      const p = poses[n];
      actor.style.setProperty(
        "--angle",
        `${(n % 5) * 25}% ${(Math.floor(n / 5) * 100) / 3}%`,
      );
      actor.style.setProperty("--tag-x", `${p.x}%`);
      actor.style.setProperty("--tag-y", `${p.y}%`);
      actor.style.setProperty("--project", `matrix(${p.matrix.join(",")},0,0)`);
      actor.dataset.face = p.front ? "front" : "back";
    };
    const target = back ? poses.length - 1 : 0;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      pose.current.frame = target;
      paint();
      return;
    }
    if (pose.current.frame === target) {
      paint();
      return;
    }
    const timeline = gsap.timeline().to(pose.current, {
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
  const available = record.capacity ?? record.counted + record.received;
  const over =
    record.capacity != null && fill !== null && remaining > record.capacity;
  const days = forecast.daysLeft;
  const initial = poses[0];
  const runway =
    days === null ? supply : days === 0 ? "No stock left" : `${supply} left`;
  return (
    <Item
      className={s.crate}
      data-level={row.level}
      data-armed={armed || undefined}
      aria-label={`${med.name} stock crate`}
    >
      <Button
        ref={image}
        variant="ghost"
        data-crate-actor
        className={s.actor}
        aria-label={`${turnText} for ${med.name}`}
        aria-pressed={back}
        aria-describedby={descriptionId}
        style={
          {
            "--art": `url('/stockroom/crate-${stage}.webp')`,
            "--tag-x": `${initial.x}%`,
            "--tag-y": `${initial.y}%`,
            "--tag-width": `${initial.width}%`,
            "--tag-height": `${initial.height}%`,
            "--project": `matrix(${initial.matrix.join(",")},0,0)`,
          } as CSSProperties
        }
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
        <ItemMedia aria-hidden="true" className={s.art} />
        <ItemMedia aria-hidden="true" className={s.tag}>
          <ItemMedia className={s.faceFront}>
            <ItemMedia className={s.prepRow}>
              <ItemMedia className={s.prep}>
                {formatDose(med.strengthMg)} mg · {unit.label}
                {med.archived ? " · Benched" : ""}
              </ItemMedia>
              {fill !== null && (
                <ItemMedia className={s.stamp}>
                  {over ? ">100" : Math.round(fill * 100)}%
                </ItemMedia>
              )}
            </ItemMedia>
            <ItemMedia className={s.name}>{med.name}</ItemMedia>
            <ItemMedia className={s.runway}>
              <Timer aria-hidden />
              {runway}
            </ItemMedia>
            <ItemMedia className={s.weekScale}>
              <ItemMedia
                className={s.week}
                data-unknown={days === null || undefined}
                style={
                  {
                    "--week": `${Math.min(1, (days ?? 0) / 7) * 100}%`,
                  } as CSSProperties
                }
              />
              <ItemMedia>7 days</ItemMedia>
            </ItemMedia>
          </ItemMedia>
          <ItemMedia className={s.faceBack}>
            <ItemMedia className={s.prep}>Inventory slip</ItemMedia>
            <ItemMedia className={s.name}>{med.name}</ItemMedia>
            <ItemMedia className={s.manifest}>
              Counted {formatDose(record.counted)} · In{" "}
              {formatDose(record.received)}
            </ItemMedia>
            <ItemMedia className={s.manifest}>
              Logged {stockAmount(row.logged, med)}
            </ItemMedia>
          </ItemMedia>
        </ItemMedia>
        <ItemMedia className={s.turnHint} aria-hidden="true">
          <Rotate3d />
          {back ? "View front" : "Turn"}
        </ItemMedia>
      </Button>
      <ItemContent className={s.instrument}>
        <ItemDescription className={s.kicker}>
          {back ? "Recorded use" : "On hand"}
          {aboveSeven && (
            <Badge
              className={s.beacon}
              data-warning={warning || undefined}
              role="img"
              title="More than seven units on hand"
              aria-label="Above seven units on hand"
            />
          )}
        </ItemDescription>
        {back ? (
          <>
            <ItemTitle className={s.rate}>
              {dailyUsageText(forecast.average, unit.units)}
            </ItemTitle>
            <ItemDescription className={s.meta}>
              {forecast.loggedDays} logged days · {forecast.observed} observed
            </ItemDescription>
            {record.location && (
              <ItemDescription className={s.meta}>
                {record.location}
              </ItemDescription>
            )}
            {record.refillOn && (
              <ItemDescription className={s.meta}>
                Refill {shelfDate(record.refillOn)}
              </ItemDescription>
            )}
          </>
        ) : (
          <>
            <ItemTitle className={s.amount}>
              {fill === null ? "—" : formatDose(remaining)}
            </ItemTitle>
            <ItemDescription className={s.units}>
              {remaining === 1 ? unit.unit : unit.units}
            </ItemDescription>
            {fill !== null && (
              <>
                <ItemMedia
                  aria-hidden="true"
                  className={s.gauge}
                  style={{ "--fill": `${fill * 100}%` } as CSSProperties}
                />
                <ItemDescription className={s.meta}>
                  {record.capacity != null
                    ? `Capacity ${formatDose(available)}`
                    : `of ${formatDose(available)} recorded`}
                  {over ? " · Above capacity" : ""}
                </ItemDescription>
              </>
            )}
            <CrateSignal row={row} warning={warning} />
            {reason && (
              <ItemDescription className={s.meta}>{reason}</ItemDescription>
            )}
          </>
        )}
        <Button
          className={s.manage}
          variant="ghost"
          onClick={onManage}
          aria-label={`Manage stock for ${med.name}`}
        >
          Manage <ArrowUpRight aria-hidden />
        </Button>
      </ItemContent>
      <ItemDescription className="sr-only" id={descriptionId}>
        {med.name} · {formatDose(med.strengthMg)} mg · {unit.label}.{" "}
        {back
          ? `Counted ${record.counted}, received ${record.received}, logged ${row.logged}.`
          : runway}
      </ItemDescription>
    </Item>
  );
}
