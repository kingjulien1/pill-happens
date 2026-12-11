import Link from "next/link";
import { ActionIcon } from "@/components/icons/action-icon";
import { DeveloperCode } from "../developer-code";
import { GuideNotifications } from "../guide-notifications";
import { GuideNotificationDemo } from "../guide-notification-demo";
import { guideHeadingId } from "../lib/guide-outline";
import { MOTION_EXAMPLE } from "../lib/developer-guide";
import { SVG_ICON_CATALOG } from "@/features/medications/lib/svg-icon-catalog";
import styles from "../developer-guide.module.css";

import { Section, ExternalLink, Detail } from "./guide-primitives";

export function InteractionReference() {
  return (
    <>
      <Section
        id="motion"
        number="10"
        title="Motion, Input & Accessibility"
        context="Delight With A Purpose"
        icon="shootingStar"
      >
        <div className={styles.readingCard} data-card-entry>
          <p>
            Continuous ambience, one-time arrivals and direct interaction are
            different jobs. Keep them coordinated without making a control
            depend on motion. Device preferences and page visibility are part of
            an effect’s lifecycle.
          </p>
          <dl className={styles.referenceList}>
            <div>
              <dt
                id={guideHeadingId("developer-reference", "Continuous Effects")}
                data-guide-outline-level="2"
                data-guide-outline-label={"Continuous Effects"}
              >
                Continuous Effects
              </dt>
              <dd>
                Prefer static CSS/SVG for ambient decoration. Keep running
                clocks local to active work: finite visible notifications update
                at 5 Hz using scaleX; paused and indefinite notices do not poll,
                and hidden notices sleep until their expiry. Clean up every
                scheduled deadline, listener and observer.
              </dd>
            </div>
            <div>
              <dt
                id={guideHeadingId("developer-reference", "One-Time Arrivals")}
                data-guide-outline-level="2"
                data-guide-outline-label={"One-Time Arrivals"}
              >
                One-Time Arrivals
              </dt>
              <dd>
                Page and intake timeline cards render immediately. Their
                wrappers no longer install page-wide mutation/intersection
                observers, scroll listeners or stagger queues. Group frames
                start in the ready state, so scrolling never has to wait for
                entrance choreography. Short dialog, menu, tooltip, toast and
                direct-interaction transitions remain. Work indicators run only
                while the associated operation is pending. Decorative shader,
                repeated rim, glow and artwork loops are static.
              </dd>
            </div>
            <div>
              <dt
                id={guideHeadingId("developer-reference", "Reduced Motion")}
                data-guide-outline-level="2"
                data-guide-outline-label={"Reduced Motion"}
              >
                Reduced Motion
              </dt>
              <dd>
                Prefer a quiet static state. Preserve the information, focus
                destination and ability to complete the action.
              </dd>
            </div>
            <div>
              <dt
                id={guideHeadingId("developer-reference", "Touch & Hover")}
                data-guide-outline-level="2"
                data-guide-outline-label={"Touch & Hover"}
              >
                Touch & Hover
              </dt>
              <dd>
                Mobile has no hover animations. Desktop hover is scoped to a
                viewport of at least 768px with hover support and a fine
                pointer.
              </dd>
            </div>
            <div>
              <dt
                id={guideHeadingId("developer-reference", "Keyboard")}
                data-guide-outline-level="2"
                data-guide-outline-label={"Keyboard"}
              >
                Keyboard
              </dt>
              <dd>
                Use real links and buttons, descriptive names, visible focus,
                and predictable disclosure. Decorative icons and particles stay
                out of the accessibility tree.
              </dd>
            </div>
            <div>
              <dt
                id={guideHeadingId("developer-reference", "Forms & Feedback")}
                data-guide-outline-level="2"
                data-guide-outline-label={"Forms & Feedback"}
              >
                Forms & Feedback
              </dt>
              <dd>
                Keep labels attached to fields. Explain errors in text, retain
                drafts after a failed save, and distinguish a loading state from
                an empty result.
              </dd>
            </div>
          </dl>
          <Detail
            title="Notifications With Native Behavior"
            context="Full Component Reference"
          >
            <p>
              The shared notification system has its own complete reference:{" "}
              <Link href="#notifications" className={styles.textLink}>
                Notifications &amp; Undo
              </Link>
              . It covers the public API, six notification kinds, stack reveal
              separate from detail expansion, independent progressive clocks,
              countdown urgency, icon and exit motion, accessibility,
              server-checked Undo and the tests that protect those behaviors.
              Try the real component with synthetic data, then copy the
              integration examples into a client event handler.
            </p>
          </Detail>
        </div>
        <DeveloperCode
          label="Scope Decorative Motion & Hover"
          language="CSS"
          code={MOTION_EXAMPLE}
        />
      </Section>

      <Section
        id="notifications"
        number="11"
        title="Notifications & Undo"
        context="Contract, Motion & Recovery"
        icon="sparkle"
      >
        <p className={styles.sectionIntro}>
          Reveal a notification stack first, then open the chosen card’s
          details. Every notice keeps its own countdown, with an eased finish,
          Rose urgency and a short final grace; the reference below separates
          clock, stack, motion and server-checked recovery ownership.
          Journal-scoped browser storage preserves notices and their exact
          active-time countdown across reloads and app restarts, while confirmed
          logout clears the matching queue.
        </p>
        <p className={styles.sectionIntro}>
          Light Mode uses opaque reading paper with soft Rose/Lilac tints, deep
          Plum text and stronger status colors. The bell keeps its dark artwork
          tile and light outline; only its check uses the success pigment.
          Expanded previews, footer actions and countdown badges use the same
          paired reading roles. Surface changes never change the stored timer,
          hold-to-pause behavior or Undo ownership.
        </p>
        <GuideNotifications>
          <GuideNotificationDemo />
        </GuideNotifications>
      </Section>

      <Section
        id="icons"
        number="12"
        title="Icons, Emoji & Local Artwork"
        context="One Familiar Marker"
        icon="medications"
      >
        <div className={styles.readingCard} data-card-entry>
          <p>
            Interface actions use the project’s Phosphor-based
            <code> ActionIcon</code> mapping. Medication symbols combine Lucide
            icons, emoji and{" "}
            <strong>{SVG_ICON_CATALOG.length} local SVG entries</strong>.
            Outline and colored variants count separately because each is a
            distinct selectable value.
          </p>
          <div className={styles.iconKinds}>
            <div>
              <span>
                <ActionIcon name="medications" className="size-7" />
              </span>
              <strong>Outline</strong>
              <small>Follows The Accent</small>
            </div>
            <div>
              <span aria-hidden="true">🌻</span>
              <strong>Emoji</strong>
              <small>One Grapheme</small>
            </div>
            <div>
              <span>
                <svg
                  viewBox="0 0 24 24"
                  width="28"
                  height="28"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="9" fill="#74d4ff" />
                  <path
                    d="M12 4v16"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
              <strong>Color SVG</strong>
              <small>Flat Artwork Color</small>
            </div>
          </div>
          <p>
            The appearance picker presents three source counts in one row. Icons
            includes Lucide and custom SVG artwork; Emojis isolates the curated
            emoji catalog; Customs narrows to the local SVG entries. A source
            opens immediately with its first 100 choices. Press the active
            source again to return to mixed search. Typed searches keep their
            2.5-second pause and respect the current source.
          </p>
          <p>
            Load more appends each next batch inside the compact scroll panel.
            Short separators mark batch boundaries; an emerald loading state
            gives brief feedback while the next set appears. The final batch can
            be smaller. Query or source changes reset the visible range and
            cancel any pending load. These are browsing controls: only selecting
            a radio option changes the saved symbol. Keyboard focus remains on
            the loading control, and reduced motion keeps the same status
            without decorative movement.
          </p>
        </div>
        <div className={styles.detailGroup}>
          <Detail
            title="Add Or Refine A Tablet"
            context="24 × 24 Geometry"
            open
          >
            <ol className={styles.orderedList}>
              <li>
                Start with geometry in{" "}
                <code>
                  src/features/medications/lib/tablet-icons/geometry.ts
                </code>
                . Keep the 24 × 24 Lucide-compatible viewBox, centered
                silhouette and simple stroke geometry.
              </li>
              <li>
                Add artwork metadata in <code>artwork.ts</code>: stable slug,
                component name, shape, aliases, keywords, variant and any flat
                artwork color.
              </li>
              <li>
                Generate the public assets with{" "}
                <code>npm run icons:tablets</code>, then verify with{" "}
                <code>npm run icons:tablets:check</code>.
              </li>
              <li>
                Check the resulting glyph at small sizes in search, Final Look,
                a medication row and an intake card. Preserve meaningful
                relative tablet sizes.
              </li>
            </ol>
          </Detail>
          <Detail
            title="Names, Labels & Search"
            context="Stored Values Stay Stable"
          >
            <p>
              The catalog separates component names, stored values, labels and
              search aliases. Search can match names, labels, keywords and
              English or German terms. Historical appearance values remain
              supported; renaming a label should not silently rename a stored
              key.
            </p>
            <p>
              Local SVG selection uses the allowlisted catalog. The medication
              icon field accepts a known symbol or a single supported emoji,
              rather than arbitrary SVG markup or remote URLs. There are 59
              custom SVG choices: 16 original tintable drawings, 21 tablet or
              dispenser outlines and 22 fixed-color variants. The colored
              variants render inline from shared <code>TABLET_SHAPES</code>
              geometry and fixed catalog palettes. Single-pigment instances own
              unique local SVG mask IDs and luminance masks for transparent
              imprints and score lines. Existing stored IDs, colors, filenames
              and aliases remain stable; the Compensan pair is additive. Every
              asset remains vector geometry, with no bitmap conversion or font
              dependency.
            </p>
            <p>
              Levomethasan and Testavan retain their existing colored SVG IDs
              with supplied multi-pigment artwork. Levomethasan preserves its
              ivory tablet, depth and diagonal score shading; Testavan keeps its
              green pump, charcoal body, cream base and fine grip strokes. Group
              transforms are preserved on each painted shape, including
              non-uniform stroke scaling. Public asset revisions refresh old
              copies. Current cards, all historical logs and saved notification
              previews resolve the same updated IDs; outline variants and
              recorded data stay unchanged.
            </p>
            <p>
              Tramal’s Color choice preserves the supplied pump-bottle SVG’s
              five painted layers: amber glass, silver collar, cream pump and
              label, and green label stripe. Its matching outline shares the
              bottle proportions. Stable Tramal icon IDs now use these revised
              assets; existing active and archived Tramal records update once
              during an authenticated journal load or save. Linked intake
              history and older notification snapshots follow the new icon,
              without changing doses, timestamps, notes or Undo receipts.
            </p>
            <p>
              Compensan has separate SVG and Color choices. Both reuse the
              Iserlohn capsule with a 45-degree clockwise turn; Color adds a
              fixed Red–Orange 500 pigment, <code>#fa5806</code>. Existing
              Compensan records update once during an authenticated journal load
              or save, with no additional saved rotation. All linked intake
              history follows the updated medication appearance, while later
              manual icon choices remain authoritative.
            </p>
            <p>
              Xanax, Iserlohn, Desloratadin and Atarax each have an outline and
              a colored SVG under their own name. Xanax is a horizontal oval
              with equal-height UPJOHN and 90 vector imprints. Iserlohn is a
              violet capsule with a center seam; Desloratadin is a blue round
              tablet with a centered 5; Atarax is a slender, scored white
              tablet. White artwork uses Zinc 300
              <code> #D4D4D8</code>, violet uses Violet 300
              <code> #c4b4ff</code>, and blue uses Sky 400
              <code> #00bcff</code>. Color variants paint one flat pigment with
              transparent details, without shading or highlights.
            </p>
            <p>
              Stored values follow <code>svg:xanax</code> and
              <code> svg:color:xanax</code>, with the same pattern for each
              name. The named <code>Xanax</code>, <code>Iserlohn</code>,
              <code> Desloratadin</code> and <code>Atarax</code> exports use
              <code> createLucideIcon</code> and the same source geometry as
              their assets: a 24×24 viewport, default 2px currentColor stroke,
              no fill, and rounded caps and joins. Fine vector imprints retain
              proportional strokes. UI callers keep their normal size and stroke
              overrides. Search indexes both variants, their component names and
              labels, imprints such as UPJOHN 90, and useful English and German
              shape/color terms. Picker totals count each variant separately;
              outline tint and saved icon rotation keep their existing behavior.
            </p>
            <p>
              Nose, Single Tablet and Angled Tablet retain their original
              selectable geometry. Nose’s shortened bridge fits a square 24×24
              viewport while keeping the reference profile recognizable.
              Lucide-compatible defaults use a 2px currentColor stroke, no fill
              and rounded caps and joins. The stored svg:nose key follows the
              existing allowlisted catalog and inline-vector rendering path.
              English and German aliases include nose, nasal, nostril and Nase;
              selecting or tinting it needs no special image conversion. Angled
              Tablet uses svg:tablet-angled for a tilted elliptical face, a
              single score and a visible sidewall, following only the rear pill
              of the supplied reference. Its Lucide-compatible SVG and native
              inline renderer share the exact same unfilled geometry. Intake
              form glyphs reuse that shape. Their shared glyph includes filled
              helper geometry; the recorded-intake rail explicitly suppresses
              fills and applies a 2.5px primary-ink stroke. Other saved
              appearances retain their own settings. The earlier circular
              svg:tablet-single remains selectable with its stored ID and
              aliases unchanged. The Pills count marker retains the two-tablet
              symbol.
            </p>
            <p>
              Swallowed entries store the <code>oral</code> route. Today, Past
              Days, previews and route selectors resolve it to Lucide’s Mouth
              icon at render time. The original SVG URL also serves that artwork
              for older references.
            </p>
          </Detail>
          <Detail
            title="Sharp Icons After Entry"
            context="Prime The SVG Mask At Display Size"
          >
            <p>
              An inline vector can still look pixelated when a browser caches
              its SVG mask at the tiny starting size of a parent animation.
              Safari reproduced this for the colored pump after the entrance had
              completely finished: zooming repainted a sharp image at the exact
              same dimensions. Removing settled identity transforms did not fix
              that cached mask, so the original fan and group layout remain
              intact. The behavior matches the rendering issue discussed in{" "}
              <ExternalLink href="https://bugs.webkit.org/show_bug.cgi?id=199706">
                WebKit 199706
              </ExternalLink>
              .
            </p>
            <p>
              The shared icon entrance now starts at its normal display size
              with 0.001 opacity (0.1%), giving the mask a full-resolution
              initial paint. Its existing backwards-fill delay holds that
              effectively invisible pose. At 2% it reaches the familiar 0.14
              scale, 0.45 opacity and spinning start, then follows the same
              overshoot, duration and stagger. This is a one-time allocation
              fix: there are no redraw loops, zoom listeners, extra GPU hints or
              changes to saved artwork. Reduced motion retains the normal static
              icon.
            </p>
            <p>
              Verify untouched, just-finished icons before any zoom or group
              interaction, then compare equal-coordinate image crops after a
              zoom/revert or reveal/re-collapse. Check colored cutouts, quantity
              fans, saved rotations and multiple screen densities. A computed
              transform of none alone cannot prove a sharp render. The original
              twelve drawings also have a regression comparing rendered SVG
              nodes against the public asset geometry, preserving their
              identities and tinting without external CSS masks.
            </p>
          </Detail>
          <Detail
            title="Color, Rotation & Preview"
            context="Keep The Meaning Clear"
          >
            <p>
              Outline artwork follows the selected medication accent. Flat
              colored artwork retains its own palette. Rotation changes the
              glyph while its surrounding preview remains upright; the editor
              offers 45° steps.
            </p>
            <p>
              Medication appearance is a personal visual marker. Keep the
              medication name, active ingredient, strength, quantity and unit
              visible in the appropriate flows rather than asking the artwork to
              carry those details alone.
            </p>
          </Detail>
        </div>
      </Section>
    </>
  );
}
