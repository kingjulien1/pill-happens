"use client";

import { useMemo } from "react";
import {
  MedicationActivity,
  MedicationSectionLinks,
} from "./medication-activity";
import { journalDashboardPaint } from "@/lib/design/today-control-paint";
import dashboardStyles from "@/features/goals/goals-page.module.css";
import Link from "next/link";
import { ArrowUpRight, Layers3 } from "lucide-react";
import { useJournal } from "@/providers/journal-provider";
import { PageHeading, PageSurface } from "@/components/layout/page-heading";
import { MedicationIndicatorMark } from "./medication-indicator-mark";
import {
  ReferenceBackLink,
  ReferenceGoals,
  ReferenceEmpty,
  ReferenceHero,
  ReferenceMedicationCard,
  ReferenceMetrics,
  ReferenceSectionHeading,
} from "@/features/journal/journal-reference-detail-parts";
import {
  categoryRecordDetails,
  sameIngredientMedications,
} from "@/features/journal/lib/journal-reference-details";
import {
  MEDICATION_CATEGORIES,
  getMedicationCategories,
  getMedicationCategory,
  type MedicationCategory,
} from "./lib/medication-categories";
import styles from "@/features/journal/journal-reference-details.module.css";
import { MEDICATION_CATEGORY_NOTES } from "./lib/medication-category-notes";
import { getMedicationType, type MedicationType } from "./lib/medication-types";
import { dayKey } from "@/lib/domain";

/** Category membership is exactly the user's saved metadata, across all dates. */
export function MedicationCategoryPage({
  category,
}: {
  category: MedicationCategory;
}) {
  const { data, now } = useJournal();
  const details = useMemo(
    () => (data ? categoryRecordDetails(data, category) : null),
    [data, category],
  );
  const entries = useMemo(
    () => details?.records.flatMap((record) => record.intakes) ?? [],
    [details],
  );
  if (!data || !details) return null;
  const metadata = getMedicationCategory(category);
  const note = MEDICATION_CATEGORY_NOTES[category];
  const memberIds = new Set(details.medications.map((m) => m.id));
  const loggedMembers = details.records.filter(
    (record) => record.count > 0,
  ).length;
  const forms = new Map<MedicationType, number>();
  for (const med of details.medications)
    forms.set(med.form, (forms.get(med.form) ?? 0) + 1);
  const archived = details.medications.filter(
    (medication) => medication.archived,
  ).length;
  const otherCategories = MEDICATION_CATEGORIES.filter(
    (item) =>
      item.value !== category &&
      data.medications.some((medication) =>
        getMedicationCategories(medication).includes(item.value),
      ),
  );
  return (
    <div
      className={`${styles.page} ${styles.medicationPage} ${dashboardStyles.theme}`}
      style={journalDashboardPaint(data.medications)}
      data-category-detail={category}
    >
      <ReferenceBackLink href="/medications">
        Medication library
      </ReferenceBackLink>
      <PageHeading
        title={metadata.label}
        context="Your medication categories"
        icon={<Layers3 />}
      >
        Explore the medications you’ve filed here and see when their intakes
        appear in your journal.
      </PageHeading>
      <div className={styles.overview}>
        <ReferenceHero
          artwork={<MedicationIndicatorMark kind={category} size={76} />}
          eyebrow="Class coverage"
          title={
            details.medications.length
              ? `${loggedMembers} of ${details.medications.length} logged`
              : "No medications yet"
          }
        >
          {details.medications.length
            ? `${details.medications.length - archived} in rotation · ${archived} benched · ${details.ingredients.length} saved ingredient labels`
            : "No medications carry this label yet. You can add it under Categories when editing a medication."}
        </ReferenceHero>
        <ReferenceMetrics
          items={[
            { value: details.medications.length, label: "saved medications" },
            { value: details.count, label: "recorded intakes" },
            { value: details.days.length, label: "tracking days" },
          ]}
        />
      </div>
      <MedicationSectionLinks members />
      {now && (
        <ReferenceGoals
          data={data}
          day={dayKey(now, data.settings.timezone)}
          goals={data.goals.filter(
            (g) =>
              g.category === category ||
              (g.medicationId && memberIds.has(g.medicationId)),
          )}
        />
      )}
      {now && (
        <MedicationActivity
          medications={data.medications}
          key={category}
          entries={entries}
          timezone={data.settings.timezone}
          today={dayKey(now, data.settings.timezone)}
        />
      )}
      <section
        className={styles.section}
        id="class-medications"
        aria-label="Medications in this category"
      >
        <ReferenceSectionHeading
          title="Your medications"
          detail="Most logged first"
        />
        {forms.size > 0 && (
          <ul
            className={styles.formSummary}
            aria-label="Medication forms in this class"
          >
            {Array.from(forms, ([form, count]) => (
              <li key={form}>
                <b>{count}</b> {getMedicationType(form).label}
              </li>
            ))}
          </ul>
        )}
        {details.records.length ? (
          details.records.map((record) => (
            <ReferenceMedicationCard
              key={record.medicationId}
              record={record}
            />
          ))
        ) : (
          <ReferenceEmpty title="A category waiting for its first name">
            Choose this category in a medication’s saved definition. Its
            existing intakes will appear here too.
          </ReferenceEmpty>
        )}
      </section>
      {details.ingredients.length > 0 && (
        <PageSurface className={styles.panel} data-card-entry>
          <h2 className={styles.sectionTitle}>Ingredients, connected</h2>
          <p className={styles.body}>
            Follow an ingredient to the most logged saved name that uses it. The
            linked page also gathers your other medications with the same
            ingredient label.
          </p>
          <div className={styles.tagRow}>
            {details.ingredients.map((ingredient) => {
              const primary = sameIngredientMedications(
                data,
                ingredient.name,
              )[0];
              return (
                primary && (
                  <Link
                    className={styles.tag}
                    href={`/medications/${encodeURIComponent(primary.id)}#active-ingredient`}
                    key={ingredient.name}
                  >
                    <span>{ingredient.name}</span>
                    <ArrowUpRight size={13} aria-hidden="true" />
                  </Link>
                )
              );
            })}
          </div>
        </PageSurface>
      )}
      <PageSurface className={styles.panel} data-card-entry>
        <h2 className={styles.sectionTitle}>About this category</h2>
        <p className={styles.body}>
          {note.overview}
          {note.source && (
            <>
              {" "}
              <a
                href={note.source.href}
                target="_blank"
                rel="noopener noreferrer"
              >
                {note.source.title}
              </a>
            </>
          )}
        </p>
        <p className={styles.body}>
          In your journal, <strong>{metadata.label}</strong> is a category you
          assign to medications. A category can include several saved names and
          active ingredients; a medication can carry several categories. Tablet,
          capsule or drops describe its form separately.
        </p>
        <p className={styles.body}>
          These records follow your current saved labels throughout your
          history. The amounts below stay with each medication, so different
          medicines and units keep their own meaning.
        </p>
      </PageSurface>
      {otherCategories.length > 0 && (
        <PageSurface className={styles.panel} data-card-entry>
          <h2 className={styles.sectionTitle}>Elsewhere in your library</h2>
          <div className={styles.tagRow}>
            {otherCategories.map((item) => (
              <Link
                key={item.value}
                className={styles.tag}
                href={`/medications/categories/${item.value}`}
              >
                <MedicationIndicatorMark
                  kind={item.value}
                  size={22}
                  aria-hidden="true"
                />
                {item.shortLabel}
              </Link>
            ))}
          </div>
        </PageSurface>
      )}
    </div>
  );
}
