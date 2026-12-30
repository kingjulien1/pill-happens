"use client";
import { useMemo, useState } from "react";
import { Boxes, ChartNoAxesColumnIncreasing } from "lucide-react";
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { formatDose, type AppData } from "@/lib/domain";
import { stockAmount, usageLedger } from "./stockroom-readings";
import s from "./stock-page.module.css";

export function StockBackroom({
  data,
  today,
}: {
  data: AppData;
  today: string;
}) {
  const [period, setPeriod] = useState<"7" | "28">("28");
  const rows = useMemo(
    () =>
      usageLedger(
        data.medications,
        data.intakes,
        today,
        data.settings.timezone,
        period === "7" ? 7 : 28,
      ),
    [data.medications, data.intakes, today, data.settings.timezone, period],
  );
  // Give every pallet the same scale; one carton holds up to one eighteenth of the busiest line.
  const logsPerCarton = Math.max(1, Math.ceil((rows[0]?.entries ?? 0) / 18));
  const total = rows.reduce((n, r) => n + r.entries, 0);
  return (
    <ItemContent
      role="region"
      aria-labelledby="backroom-title"
      className={s.backroom}
    >
      <ItemContent className={s.sectionHead}>
        <ItemTitle role="heading" aria-level={2} id="backroom-title">
          <Boxes aria-hidden /> Back room
        </ItemTitle>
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
      </ItemContent>
      <ItemDescription className={s.ledgerLead}>
        {rows.length > 5
          ? "5 most frequently logged"
          : "Most frequently logged"}
      </ItemDescription>
      {rows.length > 0 ? (
        <>
          <ItemDescription className={s.ledgerMeta}>
            {total} total {total === 1 ? "entry" : "entries"} across{" "}
            {rows.length} {rows.length === 1 ? "medication" : "medications"} ·{" "}
            {period} completed days
          </ItemDescription>
          <ItemGroup
            className={s.ledger}
            aria-label="Medication usage ranked by logged entries"
          >
            {rows.slice(0, 5).map((r) => (
              <Item className={s.ledgerLine} key={r.med.id}>
                <ItemContent className={s.chartLabel}>
                  <ItemTitle>{r.med.name}</ItemTitle>
                  <ItemDescription>
                    {formatDose(r.med.strengthMg)} mg ·{" "}
                    {stockAmount(r.quantity, r.med)} used
                  </ItemDescription>
                </ItemContent>
                <ItemMedia className={s.chartBay} aria-hidden="true">
                  {Array.from(
                    { length: Math.ceil(r.entries / logsPerCarton) },
                    (_, i) => (
                      <ItemMedia
                        key={i}
                        className={s.carton}
                        style={{
                          gridColumn: (i % 6) + 1,
                          gridRow: 3 - Math.floor(i / 6),
                          width: `${Math.min(1, (r.entries - i * logsPerCarton) / logsPerCarton) * 100}%`,
                        }}
                      />
                    ),
                  )}
                </ItemMedia>
                <ItemTitle className={s.chartValue}>
                  {r.entries} {r.entries === 1 ? "log" : "logs"}
                </ItemTitle>
              </Item>
            ))}
          </ItemGroup>
          <ItemDescription className={s.ledgerNote}>
            One full carton represents {logsPerCarton}{" "}
            {logsPerCarton === 1 ? "log" : "logs"}. Quantities use each
            medication’s current strength and form.
          </ItemDescription>
        </>
      ) : (
        <ItemDescription className={s.ledgerEmpty}>
          <ChartNoAxesColumnIncreasing aria-hidden /> No use logged for current
          preparations in these {period} completed days.
        </ItemDescription>
      )}
    </ItemContent>
  );
}
