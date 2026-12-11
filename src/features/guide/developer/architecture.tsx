import { ActionIcon } from "@/components/icons/action-icon";
import { guideHeadingId } from "../lib/guide-outline";
import { SOURCE_GROUPS, developerSource } from "../lib/developer-guide";
import {
  DAILY_MOODS,
  DAILY_MOOD_CHOICES,
  DAILY_MOOD_FAMILIES,
} from "@/features/check-ins/lib/daily-check-in";
import styles from "../developer-guide.module.css";

import { Section, ExternalLink, Detail } from "./guide-primitives";

const WORKFLOW_SOURCES = [
  {
    title: "Shared Cards & History",
    description:
      "Start here when changing the daily timeline, medication library or Past Days. They share paint and artwork, while each screen keeps its own action.",
    files: [
      [
        "src/features/medications/cards/medication-card-base.tsx",
        "Shared card host, background and artwork slots",
      ],
      [
        "src/features/medications/cards/card-frame.module.css",
        "Shared inward rims, glass and light-mode reading veil",
      ],
      [
        "src/features/medications/cards/medication-card-icon.tsx",
        "Medication and check-in artwork frames, quantity fans and annotations",
      ],
      [
        "src/features/history/history-day-card.tsx",
        "Native day link, counts and saved-period summary",
      ],
      [
        "src/features/history/use-history-card-summary.ts",
        "Stable tracking-day eligibility and memoized display models",
      ],
      [
        "src/features/history/lib/history-card-cache.ts",
        "Journal-scoped snapshots, fingerprints, validation and deduplicated writes",
      ],
    ],
  },
  {
    title: "Navigation & Responsive Guides",
    description:
      "Navigation changes presentation at 768px; guides add their own topic navigation. Preserve native links, focus return and one scrolling surface.",
    files: [
      [
        "src/components/layout/header-navigation.tsx",
        "Desktop directory menu and mobile navigation sheet",
      ],
      [
        "src/components/dialogs/responsive-modal.tsx",
        "Shared drawer/dialog host and opening at the top",
      ],
      [
        "src/features/guide/guide-outline.tsx",
        "Guide topic search, current section and desktop outline",
      ],
      [
        "src/features/guide/lib/guide-outline.ts",
        "Stable heading IDs and outline hierarchy",
      ],
    ],
  },
  {
    title: "Drafts, Writing & Sessions",
    description:
      "Device drafts, saved writing and authentication have separate owners. Follow the relevant boundary before changing save or recovery behavior.",
    files: [
      [
        "src/lib/journal-drafts.ts",
        "Validated journal-scoped drafts, workspace state and cross-tab reconciliation",
      ],
      [
        "src/features/journal/use-reflection-save.ts",
        "Quiet writing autosave and explicit retry coordination",
      ],
      [
        "src/features/journal/lib/reflection-save.ts",
        "Save timing, version guards and failure states",
      ],
      [
        "src/features/check-ins/lib/check-in-rating.ts",
        "Legacy and current rating-scale projection",
      ],
      [
        "src/features/medications/lib/medication-categories.ts",
        "Manual category vocabulary and legacy compatibility",
      ],
      [
        "src/lib/session-recovery.ts",
        "Cookie-only probes and bounded session recovery",
      ],
      [
        "src/lib/server/security.ts",
        "Persistent-cookie policy and pure security checks",
      ],
    ],
  },
] as const;

export function ArchitectureReference() {
  return (
    <Section
      id="architecture"
      number="13"
      title="A Map Of The Project"
      context="Find The Right File"
      icon="discover"
    >
      <div className={styles.readingCard} data-card-entry>
        <p>
          App Router pages compose the screens, shared components handle
          interaction, pure library modules hold domain and appearance rules,
          and server modules own authentication and persistence. Generated
          public assets stay connected to their source data.
        </p>
        <div className={styles.architectureFlow}>
          <span>Routes</span>
          <ActionIcon name="next" className="size-3.5" />
          <span>Components</span>
          <ActionIcon name="next" className="size-3.5" />
          <span>Domain Helpers</span>
          <small>
            API boundaries connect the journal provider to isolated server
            persistence.
          </small>
        </div>
      </div>
      <div className={styles.sourceGroups}>
        {[...SOURCE_GROUPS, ...WORKFLOW_SOURCES].map((group) => (
          <Detail
            key={group.title}
            title={group.title}
            context={`${group.files.length} Files`}
          >
            <p>{group.description}</p>
            <ul className={styles.sourceList}>
              {group.files.map(([path, description]) => (
                <li key={path}>
                  <ExternalLink href={developerSource(path)}>
                    {path}
                  </ExternalLink>
                  <p>{description}</p>
                </li>
              ))}
            </ul>
          </Detail>
        ))}
      </div>
      <div className={styles.detailGroup}>
        <Detail
          title="First Sign-In & The Journal Guide"
          context="One Introduction Per Journal"
        >
          <p>
            Newly created journals carry an optional
            <code> onboarding.guidePending</code> flag. The daily route reads
            that flag and directs a first visit to <code>/guide#start</code>. An
            absent flag represents an existing journal and does not force a new
            introduction.
          </p>
          <p>
            The actual guide mount acknowledges its arrival through
            <code> POST /api/onboarding/guide</code>. The server updates that
            one journal through the existing versioned mutation. Guide links to
            the daily screen wait for the shared acknowledgement before
            navigating, so a fast first click can start the log immediately.
          </p>
          <p>
            This records opening the guide, not completing it. Returning visits
            can resume their last screen, and Guide remains available from
            navigation. The flag belongs to journal state rather than the
            browser’s local storage or the authentication cookie. The first
            guide’s Daily Log action declares its destination before navigating,
            so screen restoration cannot send it back here.
          </p>
        </Detail>
        <Detail
          title="Domain Contracts Worth Preserving"
          context="Small Details, Real Data"
        >
          <ul className={styles.bulletList}>
            <li>
              A tracking day begins at 06:00 in the saved journal timezone.
              Grouping uses Date &amp; Time Taken, including daylight-saving
              boundaries. Small wake-up and bedtime markers frame the entire
              mixed stack on Today and historical daily pages. Each label uses
              11px text above its 13.5px time, separated by 2px; quiet rules
              flank the time. Their 12:30 and 23:30 defaults are display-only.
              Morning’s Got up field updates the first marker; an existing saved
              Evening bedtime can inform the last. Evening no longer offers a
              bedtime input. Unknown values retain the display fallback. These
              clocks do not create answers, reorder intakes or change the 06:00
              boundary.
            </li>
            <li>
              Consecutive intakes within a rolling 13-minute gap share a stack.
              Each intake extends the window; creation time does not decide
              membership.
            </li>
            <li>
              Dose is recorded quantity multiplied by the medication’s current
              strength. Editing a linked medication updates the presentation and
              recalculated dose of past intakes.
            </li>
            <li>
              Goals track intake counts or logged milligrams for one medication
              or a class. Class totals follow the library’s current labels and
              sum the recorded values without a potency conversion.
            </li>
            <li>
              Categories are manually selected labels. Names and ingredients do
              not automatically classify a medication.
            </li>
            <li>
              The morning card and writing dialog share a static Lucide coffee
              mug. Evening uses a still crescent with two small stars. Their
              existing Rose200 ink, Violet frames and illustration dimensions
              stay consistent without activity observers, animation-gate state,
              native timelines or random star timers.
            </li>
            <li>
              Morning and Evening check-ins share the same large-logo layout: an
              80px frame, 21px corners and a 48px artwork tile in a 56px stage.
              Both use a quiet translucent face above the static page background
              with a shared check-in color. The mixed rim and 2⅔px identity band
              paint inward; the identity alpha follows the light/dark recipe
              above. Filled coffee and crescent artwork distinguish the periods.
              Both illustrations sit on a dark tile. The sleep and mood
              summaries use the shared card foreground in both appearances. Both
              illustrations stay still without a motion scheduler. Details and
              icon stages remain 56px, the tile 48px and symbol holder 30px. A
              single two-thirds scale on the illustration owner makes both
              scenes exactly one third smaller, including the crescent’s static
              stars. The moon’s 30px source becomes 20px visually without
              changing the shared tile, card measurements, 11px artwork-to-copy
              clearance (7px below 360px) or 8px trailing inset.
              SavedCheckInHeading now separates opening history from save
              history. Its primary HH:mm is the first recorded opening on this
              device, using the intake time class: 13.5px/700 rounded-system
              type at roughly 75% foreground visibility. The 5ch time column and
              shared text gap lead the 15px/650 title with its 20px line box and
              15px top inset. Unknown first openings display an em dash with an
              explanatory accessible label; createdAt is never substituted for
              an opening. Under the primary time, the latest successful
              updatedAt uses 9px/475 type, 36% foreground visibility, a 12px
              line and 1px vertical gap. Only this saved-update display may fall
              back to a validated legacy createdAt. No valid save means no
              secondary timestamp. The heading shifts 3px left, or 2px below
              360px. The static 11px/550 lower invitation starts on the title’s
              vertical line: “Still here. Take stock.” for Morning and
              “Survived? Leave notes.” for Evening. It never changes into a
              response excerpt or claims that a local edit has been saved. Both
              content rows remain single-line and truncate before the right-hand
              summary. The upper row pairs a bed or smile with an icon for an
              empty, drafted or saved check-in. The lower row uses the intake
              card’s number and unit styles for recorded sleep duration or the
              selected mood count. An unanswered field offers Add sleep or Add
              moods. Changed drafts take precedence, including cleared values.
              The whole card opens its editor. The former animated indicator
              remains available in <code>CheckInCardProgress</code>. First-open
              observations live in the authenticated journal-scoped local
              workspace’s checkInOpenedAt map, using the existing day/period
              draft keys. openDialog records the current instant once.
              setLocation also observes a restored already-open check-in only on
              the screen actually visited; dormant saved screens are not
              retrospectively marked opened. Existing version-1 workspaces may
              omit the map. Validated dates, periods and epoch-millisecond
              timestamps keep invalid metadata separate from valid drafts. The
              bounded map retains 8,192 observations without evicting earlier
              history; quota failures remain visible through the existing
              storage status. Every local workspace write reconciles the latest
              validated same-journal opening history, retaining the earliest
              instant per day and period. An older tab’s location or pagehide
              write cannot replace that history with an empty map. Close/reopen,
              refresh, draft reset and successful-save cleanup preserve the
              opening record. This is device-local tracking from now on, not
              cloud persistence or reconstructed history. It neither creates a
              response nor grants completion or a save; only a successful Save
              Check-In or reflection PATCH advances the secondary saved-update
              time. Neither card has an extra greeting, date, inline title icon,
              trailing chevron or external section buttons. Zero outer margins
              and the intake timeline’s 8px item gap remain. When actual intakes
              are adjacent, a 4px inert spacer gives 12px visible clearance.
              Empty/reflection-only days add none, and a final check-in has no
              outside bottom spacer. The spacer has no artwork, observer or
              entry-queue slot. One stable outer timeline owns the mixed
              entrance sequence; its nested intake grid is passive, preserving
              stack layout without two controllers reserving entries out of
              order. Morning starts at 06:00 above the list. At 17:00, Evening
              appears below the final intake while Morning stays above the list
              until the next 06:00 reset. The layout samples availability on
              refresh or navigation back to this view; it adds no cutoff timer
              and stays stable during the visit. A new tracking day or timezone
              resamples eligibility while retaining the same keyed editors and
              the shared day-reset clock. Both check-in hints stay on the lower
              row, aligned with the title rather than the time column. Past-day
              Morning precedes the intake list and Evening follows it. Position
              is independent of draft or saved status. A keyed editor keeps the
              open period and original day across rollover. The amber Daily
              Journal section in both dialogs opens the same dated editor. Its
              opening lines appear above the writing button. Writing tips and
              Refresh sit beside the word and character counts. A Saved page
              link opens the daily reader. Writing has one device draft per
              tracking day. The other check-in answers retain their
              period-specific drafts. Manual Refresh synchronizes saved journal
              data without replacing unfinished draft fields or making an AI
              request. The existing ReflectionDialog and independent saving
              controls retain their launcher ref. The daily page can hold two
              full-length legacy reflections. Done returns to the check-in with
              the draft; Save Check-In saves all responses and closes the
              dialog. A successful save clears the submitted draft and preserves
              edits made in another tab while the request was in progress. The
              compact writer header has no heading icon or fade, and a larger
              description clamped to three lines. Its context row above the
              heading shows the full weekday, abbreviated month and day without
              a year, then a dot and Reflection, with the shared 44px close
              control opposite. The heading and two icon-only toolbar rows
              scroll with the source and preview. The source grows with its
              content rather than adding an inner scrollbar; split view also
              uses that shared vertical viewport. The footer and keyboard-aware
              viewport handling stay separate. Mobile height follows
              visualViewport. Top buttons use 33px targets and 2.6-stroke Lucide
              glyphs, with 30px formatting buttons below. Pencil/Eye share
              neutral coloring, Bookmark/BookmarkCheck reflect saved state, and
              CloudCheck keeps Done’s existing celebration timings, including
              the 700ms centered hold and downward departure. Groups use Black
              at low opacity in light mode and White at low opacity in dark
              mode; the top buttons share that quiet neutral treatment. Active
              formatting uses a strong neutral fill and follows the actual
              source/selection, including code exclusions. Formatting taps
              preserve the caret and keyboard; top actions blur the writing
              field. Info opens a nested help dialog with Markdown examples and
              practical tips, then restores focus to Info on close. FileDown
              starts a trusted local .md download synchronously, followed by
              visual preparing/downloading/ready feedback; it makes no network
              request. Preview and reader never execute raw HTML or load remote
              images automatically.
            </li>
            <li>
              A logging streak counts days with intake records. A check-in-only
              day remains available in History without adding to the streak.
            </li>
          </ul>
        </Detail>
        <Detail
          title="Journal Links with @ and /"
          context="Two Triggers, One Local Catalogue"
        >
          <p>
            Both check-in writers recognize two unresolved markers at a
            collapsed caret. <code>@</code> searches saved medication names,
            active ingredients and the 19 manual medication categories.
            Categories mean labels such as Benzodiazepine or Sleep Aid; Tablet,
            Drops and other dosage forms remain separate presentation/counting
            units. <code>/</code> searches tracking days, Monday–Sunday ISO
            weeks and Morning/Evening journals. Benched medication matches stay
            available and are labeled. Medication usage orders names, with
            stable saved-order ties; ingredient matching and deduplication share
            case, combining-mark and whitespace normalization.
          </p>
          <p>
            Every source edit replaces the previous results with compact
            animated pending feedback. After 800ms without typing, lookup reads
            already-loaded AppData, with deterministic results bounded to twelve
            parent rows. No search API, AI call or background write is involved.
            A space anywhere in the live query closes autocomplete and leaves
            the prose unchanged; a marker followed immediately by whitespace is
            ignored by render-time resolution too. Compact inputs such as{" "}
            <code>/9Nov</code> work without interrupting the live menu.
          </p>
          <p>
            The source recognizer uses the textarea’s UTF-16 offsets, considers
            at most 160 source units after the trigger on one unresolved line
            and suspends during IME composition. Selected text, email addresses,
            escaped markers, existing Markdown links, inline/fenced code and
            protected syntax never open the menu. The popup follows the caret
            and stays within the visible writing pane during scroll, resize and
            mobile viewport changes. Writing Space intersects that room with its
            shared scroll viewport, watches its scroll and hides suggestions for
            an offscreen caret. Reduced motion retains readable pending feedback
            without decoration.
          </p>
        </Detail>
        <Detail
          title="Selecting or Typing a Reference"
          context="Separate Insertion from Disclosure"
        >
          <p>
            A medication’s main row inserts that medication. Its separate
            disclosure reveals available intakes from the current tracking day,
            with their actual taken time, quantity/dose and route artwork. A
            day’s main row inserts the whole daily log; its disclosure offers
            saved Morning/Evening writing separately. Children start collapsed
            and use a quieter indented treatment. Opening a disclosure never
            inserts its parent link, and choosing the parent never forces open
            its children.
          </p>
          <ul>
            <li>
              Up/Down moves through visible rows. Right opens a disclosure or
              moves into its children; Left returns to the parent or collapses
              it. Enter or Tab inserts the current row. Escape dismisses only
              suggestions and does not close the writer.
            </li>
            <li>
              Pointer selection preserves the textarea focus, caret and mobile
              keyboard. A scrolling gesture cancels selection rather than
              inserting whichever option happens to be underneath it.
            </li>
            <li>
              Insertion escapes the readable label, encodes a validated local
              destination and restores the caret after an ordinary Markdown
              link. Completing mid-word consumes its remaining suffix. The
              complete generated Markdown, including escaping and URL length,
              must fit the daily page’s character limit.
            </li>
          </ul>
          <p>
            Choosing a result is optional. Exact typed medication names,
            matching explicit strengths, ingredient names and category aliases
            resolve in Markdown prose without rewriting saved text. Ambiguous
            aliases and mismatched strengths remain ordinary prose until a
            specific menu result is chosen. Code, existing links, escaped
            markers and email addresses remain untouched. This render-only
            enrichment uses the same local catalogue and never changes autosave
            timing, submits a check-in or creates a new database record.
          </p>
        </Detail>
        <Detail
          title="Days, Weeks and Journal Periods"
          context="Concrete Dates, Stable Old Writing"
        >
          <ul>
            <li>
              Day aliases include <code>/Today</code>, <code>/Yesterday</code>{" "}
              and <code>/DayBeforeYesterday</code>. The journal timezone and
              existing 06:00 reset define the current tracking day. Today is
              included; future days are not suggested.
            </li>
            <li>
              Dates accept ISO <code>/2026-11-09</code>, day-first{" "}
              <code>/09.11.2026</code> or <code>/09/11/2026</code>, and yearless{" "}
              <code>/9.11</code> or <code>/9/11</code>. English month names work
              as <code>/9Nov</code> or <code>/Nov9</code>; spaced month forms
              also resolve when typed in Markdown prose. Real calendar validity
              is checked before linking. Exact valid days may link even without
              saved entries.
            </li>
            <li>
              Week aliases include <code>/ThisWeek</code>,{" "}
              <code>/LastWeek</code> and an explicit ISO week such as{" "}
              <code>/2026-W46</code>. Links store that week’s Monday date, with
              the ISO week year handled independently of calendar-year
              boundaries. The current week is available.
            </li>
            <li>
              Append <code>.Morning</code> or <code>.Evening</code> to a day,
              for example <code>/Yesterday.Evening</code> or{" "}
              <code>/2026-11-09.Morning</code>, to link that period’s journal. A
              day disclosure offers saved nonempty notes; a directly typed
              period link can also open an honest empty page.
            </li>
          </ul>
          <p>
            Autocomplete resolves its calendar choices against the current
            tracking day and inserts concrete dated destinations. Raw relative
            names and yearless dates left in prose instead use the original
            journal entry’s day as their reference anchor during rendering. A
            yearless date means its latest valid occurrence on or before that
            anchor; an explicit year retains its actual date. Moving between
            editor, preview, shared reader and dated journal pages therefore
            does not make older references drift forward as the current date
            changes.
          </p>
        </Detail>
        <Detail
          title="Seven Compact Reference Components"
          context="One Vocabulary across Preview and Reading"
        >
          <ul>
            <li>
              Medication: saved vector artwork, name, strength, optional
              ingredient and canonical colored category tiles.
            </li>
            <li>
              Active ingredient: ingredient name, matching saved-name count and
              combined category tiles. Its rendered destination is the most-used
              matching medication’s active-ingredient section.
            </li>
            <li>
              Category: the category’s canonical colored tile and label, opening
              its dedicated medication-category page.
            </li>
            <li>
              Intake: medication identity, actual taken time and route artwork,
              with recorded quantity and dose context.
            </li>
            <li>
              Day: an actual calendar date with limited saved intake and
              check-in counts.
            </li>
            <li>
              Week: ISO week number/year, full date range and count of recorded
              days, without invented placeholder activity.
            </li>
            <li>
              Journal: its date and Morning/Evening identity with compact
              writing statistics, opening that specific saved note.
            </li>
          </ul>
          <p>
            All seven use a 30px single-line chip with 24px leading artwork, a
            17px glyph and 9px corners. The exact background is
            <code> #79697b</code> at 40% opacity, with no card border or inset
            stroke. Names use 12px/650 type; compact metadata and the left
            <code> 4 meds /</code> count prefix use 10.25px. Generic kind labels
            are omitted; details remain in native titles and accessible names.
            Colored category markers occupy a bounded scrolling rail without
            wrapping. Fine-pointer hover and keyboard focus give the primary
            symbol a 720ms compress-and-pop, pastel glints and a restrained
            2.6-second glow. The chip never changes layout, touch skips hover
            animation and reduced motion keeps artwork settled.
          </p>
          <p>
            All seven are phrasing content, so a component remains valid inside
            a paragraph, heading or list. Native links keep modifier clicks and
            same-tab navigation. A strict parser accepts only validated local
            medication-ID/ingredient queries, medication detail paths, canonical
            category paths, real dated daily-log paths with an optional intake
            ID, Monday week paths, and dated Morning/Evening journal paths.
            Stored references remain ordinary Markdown in drafts, saves and .md
            downloads. Unrecognized links retain normal external-link behavior;
            raw HTML never executes and remote images do not load automatically.
          </p>
        </Detail>
        <Detail
          title="Reference Destinations and Arrival"
          context="Locate the Record, Keep Its Context"
        >
          <p>
            Medication references reveal matching in-rotation and benched
            library cards without overwriting the current rotation choice. Show
            kit removes only reference parameters, preserving unrelated query
            context. An intake link follows the live record’s taken time in the
            current journal timezone, so a moved intake or timezone change still
            reaches Today or the correct dated daily log. A collapsed target
            group opens through its existing controller. Arrival waits for
            data/workspace readiness, scroll restoration, group movement and
            stable card geometry, then focuses, centers above the mobile dock
            and briefly highlights the actual card. Reduced motion uses
            immediate scrolling. Unrelated restored editors close while keeping
            their raw drafts; missing records report an unavailable state.
          </p>
          <p>
            <code>/medications/ID</code> presents the saved definition, recorded
            routes, historical quantities, latest intakes and other saved names
            with the same normalized ingredient label. The{" "}
            <code>#active-ingredient</code> section explains product name,
            ingredient and form, links the FDA explanation and offers an
            intentional National Library of Medicine label lookup. Ingredient
            references choose the matching name with the most recorded intakes,
            including archived definitions, with saved-order ties.
          </p>
          <p>
            <code>/medications/categories/SLUG</code> has centered canonical
            artwork, a finite burst arrival and a quiet sway loop, sourced
            NIMH/MedlinePlus category background, matching saved medications and
            related ingredients. Membership comes only from explicit saved
            categories, with the existing legacy flags respected; names never
            infer a clinical category. Benched definitions remain visible.
            Decoration respects page readiness, visibility, hidden tabs and
            reduced motion. Amounts stay per medication and per counted form:
            milligrams from unrelated medicines are never combined into a
            category total.
          </p>
          <p>
            <code>/history/weeks/MONDAY</code> shows the full ISO range and
            actual saved days using the shared history cards. Reflection-only
            days remain eligible; empty weeks stay empty. Medication totals
            retain recorded strength snapshots, separate forms and historical
            fallback names for missing definitions. <code>/journal/DATE</code>{" "}
            reads the shared daily page. Links ending in morning or evening also
            open this page at any length, including writing below the main
            collection’s strictly-more-than-100-word threshold. Missing or empty
            notes have an explicit empty state and a dated Open Check-In link.
            These authenticated pages reuse the existing provider and safe
            Markdown renderer, with asynchronous validated route parameters;
            they add no API, AI request or database schema.
          </p>
        </Detail>
        <Detail
          title="Writing Saves & Quiet Autosave"
          context="Local First, Journal When Ready"
        >
          <p>
            Writing has two independent protections. Every edit immediately
            updates the existing local check-in draft, including unfinished
            Morning sleep values and the writer’s open state. Journal saves
            update only the reflection text for its original day and period.
            They never submit, normalize or clear the rest of the form. The save
            icon and the plain status below the editor report the journal state;
            the separate device-draft indicator continues to describe local
            persistence. The display guard compares current text with
            provider-confirmed writing and checks online state during render,
            preventing a stale saved message for one frame after an edit or
            while offline. It does not change the autosave controller, request
            limits or draft behavior.
          </p>
          <p>
            Exactly empty writing begins with a visual H1 such as{" "}
            <code># Sat, Nov 14 --</code>, followed by one newline and the
            default caret at the start of line two. The date comes from the
            entry’s explicit tracking day, without a year; reopening an older
            day after midnight or the 06:00 reset does not rename it. The
            scaffold stays outside the raw draft until the first typing,
            formatting or mention insertion. Opening alone triggers no autosave,
            unsaved-content state or completion credit. Existing writing,
            including whitespace-only drafts, remains byte-for-byte unchanged.
            Empty writing in an otherwise saved check-in can use the same
            scaffold without changing its other responses. Initial caret
            placement never focuses the input or resets later selections on the
            same field.
          </p>
          <p>
            The footer has two compact rows separated by 3px, with no divider
            below persistence. Confirmed cloud status reads “Writing is up to
            date.” on the left; local-draft text precedes HardDrive on the
            right. Pending and saving use CloudBackup with only its arrow
            spinning, muted “Waiting to sync…” and “Syncing your writing…” copy,
            and accurate messages for faults. Words, a dot and reading time
            share the second row’s left side; characters sit right, with
            headings where space allows. The muted check-in hint is centered
            below with more top space. Status roles, writing-limit and guidance
            IDs stay linked to the editor.
          </p>
          <p>
            On narrow screens or coarse pointers, writer focus immediately hides
            the entire footer as a fallback before keyboard resizing is
            reported. It remains hidden through visualViewport shrink and
            keyboard closing, then returns on viewport expansion even when
            native keyboard dismissal retains textarea focus. Desktop focus
            keeps the footer visible. These layout changes preserve toolbar
            states, Done’s timings and all drafts.
          </p>
          <h4
            id={guideHeadingId(
              "developer-writing-save",
              "When A Request Is Worth Sending",
            )}
            data-guide-outline-level="3"
            data-guide-outline-label="When A Request Is Worth Sending"
          >
            When A Request Is Worth Sending
          </h4>
          <ul className={styles.bulletList}>
            <li>
              Background saves wait for a two-second typing pause, with a
              minimum 15 seconds between attempts. Continuous writing has a
              30-second maximum wait. One owned timer schedules the next
              eligible save; there is no polling interval and unchanged writing
              sends no request.
            </li>
            <li>
              Only one reflection request can be in flight. New edits stay
              editable and are coalesced into the next snapshot. A successful
              response acknowledges exactly the text that was sent, so text
              typed while it was pending stays dirty. A full check-in save
              drains and pauses reflection work before submitting the frozen
              form, preventing a late patch after the draft is cleared.
            </li>
            <li>
              The manual save icon skips the typing delay. It stays disabled
              when the text is current, another request is pending, the app is
              offline or a server cooldown applies. BookmarkCheck stays visible
              while the current text is saved; edits return the control to
              Bookmark. This visual state does not change autosave timing or
              local draft behavior.
            </li>
          </ul>
          <h4
            id={guideHeadingId(
              "developer-writing-save",
              "Small Payload, Safe Merge",
            )}
            data-guide-outline-level="3"
            data-guide-outline-label="Small Payload, Safe Merge"
          >
            Small Payload, Safe Merge
          </h4>
          <p>
            PATCH /api/daily-check-ins/reflection accepts the day, period, exact
            Markdown and expected saved timestamp. It runs inside the
            repository’s atomic mutation and replaces only note and its update
            timestamp. Mood, Energy, Stress, Sleep, What Helped, and creation
            time stay on their own check-in. Both dialogs read the same daily
            note. Different historical notes are joined in morning-to-evening
            order. New writing creates a note-only record with unknown optional
            values. An empty new note creates nothing. Clearing the last content
            removes only that empty period record; otherwise it retains the
            other saved fields. Repeating an already applied note is idempotent
            and does not advance its timestamp.
          </p>
          <h4
            id={guideHeadingId(
              "developer-writing-save",
              "Failure Is A State, Not A Retry Loop",
            )}
            data-guide-outline-level="3"
            data-guide-outline-label="Failure Is A State, Not A Retry Loop"
          >
            Failure Is A State, Not A Retry Loop
          </h4>
          <ul className={styles.bulletList}>
            <li>
              A 429 response respects Retry-After, including an HTTP date. The
              cooldown ends by enabling Save; it does not repeatedly send
              requests. A new intentional edit can resume eligible background
              work after that pause.
            </li>
            <li>
              Offline and failed requests leave the complete local draft intact.
              Save can retry once, or one online event can resume eligible work.
              A restored sign-in never automatically replays a write. Background
              saves are quiet and do not globally disable the editor or show a
              toast for each attempt.
            </li>
            <li>
              A version mismatch returns 409. Autosave pauses and refreshes the
              saved journal for review. Legacy or restored local text with an
              unknown/stale base also waits for explicit Save, so merely opening
              an older device cannot silently overwrite newer writing from
              another tab or phone.
            </li>
          </ul>
          <p>
            Full check-in submissions protect writing with the same
            expectedUpdatedAt precondition inside the repository mutation.
            Different existing prose needs an exact version match; older clients
            can create a record or save unchanged writing, but cannot replace
            newer text without review. A stale version cannot revive a deleted
            record. Both writing and full-form saves advance versions
            monotonically, including writes in the same millisecond. Submissions
            drain their own autosave before reading its latest acknowledged
            base, and successful cleanup retains any observed newer local draft.
            This protects against stale full-form saves; it does not provide an
            archive of historical notes or an atomic transaction across browser
            tabs.
          </p>
          <p>
            These rules bound background request frequency without promising a
            particular hosting quota. Closing the writing space returns to the
            same check-in; closing the entire form retains the local draft. Save
            Check-In remains the explicit way to submit all remaining fields
            together.
          </p>
          <h4
            id={guideHeadingId(
              "developer-writing-save",
              "Daily Editing Of Finished Journals",
            )}
            data-guide-outline-level="3"
            data-guide-outline-label="Daily Editing Of Finished Journals"
          >
            Daily Editing Of Finished Journals
          </h4>
          <p>
            The optional scheduled editor reviews saved, nonempty notes from
            completed past tracking days in one explicitly configured journal.
            The current day and device drafts stay untouched. Its policy
            corrects clear grammar or severe syntax while retaining the writer’s
            voice, facts, medication names, numbers and dose context,
            uncertainty, negation and existing links. Independent validation
            rejects questionable output. The complete body stays present, with
            no added advice. The one dated H1 carries a few-word summary,
            limited to 12 words and 110 characters. A changed entry receives a
            refreshed summary of its entire current body rather than retaining a
            stale title. Other authored H1 titles become H2 without losing their
            text; additional H2 headings or separators stay minimal. New links
            must match allowlisted existing app references, with no newly
            introduced external URLs.
          </p>
          <p>
            Source/output hashes and the editing-policy version skip unchanged
            reviewed notes. The job takes at most eight entries per run within a
            240-second work budget, with a 45-second provider timeout and a
            ten-minute lease against overlapping work. Applying a result
            atomically compares the original note and its saved timestamp; a
            concurrent edit is skipped rather than overwritten. Failed reviews
            preserve the original, keep safe hash-based failure metadata and
            defer unchanged retries from 48 hours up to seven days; editing the
            note makes it immediately eligible again. This is separate from
            typing autosave and manual Refresh.
          </p>
          <p>
            Original and output Markdown remain in{" "}
            <code>AppData.journalEditing.revisions</code>, with hashes,
            timestamps and policy metadata, and are included in the normal
            private <code>/api/export</code> response. An authenticated,
            same-origin <code>POST /api/journal/editing/restore</code> with{" "}
            <code>{'{ "revisionId": "…" }'}</code> restores only that revision’s
            original note when the current note still matches its edited hash.
            Intervening writing stays intact and returns a conflict. This adds
            no separate restoration screen or backup import. Deployment
            configuration below supplies the job’s explicit journal scope;
            originals remain available independently of scheduler timing.
          </p>
        </Detail>
        <Detail
          title="Journal Library & Reading"
          context="Saved Pages, Drafts Kept Separate"
        >
          <p>
            The persistent Journal destination at <code>/journal</code>
            collects only saved notes with more than 100 Markdown-aware words.
            Exactly 100 words and unsaved drafts do not qualify. Both check-in
            periods contribute independently, without labeling the preview’s own
            Morning/Evening period. Search still checks saved title, writing and
            date locally; the first 20 entries load with another 20 available
            per request. Authored titles and body excerpts never enter the
            preview DOM, including accessible labels and tooltips; those cards
            expose only date, word count and reading time before the reader
            opens.
          </p>
          <p>
            JournalPreviewCard composes MedicationCardBase with a quiet accent
            wash, 21px corners, a neutral 4px inward rim and a 1.5px inner color
            band at 32% opacity; no border grows outside the card. Its
            JournalPreviewArtwork reuses the check-in’s 56px stage and 48px tile
            around a 32px open book. Colored pages, a tucked bookmark and a
            small glint stay still. Rose, Lilac, Iris, Apricot, Orchid and Aqua
            pairs are chosen by a stable FNV-1a hash of the entry ID, so edits,
            filtering and pagination keep the same colors without hydration
            randomness. The static illustration needs no observer, activity
            scheduler or animation layer as journal results accumulate.
          </p>
          <p>
            The pure <code>journal-preview-references</code> helper reuses the
            reader’s canonical typed-marker and explicit Markdown-link rules. It
            deduplicates all seven supported reference families in source order
            and uses live entity metadata for labels rather than quoted journal
            prose. Code, HTML, images and unrelated external links do not become
            preview chips. A compact Linked Here footer provides independent
            anchors in a horizontal rail, as siblings of the reader button
            rather than nested controls. An absent reference list leaves no
            empty footer. The primary metadata action still opens the saved
            reader, preserving the shared card entrance and keyboard focus
            behavior.
          </p>
          <p>
            The library reader displays saved text; the check-in doorway’s
            reader displays the current draft. Both use the same safe
            ReflectionMarkdown renderer and reading-focused dialog, without
            autosaving controls. Opening or reading writes nothing. Edit waits
            for the reader to close, then resumes the original day and internal
            period in the existing writer. A valid local draft is preserved
            field for field rather than replaced with saved text. The Journal
            route participates in normal workspace persistence.
          </p>
          <p>
            Manual Refresh synchronizes journal data while keeping raw drafts;
            it does not request generated summaries or advice. The former A
            Little Perspective section is no longer rendered or requested by
            either check-in. Its retained server endpoint and optional provider
            configuration are separate from the current library, reading and
            synchronization flows.
          </p>
        </Detail>
        <Detail
          title="Persistence & Installed-App Behavior"
          context="Keep Boundaries Intact"
        >
          <p>
            The journal repository separates journal IDs and uses versioned
            writes. State reconciliation runs inside the atomic mutation, so
            retrying after contention does not discard unrelated journal
            changes. Server API responses containing journal data are private
            and not stored in the service-worker cache.
          </p>
          <p>
            The installed app uses a web app manifest and service worker. That
            worker caches public installation assets and the offline page. It
            does not turn medication writes into a background queue; mutations
            need a connection and explicit result handling.
          </p>
          <p>
            Authentication uses a persistent HTTP-only, SameSite=Lax cookie with
            a maximum age of 400 days and Secure in production. Valid state
            loads and cookie-only session probes reapply the cookie policy;
            signed tokens renew at most daily. Browser site-data retention can
            end a session earlier. Password or signing-secret changes revoke the
            corresponding sessions, and credentials never enter the draft store
            or history-card snapshots.
          </p>
          <p>
            The provider rechecks after focus, visible-page return, pageshow and
            reconnection, coalescing concurrent loads. A visible window also
            probes every six hours without loading journal records. Only an
            explicit unauthenticated result can finish recovery as signed out;
            unavailable servers preserve the current view with retry feedback.
            Recovery can retry a journal GET, but a failed mutation always needs
            an intentional retry. Sign-in and sign-out use document navigation
            to discard stale authenticated route responses.
          </p>
        </Detail>
        <Detail
          title="Morning Sleep Journal"
          context="One Night, Clearly Recorded"
        >
          <p>
            Morning reuses the Evening card, responsive modal, Markdown launcher
            and shared Log Intake save component. Both cards use the same
            period-specific Rose400 or Violet400 identity, shared glass, 80px
            frame and two-row summary; the coffee cup or Moon artwork identifies
            the period. The journal editor stays first; structured sleep details
            follow with times, stage durations, ratings and a separate recap.
            The recap uses the same CheckInSectionHeader above its card: a 14px
            heading, slash context, opposite-side metadata and a brief
            description. Its read-only score, tracker readings and calculated
            sleep totals sit inside the recap above Save Check-In. Its single
            background uses the subsection border pigment with one-third less
            opacity, while text inherits the current dialog theme. The
            sleep-stage heading uses 12px/650 type, its opposite label 11px/600,
            stage percentages 13⅓px/650 and their color-matched signs 10px/700.
            Taller label lanes keep narrow sleep stages from overlapping.
            Tracker readings and time-based totals use compact 14px values
            aligned to their column’s far edge. Each row adds a quiet context
            line: the bed/wake window, combined sleep stages, snoring’s share of
            time in bed when valid, and time outside recorded sleep. Missing
            report values remain distinct from zero. Narrow recap containers
            stack the two groups; wider layouts retain paired columns with
            subtle row dividers. A short recap footer explains the efficiency
            formula, the separate report score and blank-versus-zero readings.
            Its help links open the check-in guide and Sleep Cycle’s score
            reference in separate tabs. The Mauve950 footer fade starts at 60%
            along the card bottom and clears at the divider above the info
            heading.
          </p>
          <p>
            The Morning dialog opens with sleep stages. Paste a Sleep Cycle
            image, choose a file, or resume a saved report inside that first
            subsection. Bed and wake times, five optional ratings and the
            overnight recap follow. Today opens the daily journal separately.
            The Morning card keeps first opening separate from latest saved
            update, with an em dash only when opening history is unknown. Both
            period cards retain their Rose/Violet identity frames and dark
            artwork tiles, with matching pale Rose200 cup/moon drawings at 7/8
            of their prior size while the tile geometry stays fixed. The cup
            body shares its stroke pigment; the handle stays open and steam
            retains its existing motion. Both intake-facing gaps are 24.5px,
            including the timeline’s 8px, for single entries and groups. The
            right-hand summary shows recorded sleep in hours and minutes,
            including durations from older entries. Local drafts and saved
            responses stay distinct, and both cards retain their shared 80px
            frame and entry/ambient motion gates.
          </p>
          <p>
            Both check-in dialogs carry the cards’ blue and plum surfaces
            through the form. A sunrise or a constellation marks the single
            divider before the first subsection. Their 14px vertical and 12px
            horizontal padding stays shared; focus within a panel strengthens
            its boundary while leaving the response controls as the primary
            task.
          </p>
          <div
            className={styles.tableScroll}
            tabIndex={0}
            role="region"
            aria-label="Morning sleep fields"
          >
            <table>
              <thead>
                <tr>
                  <th>Section</th>
                  <th>What it records</th>
                  <th>Input behavior</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>How the night felt</td>
                  <td>
                    Dream recall, current sleepiness, depth, restfulness and
                    overall quality
                  </td>
                  <td>
                    Five nullable whole-number 1–10 sliders, with explicit
                    endpoint descriptions and Clear actions
                  </td>
                </tr>
                <tr>
                  <td>The night’s timeline</td>
                  <td>
                    Lights out, getting up, minutes to fall asleep, awakenings
                    and total night-time awake minutes
                  </td>
                  <td>
                    Two local clock inputs plus whole-number counts; the final
                    wake-up is excluded from night awakenings
                  </td>
                </tr>
                <tr>
                  <td>Sleep &amp; the morning ahead</td>
                  <td>Total sleep and extra sleep wanted</td>
                  <td>
                    Separate hours/minutes pairs; zero is valid and blank stays
                    unknown
                  </td>
                </tr>
                <tr>
                  <td>Calculated summary</td>
                  <td>Time in bed, sleep efficiency and personal ratings</td>
                  <td>
                    Sleep efficiency displays the report’s Regularity when
                    available. The share of time in bed spent asleep is
                    calculated from the recorded stages and clock times.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p>
            Lights out at 23:00 and getting up at 07:00 describes an estimated
            480-minute window. Reporting 7 hours 30 minutes asleep gives a
            time-based share of 94%. The stage chart uses every recorded stage,
            including nights with only Light and Dream. Missing clock times
            leave the time-based share unknown, and equal clock times mean zero
            rather than an invented 24 hours. Clock-only estimates do not
            represent precise instants over a daylight-saving change. Sleep
            longer than a known window is rejected instead of clamped to a
            misleading percentage.
          </p>
          <p>
            MorningSleepDraft keeps raw strings for all clock/count/duration
            fields and null for unanswered sliders. Hours and minutes become
            nullable integer totals only on explicit Save. Each duration is
            bounded to 1,440 minutes, minute components to 59, awakenings to 100
            and ratings to 1–10. Both browser and API enforce these rules. Zero
            responses are distinct from missing values. A partial form can save,
            including one rating or an explicit zero; a completely empty form
            cannot. Native range keyboard operation and individual Clear actions
            preserve optionality without preselecting a middle value.
          </p>
          <p>
            The optional morningSleep object remains additive to DailyCheckIn.
            Its totalSleepMinutes supplies the sleepHours compatibility value;
            older clients that omit the object preserve existing details, and
            explicit null clears it. The former Evening Sleep & Tonight inputs
            are removed from the Evening UI, while saved sleepHours and bedtime
            remain intact in records, exports and compatible drafts. Energy and
            Stress use optional native 1–10 sliders with endpoint captions and
            Clear. Their energyScale/stressScale metadata stays 5 or 10; missing
            metadata means a legacy five-point answer. Old values project to
            1/3/6/8/10 for slider display only. Editing or clearing changes that
            field to the new scale; untouched counterparts retain their original
            raw values and scale. Comparison helpers normalize into the existing
            five-point unit, so no bulk migration or silent rewriting is needed.
          </p>
        </Detail>
        <Detail title="Evening Feelings Library" context="Feelings and Effort">
          <p>
            The Evening feelings library contains {DAILY_MOODS.length} stable
            mood IDs across {DAILY_MOOD_FAMILIES.length} families:{" "}
            {DAILY_MOOD_FAMILIES.map((family) => family.label).join(", ")}. The
            picker displays {DAILY_MOOD_CHOICES.length} curated choices. Search
            maps close alternatives to their curated choices. Historical
            selections use the full registry for validation and display,
            including when editing earlier entries. DailyMoodIcon uses those
            stored IDs to render Lucide symbols in the picker, saved previews,
            journals and summaries.
          </p>
          <p>
            Search matches labels, IDs, keywords, family names and retired
            near-synonyms immediately. The compact search and Shuffle controls
            share their background and inset border treatment. Removable
            selections stay beneath the scrolling palette during searches. Any
            number of distinct registered feelings can be selected. Opening the
            picker or pressing Shuffle runs a Fisher–Yates shuffle over the
            registry. The picker filters that order to active or selected IDs.
            Searching and shuffling reset only the results viewport, preserving
            selected moods and the parent form scroll.
          </p>
          <p>
            The default Evening completion catalog excludes Sleep, while an
            explicit legacy sleep section remains queryable. Removing Sleep
            &amp; Tonight from the form never deletes historical sleepHours or
            bedtime values. Evening saves omit both hidden fields; the atomic
            server update retains their latest saved values, including after a
            newer clock save in another session. Old incomplete draft values
            cannot block saving or overwrite that record. Explicit clears from
            legacy clients retain their meaning. Morning remains the place to
            add new sleep details. Optional Energy and Stress use 1–10 ratings,
            retaining legacy five-point scale metadata until edited.
          </p>
          <p>
            Today Felt Like has its own feelings picker. What Today Cost tracks
            energy, stress, mental effort and physical effort with four
            independent, optional sliders. Both effort ratings use a ten-point
            scale. Family metadata supplies the related feeling colors.
            Selection feedback respects reduced motion, and hover effects apply
            to desktop fine pointers.
          </p>
        </Detail>
        <Detail
          title="Private Past-Day Card Cache"
          context="Newest Three Stay Live"
        >
          <p>
            <code>useHistoryCardSummary</code> memoizes display models for the
            day links used in Past Days and week details. Older recorded past
            days can reuse a versioned device-local snapshot. The three newest
            recorded past days always derive from current journal state; Today,
            future dates and empty dates never use snapshots. The live set is
            recalculated from the journal timezone and 06:00 boundary, including
            when days are added or removed. Sparse days and check-in-only days
            count as recorded days; this is not a three-calendar-day cutoff.
          </p>
          <p>
            The key combines history-card cache version, authenticated workspace
            scope and tracking day. A source fingerprint covers the displayed
            intake values, relevant live medication identities, strengths,
            colors, symbols, categories and check-in completion. Reads require
            both scope and an exact fingerprint match. A medication edit,
            backfill, correction or removal therefore makes an old snapshot
            ineligible immediately; no TTL can leave edited medication details
            stale. Newly live days remove only their own cache key. Switching
            journals cannot read another scope.
          </p>
          <p>
            Source models depend on journal data and the requested date; cache
            eligibility depends on the stable tracking-day key. A new clock
            object on a minute tick or focus refresh therefore does not rescan
            or rewrite unchanged summaries. Persistence compares the serialized
            record before writing, so remounting a card can reuse the existing
            snapshot without storage churn. Moving past the 06:00 boundary still
            updates eligibility.
          </p>
          <p>
            Snapshots contain card counts, artwork identity and accessible
            summary labels. They exclude raw intake notes, journal prose,
            passwords and session material. This is localStorage, not an
            encrypted backup, service-worker response cache or shared server
            cache. Missing, malformed, obsolete or unavailable storage falls
            back to live rendering without blocking a day link. Nested
            timestamps, medication artwork, colors and count values are
            validated before a snapshot reaches a card. The formatted date must
            match the requested day, including for reflection-only days whose
            other fingerprint inputs can be identical. See{" "}
            <ExternalLink
              href={developerSource(
                "src/features/history/lib/history-card-cache.ts",
              )}
            >
              history-card-cache.ts
            </ExternalLink>{" "}
            and{" "}
            <ExternalLink
              href={developerSource(
                "src/features/history/use-history-card-summary.ts",
              )}
            >
              use-history-card-summary.ts
            </ExternalLink>
            . Focused tests cover live-day membership, 06:00 rollover, journal
            isolation, relevant-edit invalidation, write deduplication,
            malformed snapshots and storage failures.
          </p>
        </Detail>
        <Detail title="Durable Form Drafts" context="Local To Each Journal">
          <p>
            JournalDraftProvider hydrates a versioned, journal-scoped
            localStorage workspace before forms mount. The server derives its
            namespace from the authenticated journal ID, without exposing
            credentials. Raw unfinished inputs survive closing, reloads and app
            relaunches. New forms, individual edit IDs and past tracking days
            have separate drafts; successful saves clear only their own draft,
            while failed requests retain it. Medication forms group Reset and
            Bench or Return to rotation beside Close. Check-in and intake forms
            share the Reset Draft footer. The check-in heading separates first
            recorded opening from latest successful save, and opening metadata
            never claims a save or completion. New Evening check-ins track
            Notes, Mood, Energy, Stress, Mental Effort, Physical Effort and What
            Helped. Older records keep their original completion count. Morning
            tracks Notes, Sleep Ratings, Sleep Schedule, Night Interruptions and
            Sleep Duration. Sleep/bedtime fields from legacy Evening records
            remain stored even though the inputs are hidden. Draft comparisons
            use values, not object-key order; base-version metadata, scrolling
            and writer visibility alone are inert. Closing returns focus to the
            same card and never submits an unfinished form.
          </p>
          <p>
            Medication Reset Draft is enabled only for the form’s validated
            local draft, scoped to <code>med:new</code> or its exact
            <code> med:edit:id</code> key. Header availability and the reset
            callback come from that form’s existing single draft hook through a
            ref bridge; the header does not create another draft store.
            Confirming reset restores the form’s starting values and clears only
            that draft. Saved medications, past intakes and unrelated drafts
            remain unchanged. Remounting the appearance scene also clears its
            transient Surprise Me Undo state. Save Medication remains an
            explicit server submission; changing archived status uses the
            existing medication PATCH and its Undo receipt without submitting
            unsaved form fields.
          </p>
          <p>
            The workspace also remembers the last route, scroll position,
            anchor, open non-destructive dialog, medication filter, and history
            page length. First-visit onboarding and explicit deep links take
            precedence. Dialog generations prevent a late save from closing a
            newer editor. Intake drafts preserve their original timestamp and
            timezone, including seconds and repeated daylight-saving hours.
          </p>
          <p>
            Shared-origin tabs reconcile drafts and first-open observations
            before local writes. Each store tracks explicit draft set/clear
            operations and applies only those deltas to the latest validated
            durable records. Untouched stale copies cannot overwrite another
            tab’s draft or resurrect one removed by Reset or a successful save.
            Failed writes retain pending operations for retry, with honest
            memory/error feedback. Opening history is an append-only union of
            earliest valid instants within its existing limit.
          </p>
          <p>
            The stable store.synchronize() method reads without writing and
            emits only when protected content or persistence status changes.
            JournalDraftProvider calls it after hydration and for matching
            storage events, focus, pageshow and visible-page return. Each tab
            keeps its own route, dialog, stack and scroll state. This prevents a
            background tab’s page-state flush from erasing an unsaved check-in
            time; it never submits a response or advances the journal’s
            saved-update timestamp.
          </p>
          <p>
            Every dialog and drawer opens at the top, including reopened dialogs
            and those restored after refresh. Shared opening focus uses
            preventScroll and a visible header target or the popup itself, so a
            lower field cannot pull the initial view down. Writing Space’s
            independent source and preview panes keep positions only while the
            current popup remains open. A new popup or closing and reopening
            starts fresh; legacy workspace and public-dialog scroll offsets are
            ignored. Color inspections still retain their preview, format and
            filters.
          </p>
          <p>
            Drafts have no age expiry and remain on that browser or installed
            app; they are not synchronized across devices or automatically
            submitted. The workspace validates its version, routes, dialog
            descriptors, and bounded payloads. Unavailable storage falls back to
            memory with an honest status. Passwords, authentication tokens, and
            destructive confirmations never enter the workspace. The service
            worker still caches only public assets, not private journal
            responses.
          </p>
        </Detail>
      </div>
    </Section>
  );
}
