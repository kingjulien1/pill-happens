"use client";

import dynamic from "next/dynamic";
import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, Moon, PencilLine, Sunrise } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { ResponsiveModal } from "@/components/dialogs/responsive-modal";
import { useJournal } from "@/providers/journal-provider";
import {
  canCheckIn,
  checkInForDay,
  type DailyCheckInPeriod,
} from "@/features/check-ins/lib/daily-check-in";
import { DailyMoodIcon } from "@/features/check-ins/daily-mood-icon";
import { toast } from "@/features/notifications/journal-toast";
import { formatDay } from "@/lib/domain";
import {
  checkInFields,
  periodTitle,
  type CheckInField,
} from "./lib/check-in-fields";
import { BookendGlobe } from "./journal-bookend-globe";
import s from "./journal-bookend.module.css";

const CheckInForm = dynamic(() =>
  import("@/features/check-ins/check-in-form").then((m) => m.CheckInForm),
);
const sources = {
  read: "From report",
  calculated: "Calculated",
  partial: "Partial estimate",
  entered: "Edited by you",
  kept: "From draft",
  personal: "Your entry",
  missing: "Manual entry",
};
type Edit = { previous: string | number | null; text: string };

export function JournalBookend({
  day,
  period,
}: {
  day: string;
  period: DailyCheckInPeriod;
}) {
  const { data, now, mutate, refresh, busy } = useJournal();
  const entry = checkInForDay(data?.dailyCheckIns, day, period);
  const fields = checkInFields(entry);
  const morning = period === "morning",
    title = periodTitle[period],
    Icon = morning ? Sunrise : Moon;
  const [expanded, setExpanded] = useState(false),
    [adding, setAdding] = useState(false),
    [edit, setEdit] = useState<Edit | null>(null);
  const [error, setError] = useState(""),
    [target, setTarget] = useState<{ key: string } | null>(null);
  const panel = useRef<HTMLElement>(null),
    opener = useRef<HTMLButtonElement>(null),
    saving = useRef(false);
  const id = useId();
  const sleepMinutes = entry?.morningSleep?.totalSleepMinutes;
  useEffect(() => {
    const node = panel.current;
    if (!node) return;
    const reveal = (key: string) => {
      setExpanded(key !== "section");
      setTarget({ key });
    };
    const handle = (e: Event) => reveal((e as CustomEvent<string>).detail);
    node.addEventListener("journal:check-in-field", handle);
    if (
      node.closest("[data-journal-entry-page]") &&
      !node.closest('[role="dialog"]')
    ) {
      const q = new URLSearchParams(location.search);
      if (q.get("checkIn") === period) reveal(q.get("field") ?? "section");
    }
    return () => node.removeEventListener("journal:check-in-field", handle);
  }, [day, period]);
  useEffect(() => {
    if (!target) return;
    const node = panel.current;
    const field = Array.from(
      node?.querySelectorAll<HTMLElement>("[data-field]") ?? [],
    ).find((el) => el.dataset.field === target.key);
    const dest = field ?? node;
    dest?.focus({ preventScroll: true });
    dest?.scrollIntoView({ block: "center" });
  }, [target]);
  const available = !!(
    now &&
    data &&
    canCheckIn(day, now, data.settings.timezone, period)
  );
  const heroKeys = morning
    ? ["totalSleepMinutes", "sleepHours", "gotUp", "restfulness"]
    : ["bedtime", "energy", "stress", "mentalEffort", "physicalEffort"];
  const picked = heroKeys
    .map((key) => fields.find((f) => f.key === key))
    .filter((f): f is CheckInField => !!f);
  const moods = fields.filter((f) => f.key.startsWith("feeling-"));
  const summary = (morning ? picked : [...moods.slice(0, 1), ...picked]).slice(
    0,
    3,
  );
  if (!summary.length) summary.push(...fields.slice(0, 2));
  const savedValue = morning
    ? (entry?.morningSleep?.restfulness ?? null)
    : (entry?.helped ?? "");
  const changed = edit !== null && savedValue !== edit.previous;
  function startEdit() {
    setError("");
    if (!fields.length) {
      setAdding(true);
      return;
    }
    setEdit({ previous: savedValue, text: String(savedValue ?? "") });
  }
  async function save() {
    if (!edit || saving.current) return;
    const value = morning
      ? edit.text.trim() === ""
        ? null
        : Number(edit.text)
      : edit.text;
    if (
      typeof value === "number" &&
      (!Number.isInteger(value) || value < 1 || value > 10)
    ) {
      setError("Enter a whole number from 1 to 10, or clear the field.");
      return;
    }
    saving.current = true;
    try {
      const result = await mutate(
        "daily-check-ins/detail",
        { day, period, previous: edit.previous, value },
        "POST",
        false,
      );
      setEdit(null);
      toast.success(
        morning ? "Restfulness updated" : "Worth a repeat updated",
        {
          icon: <Icon aria-hidden />,
          heading: title + " updated",
          journalScope: result.notificationScope,
          details: {
            facts: [
              { label: "Tracking day", value: formatDay(day) },
              {
                label: "Edited detail",
                value: morning ? "Restfulness" : "Worth a repeat",
              },
            ],
            links: [{ label: "Open journal page", href: "/journal/" + day }],
          },
        },
      );
    } catch (e) {
      if (e instanceof Error && "status" in e && e.status === 409)
        await refresh();
      setError(e instanceof Error ? e.message : "Could not save this detail.");
    } finally {
      saving.current = false;
    }
  }
  function reading(f: CheckInField) {
    const mood = entry?.moods.find((m) => "feeling-" + m === f.key);
    return (
      <div
        key={f.key}
        data-field={f.key}
        tabIndex={-1}
        data-selected={target?.key === f.key || undefined}
      >
        <dt>{f.label}</dt>
        <dd>
          {mood && <DailyMoodIcon mood={mood} size={15} />} {f.value}
        </dd>
        {f.origin && <small>{sources[f.origin]}</small>}
      </div>
    );
  }
  return (
    <section
      ref={panel}
      tabIndex={-1}
      aria-labelledby={id}
      className={s.bookend}
      data-bookend={period}
      data-day={day}
    >
      <div className={s.sky} aria-hidden>
        <BookendGlobe kind={morning ? "sun" : "moon"} expanded={expanded} />
      </div>
      <div className={s.intro}>
        <span className={s.date}>
          <Icon size={14} aria-hidden />
          {formatDay(day, { weekday: "short", month: "short", day: "numeric" })}
        </span>
        <h3 id={id}>{title}</h3>
        {fields.length ? (
          <dl className={s.headlines}>
            {summary.map((f) => (
              <div key={f.key}>
                <dt>{f.label}</dt>
                <dd>
                  {f.key === "totalSleepMinutes" && sleepMinutes != null
                    ? (sleepMinutes >= 60
                        ? Math.floor(sleepMinutes / 60) + " h "
                        : "") +
                      (sleepMinutes % 60) +
                      " min"
                    : f.value}
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <p>
            {available
              ? morning
                ? "No morning readings recorded."
                : "No evening reflection recorded."
              : morning
                ? "This tracking day hasn’t started."
                : "Evening check-in opens at 17:00."}
          </p>
        )}
      </div>
      <div className={s.rail}>
        {fields.length > 0 && (
          <Button
            variant="ghost"
            aria-expanded={expanded}
            aria-controls={id + "-readings"}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded
              ? "Hide details"
              : `View ${fields.length} ${fields.length === 1 ? "detail" : "details"}`}
            <ChevronDown size={14} aria-hidden />
          </Button>
        )}
        {available && (
          <Button
            ref={opener}
            variant="ghost"
            aria-haspopup="dialog"
            onClick={startEdit}
          >
            <PencilLine size={14} aria-hidden />
            {fields.length
              ? morning
                ? "Edit restfulness"
                : "Edit reminders"
              : "Add check-in"}
          </Button>
        )}
      </div>
      {expanded && (
        <dl className={s.readings} id={id + "-readings"}>
          {fields.map(reading)}
        </dl>
      )}
      {target &&
        (target.key === "section"
          ? !fields.length
          : !fields.some((f) => f.key === target.key)) && (
          <p role="status">This check-in detail is no longer available.</p>
        )}
      <ResponsiveModal
        open={!!edit || adding}
        onOpenChange={(v) => {
          if (!v && !saving.current) {
            setEdit(null);
            setAdding(false);
          }
        }}
        title={adding ? title : morning ? "Edit restfulness" : "Edit reminders"}
        headerVariant="check-in"
        headerIcon={<Icon />}
        context={formatDay(day)}
        returnFocus={opener}
        interactionLocked={busy}
        showFooterNavigation={false}
      >
        {adding ? (
          <CheckInForm
            day={day}
            period={period}
            checkIn={entry}
            onSaved={() => setAdding(false)}
          />
        ) : (
          edit && (
            <div className={s.editor}>
              <label htmlFor={id + "-edit"}>
                {morning
                  ? "Restfulness · 1 to 10"
                  : "Worth a repeat · one reminder per line"}
              </label>
              {morning ? (
                <Input
                  id={id + "-edit"}
                  type="number"
                  min={1}
                  max={10}
                  step={1}
                  value={edit.text}
                  onChange={(e) => setEdit({ ...edit, text: e.target.value })}
                />
              ) : (
                <Textarea
                  id={id + "-edit"}
                  rows={4}
                  maxLength={800}
                  value={edit.text}
                  onChange={(e) => setEdit({ ...edit, text: e.target.value })}
                />
              )}
              {changed && entry && (
                <div role="status">
                  <p>Currently saved: {String(savedValue ?? "") || "Empty"}</p>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setEdit({ ...edit, previous: savedValue });
                      setError("");
                    }}
                  >
                    Keep my edit and review
                  </Button>
                </div>
              )}
              {error && <p role="alert">{error}</p>}
              <Button
                disabled={
                  busy ||
                  !entry ||
                  changed ||
                  String(edit.previous ?? "") === edit.text
                }
                onClick={save}
              >
                Save detail
              </Button>
            </div>
          )
        )}
      </ResponsiveModal>
    </section>
  );
}
