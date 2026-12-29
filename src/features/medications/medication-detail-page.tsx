"use client";
import { StockPanel } from "@/features/stock/stock-panel";

import { useMemo } from "react";
import {
  MedicationActivity,
  MedicationSectionLinks,
} from "./medication-activity";
import { journalDashboardPaint } from "@/lib/design/today-control-paint";
import dashboardStyles from "@/features/goals/goals-page.module.css";
import Link from "next/link";
import { ArrowUpRight, FlaskConical, PencilLine } from "lucide-react";
import { useJournal } from "@/providers/journal-provider";
import { PageHeading, PageSurface } from "@/components/layout/page-heading";
import { MedicationChoiceIcon } from "./medication-choice-icon";
import { MedicationIndicatorMark } from "./medication-indicator-mark";
import {
  MedicationHeroArtwork,
  ReferenceBackLink,
  ReferenceGoals,
  ReferenceEmpty,
  ReferenceHero,
  ReferenceMedicationCard,
  ReferenceMetrics,
  ReferenceSectionHeading,
  quantitySummary,
} from "@/features/journal/journal-reference-detail-parts";
import { dayKey, formatDay, formatDose } from "@/lib/domain";
import {
  medicationRecordStats,
  sameIngredientMedications,
} from "@/features/journal/lib/journal-reference-details";
import { sortMedicationsByUsage } from "./lib/medication-usage";
import { INTAKE_ROUTES } from "@/features/intakes/lib/intake-routes";
import {
  getMedicationCategories,
  getMedicationCategory,
} from "./lib/medication-categories";
import { getMedicationType } from "./lib/medication-types";
import styles from "@/features/journal/journal-reference-details.module.css";
import { Button } from "@/components/ui/button";

const ingredientSource =
  "https://www.fda.gov/drugs/generic-drugs/what-approval-process-generic-drugs";

export function MedicationDetailPage({ id }: { id: string }) {
  const { data, now } = useJournal();
  const record = useMemo(
    () => (data ? medicationRecordStats(data, id) : null),
    [data, id],
  );
  if (!data || !record) return null;
  const medication = record.medication;
  if (!medication)
    return (
      <div className={styles.page}>
        <ReferenceBackLink href="/medications">
          Medication library
        </ReferenceBackLink>
        <PageHeading
          title="Medication unavailable"
          context="Your saved library"
        />
        <ReferenceEmpty title="This saved definition is no longer here">
          Any recorded intakes remain part of their daily logs. Open Past Days
          to find the history.
        </ReferenceEmpty>
        <Button
          navigation
          variant="ghost"
          size="sm"
          nativeButton={false}
          render={<Link href="/history" />}
          className={`${styles.action} h-auto`}
        >
          Open Past Days <ArrowUpRight size={15} aria-hidden="true" />
        </Button>
      </div>
    );
  const substances = data.activeSubstances?.filter(s => s.medicationIds.includes(id)) ?? [];
  const ingredient = substances.map(s => s.name).join(" / ") || medication.activeIngredient?.trim();
  const linkedIds = new Set(substances.flatMap(s => s.medicationIds));
  const related = substances.length
    ? sortMedicationsByUsage(data.medications.filter(m => linkedIds.has(m.id)), data.intakes)
    : ingredient ? sameIngredientMedications(data, ingredient) : [];
  const mostUsed = related[0];
  const others = related.filter((item) => item.id !== medication.id);
  const categories = getMedicationCategories(medication);
  const form = getMedicationType(medication.form);
  const localTime = (value: string) =>
    new Intl.DateTimeFormat("en-GB", {
      timeZone: data.settings.timezone,
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(new Date(value));
  return (
    <div
      className={`${styles.page} ${styles.medicationPage} ${dashboardStyles.theme}`}
      style={journalDashboardPaint(data.medications)}
      data-medication-detail={id}
    >
      <ReferenceBackLink href="/medications">
        Medication library
      </ReferenceBackLink>
      <PageHeading
        title={medication.name}
        context={ingredient || "Active ingredient not set"}
        icon={<FlaskConical />}
        actions={
          <Button
            navigation
            variant="ghost"
            size="sm"
            nativeButton={false}
            render={
              <Link
                href={`/medications?medication=${encodeURIComponent(id)}`}
              />
            }
            className={`${styles.action} h-auto`}
          >
            <PencilLine size={14} aria-hidden="true" />
            Edit
          </Button>
        }
      >
        Review your saved strength, compare tracking days and reopen a logged
        intake.
      </PageHeading>
      <div className={styles.overview}>
        <ReferenceHero
          artwork={<MedicationHeroArtwork medication={medication} />}
          eyebrow={medication.archived ? "On the bench" : "In rotation"}
          title={
            <>
              {formatDose(medication.strengthMg)} mg{" "}
              <span className={styles.unitLabel}>/ {form.unit}</span>
            </>
          }
        >
          {ingredient ? `${medication.name} · ${ingredient}` : medication.name}.{" "}
          {form.label}; default quantity{" "}
          {formatDose(medication.defaultQuantity ?? 1)}{" "}
          {medication.defaultQuantity === 1 ||
          medication.defaultQuantity === undefined
            ? form.unit
            : form.units}
          .
        </ReferenceHero>
        <ReferenceMetrics
          items={[
            { value: record.count, label: "recorded intakes" },
            { value: record.days.length, label: "tracking days" },
            {
              value: formatDose(record.totalMg),
              label: "mg logged · this medication",
            },
          ]}
        />
      </div>
      <StockPanel detailAnchor key={id} med={medication} />
      <MedicationSectionLinks />
      {now && (
        <ReferenceGoals
          data={data}
          day={dayKey(now, data.settings.timezone)}
          goals={data.goals.filter(
            (g) =>
              g.medicationId === id ||
              (g.category && categories.includes(g.category)),
          )}
        />
      )}
      {now && (
        <MedicationActivity
          medications={data.medications}
          key={id}
          entries={record.intakes}
          medicationId={id}
          timezone={data.settings.timezone}
          today={dayKey(now, data.settings.timezone)}
        />
      )}
      {categories.length > 0 && (
        <section
          className={styles.section}
          aria-label="Saved medication categories"
        >
          <ReferenceSectionHeading title="Filed under" />
          <div className={styles.tagRow}>
            {categories.map((category) => (
              <Link
                className={styles.tag}
                key={category}
                href={`/medications/categories/${category}`}
              >
                <MedicationIndicatorMark
                  kind={category}
                  size={24}
                  aria-hidden="true"
                />
                {getMedicationCategory(category).label}
                <ArrowUpRight size={12} aria-hidden="true" />
              </Link>
            ))}
          </div>
        </section>
      )}
      <PageSurface
        id="active-ingredient"
        className={styles.panel}
        data-card-entry
      >
        <h2 className={styles.sectionTitle}>Active ingredient</h2>
        <p className={styles.ingredientName}>{substances.length ? substances.map((s, index) => <span key={s.id}>{index > 0 && " / "}<Link href={"/substances#substance-"+s.id}>{s.name} ↗</Link></span>) : ingredient || "Not added yet"}</p>
        <p className={styles.body}>
          A medication’s saved name identifies the product in your library. Its
          active ingredient describes the substance responsible for its effect.
          The form—such as a tablet or drops—and strength describe that
          particular preparation.{" "}
          <a href={ingredientSource} target="_blank" rel="noopener noreferrer">
            About ingredients and product names · FDA
          </a>
        </p>
        {ingredient ? (
          <>
            <p className={styles.body}>
              {related.length} saved{" "}
              {related.length === 1 ? "name uses" : "names use"} at least one of these ingredients
              {mostUsed ? (
                <>
                  . <strong>{mostUsed.name}</strong> is your most logged
                  matching name
                </>
              ) : null}
              . Your recorded strengths and quantities remain separate for each
              medication.
            </p>
            <div className={styles.inlineActions}>
              <Button
                navigation
                variant="ghost"
                size="sm"
                nativeButton={false}
                render={
                  <a
                    href={`https://dailymed.nlm.nih.gov/dailymed/search.cfm?query=${encodeURIComponent(ingredient)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  />
                }
                className={`${styles.action} h-auto`}
              >
                Find official product labels{" "}
                <ArrowUpRight size={14} aria-hidden="true" />
              </Button>
            </div>
          </>
        ) : (
          <p className={styles.body}>
            Add the ingredient from your product label when editing this
            medication to connect other saved names using it.
          </p>
        )}
      </PageSurface>
      {others.length > 0 && (
        <section
          className={styles.section}
          aria-label="Other medications with this ingredient"
        >
          <ReferenceSectionHeading
            title="Shared active ingredients"
            detail="Most logged first"
          />
          {others.map((item) => (
            <ReferenceMedicationCard
              key={item.id}
              record={medicationRecordStats(data, item.id)}
              featured={mostUsed?.id === item.id}
            />
          ))}
        </section>
      )}
      <PageSurface
        id="recorded-amounts"
        className={styles.panel}
        data-card-entry
      >
        <h2 className={styles.sectionTitle}>Your recorded amounts</h2>
        {record.count ? (
          <>
            <p className={styles.body}>
              {quantitySummary(record)} recorded in total. Milligrams use each
              intake’s saved strength and quantity, including earlier strengths.
            </p>
            <dl className={styles.detailList}>
              {record.quantities.map(
                ({ form: value, quantity, unit, units }) => (
                  <div key={value}>
                    <dt>{getMedicationType(value).label}</dt>
                    <dd>
                      {formatDose(quantity)} {quantity === 1 ? unit : units}
                    </dd>
                  </div>
                ),
              )}
              <div>
                <dt>Milligrams, this medication</dt>
                <dd>{formatDose(record.totalMg)} mg</dd>
              </div>
              {record.first && (
                <div>
                  <dt>First tracking day</dt>
                  <dd>
                    {formatDay(
                      dayKey(record.first.takenAt, data.settings.timezone),
                      { weekday: undefined, month: "short", year: "numeric" },
                    )}
                  </dd>
                </div>
              )}
              {record.last && (
                <div>
                  <dt>Latest tracking day</dt>
                  <dd>
                    {formatDay(
                      dayKey(record.last.takenAt, data.settings.timezone),
                      { weekday: undefined, month: "short", year: "numeric" },
                    )}
                  </dd>
                </div>
              )}
            </dl>
          </>
        ) : (
          <p className={styles.body}>
            No intakes have been recorded for this medication yet. Saved
            defaults above are separate from actual intake history.
          </p>
        )}
      </PageSurface>
      {record.routes.length > 0 && (
        <PageSurface className={styles.panel} data-card-entry>
          <h2 className={styles.sectionTitle}>Recorded routes</h2>
          <dl className={styles.detailList}>
            {record.routes.map(({ route, count }) => (
              <div key={route}>
                <dt className={styles.route}>
                  <MedicationChoiceIcon kind="route" value={route} />
                  {INTAKE_ROUTES.find((item) => item.value === route)?.label}
                </dt>
                <dd>
                  {count} {count === 1 ? "intake" : "intakes"}
                </dd>
              </div>
            ))}
          </dl>
        </PageSurface>
      )}
      {record.count > 0 && (
        <PageSurface className={styles.panel} data-card-entry>
          <h2 className={styles.sectionTitle}>Latest in your timeline</h2>
          <p className={styles.body}>
            Open an intake to find its exact place in the daily log.
          </p>
          {record.intakes
            .slice(-5)
            .reverse()
            .map((intake) => {
              const day = dayKey(intake.takenAt, data.settings.timezone);
              return (
                <Link
                  key={intake.id}
                  href={`/history/${day}?intake=${encodeURIComponent(intake.id)}`}
                  className={styles.entryLink}
                >
                  <span>
                    <MedicationChoiceIcon
                      kind="route"
                      value={intake.route ?? "unspecified"}
                    />
                    <span>
                      {formatDay(day, { weekday: "short", month: "short" })}{" "}
                      <time dateTime={intake.takenAt}>
                        {localTime(intake.takenAt)}
                      </time>
                    </span>
                  </span>
                  <span>
                    {formatDose(intake.quantity * intake.strengthMg)} mg{" "}
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </span>
                </Link>
              );
            })}
        </PageSurface>
      )}
    </div>
  );
}
