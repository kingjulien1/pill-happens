"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CirclePlus,
  PackageOpen,
  Search,
  Siren,
  Warehouse,
  ArrowRight,
} from "lucide-react";
import { PageEmptyState, PageHeading } from "@/components/layout/page-heading";
import { DialogSubsection } from "@/components/dialogs/dialog-subsection";
import { ResponsiveModal } from "@/components/dialogs/responsive-modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { Toggle } from "@/components/ui/toggle";
import { useJournal } from "@/providers/journal-provider";
import { formatDose, type Medication } from "@/lib/domain";
import { getMedicationType } from "@/features/medications/lib/medication-types";
import {
  getMedicationCategories,
  getMedicationCategory,
} from "@/features/medications/lib/medication-categories";
import {
  isStockWarning,
  stockWarningTitle,
  stockList,
  type StockReading,
} from "./stock";
import { StockPanel } from "./stock-panel";
import { productionLines, stockAmount } from "./stockroom-readings";
import { StockCrate } from "./stock-crate";
import s from "./stock-page.module.css";

const ranks = { high: 0, standard: 1, low: 2 };
const severity = { empty: 0, recount: 1, low: 2, ready: 3 };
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
  const { data, now, busy } = useJournal();
  const [dialog, setDialog] = useState(false),
    [selected, setSelected] = useState(""),
    [editing, setEditing] = useState(false),
    [startWithCount, setStartWithCount] = useState(false);
  const [keyOpen, setKeyOpen] = useState(false);
  const [beaconsPaused, setBeaconsPaused] = useState(false);
  const [query, setQuery] = useState(""),
    [includeBenched, setIncludeBenched] = useState(false);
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
  if (!data || !now) return null;

  const visible = (med: Medication) => includeBenched || !med.archived;
  const needle = query.trim().toLocaleLowerCase();
  const matches = (med: Medication, location = "") =>
    [
      med.name,
      med.activeIngredient,
      location,
      ...getMedicationCategories(med).map(
        (c) => getMedicationCategory(c).label,
      ),
    ].some((v) => v?.toLocaleLowerCase().includes(needle));
  const isFlagged = (r: StockReading) => !r.med.archived && isStockWarning(r);
  const warnings = rows
    .filter(isFlagged)
    .sort((a, b) => severity[a.level] - severity[b.level] || compareRows(a, b));
  const shelf = rows.filter(
    (r) => visible(r.med) && matches(r.med, r.record.location),
  );
  const lines = productionLines(shelf);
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
    <ItemContent
      className={s.page}
      data-beacons-paused={beaconsPaused || undefined}
    >
      <PageHeading
        className={s.hero}
        title="Medication stock"
        titleClassName={s.heroTitle}
        subtitle={
          <ItemDescription className={s.heroStats}>
            {rows.filter((r) => visible(r.med)).length} tracked ·{" "}
            {warnings.length
              ? `${warnings.length} to check`
              : "No stock warnings"}
          </ItemDescription>
        }
      >
        {medications.length > 0 && (
          <Button
            variant="secondary"
            className={s.heroAction}
            onClick={() => open()}
          >
            <CirclePlus aria-hidden />
            Update stock
          </Button>
        )}
        <Button
          navigation
          render={<Link href="/stock/back-room" />}
          variant="ghost"
          className={s.backLink}
        >
          Back Room
          <ArrowRight aria-hidden />
        </Button>
      </PageHeading>
      {warnings.length > 0 && (
        <ItemContent
          className={s.warningBay}
          role="region"
          aria-labelledby="warning-title"
        >
          <ItemContent className={s.sectionHead}>
            <ItemTitle id="warning-title" role="heading" aria-level={2}>
              <Siren aria-hidden />
              Stock warnings
            </ItemTitle>
            <ItemDescription>{warnings.length} to check</ItemDescription>
          </ItemContent>
          <ItemContent className={s.alertList}>
            {warnings.map((row) => (
              <Button
                variant="ghost"
                className={s.alert}
                key={row.med.id}
                onClick={() => open(row.med.id)}
                aria-label={`Review stock warning for ${row.med.name}`}
              >
                <ItemMedia className={s.alertName}>{row.med.name}</ItemMedia>
                <ItemMedia className={s.alertReason}>
                  {row.level === "empty"
                    ? "Empty crate"
                    : stockWarningTitle(row)}
                  {row.level === "low"
                    ? ` · ${stockAmount(Math.max(0, row.remaining), row.med)}`
                    : ""}
                </ItemMedia>
                <ArrowUpRight aria-hidden />
              </Button>
            ))}
          </ItemContent>
        </ItemContent>
      )}
      <ItemContent
        className={s.shelf}
        role="region"
        aria-labelledby="shelf-title"
      >
        <ItemContent className={s.sectionHead}>
          <ItemTitle role="heading" aria-level={2} id="shelf-title">
            <Warehouse aria-hidden />
            Storage shelves
          </ItemTitle>
          <Button
            className={s.keyButton}
            variant="ghost"
            aria-expanded={keyOpen}
            aria-controls="stock-key"
            onClick={() => setKeyOpen((v) => !v)}
          >
            Shelf key
          </Button>
        </ItemContent>
        {keyOpen && (
          <ItemContent id="stock-key" className={s.keyText}>
            <ItemDescription>
              Cartons show the share of crate capacity remaining, or the share
              of counted stock and deliveries when capacity is unset. A beacon
              marks more than seven units on hand. Tap a crate, or hold and
              release, to read its inventory slip.
            </ItemDescription>
            <Toggle
              className={s.bench}
              aria-label="Pause beacon motion"
              pressed={beaconsPaused}
              onPressedChange={setBeaconsPaused}
            >
              Pause beacon motion
            </Toggle>
          </ItemContent>
        )}
        {medications.length > 0 && (
          <ItemActions className={s.controls}>
            <ItemContent className={s.search}>
              <Search aria-hidden />
              <Input
                name="stock-search"
                type="search"
                aria-label="Find medication or storage location"
                placeholder="Find medication or location…"
                autoComplete="off"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </ItemContent>
            {medications.some((m) => m.archived) && (
              <Toggle
                className={s.bench}
                pressed={includeBenched}
                onPressedChange={setIncludeBenched}
              >
                Include benched
              </Toggle>
            )}
          </ItemActions>
        )}
        {lines.map(([label, group]) => (
          <ItemContent className={s.line} key={label}>
            <ItemContent className={s.lineHeading}>
              <ItemTitle role="heading" aria-level={3}>
                {label}
              </ItemTitle>
              <ItemDescription>
                {group.length} {group.length === 1 ? "crate" : "crates"}
              </ItemDescription>
            </ItemContent>
            <ItemGroup
              className={s.bins}
              aria-label={`${label} production line`}
            >
              {group.map((row) => (
                <StockCrate
                  key={row.med.id}
                  row={row}
                  onManage={() => open(row.med.id)}
                />
              ))}
            </ItemGroup>
          </ItemContent>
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
        ) : !shelf.length ? (
          <ItemContent className={s.emptyLine}>
            <ItemTitle>
              {needle ? "No matching crates" : "No counted crates on this line"}
            </ItemTitle>
            <ItemDescription>
              {needle
                ? "Try a medication, category, or storage location."
                : "Choose a medication in Update stock to make its first count."}
            </ItemDescription>
            {needle && (
              <Button
                variant="ghost"
                className={s.keyButton}
                onClick={() => setQuery("")}
              >
                Clear search
              </Button>
            )}
          </ItemContent>
        ) : null}
      </ItemContent>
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
