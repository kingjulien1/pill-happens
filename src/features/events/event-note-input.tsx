"use client";
import { useRef, useState } from "react";
import { ClipboardPaste, FileText, ChevronDown } from "lucide-react";
import s from "./events.module.css";

/** Both import actions preserve the existing note until a replacement is explicitly supplied. */
export function EventNoteInput({
  note,
  onChange,
  onImport,
  onBusy,
  busy,
}: {
  note: string;
  onChange: (value: string) => void;
  onImport: (value: string) => void;
  onBusy: (busy: boolean) => void;
  busy: boolean;
}) {
  const file = useRef<HTMLInputElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const [message, setMessage] = useState("");
  const [opened, setOpened] = useState(true);
  async function importText(read: () => Promise<string>, clipboard = false) {
    if (busy) return;
    onBusy(true);
    setMessage("");
    try {
      const text = await read();
      if (!text.trim()) {
        setMessage("The note is empty.");
        return;
      }
      const joined = note ? note + "\n\n" + text : text;
      if (joined.length > 16000) {
        setMessage("The combined note can have up to 16,000 characters.");
        return;
      }
      onImport(joined);
    } catch {
      setMessage(
        clipboard
          ? "Paste directly into Original note."
          : "This file could not be opened.",
      );
      input.current?.focus();
    } finally {
      onBusy(false);
    }
  }
  return (
    <details
      className={s.noteImport}
      open={opened}
      onToggle={(e) => setOpened(e.currentTarget.open)}
    >
      <summary>
        Transcribe an event from notes <ChevronDown size={16} />
      </summary>
      <label className={s.noteLabel}>
        <span>
          Original note{" "}
          <small>
            {note.trim()
              ? note.trim().split(/\s+/u).length + " words"
              : "Optional"}
          </small>
        </span>
        <textarea
          ref={input}
          disabled={busy}
          rows={3}
          value={note}
          maxLength={16000}
          placeholder="Keep the words you wrote at the time…"
          onChange={(e) => onChange(e.target.value)}
          onPaste={(e) => {
            const text = e.clipboardData.getData("text/plain");
            if (!text) return;
            e.preventDefault();
            const el = e.currentTarget;
            const value =
              note.slice(0, el.selectionStart) +
              text +
              note.slice(el.selectionEnd);
            if (value.length > 16000) {
              setMessage("The note can have up to 16,000 characters.");
              return;
            }
            setMessage("");
            onImport(value);
          }}
        />
      </label>
      <div className={s.noteActions}>
        <button
          type="button"
          disabled={busy}
          onClick={() =>
            void importText(() => navigator.clipboard.readText(), true)
          }
        >
          <ClipboardPaste /> Paste note
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => file.current?.click()}
        >
          <FileText /> Open text file
        </button>
      </div>
      <input
        hidden
        ref={file}
        type="file"
        accept=".txt,.md,.markdown,text/plain,text/markdown"
        onChange={(e) => {
          const selected = e.target.files?.[0];
          e.target.value = "";
          if (!selected) return;
          if (selected.size > 64000) {
            setMessage("Choose a note of 16,000 characters or fewer.");
            return;
          }
          void importText(() => selected.text());
        }}
      />
      {message && <p role="status">{message}</p>}
    </details>
  );
}
