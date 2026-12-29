"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useJournalMentionMenu } from "./journal-mention-menu";

type Field = HTMLInputElement | HTMLTextAreaElement;

function editable(target: EventTarget | null): target is Field {
  return (
    (target instanceof HTMLTextAreaElement ||
      (target instanceof HTMLInputElement &&
        ["text", "search"].includes(target.type))) &&
    !target.closest('[role="combobox"], [data-no-journal-references]') &&
    !target.disabled &&
    !target.readOnly &&
    !["numeric", "decimal"].includes(target.inputMode) &&
    !target.hasAttribute("data-journal-writer")
  );
}

/** Follow focus across dialog portals. Only the active text field owns a picker. */
export function JournalFieldReferences() {
  const [field, setField] = useState<Field | null>(null);
  useEffect(() => {
    const focus = () =>
      setField(
        editable(document.activeElement) ? document.activeElement : null,
      );
    focus();
    document.addEventListener("focusin", focus);
    document.addEventListener("focusout", focus);
    return () => {
      document.removeEventListener("focusin", focus);
      document.removeEventListener("focusout", focus);
    };
  }, []);
  return field ? <FieldPicker field={field} /> : null;
}

function FieldPicker({ field }: { field: Field }) {
  const ref = useRef<Field>(field);
  const host = useRef<HTMLDivElement>(null);
  const [snapshot, setSnapshot] = useState(() => read(field));
  const menu = useJournalMentionMenu({
    value: snapshot.value,
    caret: snapshot,
    field: ref,
    scope: field.id || field.name,
    enabled: true,
    external: true,
    referenceDay: field.closest<HTMLElement>("[data-reference-day]")?.dataset.referenceDay,
    onFeedback: () => {}, // The menu itself announces character-limit failures.
    onCommit(edit) {
      // Use the native setter so React receives the same input event as typing.
      const prototype =
        field instanceof HTMLInputElement
          ? HTMLInputElement.prototype
          : HTMLTextAreaElement.prototype;
      Object.getOwnPropertyDescriptor(prototype, "value")!.set!.call(
        field,
        edit.value,
      );
      field.setSelectionRange(edit.selectionStart, edit.selectionEnd);
      field.dispatchEvent(new Event("input", { bubbles: true }));
      setSnapshot(read(field));
    },
  });
  const latest = useRef(menu);
  useLayoutEffect(() => {
    latest.current = menu;
  });
  useLayoutEffect(() => {
    ref.current = field;
    const sync = () =>
      setSnapshot((prev) => {
        const next = read(field);
        return next.value === prev.value &&
          next.start === prev.start &&
          next.end === prev.end
          ? prev
          : next;
      });
    sync();
    latest.current.inputProps.onFocus();
    const input = () => {
      latest.current.inputProps.onInput();
      sync();
    };
    const key = (event: globalThis.KeyboardEvent) => {
      if (event.target === field && latest.current.onKeyDown(event))
        event.stopImmediatePropagation();
    };
    const start = () => latest.current.inputProps.onCompositionStart();
    const end = () => {
      latest.current.inputProps.onCompositionEnd();
      sync();
    };
    field.addEventListener("input", input);
    field.addEventListener("select", sync);
    document.addEventListener("selectionchange", sync);
    document.addEventListener("keydown", key, true);
    field.addEventListener("compositionstart", start);
    field.addEventListener("compositionend", end);
    return () => {
      field.removeEventListener("input", input);
      field.removeEventListener("select", sync);
      document.removeEventListener("selectionchange", sync);
      document.removeEventListener("keydown", key, true);
      field.removeEventListener("compositionstart", start);
      field.removeEventListener("compositionend", end);
    };
  }, [field]);
  const { visible, inputProps } = menu;
  useLayoutEffect(() => {
    if (!visible) return;
    const element = host.current;
    if (element?.showPopover && !element.matches(":popover-open")) element.showPopover();
    const previous = new Map<string, string | null>();
    for (const [name, value] of Object.entries(inputProps)) {
      if (name !== "role" && !name.startsWith("aria-")) continue;
      previous.set(name, field.getAttribute(name));
      if (value != null) field.setAttribute(name, String(value));
    }
    return () => {
      for (const [name, old] of previous)
        if (old === null) field.removeAttribute(name);
        else field.setAttribute(name, old);
    };
  }, [field, visible, inputProps]);
  if (!visible || !field.parentElement) return null;
  return createPortal(
    <div ref={host} popover="manual" className="journal-field-picker">
      {menu.menu}
    </div>,
    field.parentElement,
  );
}

function read(field: Field) {
  return {
    value: field.value,
    start: field.selectionStart ?? 0,
    end: field.selectionEnd ?? 0,
  };
}
