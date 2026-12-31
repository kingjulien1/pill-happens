"use client";

import { useId, type CSSProperties } from "react";
import {
  Flag,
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
import { useCrateTurn } from "./use-crate-turn";
import {
  crateFill,
  cratePigment,
  monthCoverage,
  stockAmount,
} from "./stockroom-readings";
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
  const fill = crateFill(row);
  const coverage = monthCoverage(row);
  const stage =
    coverage === null
      ? "closed"
      : coverage === 0
        ? 0
        : coverage >= 1
          ? 6
          : Math.max(1, Math.floor(coverage * 6));
  const atlas = `/stockroom/crate-${stage}.webp`;
  const { track, image, back, turn, press, move, release, skipClick } =
    useCrateTurn(atlas);
  const descriptionId = useId();
  const warning = !med.archived && isStockWarning(row);
  const unit = getMedicationType(med.form),
    remaining = Math.max(0, row.remaining);
  const supply =
    row.level === "recount"
      ? "Recount for estimate"
      : forecast.average === 0 && remaining > 0
        ? "No recent usage"
        : runwayText(forecast.daysLeft);
  const reason =
    warning && row.level === "low"
      ? row.belowLead && row.remaining > record.threshold
        ? `${record.leadDays}-day refill lead`
        : `Warning at ${stockAmount(record.threshold, med)}`
      : null;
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
      ref={track}
      data-back={back}
      style={{ "--pigment": cratePigment(med) + "deg" } as CSSProperties}
      aria-label={`${med.name} stock crate`}
    >
      <ItemContent className={s.carriage}>
        <Button
          ref={image}
          variant="ghost"
          data-crate-actor
          className={s.actor}
          aria-label={`Manage stock for ${med.name}`}
          aria-haspopup="dialog"
          aria-describedby={descriptionId}
          style={
            {
              "--art": `url('${atlas}')`,
              "--poster": `url('/stockroom/crate-${stage}-faces.webp')`,
              "--tag-x": `${initial.x}%`,
              "--tag-y": `${initial.y}%`,
              "--tag-width": `${initial.width}%`,
              "--tag-height": `${initial.height}%`,
              "--project": `matrix(${initial.matrix.join(",")},0,0)`,
            } as CSSProperties
          }
          onPointerDown={press}
          onPointerMove={move}
          onPointerUp={(e) => release(e)}
          onPointerCancel={(e) => release(e, true)}
          onLostPointerCapture={(e) => release(e, true)}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
              e.preventDefault();
              turn(e.key === "ArrowLeft" ? -1 : 1);
            }
          }}
          onClick={(e) => {
            if (!skipClick.current || e.detail === 0) {
              e.currentTarget.focus({ preventScroll: true });
              onManage();
            }
          }}
        >
          <ItemMedia aria-hidden="true" className={s.art} />
          <ItemMedia aria-hidden="true" className={s.tag}>
            <ItemMedia className={s.faceFront}>
              <ItemMedia className={s.prepRow}>
                <ItemMedia className={s.prep}>
                  {formatDose(med.strengthMg)} mg · {unit.label}
                </ItemMedia>
                {med.archived && (
                  <ItemMedia className={s.flag}>
                    <Flag aria-hidden />
                    Benched
                  </ItemMedia>
                )}
              </ItemMedia>
              <ItemMedia className={s.name}>{med.name}</ItemMedia>
              <ItemMedia className={s.runway}>
                <Timer aria-hidden />
                {runway}
              </ItemMedia>
              <ItemMedia className={s.monthScale}>
                <ItemMedia
                  className={s.monthBar}
                  data-unknown={days === null || undefined}
                  style={
                    {
                      "--coverage": `${Math.min(1, (days ?? 0) / 30) * 100}%`,
                    } as CSSProperties
                  }
                />
                <ItemMedia>30 days</ItemMedia>
              </ItemMedia>
            </ItemMedia>
            <ItemMedia className={s.faceBack}>
              <ItemMedia className={s.name}>{med.name}</ItemMedia>
              <ItemMedia className={s.manifest}>
                Count {formatDose(record.counted)} · In{" "}
                {formatDose(record.received)}
              </ItemMedia>
            </ItemMedia>
          </ItemMedia>
        </Button>
        <Button
          className={s.turnHint}
          variant="ghost"
          aria-label={`Turn ${med.name} crate`}
          aria-pressed={back}
          onClick={() => turn()}
        >
          <Rotate3d aria-hidden /> Swipe to turn
        </Button>
      </ItemContent>
      <ItemContent
        className={`${s.instrument} ${s.reverse}`}
        aria-hidden={!back}
        inert={!back}
      >
        <ItemTitle className={s.rate}>
          {dailyUsageText(forecast.average, unit.units)}
        </ItemTitle>
        {record.location && (
          <ItemDescription className={s.location}>
            {record.location}
          </ItemDescription>
        )}
        <ItemContent className={s.observed}>
          <ItemDescription>
            {forecast.loggedDays} logged{" "}
            {forecast.loggedDays === 1 ? "day" : "days"}
          </ItemDescription>
          <ItemDescription>
            {forecast.observed} observed{" "}
            {forecast.observed === 1 ? "day" : "days"}
          </ItemDescription>
        </ItemContent>
        <ItemDescription className={s.meta}>
          {stockAmount(row.logged, med)} since count
        </ItemDescription>
        {record.refillOn && (
          <ItemDescription className={s.meta}>
            Refill {shelfDate(record.refillOn)}
          </ItemDescription>
        )}
      </ItemContent>
      <ItemContent
        className={`${s.instrument} ${s.forward}`}
        aria-hidden={back}
        inert={back}
      >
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
                ? `${Math.round(100 * (available > 0 ? remaining / available : 0))}% of ${formatDose(available)} capacity`
                : `of ${formatDose(available)} recorded`}
              {over ? " · Above capacity" : ""}
            </ItemDescription>
          </>
        )}
        <ItemMedia className={s.signal}>
          <CrateSignal row={row} warning={warning} />
          {warning && <ItemMedia aria-hidden className={s.beacon} />}
        </ItemMedia>
        {reason && (
          <ItemDescription className={s.meta}>{reason}</ItemDescription>
        )}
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
