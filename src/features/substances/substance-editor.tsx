"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import { FlaskConical, Shuffle } from "lucide-react";
import { ThemedDialog } from "@/components/dialogs/themed-dialog";
import themed from "@/components/dialogs/themed-dialog.module.css";
import { Button } from "@/components/ui/button";
import type { AppData } from "@/lib/domain";
import { useJournalState } from "@/providers/journal-provider";
import { ingredientProfile } from "./references";
import {
  reviewLevels,
  substanceColors,
  unusedColor,
  type Substance,
} from "./library";
import styles from "./substances.module.css";

export function SubstanceEditor({
  record,
  data,
  close,
}: {
  record?: Substance;
  data: AppData;
  close: () => void;
}) {
  const { mutate, busy } = useJournalState();
  const [name, setName] = useState(record?.name ?? "");
  const [links, setLinks] = useState(new Set(record?.medicationIds ?? []));
  const [color, setColor] = useState(
    () =>
      record?.color ??
      unusedColor(new Set(data.activeSubstances?.map((s) => s.color))),
  );
  const [error, setError] = useState("");
  const profile = ingredientProfile(name);
  const source = record?.source || profile?.source;
  const colorData = substanceColors().get(color)!;
  const lastPrefill = useRef<{ name: string; fields: Record<string, string> }>({
    name: "",
    fields: {},
  });
  function prefill(form: HTMLFormElement) {
    if (record || lastPrefill.current.name === name.trim()) return;
    const fields = {
      aliases: profile?.aliases.join(", ") ?? "",
      subcategory: profile?.subcategory ?? "",
      description: profile?.description ?? "",
      notes: profile?.notes ?? "",
      unit: profile?.baseUnit ?? "",
      precision: profile ? "2" : "",
      severity: profile?.severity ?? "",
    };
    for (const [key, value] of Object.entries(fields)) {
      const field = form.elements.namedItem(key) as
        HTMLInputElement | HTMLTextAreaElement;
      if (!field.value || field.value === lastPrefill.current.fields[key])
        field.value = value;
    }
    lastPrefill.current = { name: name.trim(), fields };
  }
  const blends = useMemo(() => {
    const used = new Set(
      data.activeSubstances
        ?.filter((s) => s.id !== record?.id)
        .map((s) => s.color),
    );
    const groups = new Map<string, string[]>();
    for (const pair of substanceColors().keys()) {
      if (used.has(pair)) continue;
      const [a, b] = pair.split("/");
      if (!groups.has(a)) groups.set(a, []);
      groups.get(a)!.push(b);
    }
    return groups;
  }, [data.activeSubstances, record?.id]);
  const [first, second] = color.split("/");
  const toneLabel = (token: string) => token.slice(3).replace("-", " ");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    prefill(event.currentTarget);
    const form = new FormData(event.currentTarget);
    const field = (key: string) => String(form.get(key) ?? "").trim();
    const body = {
      name,
      aliases: field("aliases")
        .split(",")
        .map((a) => a.trim())
        .filter(Boolean),
      description: field("description"),
      notes: field("notes"),
      subcategory: field("subcategory"),
      decimalPrecision: field("precision") ? Number(field("precision")) : null,
      baseUnit: field("unit"),
      severity: field("severity") || null,
      medicationIds: [...links],
      color,
      revision: record?.revision,
    };
    setError("");
    try {
      await mutate(
        record ? "substances/" + record.id : "substances",
        body,
        record ? "PATCH" : "POST",
        false,
      );
      close();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not save this substance.",
      );
    }
  }
  return (
    <ThemedDialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) close();
      }}
      paletteClassName={themed.goalPalette}
      title={record?.name ?? "New active substance"}
      description="One shared ingredient record for every linked medication."
      showFooterNavigation={false}
    >
      <form onSubmit={submit} className={styles.form}>
        <fieldset disabled={busy}>
          <legend>
            <FlaskConical size={18} aria-hidden="true" /> Identity
          </legend>
          <label>
            Name{" "}
            <input
              required
              maxLength={160}
              value={name}
              onBlur={(e) => prefill(e.currentTarget.form!)}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label>
            Aliases{" "}
            <input
              aria-label="Aliases"
              name="aliases"
              defaultValue={record?.aliases.join(", ")}
              placeholder="Separate names with commas"
            />
          </label>
          <label>
            Subcategory{" "}
            <input
              aria-label="Subcategory"
              name="subcategory"
              maxLength={160}
              defaultValue={record?.subcategory}
            />
          </label>
        </fieldset>
        <fieldset disabled={busy}>
          <legend>Display &amp; review</legend>
          <div className={styles.pair}>
            <label>
              Base unit{" "}
              <input
                aria-label="Base unit"
                name="unit"
                maxLength={20}
                defaultValue={record?.baseUnit}
                placeholder="e.g. mg"
              />
            </label>
            <label>
              Decimal precision{" "}
              <input
                aria-label="Decimal precision"
                name="precision"
                type="number"
                min={0}
                max={8}
                step={1}
                defaultValue={record?.decimalPrecision ?? ""}
              />
            </label>
          </div>
          <label>
            Severity{" "}
            <select
              aria-label="Severity"
              name="severity"
              defaultValue={record?.severity ?? ""}
            >
              <option value="">Unrated</option>
              {reviewLevels.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <small>
            This flag describes the specific note below. Open its reference for
            the product, interaction and circumstances it covers.
          </small>
          <div className={styles.pair}>
            <label>
              Base color{" "}
              <select
                value={first}
                onChange={(e) => {
                  const a = e.target.value,
                    options = blends.get(a)!;
                  setColor(
                    a + "/" + (options.includes(second) ? second : options[0]),
                  );
                }}
              >
                {Array.from(blends.keys(), (t) => (
                  <option key={t} value={t}>
                    {toneLabel(t)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Mix 50/50 with{" "}
              <select
                value={second}
                onChange={(e) => setColor(first + "/" + e.target.value)}
              >
                {blends.get(first)?.map((t) => (
                  <option key={t} value={t}>
                    {toneLabel(t)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <button
            type="button"
            className={styles.swatch}
            onClick={() =>
              setColor(
                unusedColor(
                  new Set([
                    color,
                    ...(data.activeSubstances ?? []).map((s) => s.color),
                  ]),
                ),
              )
            }
          >
            <i style={{ background: colorData.hex }} />
            {colorData.label}
            <Shuffle size={14} aria-hidden="true" />
            <span className="sr-only">Choose another color pair</span>
          </button>
        </fieldset>
        <fieldset disabled={busy}>
          <legend>
            Associated medications <small>{links.size}</small>
          </legend>
          {data.medications.length ? (
            <div className={styles.choices}>
              {[...data.medications]
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((m) => (
                  <label key={m.id}>
                    <input
                      type="checkbox"
                      checked={links.has(m.id)}
                      onChange={(e) => {
                        const next = new Set(links);
                        if (e.target.checked) next.add(m.id);
                        else next.delete(m.id);
                        setLinks(next);
                      }}
                    />
                    <span>
                      {m.name}{" "}
                      <small>
                        {m.strengthMg} mg{m.archived ? " · benched" : ""}
                      </small>
                    </span>
                  </label>
                ))}
            </div>
          ) : (
            <small>No medications in this journal yet.</small>
          )}
        </fieldset>
        <fieldset disabled={busy}>
          <legend>Reference notes</legend>
          <label>
            Description{" "}
            <textarea
              aria-label="Description"
              name="description"
              rows={3}
              maxLength={4000}
              defaultValue={record?.description}
            />
          </label>
          <label>
            Notes{" "}
            <textarea
              aria-label="Notes"
              name="notes"
              rows={3}
              maxLength={4000}
              defaultValue={record?.notes}
            />
          </label>
          {source && (
            <a href={source} target="_blank" rel="noreferrer">
              Read the drug reference ↗
            </a>
          )}
        </fieldset>
        {error && <p role="alert">{error}</p>}
        <Button type="submit" disabled={busy}>
          {busy ? "Saving…" : "Save substance"}
        </Button>
      </form>
    </ThemedDialog>
  );
}
