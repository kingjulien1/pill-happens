"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, PackageOpen } from "lucide-react";
import { PageHeading } from "@/components/layout/page-heading";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { dayKey, formatDay, formatDose } from "@/lib/domain";
import { useJournal } from "@/providers/journal-provider";
import { stockAmount, usageReport } from "./stockroom-readings";
import s from "./stock-backroom.module.css";

const shortDate = (day: string) =>
  formatDay(day, { weekday: undefined, month: "short", day: "numeric" });
function noun(n: number, one: string, many = one + "s") {
  return `${n} ${n === 1 ? one : many}`;
}
export function StockBackroom() {
  const { data, now } = useJournal();
  const [period, setPeriod] = useState<"7" | "28">("28"),
    [selection, setSelection] = useState("");
  const [pickedDay, setPickedDay] = useState("");
  const today = data && now ? dayKey(now, data.settings.timezone) : null;
  const report = useMemo(
    () =>
      data && today
        ? usageReport(
            data.medications,
            data.intakes,
            today,
            data.settings.timezone,
            period === "7" ? 7 : 28,
          )
        : null,
    [data, today, period],
  );
  if (!report) return null;
  const { ranked, activity } = report,
    displayed = ranked.slice(0, 5);
  const current = displayed.find((r) => r.med.id === selection) ?? displayed[0];
  const total = activity.reduce((n, r) => n + r.entries, 0);
  const busiest = activity.reduce((a, b) => (a.entries >= b.entries ? a : b));
  const ceiling = Math.max(2, Math.ceil(busiest.entries / 2) * 2);
  const chosen = activity.find((d) => d.day === pickedDay) ?? busiest;
  const max = ranked[0]?.entries ?? 0,
    perCarton = Math.max(1, Math.ceil(max / 15));
  const columns = Math.max(1, Math.ceil(max / perCarton / 5));
  return (
    <ItemContent className={s.page}>
      <Button
        className={s.returnLink}
        variant="ghost"
        navigation
        render={<Link href="/stock" />}
      >
        <ArrowLeft aria-hidden />
        Medication stock
      </Button>
      <PageHeading
        className={s.header}
        title="Back Room"
        subtitle={
          <ItemDescription>
            {shortDate(activity[0].day)} –{" "}
            {shortDate(activity[activity.length - 1].day)} · Completed tracking
            days
          </ItemDescription>
        }
        actions={
          <ToggleGroup
            aria-label="Usage period"
            className={s.period}
            value={[period]}
            onValueChange={(v) => {
              if (v[0]) setPeriod(v[0]);
            }}
          >
            <ToggleGroupItem value="7" aria-label="Last 7 completed days">
              7 days
            </ToggleGroupItem>
            <ToggleGroupItem value="28" aria-label="Last 28 completed days">
              28 days
            </ToggleGroupItem>
          </ToggleGroup>
        }
      />
      <ItemContent
        role="region"
        aria-labelledby="usage-title"
        className={s.section}
      >
        <ItemTitle role="heading" aria-level={2} id="usage-title">
          Most frequently logged
        </ItemTitle>
        <ItemDescription className={s.caption}>
          {noun(total, "intake log")} across {noun(ranked.length, "medication")}
          {ranked.length > 5 ? " · Top five shown" : ""}
        </ItemDescription>
        {current ? (
          <>
            <ItemContent className={s.yard}>
              {displayed.map((row) => {
                const n = Math.ceil(row.entries / perCarton);
                return (
                  <Button
                    key={row.med.id}
                    variant="ghost"
                    className={s.pallet}
                    aria-pressed={row === current}
                    aria-label={`${row.med.name}, ${formatDose(row.med.strengthMg)} mg, ${noun(row.entries, "log")}, ${stockAmount(row.quantity, row.med)} used`}
                    onClick={() => setSelection(row.med.id)}
                  >
                    <ItemMedia
                      className={s.stack}
                      aria-hidden="true"
                      style={{
                        gridTemplateColumns: `repeat(${columns},minmax(0,1fr))`,
                      }}
                    >
                      {Array.from({ length: n }, (_, i) => (
                        <ItemMedia
                          key={i}
                          className={s.carton}
                          style={{
                            gridColumn: (i % columns) + 1,
                            gridRow: 5 - Math.floor(i / columns),
                            width: `${Math.min(1, (row.entries - i * perCarton) / perCarton) * 100}%`,
                          }}
                        />
                      ))}
                    </ItemMedia>
                    <ItemMedia className={s.count}>{row.entries}</ItemMedia>
                    <ItemMedia className={s.med}>{row.med.name}</ItemMedia>
                  </Button>
                );
              })}
            </ItemContent>
            <ItemDescription className={s.legend}>
              Each full carton = {noun(perCarton, "log")}
            </ItemDescription>
            <ItemDescription className={s.selection} aria-live="polite">
              {current.med.name} · {formatDose(current.med.strengthMg)} mg —{" "}
              {stockAmount(current.quantity, current.med)} used in{" "}
              {noun(current.entries, "log")}.
            </ItemDescription>
          </>
        ) : (
          <ItemDescription className={s.empty}>
            <PackageOpen aria-hidden /> No intake logs for current preparations
            in these {period} completed days.
          </ItemDescription>
        )}
      </ItemContent>
      <ItemContent
        role="region"
        aria-labelledby="activity-title"
        className={s.section}
      >
        <ItemTitle role="heading" aria-level={2} id="activity-title">
          Daily activity
        </ItemTitle>
        <ItemDescription className={s.caption}>
          {activity.filter((day) => day.entries > 0).length} of {period} days
          with logged use
        </ItemDescription>
        <ItemContent className={s.plotArea}>
          <ItemContent className={s.scale} aria-hidden="true">
            <ItemMedia>{ceiling}</ItemMedia>
            <ItemMedia>{ceiling / 2}</ItemMedia>
            <ItemMedia>0</ItemMedia>
          </ItemContent>
          <ItemContent className={s.dayPlot}>
            {activity.map((d) => (
              <ItemMedia
                key={d.day}
                aria-hidden="true"
                className={s.day}
                data-empty={!d.entries || undefined}
                data-selected={chosen === d || undefined}
                style={{ height: `${(100 * d.entries) / ceiling}%` }}
              />
            ))}
            <Input
              className={s.scrubber}
              type="range"
              min={0}
              max={activity.length - 1}
              step={1}
              value={activity.indexOf(chosen)}
              aria-label="Explore daily logs"
              aria-valuetext={`${shortDate(chosen.day)}, ${noun(chosen.entries, "log")}`}
              onChange={(e) =>
                setPickedDay(activity[e.currentTarget.valueAsNumber].day)
              }
            />
          </ItemContent>
        </ItemContent>
        <ItemContent className={s.axis}>
          <ItemDescription>{shortDate(activity[0].day)}</ItemDescription>
          <ItemDescription>
            {shortDate(activity[activity.length - 1].day)}
          </ItemDescription>
        </ItemContent>
        <ItemDescription className={s.selection}>
          {shortDate(chosen.day)} · {noun(chosen.entries, "log")}
          {chosen.entries > 0 && chosen.entries === busiest.entries
            ? " · Peak day"
            : ""}
        </ItemDescription>
      </ItemContent>
    </ItemContent>
  );
}
