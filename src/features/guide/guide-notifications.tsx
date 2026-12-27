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
        links and actions. Cards stay in one vertical list with a 7px gap,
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
            "10 seconds of visible reading time · CircleCheck.",
          ],
          [
            <code key="error">toast.error</code>,
            "Action failed",
            "10 seconds of visible reading time · CircleAlert.",
          ],
          [
            <code key="info">toast.info</code>,
            "Journal notice",
            "10 seconds of visible reading time · Lightbulb lifts and tilts.",
          ],
          [
            <code key="warning">toast.warning</code>,
            "Please review",
            "10 seconds of visible reading time · TriangleAlert.",
          ],
          [
            <code key="loading">toast.loading</code>,
            "In progress",
            "Always infinite · LoaderCircle; no swipe, Escape or Cancel.",
          ],
          [
            <code key="update">toast.update</code>,
            "Update available",
            "10 seconds of visible reading time unless overridden · Rocket lifting off.",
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
          ["update", "Update / Rocket", "Orchid"],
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
            "Timed notices share a ten-second countdown. Infinity keeps a notice open and hides the timer. Loading is always indefinite.",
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

      <Heading id="expanded-tools" level={3}>Reading and actions</Heading>
      <p>
        Open the summary for the full message and any attached snapshot or changed
        values. Related links and extra actions sit below it. Undo is available
        directly on reversible notices. Escape closes details first.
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
        displacement move the following cards, preserving the same 7px gap
        throughout recoil and expansion. Swipe left, right or up on a summary
        to dismiss its notification. In a scrolling stack, swipe from the icon
        or clock to dismiss a card and drag its text to scroll.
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
        Timed notices have ten seconds of visible reading time. The centered
        timer follows the actual time remaining as the rail eases to a stop.
        Each of the last three seconds requests a light tap on supported phones.
        Reaching zero starts dismissal. Loading and persistent update notices
        wait for their operation or an explicit action.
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
        that viewport without per-card polling. Sonner handles swipe dismissal
        and its Alt+T focus shortcut. Escape first collapses an open
        notification and returns focus to its summary; the next press dismisses
        that notice if eligible. Holding Escape does not advance both steps.
        Pending Undo blocks pointer swipe starts and dismissal; it does not
        trap focus. Inline failure uses{" "}
        <code>role=&quot;alert&quot;</code>.
      </p>

      <Heading id="motion">Motion and feedback</Heading>
      <p>
        The bell swings from its crown. Its two sound marks briefly appear at the
        ends of the swing. Reduced motion keeps the bell still. Dialog submissions
        and errors request distinct tactile patterns on supported devices.
      </p>
      <Heading id="visuals">Card appearance</Heading>
      <p>
        Each card uses the Check-In gradient in ruby, a dark inset frame and a
        warm glow. The status sits beside the countdown at the top. Open a card
        for saved records, changed values and related links. Available actions
        include Undo, Apply and Dismiss.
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
