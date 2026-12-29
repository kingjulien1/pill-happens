import { JournalLibraryPage } from "@/features/journal/journal-library-page";

export const metadata = { title: "Journal" };

export default function Page() {
  return <JournalLibraryPage remoteHeadlines={Boolean(process.env.OPENAI_API_KEY?.trim())} />;
}
