# Plum ledger

## Design brief

Keep the knot, tablet illustrations and luminous plum identity. Give medication names and recorded doses the clearest reading surface. The original Today and library squeeze their strongest information into a phone-width column on desktop. On mobile, switching from an intake to its history takes a menu visit, and bright concentric rims compete with field labels in sheets. Use a daybook layout with direct destinations, a measured timeline of recorded entries, quiet ruled sections and one saturated action. Start with the shared shell and route model, then carry the same ink, edge, spacing and numeral treatments through collections, entries and dialogs. Preserve the tracking day, historical strengths, journal scoping, deep links, focus return and draft ownership.

## Explore and compare

Open http://127.0.0.1:4063/?today=1. From this worktree, run `python3 scripts/design-preview.py login` to copy its disposable password, then paste it on the sign-in screen. Start on Today, jump from the count to its entries, open a Morning Check-In, then visit History and the medication library. At 1056px the five phone shortcuts become a persistent desktop index with the secondary destinations.

The experiment and baseline modes use the same local port and the same initial sample medications and dates. Each has a separate local data directory. To compare in your browser:

```sh
cd /Users/julianblaschke/Desktop/pill-happens-plum-ledger
python3 scripts/design-preview.py stop
python3 scripts/design-preview.py baseline
```

Reload the tab. To return to the experiment, run the stop command followed by `python3 scripts/design-preview.py start`. A separate private browser window avoids carrying UI preferences between versions. The baseline runtime is an archive of the exact starting commit with independent local dependencies. To exit the experiment entirely, stop the preview and open the original checkout at `/Users/julianblaschke/Desktop/pill-happens`.

## Changes and evidence

- The menu and responsive index share a single destination inventory. The active location has a visible label and shape, mobile tap targets are at least 46px high, and keyboard users get a skip link. Guide pages retain their bespoke layout.
- Today groups the day’s recorded intakes into four local six-hour windows. The number above them links to the records. The visualization reuses the already-selected tracking day and does not sum doses across medications. The regression test includes both occurrences of a repeated autumn hour.
- Shared page margins, collection summaries, ledger panels, numerals and lighter card rims carry into History, Medications, Journal and intake previews. Shared form subsections lose their looping glow, keeping focus on input and provenance. The dock wash recedes toward the action and the toast wash no longer blurs the underlying page.
- Review covered Today, historical day and week surfaces, library, goals, journal, the intake drawer, the morning check-in, navigation and notification surfaces. Timing rules, substances, streaks and their detail routes inherit shared navigation. The guide, sign-in, intro and specialized editors retain their independent layouts.

| Surface | Original | Experiment |
| --- | --- | --- |
| Historical day, same synthetic records, dark, 428 × 926 | [Before](before-day-detail.png) | [After](after-day-detail.png) |
| Workspace load failure, light, 428 × 926 | [Observed baseline](before-load-error.png) | [Simulated failure](after-load-error.png) |
| Today and intake form, 428 × 926 | | [Today](after-today.png) · [Intake form](after-intake.png) |
| Library, 1280 × 850 | | [Desktop index](after-library.png) |
| History, 768 × 900 | | [Tablet](after-history.png) |
| Goals and Journal | | [Goals, dark, 320 × 760](after-goals.png) · [Journal, 428 × 926](after-journal.png) |

The broad baseline capture stopped after two failures. The first run encountered a cold workspace load error. The second reached Today but its readiness assertion required every status element to disappear. The historical-day pair comes from verifying the baseline switch with a direct link. It is the matched comparison for a populated screen.

## Design and verification

Taste and its standalone redesign checklist informed the work-in-progress layout and visual audit. UI UX Pro Max supplied touch, focus, density and contrast rules. Its initial healthcare marketing pattern did not suit a private journal. Impeccable’s local critique and craft guidance informed the review. Its optional binary launcher could not create its external engine cache; no engine or remote reviewer was installed. Web Design Guidelines were reviewed from the bundled snapshot.

- Narrow navigation label collision fixed in `src/components/layout/journal-index.module.css`. The control still announces “Medications.” The dominant foreground veils were reduced in `src/app/globals.css` and `src/features/notifications/notification-face.css`.
- Baseline 1,293 tests; final 1,294. Both production builds passed, including type checking. Separate final TypeScript check passed. Both lint runs had the same existing unused `intent` warning in `medication-action-button.tsx` and zero errors. No dependency or loading-boundary changes.
- Local Chromium checked the four listed viewport widths, document overflow, light and dark screenshots, reduced motion, shortcut tab order, a Morning drawer, and medication selection. Authenticated API tests created, edited, deleted and undid an intake, then removed the test record. Anonymous journal reads returned 401. The browser exercised the benched filter, long medication label and simulated load error. No uncaught page errors appeared in the completed screenshot run.
- The production-generated service worker installed on a separate disposable loopback origin. Its cache contained public offline assets and no API responses. The suite also exercises worker lifecycle, import provenance, history, timezone rules and draft concurrency.
- Draft restoration did not receive a browser pass. The first test raced the restored sheet; a fresh-context continuation could not locate the expected field. The unit/integration draft checks passed. For a manual check, select a medication, close the form, reload in the same window and reopen its draft. Native Safari, the iOS keyboard, installed-PWA upgrades, screen-reader announcements, extreme totals in the live form, and full edit/delete/undo by touch still need device verification. Formal contrast, frame-time and layout-shift measurements were outside the completed checks.

## Usage and isolation

Original and baseline were `codex/reset-draft-dialog` at `25863ed9c73878d8213a6ebeb96a25fcea6d468b`. The original index and working tree were clean, including nonignored untracked files. There was no pending source to transfer. The directory stayed untouched. Skills and dependencies were read locally. Preview credentials were generated for the experiment and live only in ignored files. No real data or deployment configuration was imported. All implementation commits are local.

The project audit covered npm lifecycle scripts, Git hooks/path, project Codex config keys, CI definitions, Vercel cron config, the local process inventory by working directory and the actual journal/insight request paths. No unnecessary model-calling process or runaway paid loop was confirmed. The repository defines a daily 05:15 UTC journal-editing cron. Its external-model path requires configured credentials, authorization and eligible journal state. Manual review has an in-flight guard; reflection requests deduplicate, bound pending polls and use server-side generation claims/timeouts. The preview lacks provider, cron and database credentials and uses the existing authenticated local adapter. Normal Next compilation and browser rendering consume local CPU/GPU. No model settings, billing controls or live jobs were changed.

Both Chrome test contexts and temporary service-worker host closed. The baseline server stopped after comparison. Only the authenticated experimental Next dev server and its own workers are retained. The stop command above targets that verified process group. Remote execution history, Codex billing, remaining credits and unrelated account activity were unavailable. No cost saving is estimated.
