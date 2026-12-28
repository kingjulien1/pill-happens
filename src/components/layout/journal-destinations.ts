import {
  BookOpenText,
  BellRing,
  CalendarClock,
  Feather,
  PillBottle,
  FlaskConical,
  Telescope,
  TimerReset,
  Sparkles,
} from "lucide-react";

const library = [
  {
    href: "/journal",
    page: "journal",
    label: "Journal",
    icon: Feather,
    hint: "Writing and reflections",
  },
  {
    href: "/history",
    page: "history",
    label: "Past Days",
    icon: CalendarClock,
    hint: "Daily timelines",
  },
  {
    href: "/notifications",
    page: "notifications",
    label: "Notifications",
    icon: BellRing,
    hint: "Last 30 minutes",
  },
  {
    href: "/guide#start",
    page: "guide",
    label: "Getting started",
    icon: BookOpenText,
    hint: "A walkthrough of your first journal day",
  },
] as const;

const tracking = [
  {
    href: "/medications",
    page: "medications",
    label: "Medications",
    icon: PillBottle,
    hint: "Strengths and forms",
  },
  {
    href: "/substances",
    page: "substances",
    label: "Active substances",
    icon: FlaskConical,
    hint: "Ingredients and linked medications",
  },
  {
    href: "/goals",
    page: "goals",
    label: "Goals",
    icon: Telescope,
    hint: "Your daily limits",
  },
  {
    href: "/timing-rules",
    page: "timing-rules",
    label: "Timing rules",
    icon: TimerReset,
    hint: "Intervals between logs",
  },
  {
    href: "/streaks",
    page: "streaks",
    label: "Streaks",
    icon: Sparkles,
    hint: "Milestones and momentum",
  },
] as const;

export const cardGroups = [
  { title: "Library", section: "daily", links: library },
  { title: "Tracking", section: "tracking", links: tracking },
] as const;
export const directoryLinks = [...library, ...tracking];
