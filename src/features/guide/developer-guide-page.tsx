import Link from "next/link";
import { CodeIcon } from "@phosphor-icons/react/dist/ssr/Code";
import { GithubLogoIcon } from "@phosphor-icons/react/dist/ssr/GithubLogo";
import { ActionIcon } from "@/components/icons/action-icon";
import { GuideButtons } from "./guide-buttons";
import { GuideOutline } from "./guide-outline";
import { GuideResponsiveReference } from "./guide-responsive-reference";
import { guideHeadingId } from "./lib/guide-outline";
import { APP_PALETTE, APP_THEME_TOKENS } from "@/lib/app-theme";
import {
  DEVELOPER_REPOSITORY,
  DEVELOPER_SECTIONS,
} from "./lib/developer-guide";
import { MEDICATION_COLORS } from "@/features/medications/lib/medication-appearance";
import styles from "./developer-guide.module.css";

import { FoundationReference } from "./developer/foundation";
import { SurfaceReference } from "./developer/surfaces";
import { InteractionReference } from "./developer/interactions";
import { ArchitectureReference } from "./developer/architecture";
import { ContributionReference } from "./developer/contributing";
import { ExternalLink } from "./developer/guide-primitives";

export function DeveloperGuidePage() {
  return (
    <article
      className={styles.page}
      data-developer-guide
      data-guide-page="developer"
    >
      <GuideOutline>
        <header className={styles.intro}>
          <span className={styles.eyebrow}>
            <CodeIcon size={20} weight="regular" aria-hidden="true" />
            Pill Happens / Build Notes
          </span>
          <h1>Developer Guide</h1>
          <p>
            Build on the journal’s shared components and preserve its recorded
            data. Start with the workflow below, then open the component detail
            you need. Live color references, source links and verification
            commands connect the visual system to the code that owns it.
          </p>
          <div
            className={styles.paletteRibbon}
            aria-label="Application palette"
          >
            {APP_PALETTE.map((color) => (
              <span
                key={color.id}
                style={{ backgroundColor: color.hex }}
                title={`${color.name} ${color.hex}`}
              />
            ))}
          </div>
          <dl className={styles.atAGlance}>
            <div>
              <dt>Brand Colors</dt>
              <dd>
                {APP_PALETTE.length}
                <small>Shared Foundation</small>
              </dd>
            </div>
            <div>
              <dt>Theme Roles</dt>
              <dd>
                {APP_THEME_TOKENS.length}
                <small>Two Device Modes</small>
              </dd>
            </div>
            <div>
              <dt>Medication Colors</dt>
              <dd>
                {MEDICATION_COLORS.length}
                <small>Separate Accent Library</small>
              </dd>
            </div>
          </dl>
        </header>

        <details className={styles.contentsBox} data-guide-inline-contents>
          <summary>
            <span>
              <ActionIcon name="discover" className="size-4" />
              On This Page
            </span>
            <small>{DEVELOPER_SECTIONS.length} Sections</small>
            <ActionIcon name="expand" className={styles.detailCaret} />
          </summary>
          <nav
            className={styles.contents}
            aria-label="Developer Guide Contents"
          >
            {DEVELOPER_SECTIONS.map(([id, label]) => (
              <a key={id} href={`#${id}`}>
                {label}
              </a>
            ))}
          </nav>
        </details>

        <nav
          className={styles.quickStart}
          aria-label="Developer starting points"
        >
          <a href="#development">
            <span>Run The Project</span>
            <small>Node, local storage and project checks</small>
            <ActionIcon name="next" className="size-4" />
          </a>
          <a
            href={`#${guideHeadingId("developer-detail", "Canvas & Color Layers")}`}
          >
            <span>Change A Card</span>
            <small>Shared frames, light/dark glass and artwork</small>
            <ActionIcon name="next" className="size-4" />
          </a>
          <a
            href={`#${guideHeadingId("developer-detail", "Writing Saves & Quiet Autosave")}`}
          >
            <span>Work On Saving</span>
            <small>
              Device drafts, writing autosave and explicit submissions
            </small>
            <ActionIcon name="next" className="size-4" />
          </a>
          <a href="#architecture">
            <span>Find The Owner</span>
            <small>Source index and domain contracts</small>
            <ActionIcon name="next" className="size-4" />
          </a>
        </nav>

        <FoundationReference />

        <GuideResponsiveReference />
        <GuideButtons />

        <SurfaceReference />

        <InteractionReference />

        <ArchitectureReference />

        <ContributionReference />
      </GuideOutline>

      <footer className={styles.footer}>
        <p>Keep the details thoughtful. Keep the daily action simple.</p>
        <div>
          <Link href="/guide">
            <ActionIcon name="back" className="size-3.5" />
            Journal Guide
          </Link>
          <ExternalLink href={DEVELOPER_REPOSITORY}>
            <GithubLogoIcon size={16} weight="regular" aria-hidden="true" />
            Repository
          </ExternalLink>
          <a href="#foundation">
            Back To The Foundation
            <ActionIcon name="collapse" className="size-3.5" />
          </a>
        </div>
      </footer>
    </article>
  );
}
