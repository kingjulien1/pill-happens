"use client";

import { MedicationSelect } from "@/features/medications/selection/medication-select";
import { toast } from "@/features/notifications/journal-toast";
import { activeSelectionLock, snapshotTimingIndex } from "@/features/timing-rules/calculation/selection-locks";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  ChevronRight,
  Hourglass,
  Layers3,
  Pencil,
  PillBottle,
  Shapes,
  TimerReset,
  Trash2,
} from "lucide-react";
import { useJournal, useJournalState } from "@/providers/journal-provider";
import { MEDICATION_CATEGORIES } from "@/features/medications/lib/medication-categories";
import { MEDICATION_TYPES } from "@/features/medications/lib/medication-types";
import { dayKey, formatDay, toLocalInput, type AppData } from "@/lib/domain";
import {
  intervalText,
  latestWindow,
  ruleLabel,
  timingScopes,
  type TimingRule,
  type TimingScope,
  type TimingWindow,
} from "./timing-rules";
import { remainingText, useRuleClock } from "./use-rule-clock";
import { CollectionHeading, LibrarySummary } from "@/components/layout/library-summary";
import { LibraryCreateAction } from "@/components/buttons/library-create-action";
import styles from "./timing-pages.module.css";

const scopes = Object.keys(timingScopes) as TimingScope[];
const glyphs = { medication: PillBottle, type: Shapes, category: Layers3 };

function ScopeIcon({ scope }: { scope: TimingScope }) {
  const Icon = glyphs[scope];
  return (
    <span aria-hidden="true" className={styles.emblem} data-scope={scope}>
      <Icon strokeWidth={1.6} />
    </span>
  );
}

function ruleMode(rule: TimingRule) {
  return rule.diazepamThresholdMg === undefined ? "Per logged unit" : "Per entry ≥ " + rule.diazepamThresholdMg + " mg diazepam reference";
}

function RuleEditor({
  data,
  rule,
  onClose,
  onSaved,
}: {
  data: AppData;
  rule?: TimingRule;
  onClose: () => void;
  onSaved: (id: string) => void;
}) {
  const { mutate, busy } = useJournalState();
  const [scope, setScope] = useState<TimingScope>(rule?.scope ?? "medication");
  const [target, setTarget] = useState(rule?.target ?? "");
  const [useEquivalent, setUseEquivalent] = useState(!rule || rule.diazepamThresholdMg !== undefined);
  const [threshold, setThreshold] = useState(rule?.diazepamThresholdMg?.toString() ?? "");
  const benzo = scope === "category" && target === "benzodiazepine";
  const [hours, setHours] = useState(
    rule ? String(Math.floor(rule.minutes / 60)) : "",
  );
  const [minutes, setMinutes] = useState(rule ? String(rule.minutes % 60) : "");
  const [error, setError] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
  }, []);
  const medications = useMemo(() => data.medications.filter(m =>
    !m.archived || (rule?.scope === "medication" && m.id === rule.target)
  ), [data.medications, rule]);
  const choices = scope === "category" ? MEDICATION_CATEGORIES : MEDICATION_TYPES;
  async function save(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const duration = Number(hours) * 60 + Number(minutes);
    if (!target || duration < 1 || !Number.isSafeInteger(duration)) {
      setError("Choose a target and enter at least one minute.");
      return;
    }
    try {
      setError("");
      const result = await mutate(
        rule ? "timing-rules/" + rule.id : "timing-rules",
        { scope, target, minutes: duration, ...(benzo && useEquivalent && {diazepamThresholdMg: Number(threshold)}) },
        rule ? "PATCH" : "POST",
        false,
      );
      const saved = result.data.timingRules?.find(
        (r) => r.scope === scope && r.target === target,
      );
      if (saved) {
        const series = snapshotTimingIndex(result.data).series.get(saved.scope + ":" + saved.target);
        const lock = series && activeSelectionLock([series], Date.now());
        if (lock && !result.unchanged) {
          const label = ruleLabel(saved, result.data.medications);
          toast.success(label + " · " + intervalText(saved.minutes), {
            heading: rule ? "Timing rule updated" : "Timing rule added",
            journalScope: result.notificationScope,
            details: { lock: { lockedUntil: lock.deadline, timeZone: result.data.settings.timezone, label } },
            undo: result.undo ? { onUndo: result.undo, receipt: result.receipt } : undefined,
          });
        }
        onSaved(saved.id);
      }
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "The rule could not be saved.",
      );
    }
  }
  return (
    <form
      className={styles.editor}
      onSubmit={save}
      aria-labelledby="timing-editor-title"
    >
      <h2 id="timing-editor-title" tabIndex={-1} ref={heading}>
        {rule ? "Edit timing rule" : "New timing rule"}
      </h2>
      <fieldset disabled={busy}>
        <legend>Apply the interval to</legend>
        <div className={styles.scopeChoices}>
          {scopes.map((value) => {
            const Icon = glyphs[value];
            return (
              <label key={value}>
                <input
                  type="radio"
                  name="scope"
                  value={value}
                  checked={scope === value}
                  onChange={() => {
                    setScope(value);
                    setTarget("");
                    setError("");
                  }}
                />
                <Icon />
                <span>{timingScopes[value]}</span>
              </label>
            );
          })}
        </div>
        {scope === "medication" ? <div className={styles.field}>
          <label htmlFor="rule-medication">Medication</label>
          <MedicationSelect id="rule-medication" medications={medications} value={target}
            disabled={busy} onValueChange={setTarget}
            fallbackLabel={target ? "Removed medication" : undefined} />
        </div> : <label className={styles.field}>
          {timingScopes[scope]}
          <select required value={target} onChange={(e) => setTarget(e.target.value)}>
            <option value="">{scope === "type" ? "Choose a type" : "Choose a category"}</option>
            {choices.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
        </label>}
        {scope === "medication" && !medications.length && (
          <Link href="/medications" className={styles.textLink}>
            Open medications <ArrowUpRight />
          </Link>
        )}
        {benzo && <div className={styles.field}>
          <label htmlFor="rule-basis">Start the logging interval</label>
          <select id="rule-basis" value={useEquivalent ? "equivalent" : "units"} onChange={e => setUseEquivalent(e.target.value === "equivalent")}>
            <option value="equivalent">At a diazepam reference threshold</option>
            <option value="units">Per logged unit (tablet, capsule, etc.)</option>
          </select>
          {useEquivalent && <><label>Per-entry threshold (mg diazepam reference)
            <input aria-describedby="rule-estimate-note" required type="number" step="any" min="0.00000001" value={threshold} onChange={e=>setThreshold(e.target.value)} />
          </label>
          <p id="rule-estimate-note" className={styles.helper}>Nasal and swallowed entries count equally. This journaling interval uses the upper end of the oral reference range. A matching entry that cannot be converted starts the full interval.</p></>}
        </div>}
        {benzo && useEquivalent && <strong>Fixed logging interval</strong>}
        <div className={styles.durationFields}>
          <label className={styles.field}>
            Hours
            <input
              type="number"
              min="0"
              step="1"
              inputMode="numeric"
              placeholder="0"
              value={hours}
              onChange={(e) => setHours(e.target.value)}
            />
          </label>
          <label className={styles.field}>
            Minutes
            <input
              type="number"
              min="0"
              max="59"
              step="1"
              inputMode="numeric"
              placeholder="0"
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
            />
          </label>
        </div>
        <p className={styles.helper}>
          {benzo && useEquivalent ? "Each qualifying entry starts this journal reminder at its recorded time. Follow your prescribed dosing schedule." : "Each unit adds this much time from Time Taken. Unelapsed time carries forward, up to one full interval. When rules overlap, the latest deadline wins."}
        </p>
        {error && (
          <p role="alert" className={styles.error}>
            {error}
          </p>
        )}
        <div className={styles.actions}>
          <button type="submit" className={styles.primary}>
            <Check />
            {busy ? "Saving…" : "Save rule"}
          </button>
          <button type="button" className={styles.secondary} onClick={onClose}>
            Cancel
          </button>
        </div>
      </fieldset>
    </form>
  );
}

export function TimingRulesPage() {
  const { data } = useJournalState();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  if (!data) return null;
  const rules = data.timingRules ?? [];
  return (
    <div className={styles.page}>
      <LibrarySummary title="Logging intervals" value={`${rules.length} rules`} detail="Applied to"
        detailValue={`${new Set(rules.map(rule => rule.scope)).size} of 3 target types`} />
      <Link href="/goals#dose-comparisons">Set a daily dose-comparison review lock →</Link>
      <CollectionHeading title="Saved rules" detail={rules.length ? `Longest interval · ${intervalText(rules.reduce((max, rule) => Math.max(max, rule.minutes), 0))}` : "Per logged unit"} />
      {editing && (
        <RuleEditor
          data={data}
          onClose={() => {
            setEditing(false);
            requestAnimationFrame(() => trigger.current?.focus());
          }}
          onSaved={(id) => {
            setEditing(false);
            router.push("/timing-rules/" + id);
          }}
        />
      )}
      {!rules.length && !editing && (
        <section className={styles.empty}>
          <div className={styles.dial} aria-hidden="true">
            <TimerReset strokeWidth={1.45} />
          </div>
          <h2>No timing rules yet</h2>
          <p>
            Choose what to track and set an interval. Matching recent intakes share a countdown.
          </p>
        </section>
      )}
      {scopes.map((scope) => {
        const group = rules
          .filter((r) => r.scope === scope)
          .sort((a, b) =>
            ruleLabel(a, data.medications).localeCompare(
              ruleLabel(b, data.medications),
            ),
          );
        if (!group.length) return null;
        return (
          <section className={styles.group} key={scope}>
            <h2>
              {timingScopes[scope]} <span>{group.length}</span>
            </h2>
            <div className={styles.cards}>
              {group.map((rule) => (
                <Link
                  className={styles.card}
                  key={rule.id}
                  href={"/timing-rules/" + rule.id}
                >
                  <ScopeIcon scope={scope} />
                  <div className={styles.cardCopy}>
                    <h3>{ruleLabel(rule, data.medications)}</h3>
                    <span>
                      <Hourglass />
                      {intervalText(rule.minutes)} · {ruleMode(rule)}
                    </span>
                  </div>
                  <ChevronRight className={styles.chevron} />
                </Link>
              ))}
            </div>
          </section>
        );
      })}
      {!editing && <LibraryCreateAction label="Add Timing Rule" note="Set an interval for a medication, type or category."
        buttonRef={trigger} onClick={() => setEditing(true)} />}
    </div>
  );
}

function Activity({
  latest,
  zone,
  now,
}: {
  latest?: TimingWindow;
  zone: string;
  now: number;
}) {
  const clock = useRuleClock(latest?.clears ?? 0, now);
  if (!latest)
    return (
      <p className={styles.helper}>
        Matching entries appear here after logging.
      </p>
    );
  if (latest.rule.diazepamThresholdMg && latest.clears === latest.at) return <p className={styles.helper}>
    The latest matching entry was below the threshold. No logging interval started.
  </p>;
  const active = clock < latest.clears;
  const stamp = (at: number) => {
    const local = toLocalInput(new Date(at), zone);
    return (
      formatDay(local.slice(0, 10), { weekday: undefined }) +
      " · " +
      local.slice(11)
    );
  };
  return (
    <div className={styles.activity}>
      <div className={styles.activityState} data-cleared={!active}>
        {active ? <Hourglass /> : <Check />}
        {active
          ? remainingText(latest.clears - clock) + " remaining"
          : "Logging interval cleared"}
      </div>
      <dl>
        <div>
          <dt>Latest matching log</dt>
          <dd>
            <Link
              href={
                "/history/" +
                dayKey(latest.entry.takenAt, zone) +
                "?intake=" +
                encodeURIComponent(latest.entry.id)
              }
            >
              {stamp(latest.at)} <ArrowUpRight />
            </Link>
          </dd>
        </div>
        <div>
          <dt>{active ? "Clears" : "Cleared"}</dt>
          <dd>{stamp(latest.clears)}</dd>
        </div>
      </dl>
    </div>
  );
}

export function TimingRuleDetail({ id }: { id: string }) {
  const { data, now, mutate, busy } = useJournal();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState("");
  const edit = useRef<HTMLButtonElement>(null);
  const index = useMemo(() => (data ? snapshotTimingIndex(data) : null), [data]);
  if (!data || !now || !index) return null;
  const rule = data.timingRules?.find((r) => r.id === id);
  const back = (
    <Link className={styles.back} href="/timing-rules">
      <ArrowLeft />
      Timing rules
    </Link>
  );
  if (!rule)
    return (
      <div className={styles.page}>
        {back}
        <header className={styles.header}>
          <h1>Rule unavailable</h1>
          <p>This rule is no longer in this journal.</p>
        </header>
      </div>
    );
  const latest = latestWindow(index.series.get(rule.scope + ":" + rule.target));
  const members = data.medications.filter((m) =>
    index.forMedication(m.id).some((s) => s.rule.id === rule.id),
  );
  const closeEditor = () => {
    setEditing(false);
    requestAnimationFrame(() => edit.current?.focus());
  };
  async function remove() {
    try {
      setError("");
      await mutate("timing-rules/" + id, undefined, "DELETE", false);
      router.replace("/timing-rules");
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "The rule could not be removed.",
      );
    }
  }
  return (
    <div className={styles.page}>
      {back}
      <header className={styles.header}>
        <div className={styles.identity}>
          <ScopeIcon scope={rule.scope} />
          <div>
            <p>{timingScopes[rule.scope]}</p>
            <h1>{ruleLabel(rule, data.medications)}</h1>
          </div>
        </div>
      </header>
      <section className={styles.profile}>
        <div className={styles.interval}>
          <div>
            <h2>{ruleMode(rule)}</h2>
            <strong>{intervalText(rule.minutes)}</strong>
          </div>
          <TimerReset aria-hidden="true" />
        </div>
        <Activity
          latest={latest}
          zone={data.settings.timezone}
          now={now.getTime()}
        />
      </section>
      <section className={styles.group}>
        <h2>
          Covered medications <span>{members.length}</span>
        </h2>
        <div className={styles.members}>
          {members.map((m) => (
            <Link href={"/medications/" + encodeURIComponent(m.id)} key={m.id}>
              {m.name}
              {m.archived && " · Benched"} <ArrowUpRight />
            </Link>
          ))}
          {!members.length && <p>No medications currently match this rule.</p>}
        </div>
      </section>
      {editing ? (
        <RuleEditor
          data={data}
          rule={rule}
          onClose={closeEditor}
          onSaved={closeEditor}
        />
      ) : (
        <div className={styles.actions}>
          <button
            ref={edit}
            className={styles.primary}
            disabled={busy}
            onClick={() => {
              setConfirm(false);
              setEditing(true);
            }}
          >
            <Pencil />
            Edit rule
          </button>
          {!confirm && (
            <button
              className={styles.secondary}
              disabled={busy}
              onClick={() => setConfirm(true)}
            >
              <Trash2 />
              Remove rule
            </button>
          )}
        </div>
      )}
      {confirm && (
        <section className={styles.editor} aria-label="Confirm removal">
          <h2>Remove this rule?</h2>
          <p>
            Its interval will stop applying. Your saved intakes stay in the
            journal.
          </p>
          <div className={styles.actions}>
            <button
              className={styles.secondary}
              disabled={busy}
              onClick={() => setConfirm(false)}
            >
              Keep rule
            </button>
            <button className={styles.primary} disabled={busy} onClick={remove}>
              Remove rule
            </button>
          </div>
        </section>
      )}
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}
