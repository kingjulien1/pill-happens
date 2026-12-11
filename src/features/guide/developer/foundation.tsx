import Link from "next/link";
import type { CSSProperties } from "react";
import { SunIcon } from "@phosphor-icons/react/dist/ssr/Sun";
import { MoonStarsIcon } from "@phosphor-icons/react/dist/ssr/MoonStars";
import { ActionIcon } from "@/components/icons/action-icon";
import { Button } from "@/components/ui/button";
import { DeveloperCode } from "../developer-code";
import { GuideColors } from "../guide-colors";
import { GuideContentSpacing } from "../guide-content-spacing";
import { GuideDialogShape } from "../guide-dialog-shape";
import { guideHeadingId } from "../lib/guide-outline";
import {
  APP_THEME_GROUPS,
  APP_THEME_TOKENS,
  APP_THEME_VALUES,
  APP_LIGHT_SURFACES,
  APP_LIGHT_CANVAS,
  type AppThemeMode,
} from "@/lib/app-theme";
import {
  TAILWIND_THEME_EXAMPLE,
  THEME_USAGE_EXAMPLE,
  THEME_WORKFLOW_EXAMPLE,
} from "../lib/developer-guide";
import { MEDICATION_COLORS } from "@/features/medications/lib/medication-appearance";
import styles from "../developer-guide.module.css";

import { Section, Detail } from "./guide-primitives";

function ModeSpecimen({ mode }: { mode: AppThemeMode }) {
  const Icon = mode === "light" ? SunIcon : MoonStarsIcon;
  const theme = Object.fromEntries(
    Object.entries(APP_THEME_VALUES[mode]).map(([token, value]) => [
      `--${token}`,
      value,
    ]),
  ) as CSSProperties;
  return (
    <div className={styles.modeSpecimen} style={theme} data-example-mode={mode}>
      <div className={styles.modeLabel}>
        <Icon size={15} weight="bold" aria-hidden="true" />
        {mode === "light" ? "Light" : "Dark"}
        <span>Same Roles</span>
      </div>
      <div className={styles.sampleCard}>
        <div className={styles.sampleTop}>
          <span className={styles.sampleIcon}>
            <ActionIcon name="medications" />
          </span>
          <div>
            <strong>Sample Entry</strong>
            <small>Reading Surface / Card Text</small>
          </div>
          <span className={styles.sampleTag}>Tablet</span>
        </div>
        <p>Color gives it character. The paired text role keeps it readable.</p>
        <div className={styles.sampleFooter}>
          <span>09:00 / Example</span>
          <strong>
            1 <small>mg</small>
          </strong>
        </div>
      </div>
      <div
        className={styles.sampleActions}
        aria-label="Illustrative action styles"
      >
        <span className={styles.samplePrimary}>
          Primary Action <span>↗</span>
        </span>
        <span className={styles.sampleSecondary}>Secondary</span>
      </div>
      <p className={styles.sampleCaption}>
        Static component specimen / live token values
      </p>
    </div>
  );
}

export function FoundationReference() {
  return (
    <>
      <Section
        id="foundation"
        number="01"
        title="A Small, Shared Foundation"
        context="Start Here"
        icon="flower"
      >
        <div className={styles.readingCard} data-card-entry>
          <p>
            Plum <code>#2b233e</code> and Lilac <code>#b7a4e5</code> form the
            shared foundation. Apricot <code>#f2b88f</code> supplies warmth,
            with related Rose, Iris and Mint reflections adding variety. Black{" "}
            <code>#111014</code> and White
            <code> #ffffff</code> provide neutral contrast. The canonical
            pigments live in <code>src/lib/app-theme.ts</code>; semantic roles
            turn them into surfaces, readable copy, boundaries, actions and
            feedback.
          </p>
          <div className={styles.principleGrid}>
            <div>
              <ActionIcon name="calendar" />
              <h3
                id={guideHeadingId("developer-card", "Useful First")}
                data-guide-outline-level="2"
                data-guide-outline-label={"Useful First"}
              >
                Useful First
              </h3>
              <p>
                Make the next daily action easy to find. Keep quantities, times
                and editing behavior clear.
              </p>
            </div>
            <div>
              <ActionIcon name="sparkle" />
              <h3
                id={guideHeadingId(
                  "developer-card",
                  "Character In The Details",
                )}
                data-guide-outline-level="2"
                data-guide-outline-label={"Character In The Details"}
              >
                Character In The Details
              </h3>
              <p>
                Use color, small icons and deliberate movement around a compact,
                predictable structure.
              </p>
            </div>
            <div>
              <ActionIcon name="settings" />
              <h3
                id={guideHeadingId("developer-card", "One Source Of Truth")}
                data-guide-outline-level="2"
                data-guide-outline-label={"One Source Of Truth"}
              >
                One Source Of Truth
              </h3>
              <p>
                Reuse theme roles, stored appearance IDs and domain helpers
                instead of creating parallel rules.
              </p>
            </div>
          </div>
          <p>
            Appearance can follow the device or use an explicit Light or Dark
            choice. These local guide previews do not change that preference.
            The same semantic roles work in either mode, while saved medication
            colors remain part of each medication’s identity.
          </p>
        </div>
      </Section>

      <Section
        id="colors"
        number="02"
        title="Colors & Appearance"
        context="Inspect & Copy"
        icon="log"
      >
        <p className={styles.sectionIntro}>
          Every value below comes from the application’s current theme data.
          Copy a brand swatch, inspect a role in either mode, or export the full
          CSS and JSON. Alpha is preserved in values that include transparency.
        </p>
        <div className={styles.readingCard} data-card-entry>
          <h3 id="theme-shared-layout" data-guide-outline-level="2">
            One Theme, Three Page Widths
          </h3>
          <p>
            Use <code>--background</code>, <code>--card</code>, their paired
            foregrounds and <code>--border</code> for the interface. Plum and
            Lilac provide depth; Apricot and restrained Rose add warmth, while
            Iris and Mint supply small cool highlights. Black and White keep
            copy and branding clear. Medication artwork and manually assigned
            category markers remain recognizable domain information, rather than
            becoming alternate interface themes.
          </p>
          <div className={styles.principleGrid}>
            <div>
              <h4>Timeline · 510px</h4>
              <p>
                Today and individual history days keep the compact daily-log
                width. Time, medication and dose stay easy to scan together.
              </p>
            </div>
            <div>
              <h4>Browsing · 760px</h4>
              <p>
                Collections gain room for comparison. A shared PageHeading
                aligns the icon, context, title, description and optional
                actions; PageSurface supplies the quiet supporting panel.
              </p>
            </div>
            <div>
              <h4>Guides · Responsive</h4>
              <p>
                The guide shell keeps its wider breakpoint caps and outside
                contents rail. Documentation width does not enlarge the daily
                timeline or change card geometry.
              </p>
            </div>
          </div>
          <p>
            Canonical pigments are exported as <code>APP_FOUNDATION</code>
            and <code>--palette-plum</code>, <code>--palette-lilac</code>,
            <code> --palette-apricot</code>, <code>--palette-black</code> and
            <code> --palette-white</code>. Legacy palette identifiers remain
            compatibility aliases; they are not additional colors.
            <code> APP_HARMONY</code> adds Rose <code>#f9a8d4</code>, Iris{" "}
            <code>#b7c9f5</code> and Mint <code>#a7e4cf</code>, exposed as
            <code> --palette-rose</code>, <code>--palette-iris</code> and
            <code> --palette-mint</code>. The {APP_THEME_TOKENS.length}
            semantic roles and their paired contrast checks stay the single
            source for both light and dark appearances.
          </p>
        </div>
        <div className={styles.colorReference}>
          <GuideColors />
        </div>
        <div className={styles.note}>
          <ActionIcon name="flower" className="size-4" />
          <p>
            The five foundation pigments, three related Harmony tones and the{" "}
            {MEDICATION_COLORS.length} medication swatches serve different
            purposes. Medication colors identify saved items; application roles
            organize the interface.
          </p>
        </div>
      </Section>

      <Section
        id="roles"
        number="03"
        title="Style Through Roles"
        context="Meaning Before Hue"
        icon="settings"
      >
        <div className={styles.readingCard} data-card-entry>
          <p>
            Choose a role for the job a component performs, then pair it with
            its reading color. A primary action can be light in one mode and
            warm in another; its importance remains the same. A color name alone
            does not tell you which text belongs on it.
          </p>
          <dl className={styles.roleIndex}>
            {APP_THEME_GROUPS.map((group) => (
              <div key={group.id}>
                <dt
                  id={`developer-role-group-${group.id}`}
                  data-guide-outline-level="2"
                  data-guide-outline-label={group.label}
                >
                  {group.label}
                  <b>
                    {
                      APP_THEME_TOKENS.filter((role) => role.group === group.id)
                        .length
                    }
                  </b>
                </dt>
                <dd>{group.description}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className={styles.detailGroup}>
          <Detail
            title="Surface & Reading Pairs"
            context="The First Choice"
            open
          >
            <p>
              Use <code>--card</code> with <code>--card-foreground</code> and
              <code> --popover</code> with <code>--popover-foreground</code>.
              Long instructions use <code>--surface-reading</code> and
              <code> --surface-reading-foreground</code>. Raised, sunken and
              inverse surfaces each have their own foreground partner.
            </p>
            <p>
              Text directly over the page canvas uses
              <code> --canvas-foreground</code> or
              <code> --canvas-muted-foreground</code>. A general muted reading
              color can disappear when moved from a card to a contrast island.
              Canvas copy is deep Plum in Light Mode and White in Dark Mode.
            </p>
          </Detail>
          <Detail title="Actions, Focus & Feedback" context="Clear Intent">
            <p>
              Button keeps standard semantic variants for ordinary controls,
              toolbars, links and guide utilities. Primary and Accent explicitly
              select intake appearance for main actions: a mode-aware Rose face,
              inward identity edge and restrained moving pink perimeter.
              Supporting icons and copy use the paired
              --daily-action-secondary-ink. Light actions use a rich raspberry
              contrast surface with light copy; Dark Mode keeps its existing
              paint. Today, Add Medication and dialog submissions use the shared
              TodayActionButton satin adapter over the same native button host.
              SecondaryButton keeps its quiet tonal surface and paired semantic
              foreground. All paths preserve one Base UI host and native
              behavior without making every small control look like the main
              intake action.
            </p>
            <p>
              Keep keyboard focus visible through <code>--ring</code>. Borders
              and inputs use their dedicated roles. Success, warning, info and
              destructive treatments have paired foregrounds; include a label or
              icon so color is not the only signal.
            </p>
          </Detail>
          <Detail title="Light Paper, Dark Ink" context="A Paired Appearance">
            <p>
              APP_LIGHT_SURFACES keeps the light appearance in the same family
              as the pink/plum interface. Its foundation is{" "}
              <code>{APP_LIGHT_SURFACES.foundation}</code>, card paper is{" "}
              <code>{APP_LIGHT_SURFACES.card}</code> and floating paper is{" "}
              <code>{APP_LIGHT_SURFACES.floating}</code>. Reading, raised,
              inset, quiet and selected surfaces each have dedicated roles
              rather than a single white wash. Primary ink is{" "}
              <code>{APP_LIGHT_SURFACES.ink}</code>; secondary copy uses{" "}
              <code>{APP_LIGHT_SURFACES.secondaryInk}</code>.
            </p>
            <p>
              Choose the surface and its paired foreground together. Input
              boundaries and focus rings remain distinct on rose/lilac paper;
              selected ratings use deep semantic primary ink. The root uses
              <code> {APP_LIGHT_CANVAS.base}</code> Rose/Lilac paper with a
              protective 90% glaze over the static violet field. Dark Mode keeps
              its original deeper field and exact overlays. Local surfaces
              follow Light, Dark or System. Editing the light registry does not
              recolor personal medication symbols or change the dark role
              values. The live tables and inspectors below read the registry
              directly, including every light/dark HEX value.
            </p>
            <p>
              Light Mode is a full reading hierarchy: warm raised cards,
              recessed field wells, an opaque writing surface and distinct
              selected states. Primary copy and readable muted copy remain
              opaque; shadows use Plum rather than gray or black haze. Small
              labels, keyboard focus and input boundaries are tested after
              compositing. The mug, moon and notification bell keep deliberate
              dark artwork tiles with light ink, while page text, timestamps,
              dose calculations and status badges adapt to the lighter
              surroundings. Personal medication colors remain saved identities
              rather than becoming a second application theme.
            </p>
            <p>
              getAppCanvasCss supplies generated CSS, the prepaint head and
              offline page from one mode registry. A no-JavaScript OS fallback
              paints before hydration; the resolved appearance flag then owns
              the same declarations. Browser theme-color metadata follows the
              selected mode, including a manual selection opposite to the
              device. Offline restores that same device-local preference without
              reading journal data. Mode changes update CSS colors without
              allocating a GPU context or modifying medication data, drafts or a
              notification timer.
            </p>
          </Detail>
          <Detail
            title="Transparent Values Need A Backdrop"
            context="Alpha Matters"
          >
            <p>
              An eight-digit hex value includes alpha: the last pair controls
              opacity. The same wash will look different on White, Plum, a card,
              or the root canvas. The inspector displays the exact value and
              opacity rather than replacing it with an opaque approximation.
            </p>
            <p>
              Layer order matters too. A 30% overlay above a 75% gradient does
              not have the same result as putting those layers in the opposite
              order. Review the finished composite with its real text.
            </p>
          </Detail>
        </div>
      </Section>

      <Section
        id="setup"
        number="04"
        title="Theme Setup & Changes"
        context="Source → Generate → Use"
        icon="retry"
      >
        <div
          className={styles.flow}
          aria-label="Theme generation flow"
          data-card-entry
        >
          <span>
            <b>01</b> app-theme.ts<small>Palette + Roles</small>
          </span>
          <ActionIcon name="next" className="size-4" />
          <span>
            <b>02</b> theme:generate<small>CSS + Offline Theme</small>
          </span>
          <ActionIcon name="next" className="size-4" />
          <span>
            <b>03</b> Components<small>Semantic Variables</small>
          </span>
        </div>
        <div className={styles.readingCard} data-card-entry>
          <p>
            <code>src/app/globals.css</code> imports Tailwind, the animation
            utilities and generated <code>theme.css</code>. Its
            <code> @theme inline</code> mapping exposes the CSS roles as
            Tailwind utilities such as <code>bg-card</code>,
            <code> text-card-foreground</code> and <code>border-border</code>.
          </p>
          <p>
            Make a shared color change in <code>app-theme.ts</code>, then
            regenerate. The generator updates the application stylesheet and the
            theme block in the public offline page. Editing generated CSS
            directly creates drift that <code>theme:check</code> detects.
          </p>
        </div>
        <DeveloperCode
          label="Change The Shared Theme"
          language="Shell"
          code={THEME_WORKFLOW_EXAMPLE}
        />
        <DeveloperCode
          label="Use A Paired Reading Surface"
          language="CSS"
          code={THEME_USAGE_EXAMPLE}
        />
        <DeveloperCode
          label="Use The Same Roles In Tailwind"
          language="JSX"
          code={TAILWIND_THEME_EXAMPLE}
        />
        <p className={styles.sourceNote}>
          The full live CSS and JSON exports are available in{" "}
          <a href="#colors">Colors & Appearance</a>.
        </p>
      </Section>

      <Section
        id="specimens"
        number="05"
        title="The Palette In Context"
        context="Light / Dark"
        icon="navToday"
      >
        <p className={styles.sectionIntro}>
          The same roles, with their two current sets of values. These small
          specimens show reading hierarchy, card edges and primary versus
          secondary action surfaces together.
        </p>
        <div className={styles.modeGrid}>
          <ModeSpecimen mode="light" />
          <ModeSpecimen mode="dark" />
        </div>
        <div
          className={styles.tryLinks}
          aria-label="See The Components In The App"
        >
          <Button
            navigation
            nativeButton={false}
            render={<Link href="/" />}
            className="h-auto"
          >
            <ActionIcon name="navToday" className="size-3.5" />
            Try The Daily Log
            <ActionIcon name="next" className="size-3.5" />
          </Button>
          <Button
            navigation
            nativeButton={false}
            render={<Link href="/medications" />}
            className="h-auto"
          >
            <ActionIcon name="navMedications" className="size-3.5" />
            Medication Appearance
            <ActionIcon name="next" className="size-3.5" />
          </Button>
        </div>
        <div className={styles.note}>
          <ActionIcon name="discover" className="size-4" />
          <p>
            Inspect the entire component in each mode. A readable isolated
            swatch does not describe a translucent card over an animated
            background, a focused control, or a disabled action.
          </p>
        </div>
      </Section>

      <Section
        id="typography"
        number="06"
        title="Typography, Shape & Rhythm"
        context="Compact By Design"
        icon="record"
      >
        <div className={styles.readingCard} data-card-entry>
          <p>
            The application uses the platform’s system sans-serif stack:
            <code>
              {" "}
              ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont,
              &quot;Segoe UI&quot;, sans-serif
            </code>
            . Headings stay compact and slightly heavier; context stays smaller,
            quieter and separated with a dot or slash.
          </p>
          <div className={styles.typeSpecimen}>
            <span className={styles.specimenEyebrow}>Heading / Context</span>
            <div className={styles.typeHeading}>
              A Familiar Space <span>· Every Day</span>
            </div>
            <div className={styles.typeRow}>
              <strong>
                3 days <span>/ in a row</span>
              </strong>
              <small>Small Details Matter</small>
            </div>
            <p>
              Use enough line height for instructions, and keep values aligned
              with their labels.
            </p>
            <code>--surface-reading / 0123456789</code>
          </div>
          <dl className={styles.referenceList}>
            <div>
              <dt
                id={guideHeadingId("developer-reference", "Headings")}
                data-guide-outline-level="2"
                data-guide-outline-label={"Headings"}
              >
                Headings
              </dt>
              <dd>
                Guide heroes scale from 40px to 80px, while ordinary page titles
                retain their compact 24px treatment. Sections and nested
                headings step down clearly in size and weight.
              </dd>
            </div>
            <div>
              <dt
                id={guideHeadingId("developer-reference", "Body & Context")}
                data-guide-outline-level="2"
                data-guide-outline-label={"Body & Context"}
              >
                Body & Context
              </dt>
              <dd>
                Use readable body copy for explanations. Reserve the smallest
                type for short secondary labels.
              </dd>
            </div>
            <div>
              <dt
                id={guideHeadingId("developer-reference", "Numbers")}
                data-guide-outline-level="2"
                data-guide-outline-label={"Numbers"}
              >
                Numbers
              </dt>
              <dd>
                Tabular numerals keep changing counts and times steady. Include
                the unit and distinguish quantity from dose.
              </dd>
            </div>
            <div>
              <dt
                id={guideHeadingId("developer-reference", "Alignment")}
                data-guide-outline-level="2"
                data-guide-outline-label={"Alignment"}
              >
                Alignment
              </dt>
              <dd>
                Center icons, labels, separators and values on a shared row.
                Shared medication cards keep exactly two single-line rows. Long
                names truncate before reaching the reserved action gap.
              </dd>
            </div>
          </dl>
        </div>
        <div className={styles.shapeCard} data-card-entry>
          <div className={styles.shapeHeading}>
            <h3
              id={guideHeadingId("developer-card", "A Small Family Of Shapes")}
              data-guide-outline-level="2"
              data-guide-outline-label={"A Small Family Of Shapes"}
            >
              A Small Family Of Shapes
            </h3>
            <span>Theme Base / Dialog Roles</span>
          </div>
          <div className={styles.radiusSamples}>
            <div style={{ borderRadius: 8 }}>
              <b>8</b>
              <span>Compact Choice</span>
            </div>
            <div style={{ borderRadius: 12 }}>
              <b>12</b>
              <span>Dialog Control</span>
            </div>
            <div style={{ borderRadius: 16 }}>
              <b>16</b>
              <span>Theme Base</span>
            </div>
            <div style={{ borderRadius: 21 }}>
              <b>21</b>
              <span>Card / Dialog Surface</span>
            </div>
          </div>
          <p>
            The generated <code>1rem</code> base still supplies Tailwind’s
            general radius roles. Dialogs use an explicit rounded-rectangle
            policy: the intake card’s 21px outer curve, 12px standard controls
            and 8px compact choices. Height, padding and protected content gaps
            keep their separate roles. The complete dialog reference below
            explains that relationship and how nested borders follow it.
          </p>
          <div
            className={styles.spacingSamples}
            aria-label="Spacing examples in pixels"
          >
            {[4, 8, 12, 16, 24, 32].map((space) => (
              <span key={space}>
                <i style={{ width: space }} />
                <b>{space}</b>
              </span>
            ))}
          </div>
          <p className={styles.caption}>
            Structural spacing for insets and sections. Protected inline
            relationships use the separate three-tier system below.
          </p>
        </div>
        <GuideContentSpacing />
        <GuideDialogShape />
      </Section>
    </>
  );
}
