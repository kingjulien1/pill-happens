/** Shorten whole terms only in compact display copy. Stored and editable text stays canonical. */
export function compactText(text: string): string {
  return text.replace(/\bbenzodiazepine(s?)\b/gi, (_, plural: string) =>
    plural ? "Benzos" : "Benzo",
  );
}
