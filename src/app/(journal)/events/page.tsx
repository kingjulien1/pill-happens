import { EventJournal } from "@/features/events/event-journal";

export const metadata = { title: "Event journal" };
export default function Page() {
  return <EventJournal />;
}
