import type { ReactNode } from "react";
import { DeveloperCode } from "./developer-code";
import { developerSource } from "./lib/developer-guide";
import guideStyles from "./developer-guide.module.css";
import styles from "./guide-notifications.module.css";

const contract = `import type { ReactNode } from "react";
import type { ExternalToast } from "sonner";
import type { NotificationChangePreview } from "@/features/notifications/lib/notification-change-preview";

export type JournalToastKind =
  | "success" | "error" | "info"
  | "warning" | "loading" | "update";

export type JournalNotificationDetails = {
  preview?: NotificationChangePreview;
  paragraphs?: ReactNode[];
  facts?: { label: ReactNode; value: ReactNode }[];
  links?: { label: string; href: string }[];
  footer?: ReactNode;
};

export type JournalNotificationUndo = {
  label?: string;
  pendingLabel?: string;
  successLabel?: string;
  receipt?: { token: string; expiresAt: string };
  onUndo: () => Promise<void> | void;
};

export type JournalToastOptions = ExternalToast & {
  persistence?: false;
  journalScope?: string;
  heading?: ReactNode;
  details?: JournalNotificationDetails;
  undo?: JournalNotificationUndo;
  variant?: "intake-saved" | "unchanged";
};`;

const basic = `"use client";

import { toast } from "@/features/notifications/journal-toast";

export function showJournalNotice() {
  return toast.info("Your saved entries are unchanged.", {
    persistence: false,
    heading: "A quick note",
    details: {
      paragraphs: ["Open this notice whenever you need more context."],
      facts: [{ label: "Scope", value: "This journal" }],
      links: [{ label: "Read the guide", href: "/guide" }],
      footer: "Reading pauses the notification timer.",
    },
  });
}`;

const intake = `"use client";

import { useJournalState } from "@/providers/journal-provider";
import { toast } from "@/features/notifications/journal-toast";
import type { Intake } from "@/lib/domain";
import {
  intakeNotificationSnapshot,
  savedNotificationRecord,
} from "@/features/notifications/lib/notification-change-preview";

type IntakeInput = Pick<Intake,
  "medicationId" | "quantity" | "takenAt" | "route"
>;

export function useNotifiedIntake() {
  const { data, mutate } = useJournalState();
  return async (input: IntakeInput) => {
    if (!data) throw new Error("The journal is still loading.");
    const saved = await mutate("intakes", input, "POST");
    const record = savedNotificationRecord(
      data.intakes, saved.data.intakes, saved.entityId,
    );
    const medication = saved.data.medications.find(
      (item) => item.id === record?.medicationId,
    );
    // Preview and Undo follow the confirmed response, never an optimistic guess.
    toast.success("Your intake is saved in the journal.", {
      persistence: false,
      journalScope: saved.notificationScope,
      heading: "Intake saved",
      variant: "intake-saved",
      details: {
        ...(record ? {
          preview: {
            after: intakeNotificationSnapshot(
              record, medication, saved.data.settings.timezone,
            ),
          },
        } : {}),
        paragraphs: ["Undo removes only this newly saved intake."],
        links: [{ label: "Open Daily Log", href: "/" }],
        footer: "Other entries stay as they are.",
      },
      ...(saved.undo ? {
        undo: { label: "Undo Intake", onUndo: saved.undo, receipt: saved.receipt },
      } : {}),
    });
    return saved;
  };
}`;

const preview = `import type { Medication } from "@/lib/domain";
import {
  medicationNotificationSnapshot,
  type NotificationChangePreview,
} from "@/features/notifications/lib/notification-change-preview";

// confirmedAfter comes from saved.data, not an optimistic form value.
export function medicationEditPreview(
  before: Medication,
  confirmedAfter: Medication,
): NotificationChangePreview {
  return {
    before: {
      kind: "medication",
      medication: medicationNotificationSnapshot(before),
    },
    after: {
      kind: "medication",
      medication: medicationNotificationSnapshot(confirmedAfter),
    },
  };
}`;

const updates = `"use client";

import { toast } from "@/features/notifications/journal-toast";

export async function runWithNotice(operation: () => Promise<void>) {
  const id = toast.loading("Waiting for the confirmed result…", {
    persistence: false,
    heading: "Checking for updates",
  });
  try {
    await operation(); // This operation must reject on failure.
    toast.success("The latest result is ready.", {
      persistence: false,
      id,
      heading: "All caught up",
    });
  } catch (error) {
    toast.error(error instanceof Error ? error.message : "Please try again.", {
      persistence: false,
      id,
      heading: "Refresh unsuccessful",
    });
  }
}`;

const persistent = `"use client";

import { toast } from "@/features/notifications/journal-toast";

export function showUpdateNotice(canApply: () => boolean, apply: () => void) {
  return toast.update("Finish your current entry before reloading.", {
    persistence: false,
    id: "pwa-update",
    heading: "App update ready",
    duration: Infinity,
    action: {
      label: "Apply Now",
      onClick(event) {
        // Guard synchronously; commit only after the complete visual exit.
        if (!canApply()) event.preventDefault();
      },
    },
    afterActionExit: apply,
    cancel: { label: "Update Later", onClick() {} },
    details: {
      paragraphs: ["A new version is ready when you are."],
      footer: "Apply Now and Update Later are available in the update panel.",
    },
  });
}`;

const dismissal = `"use client";

import { toast } from "@/features/notifications/journal-toast";

export function showThenDismissNotice() {
  const id = toast.info("A short-lived example.", { persistence: false });
  toast.dismiss(id); // Safe even before the card mounts.
}

export function dismissAllJournalNotices() {
  toast.dismiss(); // Each managed card finishes its own exit.
}`;

const statusBadge = `import {
  NotificationStatusBadge,
  type NotificationStatus,
} from "@/features/notifications/notification-status-badge";

export function NoticeStatus({ status }: { status: NotificationStatus }) {
  return <NotificationStatusBadge status={status} />;
}`;

const checks = `node --import tsx --test src/features/notifications/lib/journal-notification-lifecycle.test.ts
node --import tsx --test src/lib/server/journal-undo.test.ts
npm run lint
npm run typecheck`;

function Source({ path, children }: { path: string; children?: ReactNode }) {
  return (
    <a
      href={developerSource(path)}
      target="_blank"
      rel="noreferrer"
      className={styles.sourceLink}
    >
      {children ?? <code>{path}</code>}
    </a>
  );
}

function Heading({
  id,
  children,
  level = 2,
}: {
  id: string;
  children: string;
  level?: 2 | 3;
}) {
  const Tag = level === 2 ? "h3" : "h4";
  return (
    <Tag
      id={`notifications-${id}`}
      data-guide-outline-level={level}
      data-guide-outline-label={children}
    >
      {children}
    </Tag>
  );
}

function ReferenceTable({
  label,
  headings,
  rows,
}: {
  label: string;
  headings: string[];
  rows: ReactNode[][];
}) {
  return (
    <div
      className={styles.tableScroll}
      role="region"
      aria-label={label}
      tabIndex={0}
    >
      <table>
        <caption>{label}</caption>
        <thead>
          <tr>
            {headings.map((heading) => (
              <th key={heading} scope="col">
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index}>
              {row.map((cell, column) => (
                <td key={column}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Server-rendered reference; the optional child is the isolated, synthetic live playground. */
export function GuideNotifications({ children }: { children?: ReactNode }) {
  return (
    <article
      className={`${guideStyles.readingCard} ${styles.reference}`}
      data-notification-reference
    >
      <p className={styles.intro}>
        Notifications keep a short result in view and put the explanation one
        tap away. The collapsed card contains its summary and countdown; opening
        details reveals a saved-change preview or explanatory context, plus
        links and actions. Cards stay in one vertical list with a 10px gap,
        including while a card is pulled, expanded or collapsed. Pull a card
        down about 227px and release when the cue lights up to spring its
        details open; retract to cancel. The threshold shortens near the
        viewport edge. In a multi-card list, pull from the main icon so text
        remains available for scrolling. Reduced motion skips the spring.
        Undo stays in the header and appears in the expanded footer; information
        notices offer Got it. Up to 20 cards are mounted. Additional notices wait
        in arrival order and enter when an outgoing card releases its slot.
        Use the shared journal facade for every application notice.
      </p>
      <dl className={styles.overview}>
        <div>
          <dt>One Presentation</dt>
          <dd>
            <strong>6</strong> notice kinds
          </dd>
        </div>
        <div>
          <dt>Reading Time</dt>
          <dd>
            <strong>8.63s</strong> bar + 1s grace
          </dd>
        </div>
        <div>
          <dt>Server Undo</dt>
          <dd>
            <strong>15m</strong> receipt lifetime
          </dd>
        </div>
      </dl>
      {children}

      <Heading id="architecture">Architecture &amp; Ownership</Heading>
      <p>
        <Source path="src/providers/appearance-provider.tsx">
          AppearanceToaster
        </Source>{" "}
        mounts the themed host once. Sonner owns its outer list items, host
        arrival and native swipes. The adapter owns the shared viewport and
        fixed-gap list; the inner journal component owns details,
        its independent reading clock and its staged exit. Keep those state and
        transform owners separate when changing motion.
      </p>
      <ReferenceTable
        label="Source Ownership"
        headings={["Source", "Responsibility"]}
        rows={[
          [
            <Source key="facade" path="src/features/notifications/journal-toast.tsx" />,
            "Public methods, durable IDs, journal binding, saved queue replay, same-ID generations and dismissal routing.",
          ],
          [
            <Source
              key="content"
              path="src/features/notifications/journal-notification.tsx"
            />,
            "Summary, labelled details, change previews, countdown, actions and asynchronous Undo outcomes.",
          ],
          [
            <span key="preview">
              <Source path="src/features/notifications/lib/notification-change-preview.ts">
                Snapshot helpers
              </Source>
              {" + "}
              <Source path="src/features/notifications/notification-change-preview.tsx">
                Preview renderer
              </Source>
            </span>,
            "Typed, immutable display snapshots and noninteractive before/after records; no receipt tokens or journal prose.",
          ],
          [
            <Source
              key="clock"
              path="src/features/notifications/lib/journal-notification-lifecycle.ts"
            />,
            "Independent monotonic clocks, JSON-safe active-time checkpoints, exact progressive-speed integration, completion grace, exit registry and one-attempt Undo settlement.",
          ],
          [
            <span key="art">
              <Source path="src/features/notifications/sonner.tsx">sonner.tsx</Source> +{" "}
              <Source path="src/features/notifications/sonner.css">sonner.css</Source>
            </span>,
            "Host configuration, NotificationStackContext reveal/collapse policy, shared artwork, theme values, countdown paint and CSS phase hooks.",
          ],
          [
            <span key="badge">
              <Source path="src/features/notifications/notification-status-badge.tsx">
                Status badge
              </Source>
              {" + "}
              <Source path="src/features/notifications/notification-status-badge.module.css">
                Scoped status paint
              </Source>
            </span>,
            "Reusable six-status label/icon registry and static, noninteractive Badge presentation.",
          ],
          [
            <Source
              key="provider"
              path="src/providers/journal-provider.tsx"
            />,
            "Committed response, in-memory Undo callback and current journal state.",
          ],
          [
            <Source key="server" path="src/lib/server/journal-undo.ts" />,
            "Signed receipt validation and atomic reversal of one matching record.",
          ],
        ]}
      />

      <Heading id="api">Methods &amp; Options</Heading>
      <p>
        Import <code>toast</code> from{" "}
        <code>@/features/notifications/journal-toast</code>. Each notification method
        accepts a message plus optional options and returns a string or number
        ID. Calling <code>toast()</code> or <code>toast.message()</code> selects
        Info. This facade exposes neither Sonner’s promise helper nor its custom
        renderer; application code does not need to construct notification JSX.
      </p>
      <ReferenceTable
        label="Six Notice Kinds"
        headings={["Method", "Default Heading", "Default Lifetime / Artwork"]}
        rows={[
          [
            <code key="success">toast.success</code>,
            "Change saved",
            "8.633s bar + 1s active grace · BellCheck.",
          ],
          [
            <code key="error">toast.error</code>,
            "Action failed",
            "8.633s bar + 1s active grace · CircleAlert.",
          ],
          [
            <code key="info">toast.info</code>,
            "Journal notice",
            "8.633s bar + 1s active grace · The bulb lights from within on a 4.6-second loop. A softer gold outline frames the bright glass. Two sets of rays drift outward, with the shorter rays drifting outward twice above the bulb during its bright hold. Reduced motion shows a steady yellow bulb.",
          ],
          [
            <code key="warning">toast.warning</code>,
            "Please review",
            "8.633s bar + 1s active grace · TriangleAlert.",
          ],
          [
            <code key="loading">toast.loading</code>,
            "In progress",
            "Always infinite · RefreshCcw; no swipe, Escape or Cancel.",
          ],
          [
            <code key="update">toast.update</code>,
            "Update available",
            "8.633s bar + 1s active grace unless overridden · amber-powered Rocket.",
          ],
        ]}
      />
      <Heading id="status-badges" level={3}>
        Reusable Status Badges
      </Heading>
      <p>
        The heading uses <code>NotificationStatusBadge</code> with a spaced,
        decorative dot separating it from the result title. Its required{" "}
        <code>status</code> accepts the six notice kinds; optional{" "}
        <code>label</code> and <code>className</code> customize the display.
        Exported <code>NOTIFICATION_STATUS_REGISTRY</code> supplies each default
        label and Lucide symbol. A status describes the result; it never
        promises an Undo action.
      </p>
      <DeveloperCode
        label="Reusable Notification Status"
        language="tsx"
        code={statusBadge}
      />
      <ReferenceTable
        label="Status Badge Catalog"
        headings={["Status", "Label / Symbol", "Color Family"]}
        rows={[
          ["success", "Success / CircleCheck", "Emerald"],
          ["error", "Error / CircleAlert", "Rose"],
          ["warning", "Warning / TriangleAlert", "Amber"],
          ["info", "Info / Info", "Sky"],
          ["loading", "Loading / LoaderCircle", "Violet"],
          ["update", "Update / Sparkles", "Amber"],
        ]}
      />
      <p>
        The shared shadcn Badge stays 18px high with 10px semibold text, a quiet
        colored fill and an inward edge. Its 9.5px icon inherits the text color
        inside a nested glyph wrapper, avoiding Badge’s direct-child SVG size
        rule. Icons are hidden from accessibility APIs; the visible labels
        remain readable. The badge has no keyboard target, hover effect or
        animation and is not a separate live region.
      </p>
      <Heading id="contract" level={3}>
        Exact Public Contract
      </Heading>
      <DeveloperCode
        label="Notification Options"
        language="tsx"
        code={contract}
      />
      <p>
        <code>heading</code> supplies the short title. The message supplies the
        summary unless <code>description</code> explicitly overrides it. Missing
        paragraphs use kind-specific context. Footer copy and action/cancel
        controls appear inside expanded details. A supplied Undo is a separate,
        compact labelled control in the collapsed header or expanded footer;
        activating it never toggles expansion. <code>duration</code>,{" "}
        <code>id</code>, styling, action/cancel and callbacks originate in{" "}
        <code>ExternalToast</code>; the facade deliberately owns the native
        timer, close-button and rendering fields. Loading ignores a finite
        duration.
      </p>
      <ReferenceTable
        label="Option Behavior"
        headings={["Option", "Meaning / Default"]}
        rows={[
          [
            "heading / message",
            "Short title plus collapsed summary. Uses the Default Heading above unless supplied.",
          ],
          [
            "description",
            "Overrides the message only when defined; ReactNode values such as 0 remain intact.",
          ],
          [
            "details",
            "A typed preview replaces paragraphs/facts and uses a short generated footer rather than caller prose. Otherwise show up to four compact facts, or one context paragraph when no facts exist; [] still opts out of paragraph fallback. Related links become labelled icon tools; caller-supplied footer context remains for notices without a preview, and action/cancel controls remain available.",
          ],
          [
            "details.preview",
            "A NotificationChangePreview with optional before/after records; omit either side when unavailable rather than inventing it.",
          ],
          [
            "undo",
            "One attempt per click when a confirmed callback exists. Accessible defaults: Undo change → Undoing change → Change undone. Without a callback, the control remains visible and native-disabled with the label Undo unavailable for this notice. The same ready/pending/done/unavailable presentation appears in the collapsed header or expanded footer; failure stays inline or opens a detached error.",
          ],
          [
            "variant",
            "intake-saved supplies saved-intake context. unchanged is used only for an explicit server-confirmed no-change result; it becomes an informational notice with a neutral Same badge and no Undo.",
          ],
          [
            "id",
            "String or number. Reusing it replaces the notice, resets the clock and cancels stale exit work.",
          ],
          [
            "duration",
            "Nominal full-speed budget: 22,000ms ÷ 3 by default. The progressive curve extends the default bar to about 8.633 active seconds, then adds 1,000ms of active grace before exit. Explicit finite budgets use the same curve; Infinity hides the rail and marker. Loading always forces Infinity.",
          ],
          [
            "dismissible: false",
            "Blocks swipe, Escape and Cancel. Timeout, programmatic dismissal and primary actions still work.",
          ],
          [
            "icon",
            "A custom ReactNode replaces default artwork; null omits the default glyph.",
          ],
          [
            "action / cancel",
            "Synchronous handlers inside expanded details. Action honors preventDefault; Cancel exits regardless when eligible.",
          ],
          [
            "onAutoClose / onDismiss",
            "Timeout / explicit dismissal or native swipe. Action, Cancel and successful Undo call neither.",
          ],
          [
            "Native overrides",
            "Facade owns duration Infinity, custom JSX and no close button. It renders description/icon/actions internally; other native options are forwarded.",
          ],
        ]}
      />

      <Heading id="examples">Integration Recipes</Heading>
      <p>
        Call the facade from client event handlers or confirmed operation
        outcomes, not during render. Do not announce save success automatically
        from a mount effect; rendering and Strict Mode replay do not confirm a
        committed write.
      </p>
      <Heading id="basic" level={3}>
        A Small Notice With Useful Context
      </Heading>
      <DeveloperCode label="Basic Journal Notice" language="tsx" code={basic} />

      <Heading id="intake" level={3}>
        A Confirmed Intake With Real Undo
      </Heading>
      <DeveloperCode
        label="Receipt-Backed Intake Save"
        language="tsx"
        code={intake}
      />
      <p>
        Call the returned function from validated form submission inside
        JournalProvider. Keep the caller’s rejection handling and draft
        preservation. The provider already reports ordinary mutation errors;
        avoid adding a duplicate error notice. Reserve <code>intake-saved</code>{" "}
        for a newly saved intake; edits use general Success. The preview is
        independently derived from the confirmed record. Undo is always visible,
        but only enabled when the provider supplies its callback. Other notices
        retain a native-disabled gray control; absence of a receipt does not
        imply that no data was changed.
      </p>
      <p>
        A server-confirmed unchanged save uses the informational
        <code> unchanged</code> variant: “Nothing changed.”, a neutral Same badge,
        an oversized centered equal-sign icon and a Mauve-gray panel. The
        existing record links stay available, without a comparison, change
        recap or Undo. The outcome comes from complete record values captured
        in the winning atomic save, including private notes; equal display
        snapshots or a missing receipt alone never trigger it. Check-in version
        timestamps do not count as answer changes. The response-only flag stays
        out of saved journal data, and the display variant survives restoration.
      </p>

      <Heading id="previews" level={3}>
        Typed Change Previews, Without Private Prose
      </Heading>
      <p>
        <Source path="src/features/notifications/lib/notification-change-preview.ts">
          NotificationChangePreview
        </Source>{" "}
        is immutable presentation data with optional <code>before</code> and{" "}
        <code>after</code> records. Edits can show both sides; additions show
        the confirmed after-state, and removals show the captured before-state.
        Omit a missing side instead of manufacturing a comparison. The renderer
        is a static preview, never another form or an embedded live editor.
        Intake and medication snapshots reuse the actual MedicationCard,
        MedicationCardDose, category marks and artwork, including the original
        two-row layout and inward frame. The read-only base renders a plain
        container instead of a disabled editor button; presentation-only
        medication fields require no fabricated IDs or creation timestamps.
      </p>
      <ReferenceTable
        label="Preview Record Kinds"
        headings={["Kind", "Display Data"]}
        rows={[
          [
            "intake",
            "Saved medication name, quantity, strength, taken time, timezone, form/route and an optional medication display snapshot.",
          ],
          [
            "medication",
            "Name, optional ingredient, strength, default quantity, form, color, artwork/rotation, rotation status and category labels.",
          ],
          [
            "check-in",
            "Tracking day/period, word count, moods, energy/stress values and scales, sleep duration and optional bedtime; no journal body.",
          ],
          [
            "goal",
            "Daily maximum and inclusive start/end dates, with optional medication display data.",
          ],
          ["timezone", "The saved IANA timezone identifier."],
        ]}
      />
      <p>
        Build after-state from the confirmed <code>saved.data</code>. A writing
        acknowledgement containing only a note and timestamp cannot establish a
        complete check-in snapshot on its own. Use{" "}
        <code>savedNotificationRecord</code> with the response entity ID;
        without one, it accepts only a single provably new record. Medication,
        intake, check-in and goal helpers copy the supported display fields,
        including fresh arrays for moods/categories. A preview must not contain
        record IDs, receipt tokens, callbacks or raw journal prose. Never decode
        an Undo receipt to populate a preview, and never pretend that a missing
        response or a failed mutation produced a saved after-state.
      </p>
      <DeveloperCode
        label="A Medication Edit Preview"
        language="tsx"
        code={preview}
      />
      <p>
        Preview content occupies the labelled, inert-when-closed details region.
        When present it replaces free-form paragraphs and facts, while relevant
        links and action/cancel controls remain available. Medication, check-in,
        goal, timezone and removal receipts share a heading, a contextual
        subheading and one saved or removed record. Updates add compact
        Previous → Saved tiles for the display values that changed. Guidance
        explains the record’s effect and the Undo actually available. Intake routes
        appear inside their actual MedicationCard rail with a dot and matching
        form/category glyphs rather than as a loose caption outside the card.
        Check-ins, goals and timezone changes use compact visual summaries;
        journal prose stays out of previews. Notices without a record use the
        same heading hierarchy, tonal fact tiles and every supplied explanation
        paragraph. Full error messages stay readable in expanded content;
        fallback copy never invents a saved draft or a successful action. The playground
        above constructs both sides from invented records and its Undo only
        updates local React state; it never calls the journal API.
      </p>
      <p>
        Confirmed record previews also supply the two main text rows. A new
        entry reads “10 mg recorded for Ritalin.” An edit reads “15 mg intake
        updated for Ritalin.” The secondary row uses the recorded quantity,
        strength, time, date and route, with changed values first for edits.
        This copy is derived once when presenting the confirmed snapshot,
        including restored notices. Time-only or route-only edits do not claim
        that the dose changed. Other records summarize the actual medication,
        strength, rotation status, check-in period and metrics, daily maximum or
        timezone. Removal summaries name the removed amount. Unsupported
        snapshots retain the caller’s copy; equal display fields never imply an
        unchanged save. Refresh, clipboard, image, link and error notices have
        concise outcome headings with the essential context on their second row.
      </p>
      <p>
        Intake receipts begin with the confirmed saved card, without an
        introductory heading or repeated facts. Emerald200/300 marks use a 4:3
        mix with Emerald700/800 ink. Four pixels of paint-only padding and
        slightly heavier text and strokes never change the card’s geometry.
        The complete quantity × strength and total row is one amount change.
        Permanently open cream-paper history callouts connect above top-row
        values and below the amount, with Previous → Saved values and a short
        field explanation. They stay inside the reading panel without a portal
        or animation loop. The recap uses one half-width tile style for every
        field. Entry and Medication retain their exact destination links in the
        footer. Undo explains its operation in a tooltip, followed by brief
        snapshot guidance below the action row.
      </p>
      <p>
        Changing an intake’s medication atomically removes the original record
        and creates a new intake with a fresh ID and creation time. The new
        intake uses the saved notification; its single Undo restores the
        original and removes the replacement together. Later edits to either
        record block that reversal. Normal edits keep their ID. Response-only
        intake confirmation supplies the winning server before-state and saved
        ID, so concurrent saves cannot produce stale history. Confirmation and
        Undo metadata never become journal data.
      </p>

      <Heading id="expanded-tools" level={3}>
        Expanded Actions &amp; Page Backdrop
      </Heading>
      <p>
        A short, inset separator introduces a centered footer of small icon
        tools. Existing destinations retain their native href and full
        accessible label: Entry, Medication, Check-In, Day, Goals, Today,
        Journal and Guide receive fitting symbols. Each tool has a 30px tonal
        tile, a 17px glyph and an 8.5px caption within a 52px-wide, at least
        47px-high target. Intake receipts keep Entry, Medication, Undo, Collapse and Dismiss
        together in the footer. Record notices keep their Undo slot without a callback,
        native-disabled and gray. A real Undo uses the original callback,
        pending guard and failure handling; it is never inferred from a preview.
        Collapse returns focus to the summary before its details become inert.
        Following a normal destination link also collapses details without
        cancelling navigation; modified clicks keep their native new-tab
        behavior. A 9px footer at 50% ink alpha gives brief context. Intake
        previews explain Undo in a tooltip; other record previews keep their
        operation guidance in the receipt. Completed non-record
        actions, such as refreshing the journal, use Okay. Their supplied
        footer guidance lives in the main content,
        without duplicate navigation prose. Record receipts reuse the caller’s
        useful context alongside their saved card and structured recap, without
        repeating facts already on that card. Action/cancel
        controls retain their original behavior in a separate centered row when
        supplied. A final Dismiss tool sits at the far edge. From an expanded
        card it collapses the reading panel first, waits 150ms, then uses the
        same animated departure as an elapsed timer.
      </p>
      <p>
        Expanded content uses inset separators: the first divider has 4px of
        space above and 20px below, and the footer divider has 20px above and
        below. Preview rows have a 16px gap. A four-layer footer wash reaches
        200px or 59.2% of the card, whichever is smaller, at two-thirds opacity. Its longest, strongest
        dark Fuchsia900 base fades from 70% alpha to 36% halfway up, then to
        zero at the full height. Fuchsia600 starts at 18% and ends at 70% of
        that height; Pink400 starts at 10% and ends at 45%; Pink300 starts at 7%
        and ends at 28%. All paint stays behind the live tools and text, never
        changing their hit targets. Update, medication-policy and intake notices keep
        one brief footer context line, using the available width with 8px of
        inline padding. Other receipts explain snapshots and available Undo in
        their main content. Navigation stays in the existing destination tools,
        without a second set of repeated links.
      </p>
      <p>
        While a mounted notification has expanded idle details anywhere in the
        scrollable list, one fixed, aria-hidden sibling behind the toaster adds
        Mauve900 at 31% alpha. The modal owner checks the details and native
        host state; collapsed cards alone never open this veil, and another
        toaster cannot open it. It sits at z-index 999999998 below
        Sonner, fades over 220ms and never accumulates for multiple open
        notices. Removed or exiting cards cannot leave it active.
        It intercepts pointer input like a lightweight dialog shield. Pressing
        outside collapses details without dismissing the notice or spending its
        remaining timer; Escape follows the same collapse-first rule. The open
        details region exposes dialog and aria-modal semantics, while the toast
        itself stays visible. Reduced motion removes the fade. The root canvas
        and notification surface colors are unchanged.
      </p>

      <Heading id="updates" level={3}>
        Replace Loading In Place
      </Heading>
      <DeveloperCode
        label="One ID, Confirmed Outcome"
        language="tsx"
        code={updates}
      />
      <p>
        A same-ID update creates a new generation, resets reading time and
        invalidates stale exit callbacks. For the actual journal refresh, follow{" "}
        <Source path="src/features/journal/daily-reflection-editor.tsx">
          DailyReflectionEditor
        </Source>
        : provider <code>refresh()</code> communicates failure through committed
        error state, so resolution alone is not proof of success.
      </p>

      <Heading id="saved-queue" level={3}>
        Refresh-Safe Notification Queue
      </Heading>
      <p>
        Confirmed journal notices keep their IDs, display snapshots, related
        links and exact remaining active countdown in this browser. Ordinary
        navigation, a hard refresh and closing/reopening the installed app
        restore that queue after the server-authenticated journal scope binds.
        Time spent closed or hidden does not consume its reading budget. A
        notice already in its final grace resumes the remaining grace; an
        expired or dismissed notice stays dismissed.
      </p>
      <p>
        Public IDs stay stable in storage and in <code>toast.dismiss(id)</code>.
        Restored cards receive fresh native screen IDs, while a live same-ID
        update keeps its current host. This prevents an old removal animation
        from dismissing a restored card during a rapid journal switch. The old
        journal’s painted content is hidden immediately before native cleanup.
        Async journal producers pass their original acknowledgement’s
        <code> notificationScope</code> as <code>journalScope</code>; a late
        result from another journal is ignored before it can enter this queue.
      </p>
      <ReferenceTable
        label="Saved Queue Contract"
        headings={["Layer", "Behavior"]}
        rows={[
          [
            "Namespace",
            "JournalProvider binds the server-generated SHA256 workspace scope. Each journal has its own pill-happens:notifications:v1:<scope> localStorage envelope; passwords and session credentials are never stored here.",
          ],
          [
            "Checkpoint",
            "A versioned duration (null means Infinity) plus elapsed active milliseconds. The browser gets a fresh monotonic time origin after reload. Pointer, hover and focus pauses are transient and never replayed.",
          ],
          [
            "Writes",
            "Changed clocks checkpoint at most twice per second, plus pagehide, pageshow, beforeunload, visibility changes and provider cleanup. Abrupt process termination can lose up to one 500ms checkpoint interval. Paused/indefinite notices skip unchanged periodic writes. Browser storage must remain available; clearing website data removes the saved queue.",
          ],
          [
            "Commands",
            "Undo persists its original signed receipt and wall-clock expiry, then rebinds to the current provider. Restoration never performs a write. Expired or interrupted pending Undo is unavailable rather than replayed automatically.",
          ],
          [
            "Isolation",
            "Confirmed logout and definitive unauthenticated redirects clear only that journal. Failed logout, offline session checks and ordinary route cleanup retain the queue. Removal tombstones and namespace generations reject stale-tab checkpoints.",
          ],
          [
            "Capacity",
            "No notification-count cap or silent eviction. A 2MiB serialized byte budget and browser quota guard preserve the existing saved payload on failure; pending notices remain usable in memory.",
          ],
          [
            "Live-only work",
            "Use persistence:false for examples and callback-only notices. Loading requests and service-worker prompts stay live-only: they cannot resume an abandoned operation. The PWA provider reannounces an actual waiting worker.",
          ],
        ]}
      />
      <p>
        <Source path="src/features/notifications/lib/journal-notification-persistence.ts">
          The queue store
        </Source>{" "}
        validates version, scope, timestamps, JSON data and clock ranges.
        <Source path="src/features/notifications/lib/journal-notification-descriptor.ts">
          Display validation
        </Source>{" "}
        additionally checks preview records, medication appearance and local
        destinations. Saved callbacks, arbitrary markup and external action URLs
        are never executed. Guide examples opt out so they do not leave
        demonstration notices in a real journal.
      </p>

      <Heading id="persistent" level={3}>
        Persistent Update Actions
      </Heading>
      <DeveloperCode
        label="Persistent Update With Guarded Action"
        language="tsx"
        code={persistent}
      />
      <p>
        Supply a synchronous action guard and put the worker-aware reload in
        <code> afterActionExit</code>; the production implementation is in{" "}
        <Source path="src/providers/pwa-provider.tsx">PwaProvider</Source>. An
        action calls its handler, then exits unless the event was prevented.
        Only the current notice can run its deferred commit after the exit;
        replacement, scope changes or cancellation discard it. Update Apply
        collapses details first, then tilts right and left, charges and flicks
        away before activating the waiting worker. The full icon stays with the
        card throughout. A bounded fallback covers missing animation-end events.
        Cancel calls its handler and exits regardless of preventDefault. These
        action and cancel handlers are synchronous; use <code>undo.onUndo</code> for a tracked
        asynchronous reversal.
      </p>

      <Heading id="dismiss" level={3}>
        Dismiss Through The Facade
      </Heading>
      <DeveloperCode
        label="Single And Bulk Dismissal"
        language="tsx"
        code={dismissal}
      />
      <p>
        Do not replace these calls with a direct Sonner import: managed cards
        need their collapse and exit sequence. Loading can still be dismissed
        programmatically. Timeout calls <code>onAutoClose</code>; explicit
        dismissal, Escape and native swipe call <code>onDismiss</code>. Action,
        Cancel and successful Undo call neither.
      </p>

      <Heading id="clock">
        Independent Countdown &amp; Stack Interaction
      </Heading>
      <p>
        The stack is always a normal-flow vertical list with a viewport-bounded
        scroller. Every card opens its own details on the first activation;
        several cards can remain open together. Native item height and pull
        displacement move the following cards, preserving the same 10px gap
        throughout recoil and expansion. Horizontal swipe dismissal and the
        keyboard order follow the visible, newest-first list.
      </p>
      <p>
        Admission is limited to 20 mounted cards, including outgoing native
        hosts until they unmount. Additional notices wait in arrival order,
        retaining their IDs, saved content and entire unused reading budget.
        Same-ID replacements keep their slot or queue position. Cancelling a
        waiting notice removes it immediately. New arrivals preserve the
        reading position when the list is already scrolled; a quiet count at
        the end indicates how many notices are waiting.
      </p>
      <p>
        A finite notice starts counting only when its complete card is inside
        both the screen and the stack scroller, and its host has finished
        fading in. Partial clipping, scrolling offscreen, backgrounding the
        app and waiting in the queue preserve its remaining time. Expanded
        details, keyboard focus, non-touch hover, a held pointer and pending
        Undo also pause that notice independently. All active holds must clear
        before counting resumes. Infinite notices show neither rail nor
        final-seconds marker. Restored notices retain their saved active time
        and wait for full visibility again.
      </p>
      <p>
        The default nominal budget is <code>22_000 / 3</code> milliseconds,
        about 7.33 seconds at full speed. Above 30% remaining, the bar runs at
        full speed. Between 30% and 10%, speed decreases continuously to one
        half; the final 10% remains at half speed. The exact elapsed-time
        mapping makes the default bar last about{" "}
        <strong>8.633 active seconds</strong>. A separate{" "}
        <strong>1,000ms active grace</strong> keeps the card usable after the
        bar empties, before its existing staged exit. Holding or opening details
        pauses that grace too.
      </p>
      <p>
        Explicit finite durations are nominal budgets under the same curve. Bar
        time equals <code>duration × (0.9 + 0.4 × ln(2))</code>; grace is added
        afterward. The clock inverts the integrated speed curve instead of
        advancing progress by per-frame subtraction, so a long sample and many
        short samples agree. Its snapshot separates nominal remaining time,
        progress, true active time until the bar is empty, completion and grace
        remaining. The tiny 3/2/1 marker uses that true remaining time,
        excluding grace, so slowing the last segment never makes its numbers
        misleading.
      </p>
      <ReferenceTable
        label="Countdown Breakpoints"
        headings={["Remaining Bar", "Behavior"]}
        rows={[
          [
            "50% → 0%",
            "The bar and card begin a restrained pulse together. Its amplitude and phase-preserving playback rate rise continuously until the bar empties.",
          ],
          [
            "40% → 10%",
            "The existing gradient gradually mixes toward Rose500, independently of the pulse clock.",
          ],
          [
            "30% → 10%",
            "Speed eases continuously from full to half; the shared bar/card pulse keeps accelerating on its separate halfway-to-empty ramp.",
          ],
          [
            "10% → 0%",
            "Half-speed finish and full Rose color; pulse speed continues rising toward its fastest restrained cycle at zero.",
          ],
          [
            "Last 3 active seconds",
            "A 34px, noninteractive 3/2/1 clock badge straddles the rounded top-left card border, with Pink200 digits and a circular remaining-time arc.",
          ],
          [
            "Bar empty",
            "The final 1 uses the same clipped flip departure as replaced digits; its case then folds and fades, leaving 1,000ms active grace for a final action.",
          ],
        ]}
      />
      <p>
        Visible clocks sample every <strong>200ms</strong>, with exact wakes at
        countdown and grace boundaries; the bar’s transform interpolates between samples,
        preserving rounded endcaps. Color urgency runs from 40% to 10%. A
        separate shared pulse ramp starts at 50% remaining and increases all the
        way to zero for both the bar and the paint-only card glow. Their CSS
        animations keep a 1,400ms base duration and use phase-preserving
        <code> updatePlaybackRate()</code> to reach an effective 450ms cycle
        without restarting their phase. Arrival, width, urgency and card-exit
        motion have separate owners. Decorations run only while their summary
        is visible. Offscreen cards have no countdown wake timer. Actual reading
        pauses also freeze urgency pulses and
        the tiny marker, while ordinary finite artwork retains its separate
        visibility policy.
      </p>
      <p>
        Pointer-down pauses immediately, with each pointer ID tracked
        separately. A hold of at least 350ms, movement beyond 8px or pointer
        cancellation suppresses the following click; a short tap opens that
        card’s details directly.
        Window release and cancellation, window blur and page hiding clear
        stranded holds. Releasing a held gesture clears non-keyboard focus so
        its timer can resume; keyboard-visible focus remains a reading pause.
        Summary controls suppress touch callouts; expanded body text remains
        selectable without starting a pull gesture.
      </p>
      <p>
        One gesture flag survives intermediate clicks until the last contact
        releases; the pointer map also covers active drags. Cancelled gestures
        reset Sonner’s offsets and use its drag-end cleanup, then release only
        the toaster’s interaction state. They never invoke the toast’s
        swipe-to-dismiss pointer-up path. A stale native swipe attribute cannot
        keep the reading clock paused after every contact has ended.
      </p>
      <p>
        The real summary button supports Enter/Space and exposes expanded,
        controls, labelled-by and described-by relationships. Closed details are
        inert and hidden from accessibility APIs; expanded details form a
        labelled region. The shared stack scroller owns vertical overflow and
        is capped at 82.875% of the current visual viewport height when details
        are open. The screen keyboard, zoom and orientation changes update
        that viewport without per-card polling. Sonner retains horizontal
        dismissal and its Alt+T focus shortcut. Escape first collapses an open
        notification and returns focus to its summary; the next press dismisses
        that notice if eligible. Holding Escape does not advance both steps.
        Pending Undo blocks pointer swipe starts and dismissal; it does not
        trap focus. Inline failure uses{" "}
        <code>role=&quot;alert&quot;</code>.
      </p>

      <Heading id="motion">Motion Phases &amp; Timing</Heading>
      <ReferenceTable
        label="Timing Ownership"
        headings={["State / Effect", "Timing", "Behavior"]}
        rows={[
          [
            "Card arrival / finish ring",
            "860ms / 1,100ms + 350ms",
            "One finite card entrance, followed by an independent expanding finish ring.",
          ],
          [
            "Countdown entry",
            "780ms unfold + 140ms delay",
            "A separate elastic rail grows into place after card entry starts. A 650ms ignition glow at 200ms and 760ms travelling thread at 270ms settle into its live bar without delaying the clock.",
          ],
          [
            "Urgency pulse / tiny marker",
            "1,400ms → 450ms effective; badge 480ms in / 520ms beat / 360ms out",
            "Bar and paint-only card pulse share the 50% → 0% ramp, separate from 40% → 10% Rose color urgency. The corner clock grows from inside the card and settles across its rim. Clipped incoming digits flip into place while old digits lift away; the same 260ms departure carries the final 1 out. A circular remaining-time arc, a brief casing rebound and one bounded ring pulse follow each change. Its opaque face uses 14.5px/800 tabular digits, with a matching daytime palette. Values follow actual active time. Holds settle to a readable digit; hidden and reduced-motion badges have no running effects. Every finite animation is removed when complete, with no extra timer or frame loop.",
          ],
          [
            "Main artwork / glyph",
            "1,320ms + 90ms / 720ms + 160ms",
            "The illustration unfurls and settles; a separate glyph transform keeps its reveal independent.",
          ],
          [
            "Halo / echo / flash",
            "760ms + 590ms / 900ms + 710ms / 620ms + 620ms",
            "Coordinated finite rings and a soft central flash answer the landing.",
          ],
          [
            "Sparks / plate unfold",
            "8 × 640ms + (640ms + 18ms/index) / 940ms + 120/180ms",
            "Eight staggered glints and separate rear-plate wrappers finish their entrance once; nested spin wrappers and inner plate faces own the later rotation and sway independently.",
          ],
          [
            "Rear-card rotation",
            "4.5s turns after the artwork entrance",
            "The violet base turns counterclockwise and the nearer pink card turns clockwise, on independent CSS wrappers. Matching seam speeds give each turn a gentle, continuous pace change. The nearer pink plate is reduced by another quarter to about 34.43px; the violet base by another fifth to about 37.28px, before the complete artwork’s 8/7 scale. The front tile and illustration rail remain unchanged. Offscreen layers pause; reduced motion keeps both still.",
          ],
          [
            "Status motion",
            "Bell 4.8s after 1,660ms; Loading 2.4s",
            "The success bell rings continuously with fast → slow → fast pacing and matched neutral seam velocities. Both loops follow data-motion-paused independently of reading pauses; there is no idle bell interval.",
          ],
          [
            "BellRing accents",
            "4.8s envelope / 200ms twitch after 1,660ms",
            "Side curves are fully visible at 0–12% and 88–100%, fade at 12–18% and 82–88%, and stay hidden at 18–82%. Mirrored outward twitches add a small rotation and 0.7 → 1 → 0.7 opacity, exactly 24 times per bell cycle. They inherit the bell rotation, pause in phase when outside the visible list, and hide during reverse, static and reduced-motion states.",
          ],
          [
            "Undo feedback",
            "Pending spin 1s; completed check 240ms",
            "An in-flight reversal keeps its visible state; success holds the reading clock for the 450ms completed beat.",
          ],
          [
            <code key="collapse">collapsing</code>,
            "280ms",
            "Close expanded details first; detail opacity uses 190ms.",
          ],
          [
            <code key="anticipate">anticipate</code>,
            "180ms",
            "Pull down 12px and grow to 1.045 before the complete upward launch; artwork reverses over 300ms.",
          ],
          [
            <code key="depart">depart</code>,
            "360ms",
            "Launch past the viewport top using the measured --notification-exit-y; fade, then dismiss the native item.",
          ],
          [
            "Reduced motion",
            "80ms final budget",
            "CSS animations/transitions disabled; collapse/anticipation delays skipped.",
          ],
        ]}
      />
      <p>
        Custom exit budgets total <strong>540ms collapsed</strong> or{" "}
        <strong>820ms expanded</strong>, followed by Sonner’s own unmount
        window. Native swipes use Sonner’s directional exit instead. Do not
        assert exact DOM-removal time from the custom budget. Hover styling is
        limited to desktop fine-hover pointers; mobile has none.
      </p>
      <p>
        Update Apply uses a separate <strong>1,540ms</strong> launch after any
        280ms detail collapse. Completion follows the card’s own animation-end
        event, with a 200ms fallback margin and an 80ms static reduced-motion
        handoff. One bounded extension lets a late-painted launch finish before
        the fallback commits. Its measured exit vector clears the viewport to the right;
        charge light and three short trails share that single finite timeline.
        It creates no render loop. Later and ordinary dismissals keep the normal
        exit, with their icon stack intact until the whole card leaves.
      </p>

      <Heading id="visuals">Visual Reference &amp; Alpha Math</Heading>
      <p>
        The summary starts at <strong>77px</strong>; finite notices add a 16px
        root reserve above it for the countdown. Indefinite notices have neither
        a rail nor that reserve. Its independent Undo sits at the top right in
        both collapsed and expanded states, and also appears in the centered
        footer while expanded, with a quiet icon tile and a short label
        underneath. Longer copy and expanded previews may increase the card
        height. The host is top-center, <code>min(460px, 100vw − 32px)</code>{" "}
        wide, with up to 20 cards and a 10px gap. Mobile side offsets are
        16px and top offsets include the safe area. The entire card keeps
        <code> --toast-fuchsia-surface</code>: Fuchsia950 at 47% color alpha
        above a strong 32px standard/Safari backdrop blur. A 50/50
        Fuchsia950–Purple950 mix at 67% covers the Pink300 highlight. During the final third of the
        countdown, a Pink800 and Rose800 wash rises from 0% to 17%. Page content behind it is softened while the
        notification’s own text and controls stay sharp. Reduced transparency
        uses an opaque same-hue surface. Every icon tile keeps its Fuchsia900
        layer at 69% alpha and adds the same deep Fuchsia/Purple mix at 78% on
        its front face. There is no ambient background field; the late-countdown
        glow remains a separate paint-only overlay. This translucent surface is
        separate from the application canvas: opaque Plum/Black
        <code> #29213b</code> beneath the unblurred violet light field,
        Pink300 at 21% and Purple900 at 69%. Loading and fallback
        views share a violet still with those same washes. Semantic reading
        panels retain light/dark roles.
      </p>
      <ReferenceTable
        label="Exact Presentation Values"
        headings={["Element", "Value / Reason"]}
        rows={[
          [
            "Artwork scale",
            "The complete 49px artwork renders at 8/7 scale in a reserved 56px rail: the front tile, glyph, rear cards, borders and glow all grow together. The 35.94px face renders at about 41.07px, and the 27.5625px glyph at 31.5px. Violet and pink rear plates retain independent opacity and opposite turns. Arrival and exit transforms stay on their original owners. Summary left padding remains 15px on desktop and 14px on phones.",
          ],
          [
            "Main text / context",
            "14px, weight 650 heading beside an 18px status badge with 10px, weight 600 text and a 9.5px icon. The 3px dot uses the badge ink, sits 14px after the heading and keeps 8px before the badge; heading and message have 6px between them.",
          ],
          [
            "Short secondary copy",
            "Both modes use readable light ink at 70% color alpha. The copy is a single ellipsized line. The header grid owns a guaranteed 14px column gap before the right-side tool, so narrow update messages yield before the action instead of wrapping or colliding.",
          ],
          [
            "Expanded details",
            "General detail context uses 88% ink alpha in both modes. A generated change summary uses full primary ink at 13px, weight 700, immediately after the top divider. The preview grid has 16px gaps; three-column captions keep History/Before, BadgeCheck/After or Saved, and Trash2/Removed independently centered above their original shared cards, with yearless dates or status at the right.",
          ],
          [
            "Static layered frame",
            "The inner pink edge and expansion-only middle band retain their existing geometry. The static outer rim uses the front icon’s resolved background color, including its transparency. An outward box shadow restores the earlier layered frame with its 18px corners and restrained Pink400 exterior glow; the rim has no moving highlights.",
          ],
          [
            "Surface / countdown",
            "Card uses a translucent Fuchsia950 surface at 65% of its 47% alpha above one 32px standard/Safari backdrop blur, a Pink300 highlight at 11%, then a 67% Fuchsia950/Purple950 depth layer. Icon tiles add Fuchsia900 at 69% over their original bases; the front face adds the same mixed depth color at 78% and a 2.25px inward accent rim. Separate owners control arrival, ambient art, countdown and final rose pulse; pause and reduced-motion gates cover every layer.",
          ],
          [
            "Last-seconds marker",
            "28×28px dial with a 10px radius, centred at 6px/6px on the top-left border. The 14px/750 digits roll through a clipped dark face while a fine progress rim and soft glow deepen from Rose200 to Rose800 over the final three active seconds. Native animations seek to the reading clock, freeze during holds and stop when hidden; reduced motion keeps static, readable digits. No pointer target, layout growth or accessible countdown chatter; infinite notices omit it. The scrollable list reserves 18px above and 16px at the sides, preserving the cards’ width while protecting the corner dial.",
          ],
          [
            "Header / unavailable Undo",
            "Header and footer icon actions share a 30px square tile, 9px radius and 2px border. Ordinary tools add an inward 2px outline; Apply uses a raised violet face, contrasting CheckCheck glyph and press feedback within the same geometry. Lucide glyphs are 17px with 2.25 stroke, and captions sit 3px below at 8.5px/500. A 52px-wide, at-least-47px-high control preserves the touch target. Pending Undo spins its standard-size loader; completion turns green; unavailable Undo stays quiet and disabled. Okay acknowledges information and Details/Collapse toggles context.",
          ],
          [
            "Expanded backdrop / footer",
            "One viewport shield per owning wrapper: Mauve900 at 31% with a 220ms fade. Expanded cards share Base UI’s reference-counted page scroll lock with dialogs; the always-visible collapsed list alone does not lock the page. Touch and wheel guards allow notification scrolling while blocking pans on the header, at scroll boundaries and outside the card. The shield captures an outside press through its release and consumes the click before collapsing without dismissing. Focus stays inside the notification list while any card is expanded. The first divider has 4px above/20px below; the footer divider has 20px above and below, uses 10% ink and stops 13px short of the card edges. Tools use 12px gaps and include a far-edge Dismiss action. The bottom wash is min(200px, 59.2%) at two-thirds opacity: Fuchsia900 70% holds through half its height, then fades to zero; Fuchsia600 18%, Pink400 10% and Pink300 7% finish at 70%, 45% and 28% of that height.",
          ],
          [
            "Artwork / bell",
            "Successful saves use a two-tone BellCheck: the bell, clapper and two installed Lucide BellRing curves use primary text ink; only .journal-toast-bell-check uses Emerald600 (oklch(59.6% 0.145 163.225)). The glyph retains 27.5625px sizing and 2.9 stroke. Its independent --toast-icon-surface keeps the existing dark base below a Fuchsia900 69% overlay and the shared Fuchsia950/Purple950 mix at 78%. Other kinds retain their own base pigments below the same depth layers. The old corner bell, chevron and StarCheck shape remain absent.",
          ],
        ]}
      />
      <p>
        Successful saves use BellCheck; Error, Info, Warning and Loading keep
        fitting status symbols on their Mauve tile. Update uses a split
        Rocket drawing: a 4.8-second coast-and-boost loop warms the rear fins,
        with amber exhaust, a soft engine glow and six staggered dust particles
        that travel beyond the icon tile. The fixed SVG scene uses native CSS
        animation, pauses when hidden and respects reduced motion. Icon artwork paints above
        the rest of its card, and the Update badge uses Amber. Its expanded card
        replaces generic
        actions with a Pink300-tinted overview, a separate handoff section with
        two compact build/record stats and a 2:1 row of 58px Apply Now and Later
        buttons. Their 12px main labels sit above unchanged 8.5px captions;
        the CheckCheck and fading-clock glyphs retain their 21px size. A 3px face
        inset halves the middle band, with thinner touching edges and a small
        overlap from the inner line. The
        overview’s “On device” status confirms that the files are downloaded.
        The “Show update details” button below the Later explanation reveals
        three compact preflight rows with connected icon tiles,
        individual violet/pink/amber accents, clear descriptions and separate
        right-aligned statuses for app files, saved records and open drafts,
        followed by a centered, two-sentence journal-safety note. Its
        86% / 44ch width cap and two-line clamp share the handoff description’s
        typography. Header and footer Apply keep the ordinary tools’ size,
        stroke weight and separate caption, with a raised violet confirmation
        key that lifts on hover and depresses when pressed. All three Apply
        controls use the same simple CheckCheck icon.
        Every Apply control shares the guarded launch/handoff, beside Collapse
        and Dismiss. The base surface uses a
        single 32px backdrop blur; reduced transparency keeps an opaque surface. Their
        accents retain useful distinctions. AppearanceToaster follows the
        resolved appearance context. These values describe the current
        presentation; they do not certify every text/background combination for
        contrast.
      </p>

      <Heading id="undo">Safe Undo From Response To Server</Heading>
      <ol className={styles.steps}>
        <li>
          The mutation captures before/after snapshots inside the winning atomic
          write, including contention retries.
        </li>
        <li>
          Its response may include <code>_undo</code> with a signed token,
          expiry and optional entity ID. The provider strips that metadata from
          application state and exposes <code>saved.undo</code>.
        </li>
        <li>
          After an explicit click, the callback posts the token to{" "}
          <Source path="src/app/api/undo/route.ts">POST /api/undo</Source>.
          Authentication and same-origin mutation checks still apply.
        </li>
        <li>
          The server checks signature, journal scope and expiry, compares the
          current target against the signed after-state, then restores only its
          before-state. Unrelated edits survive.
        </li>
      </ol>
      <p>
        Receipts last <strong>15 wall-clock minutes</strong>; reading pauses do
        not extend that expiry. They are HMAC-signed with a domain-separated key
        derived from SESSION_SECRET, not encrypted: base64url payloads can
        contain record snapshots. Keep them out of URLs, analytics and logs. The
        refresh-safe queue stores them only in this browser’s journal-scoped
        envelope with their original expiry; that local data is sensitive and is
        not encrypted. Confirmed logout clears the queue. They never enter the
        stored journal JSON. No-op changes, secrets shorter than 32 characters
        and oversized optional receipts omit Undo without turning a committed
        save into a reported failure.
      </p>
      <p>
        Undo supports intake, medication, goal, settings and a
        day/period-specific check-in, plus atomic intake replacement pairs. Removing a medication that gained linked
        records is refused; restoring an intake or goal requires its medication.
        Medication history is reconciled again. Repeating an undo is harmless
        when the target already equals its before-state; tokens are not a
        permanently consumed, one-use ledger. Receipt text is limited to
        1,500,000 characters and the JSON request to 2,000,000 bytes.
      </p>
      <Heading id="undo-errors" level={3}>
        Failure Outcomes &amp; Limits
      </Heading>
      <ReferenceTable
        label="Undo Outcomes"
        headings={["Case", "Result / Caller Behavior"]}
        rows={[
          [
            "400 invalid / 403 other journal",
            "Reject malformed or tampered signatures and cross-journal receipts; do not reconstruct a token.",
          ],
          [
            "410 expired / 400 rotated secret",
            "Expiry reports 410; a signature invalidated by secret rotation reports 400. Review or edit the current record.",
          ],
          [
            "409 newer change / linked record",
            "Keep the newer state intact. Do not restore a client-side snapshot over it.",
          ],
          [
            "Network or API failure",
            "Keep the expanded inline error; enable a deliberate retry. Never automatically replay a write.",
          ],
          [
            "Card closing, dismissed or replaced mid-Undo",
            "A late failure opens a fresh Undo unsuccessful notice; a late success leaves the replacement card alone.",
          ],
          [
            "Undo success",
            "Hold the completed icon/accessible label for 450ms with the reading clock paused, then exit. No second mutation runs automatically.",
          ],
        ]}
      />

      <Heading id="testing">Tests &amp; Integration Checklist</Heading>
      <p>
        <Source path="src/features/notifications/lib/journal-notification-lifecycle.test.ts">
          Lifecycle tests
        </Source>{" "}
        cover exact speed breakpoints, long-vs-partitioned elapsed time,
        independent clocks, overlapping pauses and completion grace,
        monotonic/indefinite time, pre-mount dismissal, stale generations and
        detached Undo outcomes.{" "}
        <Source path="src/lib/server/journal-undo.test.ts">Server tests</Source>{" "}
        cover record isolation, conflicts, signature/scope/expiry, check-in
        periods, dependency/payload limits, large Unicode writing and winning
        CAS snapshots, including a Postgres test fixture. Browser checks also
        need real focus, native pointer swipes, height/scroll and both themes.
      </p>
      <DeveloperCode
        label="Notification Verification"
        language="shell"
        code={checks}
      />
      <ul className={styles.checklist}>
        <li>
          Await confirmed mutations; offer Undo only when the response provides
          it.
        </li>
        <li>
          Keep the summary short and put record-specific context/actions in
          details.
        </li>
        <li>
          Reuse one ID for loading/result updates; clear abandoned persistent
          notices.
        </li>
        <li>
          Check 320px width, long copy, expanded scrolling, keyboard and reduced
          motion.
        </li>
        <li>
          Verify clipped and queued cards retain their full remaining budget,
          individual and hidden-document pauses preserve grace, and Undo failure remains safe
          during exit, after dismissal or after replacement.
        </li>
        <li>
          Check the 20-card cap, FIFO admission, queue cancellation, refresh
          restoration, fixed gaps through pulling and expansion, first-click
          details and outside/Escape collapse.
        </li>
        <li>
          Keep native flow displacement, inner exit motion, countdown entry
          and artwork transforms independent.
        </li>
      </ul>
    </article>
  );
}
