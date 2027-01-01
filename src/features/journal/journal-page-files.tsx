"use client";
import { useId, useRef, useState } from "react";
import { ClipboardCopy, Download, FileUp, FileText } from "lucide-react";
import { CheckInSection } from "@/components/dialogs/dialog-subsection";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ItemGroup } from "@/components/ui/item";
import { NoticeSection } from "@/components/ui/notice-section";
import { DeskRow, DeskChoice } from "./journal-desk-row";
import { DAILY_JOURNAL_MAX_LENGTH } from "./lib/daily-journal";
import { reflectionPlainText } from "./lib/reflection-writing";
import s from "./journal-desk.module.css";
const formats = [
  { value: "md", label: "Markdown (.md)" },
  { value: "txt", label: "Plain text (.txt)" },
] as const;
export function JournalPageFiles({
  headingId,
  day,
  note,
  disabled,
  onAppend,
}: {
  headingId: string;
  day: string;
  note: string;
  disabled: boolean;
  onAppend: (next: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null),
    read = useRef(0),
    id = useId();
  const [format, setFormat] = useState<"md" | "txt">("md"),
    [message, setMessage] = useState(""),
    [preview, setPreview] = useState<{ name: string; text: string } | null>(
      null,
    );
  const content = () => (format === "md" ? note : reflectionPlainText(note));
  const remaining = DAILY_JOURNAL_MAX_LENGTH - note.length - (note ? 2 : 0);
  async function selectFile(file?: File) {
    if (!file) return;
    const version = ++read.current;
    setPreview(null);
    setMessage("");
    if (file.size > DAILY_JOURNAL_MAX_LENGTH * 4) {
      setMessage("This file exceeds the daily page limit.");
      return;
    }
    try {
      const text = await file.text();
      if (version !== read.current) return;
      if (!text.trim() || text.length > DAILY_JOURNAL_MAX_LENGTH) {
        setMessage(
          text.trim()
            ? "This file exceeds the daily page limit."
            : "This file contains no writing.",
        );
        return;
      }
      setPreview({ name: file.name, text });
    } catch {
      if (version === read.current)
        setMessage("This file could not be read. Choose it again.");
    }
  }
  function download() {
    const url = URL.createObjectURL(
      new Blob([content()], {
        type:
          format === "md"
            ? "text/markdown;charset=utf-8"
            : "text/plain;charset=utf-8",
      }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `journal-${day}.${format}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <CheckInSection
      headingId={headingId}
      caption="Page files"
      abbreviate={false}
      detail={<span className={s.headerValue}>{day}</span>}
    >
      <div className={s.desk}>
        <ItemGroup className={s.rows}>
          <DeskRow
            icon={Download}
            title="Take a copy"
            description="Markdown retains formatting and journal links. Plain text keeps the words for another editor."
          >
            <DeskChoice
              label="Export format"
              value={format}
              options={formats}
              onChange={setFormat}
            />
            <div className={s.controls}>
              <Button
                size="sm"
                variant="outline"
                disabled={!note.trim()}
                onClick={download}
              >
                <Download />
                Download
              </Button>
              <Button
                size="sm"
                variant="ghost"
                disabled={!note.trim()}
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(content());
                    setMessage("Page copied to your clipboard.");
                  } catch {
                    setMessage(
                      "Clipboard access is unavailable. Use Download to keep a copy.",
                    );
                  }
                }}
              >
                <ClipboardCopy />
                Copy
              </Button>
            </div>
          </DeskRow>
          <DeskRow
            icon={FileUp}
            title="Bring in a note"
            description="Choose a .txt or .md file and check its contents. Appending keeps everything already on this page."
          >
            <Input
              type="file"
              id={id}
              ref={input}
              hidden
              className="hidden"
              accept=".txt,.md,text/plain,text/markdown"
              onChange={(e) => {
                void selectFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <Button
              size="sm"
              variant="outline"
              disabled={disabled}
              onClick={() => input.current?.click()}
            >
              <FileUp />
              Choose file
            </Button>
          </DeskRow>
        </ItemGroup>
        {preview && (
          <NoticeSection
            className={s.filePreview}
            tint="var(--color-violet-300)"
          >
            <strong>
              <FileText size={14} /> {preview.name}
            </strong>
            <pre tabIndex={0} aria-label="File preview">
              {preview.text}
            </pre>
            <p>
              {preview.text.length.toLocaleString()} characters ·{" "}
              {Math.max(0, remaining).toLocaleString()} available
              {preview.text.length > remaining ? " · Too long to append" : ""}
            </p>
            <div className={s.controls}>
              <Button
                size="sm"
                variant="outline"
                disabled={disabled || preview.text.length > remaining}
                onClick={() => {
                  onAppend([note, preview.text].filter(Boolean).join("\n\n"));
                  setPreview(null);
                  setMessage("File appended to this page.");
                }}
              >
                Append to page
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setPreview(null)}
              >
                Cancel
              </Button>
            </div>
          </NoticeSection>
        )}
        {message && (
          <p className={s.feedback} role="status">
            {message}
          </p>
        )}
      </div>
    </CheckInSection>
  );
}
