"use client";
import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { ArrowUpToLine, Moon, Sunrise, X } from "lucide-react";
import {
  NoticeActionRail,
  NoticeFooterButton,
} from "@/components/ui/notice-action-rail";
import { ThemedDialog } from "@/components/dialogs/themed-dialog";
import {
  canCheckIn,
  checkInForDay,
  type DailyCheckInPeriod,
} from "@/features/check-ins/lib/daily-check-in";
import { formatDay, type AppData } from "@/lib/domain";
import s from "./journal-desk.module.css";
const Form = dynamic(() =>
  import("@/features/check-ins/check-in-form").then((m) => m.CheckInForm),
);
export function JournalCheckInFooter({
  id,
  day,
  data,
  now,
  onClose,
  busy,
}: {
  id: string;
  day: string;
  data: AppData;
  now: Date | null;
  onClose: () => void;
  busy: boolean;
}) {
  const [period, setPeriod] = useState<DailyCheckInPeriod | null>(null);
  const opener = useRef<HTMLButtonElement>(null);
  return (
    <>
      <NoticeActionRail
        id={id}
        role="group"
        aria-label="Journal check-in actions"
        className={s.footer}
      >
        {(["morning", "evening"] as const).map((slot) => {
          const morning = slot === "morning",
            Icon = morning ? Sunrise : Moon,
            name = morning ? "Morning" : "Evening";
          const available =
            !!now && canCheckIn(day, now, data.settings.timezone, slot);
          return (
            <NoticeFooterButton
              key={slot}
              aria-label={name + " check-in"}
              disabled={busy || !available}
              aria-haspopup="dialog"
              title={
                available
                  ? name + " check-in"
                  : morning
                    ? "Opens when the tracking day starts"
                    : "Opens at 17:00 on the tracking day"
              }
              onClick={(e) => {
                opener.current = e.currentTarget;
                setPeriod(slot);
              }}
            >
              <Icon />
              {name}
              {!available && (
                <small>{morning ? "From 06:00" : "From 17:00"}</small>
              )}
            </NoticeFooterButton>
          );
        })}
        <NoticeFooterButton
          onClick={(e) => {
            const scroller = e.currentTarget.closest("[data-dialog-scroll]");
            scroller
              ?.querySelector<HTMLElement>('[data-slot="dialog-title"]')
              ?.focus({ preventScroll: true });
            scroller?.scrollTo({
              top: 0,
              behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
                ? "instant"
                : "smooth",
            });
          }}
        >
          <ArrowUpToLine />
          To top
        </NoticeFooterButton>
        <NoticeFooterButton onClick={onClose}>
          <X />
          Close
        </NoticeFooterButton>
      </NoticeActionRail>
      {period && (
        <ThemedDialog
          open
          onOpenChange={(v) => {
            if (!v) setPeriod(null);
          }}
          returnFocus={opener}
          headerVariant="check-in"
          title={period === "morning" ? "Morning Check-In" : "Evening Check-In"}
          context={formatDay(day)}
          headerIcon={period === "morning" ? <Sunrise /> : <Moon />}
          interactionLocked={busy}
        >
          <Form
            day={day}
            period={period}
            checkIn={checkInForDay(data.dailyCheckIns, day, period)}
            onSaved={() => setPeriod(null)}
          />
        </ThemedDialog>
      )}
    </>
  );
}
