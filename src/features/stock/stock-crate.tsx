"use client";

import { useId, type CSSProperties } from "react";
import { CircleHelp, CloudCheck, PackageX, Rotate3d } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import { formatDay, formatDose, toLocalInput } from "@/lib/domain";
import { getMedicationType } from "@/features/medications/lib/medication-types";
import {
  dailyUsageText,
  isStockWarning,
  stockWarningBand,
  runwayText,
  type StockReading,
} from "./stock";
import { useCrateTurn } from "./use-crate-turn";
import { crateFill, cratePigment, monthCoverage } from "./stockroom-readings";
import poses from "./crate-poses.json";
import s from "./stock-crate.module.css";

function shelfDate(day: string) {
  return formatDay(day, { weekday: undefined, month: "short", day: "numeric" });
}
const placards = {
  "level-1": ["Level 1", "Low stock"],
  "level-2": ["Level 2", "Refill due"],
  "level-3": ["Level 3", "Refill watch"],
  empty: ["Empty", "No stock"],
  recount: ["Recount", "Check count"],
} as const;

function CrateSignal({ row }: { row: StockReading }) {
  const band = stockWarningBand(row);
  const alert = isStockWarning(row);
  if (!band || (!alert && band !== "empty" && band !== "recount")) return null;
  const [level, label] = placards[band];
  const Icon = band === "recount" ? CircleHelp : PackageX;
  return (
    <Badge
      className={s.placard}
      data-signal={band}
      data-alert={alert || undefined}
    >
      <Icon aria-hidden strokeWidth={2.75} />
      {band === "empty" ? (
        "Empty crate"
      ) : band === "recount" ? (
        "Recount needed"
      ) : (
        <>
          <ItemMedia className={s.warningLabel}>{label}</ItemMedia>
          <ItemMedia className={s.warningLevel} aria-label={level}>
            {level.replace("Level ", "L")}
          </ItemMedia>
        </>
      )}
    </Badge>
  );
}

/** Each angle is a real view of the same model. Scrubbing one shared atlas keeps
 * dozens of bins interactive without creating a WebGL context for each of them. */
export function StockCrate({
  row,
  scope,
  timeZone,
  onManage,
}: {
  row: StockReading;
  scope: string;
  timeZone: string;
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
  const { track, image, back, turn, press, move, release, guardClick } =
    useCrateTurn(
      atlas,
      "ph.crate-turn.v1." +
        encodeURIComponent(scope) +
        "/" +
        encodeURIComponent(med.id),
    );
  const descriptionId = useId();
  const unit = getMedicationType(med.form),
    remaining = Math.max(0, row.remaining);
  const supply =
    row.level === "recount"
      ? "Recount for estimate"
      : forecast.average === 0 && remaining > 0
        ? "No recent usage"
        : runwayText(forecast.daysLeft);
  const available = record.capacity ?? record.counted + record.received;
  const percentage =
    fill !== null && available > 0
      ? Math.round((remaining / available) * 100)
      : null;
  const unitLabel = remaining === 1 ? unit.unit : unit.units;
  const days = forecast.daysLeft;
  const initial = poses[0];
  const runway =
    days === null ? supply : days === 0 ? "No stock left" : `${supply} left`;
  const lastDelivery = record.lastDelivery;
  const stockStamp = record.refillOn
    ? "Refill · " + shelfDate(record.refillOn)
    : lastDelivery &&
        Date.parse(lastDelivery.at) >= Date.parse(record.countedAt)
      ? "Received · " +
        shelfDate(toLocalInput(lastDelivery.at, timeZone).slice(0, 10))
      : "Counted · " +
        shelfDate(toLocalInput(record.countedAt, timeZone).slice(0, 10));
  return (
    <Item
      className={s.crate}
      data-level={row.level}
      ref={track}
      onPointerDown={press}
      onPointerMove={move}
      onPointerUp={release}
      onPointerCancel={(e) => release(e, true)}
      onLostPointerCapture={(e) => release(e, true)}
      onClickCapture={guardClick}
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
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
              e.preventDefault();
              turn(e.key === "ArrowLeft" ? -1 : 1);
            }
          }}
          onClick={(e) => {
            e.currentTarget.focus({ preventScroll: true });
            onManage();
          }}
        >
          <ItemMedia aria-hidden="true" className={s.art} />
          <ItemMedia aria-hidden="true" className={s.tag}>
            <ItemMedia className={s.faceFront}>
              <ItemMedia className={s.prepRow}>
                <ItemMedia className={s.prep}>
                  {formatDose(med.strengthMg)}mg
                  {med.archived ? " · Benched" : ""}
                </ItemMedia>
                <CloudCheck
                  className={s.check}
                  strokeWidth={3.66}
                  aria-hidden
                />
              </ItemMedia>
              <ItemMedia className={s.name}>{med.name}</ItemMedia>
              <ItemMedia className={s.stockStamp}>{stockStamp}</ItemMedia>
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
        <CrateSignal row={row} />
        <ItemContent className={s.plate}>
          <ItemTitle className={s.caption}>Usage</ItemTitle>
          <ItemTitle className={s.rate}>
            {dailyUsageText(forecast.average, unit.units)}
          </ItemTitle>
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
        </ItemContent>
        {(record.location || record.refillOn) && (
          <ItemContent className={s.plate}>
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
          </ItemContent>
        )}
      </ItemContent>
      <ItemContent
        className={`${s.instrument} ${s.forward}`}
        aria-hidden={back}
        inert={back}
      >
        <CrateSignal row={row} />
        <ItemContent className={s.plate}>
          <ItemTitle className={s.caption}>
            {record.capacity != null ? "Capacity" : "Capacity · count basis"}
          </ItemTitle>
          <ItemTitle className={s.amount}>
            <ItemMedia>{fill === null ? "—" : formatDose(remaining)}</ItemMedia>
            <ItemMedia className={s.denominator}>
              / {formatDose(available)}
            </ItemMedia>
            <ItemMedia className={s.units}>{unitLabel}</ItemMedia>
          </ItemTitle>
          <ItemMedia className={s.meter}>
            <ItemMedia
              aria-hidden
              className={s.gauge}
              style={{ "--segments": (fill ?? 0) * 12 } as CSSProperties}
            >
              {Array.from({ length: 12 }, (_, i) => (
                <ItemMedia key={i} style={{ "--i": i } as CSSProperties} />
              ))}
            </ItemMedia>
            <ItemMedia
              aria-label={
                percentage === null ? "Percentage unavailable" : undefined
              }
            >
              {percentage === null ? "—" : percentage + "%"}
            </ItemMedia>
          </ItemMedia>
          <ItemDescription className={s.meta}>{runway}</ItemDescription>
        </ItemContent>
      </ItemContent>
      <ItemDescription className="sr-only" id={descriptionId}>
        {med.name} · {formatDose(med.strengthMg)} mg · {unit.label}.{" "}
        {back
          ? `Counted ${record.counted}, received ${record.received}, logged ${row.logged}.`
          : stockStamp + ". " + runway}
      </ItemDescription>
    </Item>
  );
}
