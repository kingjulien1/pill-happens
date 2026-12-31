"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Warehouse, PackageOpen, Forklift } from "lucide-react";
import { PageEmptyState } from "@/components/layout/page-heading";
import { DialogSubsection } from "@/components/dialogs/dialog-subsection";
import { ResponsiveModal } from "@/components/dialogs/responsive-modal";
import { Button } from "@/components/ui/button";
import {
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useJournal } from "@/providers/journal-provider";
import { dayKey, formatDose, type Medication } from "@/lib/domain";
import { getMedicationType } from "@/features/medications/lib/medication-types";
import { stockList, type StockReading } from "./stock";
import { CheckInSubmitButton } from "@/features/check-ins/check-in-submit-button";
import { StockPanel } from "./stock-panel";
import {
  productionLines,
  monthCoverage,
  usageReport,
} from "./stockroom-readings";
import { StockCrate } from "./stock-crate";
import s from "./stock-page.module.css";

const ranks = { high: 0, standard: 1, low: 2 };
function compareRows(a: StockReading, b: StockReading) {
  return (
    ranks[a.record.priority ?? "standard"] -
      ranks[b.record.priority ?? "standard"] ||
    (a.forecast.daysLeft ?? Infinity) - (b.forecast.daysLeft ?? Infinity) ||
    a.med.name.localeCompare(b.med.name)
  );
}
function prep(med: Medication) {
  return `${formatDose(med.strengthMg)} mg · ${getMedicationType(med.form).label}${med.archived ? " · Benched" : ""}`;
}

export function StockPage() {
  const { data, now, busy, notificationScope } = useJournal();
  const [dialog, setDialog] = useState(false),
    [selected, setSelected] = useState(""),
    [editing, setEditing] = useState(false),
    [startWithCount, setStartWithCount] = useState(false);
  const opener = useRef<HTMLElement | null>(null);
  const readings =
    data && now ? stockList(data, now.getTime(), true) : undefined;
  const rows = useMemo(
    () => (readings ?? []).slice().sort(compareRows),
    [readings],
  );
  const medications = useMemo(
    () =>
      (data?.medications ?? [])
        .slice()
        .sort(
          (a, b) => a.name.localeCompare(b.name) || a.strengthMg - b.strengthMg,
        ),
    [data?.medications],
  );
  const today = data && now ? dayKey(now, data.settings.timezone) : null;
  const preview = useMemo(
    () =>
      data && today
        ? usageReport(
            data.medications,
            data.intakes,
            today,
            data.settings.timezone,
            7,
          )
        : null,
    [data, today],
  );
  if (!data || !now || !preview) return null;
  const totalLogs = preview.activity.reduce((n, d) => n + d.entries, 0);
  const peakLogs = Math.max(1, ...preview.activity.map((d) => d.entries));

  const lines = productionLines(rows);
  const fullyStocked = rows.filter((row) => monthCoverage(row) === 1).length;
  const current = medications.find((m) => m.id === selected);
  const isNewCount = (id: string) => !!id && !rows.some((r) => r.med.id === id);
  function open(id = "") {
    opener.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    setSelected(id);
    setEditing(false);
    setStartWithCount(false);
    setDialog(true);
  }
  const options = medications.map((m) => ({
    value: m.id,
    label: `${m.name} · ${prep(m)}`,
  }));
  return (
    <ItemContent className={s.page}>
      <ItemActions className={s.desk}>
        <CheckInSubmitButton
          label="Update stock"
          detail="Count or receive a delivery"
          className={s.heroAction}
          disabled={!medications.length || busy}
          onClick={() => open()}
        />
        <Button
          navigation
          render={<Link href="/stock/back-room" />}
          variant="ghost"
          className={s.backLink}
          aria-label="Open Back Room"
          title="Open Back Room"
        >
          <Warehouse aria-hidden />
        </Button>
      </ItemActions>
      <ItemContent
        className={s.shelf}
        role="region"
        aria-labelledby="shelf-title"
      >
        <ItemContent className={s.sectionHead}>
          <ItemTitle role="heading" aria-level={2} id="shelf-title">
            <Forklift aria-hidden /> Storage shelves
          </ItemTitle>
          <ItemDescription className={s.fullCount}>
            <strong>{fullyStocked}</strong>/{rows.length} fully stocked
          </ItemDescription>
        </ItemContent>
        <ItemDescription className={s.keyText}>
          A full crate covers 30 days at your logged pace. A closed lid means
          the estimate is pending. Tap to update stock or swipe to see usage.
        </ItemDescription>
        {lines.map(([label, group]) => (
          <fieldset className={s.line} key={label}>
            <legend className={s.lineHeading}>
              <ItemMedia role="heading" aria-level={3}>
                {label}
              </ItemMedia>
              <ItemMedia>
                {group.length} {group.length === 1 ? "crate" : "crates"}
              </ItemMedia>
            </legend>
            <ItemGroup
              className={s.bins}
              aria-label={`${label} production line`}
            >
              {group.map((row) => (
                <StockCrate
                  key={notificationScope + "/" + row.med.id}
                  scope={notificationScope}
                  timeZone={data.settings.timezone}
                  row={row}
                  onManage={() => open(row.med.id)}
                />
              ))}
            </ItemGroup>
          </fieldset>
        ))}
        {!medications.length ? (
          <PageEmptyState
            className={s.empty}
            icon={<PackageOpen />}
            title="Your first shelf"
          >
            <ItemDescription>
              Add a medication, then count what you have on hand.
            </ItemDescription>
            <Button
              navigation
              render={<Link href="/medications" />}
              variant="outline"
            >
              Open medications <ArrowUpRight aria-hidden />
            </Button>
          </PageEmptyState>
        ) : !rows.length ? (
          <ItemContent className={s.emptyLine}>
            <ItemTitle>No counted crates yet</ItemTitle>
            <ItemDescription>
              Choose a medication in Update stock to make its first count.
            </ItemDescription>
          </ItemContent>
        ) : null}
      </ItemContent>
      <Button
        navigation
        render={<Link href="/stock/back-room" />}
        variant="ghost"
        className={s.preview}
      >
        <ItemMedia className={s.histogram} aria-hidden="true">
          {preview.activity.map((d) => (
            <ItemMedia
              key={d.day}
              style={{
                height: d.entries
                  ? 15 + (85 * d.entries) / peakLogs + "%"
                  : "2px",
              }}
            />
          ))}
        </ItemMedia>
        <ItemMedia className={s.previewCopy}>
          <ItemMedia>Last 7 completed days</ItemMedia>
          <strong>Back Room</strong>
          <ItemMedia>
            {totalLogs} logged {totalLogs === 1 ? "intake" : "intakes"} ·{" "}
            {preview.ranked.length}{" "}
            {preview.ranked.length === 1 ? "preparation" : "preparations"}
          </ItemMedia>
        </ItemMedia>
        <ArrowUpRight aria-hidden />
      </Button>
      <ResponsiveModal
        open={dialog}
        onOpenChange={setDialog}
        title="Update stock"
        headerVariant="medication"
        headerIcon={<PackageOpen />}
        showFooterNavigation={false}
        interactionLocked={busy}
        initialFocus={
          startWithCount
            ? () =>
                document.querySelector<HTMLInputElement>(
                  '[role="dialog"] input[name="quantity"]',
                ) ?? true
            : undefined
        }
        returnFocus={() =>
          opener.current?.isConnected
            ? opener.current
            : (document.querySelector<HTMLButtonElement>(`.${s.heroAction}`) ??
              false)
        }
      >
        <ItemContent className={s.dialog}>
          <DialogSubsection
            caption="Medication"
            detail={current ? getMedicationType(current.form).label : undefined}
            abbreviate={false}
          >
            <Select
              items={options}
              value={selected || null}
              disabled={editing || busy}
              onValueChange={(v) => {
                setSelected(v ?? "");
                setStartWithCount(isNewCount(v ?? ""));
                setEditing(isNewCount(v ?? ""));
              }}
            >
              <SelectTrigger className={s.select} aria-label="Medication">
                <SelectValue placeholder="Choose a medication" />
              </SelectTrigger>
              <SelectContent alignItemWithTrigger={false}>
                {() =>
                  options.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))
                }
              </SelectContent>
            </Select>
          </DialogSubsection>
          {current && (
            <StockPanel
              key={current.id}
              med={current}
              initialCount={startWithCount}
              onEditing={setEditing}
            />
          )}
        </ItemContent>
      </ResponsiveModal>
    </ItemContent>
  );
}
