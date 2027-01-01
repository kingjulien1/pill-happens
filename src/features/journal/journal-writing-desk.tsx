"use client";
import { useState, type ReactNode } from "react";
import {
  Bookmark,
  Compass,
  Feather,
  ListTree,
  MoveRight,
  RotateCw,
  Target,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { NoticeSection } from "@/components/ui/notice-section";
import { ItemGroup } from "@/components/ui/item";
import { Progress } from "@/components/ui/progress";
import { CheckInSection } from "@/components/dialogs/dialog-subsection";
import { DeskRow, DeskChoice } from "./journal-desk-row";
import { useDeskChoice } from "./journal-desk-options";
import { reflectionStats } from "./lib/reflection-writing";
import { DAILY_JOURNAL_MAX_LENGTH } from "./lib/daily-journal";
import s from "./journal-desk.module.css";

const topics = [
  { value: "moments", label: "Small moments" },
  { value: "people", label: "People" },
  { value: "tomorrow", label: "Looking ahead" },
] as const;
const prompts = {
  moments: [
    "Which small moment would you like to keep from today?",
    "What did you notice on a familiar route?",
    "What made you pause for a second?",
  ],
  people: [
    "What did someone say that stayed with you?",
    "Who made something easier today?",
    "Which conversation would you like to pick up again?",
  ],
  tomorrow: [
    "What would you like to leave here before tomorrow?",
    "What is one thing you would like to try again?",
    "What would make tomorrow morning a little easier?",
  ],
};
const goals = [
  { value: "0", label: "No target" },
  { value: "50", label: "50 words" },
  { value: "150", label: "150 words" },
  { value: "300", label: "300 words" },
  { value: "500", label: "500 words" },
] as const;
export function JournalWritingDesk({
  day,
  scope,
  note,
  stats,
  children,
  onAppend,
  disabled,
}: {
  day: string;
  scope: string;
  note: string;
  stats: ReturnType<typeof reflectionStats>;
  children: ReactNode;
  onAppend: (next: string) => void;
  disabled: boolean;
}) {
  const [topic, setTopic] = useDeskChoice(scope, "topic", topics, "moments");
  const [goal, setGoal] = useDeskChoice(scope, "target", goals, "0");
  const [index, setIndex] = useState(Number(day.slice(-2)) % 3);
  const prompt = prompts[topic][index],
    nextNote = [note, prompt].filter(Boolean).join("\n\n");
  const hasPage = Boolean(note.trim()),
    target = Number(goal),
    appended = note.trimEnd().endsWith(prompt);
  return (
    <CheckInSection
      abbreviate={false}
      caption="Your writing"
      detail={
        <span className={s.headerValue}>
          {stats.words
            ? stats.words.toLocaleString() +
              " " +
              (stats.words === 1 ? "word" : "words")
            : "Journal empty so far"}
        </span>
      }
    >
      <div className={s.desk}>
        <div className={s.manuscript}>
          {hasPage && (
            <span className={s.eyeline}>
              <Feather aria-hidden />
              From your page
            </span>
          )}
          <p className={s.lead}>
            {stats.excerpt ||
              (hasPage
                ? "Your page contains formatting. Open the editor to continue."
                : "What would you like to remember?")}
          </p>
          {hasPage && (
            <div className={s.byline}>
              {stats.paragraphs}{" "}
              {stats.paragraphs === 1 ? "paragraph" : "paragraphs"} ·{" "}
              {stats.readingMinutes} min read
            </div>
          )}
          {children}
        </div>
        <ItemGroup className={s.rows}>
          <DeskRow
            icon={Compass}
            title="Writing prompt"
            description="Choose a theme and try a question. Add it to the end of your page when you want to write from it."
          >
            <DeskChoice
              label="Prompt theme"
              options={topics}
              value={topic}
              onChange={setTopic}
            />
            <p className={s.prompt} aria-live="polite">
              {prompt}
            </p>
            <div className={s.controls}>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIndex((index + 1) % 3)}
              >
                <RotateCw />
                Try another
              </Button>
              <Button
                variant="ghost"
                size="sm"
                disabled={
                  disabled ||
                  appended ||
                  nextNote.length > DAILY_JOURNAL_MAX_LENGTH
                }
                onClick={() => onAppend(nextNote)}
              >
                <MoveRight />
                {appended ? "Added to page" : "Add prompt"}
              </Button>
            </div>
          </DeskRow>
          <DeskRow
            icon={Target}
            title="Personal word target"
            description="Choose a comfortable length for a daily page. This setting stays on this device."
          >
            <DeskChoice
              label="Personal word target"
              options={goals}
              value={goal}
              onChange={setGoal}
            />
            {target > 0 && (
              <div className={s.target}>
                <span>
                  {stats.words.toLocaleString()} of {target} words
                  {stats.words >= target ? " · Target reached" : ""}
                </span>
                <Progress
                  aria-label="Daily writing target"
                  value={Math.min(100, (stats.words / target) * 100)}
                />
              </div>
            )}
          </DeskRow>
          <DeskRow
            icon={ListTree}
            title="Link a detail"
            description="In the editor, type @ for medications, $ for journal events, or # for a detail from a morning or evening check-in. Choose a match to insert its link."
          />
        </ItemGroup>
        <NoticeSection
          className={s.notice}
          tint="var(--color-sky-300)"
          tintOpacity={0.08}
        >
          <Bookmark aria-hidden />
          <span>
            Your writing saves as you go. Use the status under the editor button
            to see when it reaches your journal.
          </span>
        </NoticeSection>
      </div>
    </CheckInSection>
  );
}
