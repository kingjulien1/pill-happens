import { useState } from "react";

/** Device-only UI preferences. Mount with a journal-scoped key; never put writing in storage here. */
export function useDeskChoice<T extends string>(
  scope: string,
  key: string,
  choices: readonly { value: T }[],
  initial: T,
) {
  const storageKey = "pill-happens:journal-desk:" + scope + ":" + key;
  const [choice, setChoice] = useState<T>(() => {
    try {
      const stored = localStorage.getItem(storageKey);
      return choices.find((item) => item.value === stored)?.value ?? initial;
    } catch {
      return initial;
    }
  });
  return [
    choice,
    (value: T) => {
      setChoice(value);
      try {
        localStorage.setItem(storageKey, value);
      } catch {
        /* The choice still works for this visit. */
      }
    },
  ] as const;
}
