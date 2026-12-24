import { GithubLogoIcon } from "@phosphor-icons/react/dist/ssr/GithubLogo";
import { ActionIcon } from "@/components/icons/action-icon";
import { DeveloperCode } from "../developer-code";
import { guideHeadingId } from "../lib/guide-outline";
import {
  CONTRIBUTION_STEPS,
  DEVELOPER_REPOSITORY,
  GENERATED_ASSETS_EXAMPLE,
  LOCAL_SETUP_EXAMPLE,
  VALIDATION_EXAMPLE,
  developerSource,
} from "../lib/developer-guide";
import styles from "../developer-guide.module.css";

import { Section, ExternalLink, Detail } from "./guide-primitives";

export function ContributionReference() {
  return (
    <>
      <Section
        id="development"
        number="14"
        title="Local Development & Verification"
        context="Make It Reviewable"
        icon="create"
      >
        <div className={styles.readingCard} data-card-entry>
          <p>
            Use Node.js 22 or newer and install the committed dependency graph
            with <code>npm ci</code>. Read <code>AGENTS.md</code> and the
            relevant guides under <code>node_modules/next/dist/docs</code>{" "}
            before changing framework APIs; this repository’s installed Next.js
            version is the reference for its conventions.
          </p>
          <p>
            With no database URL or password configured, development opens
            without sign-in and writes to <code>.data/state.json</code>.
            Additional local password journals use
            <code> .data/journals.json</code>. Connecting a database selects
            that database and requires <code>APP_PASSWORD</code> plus a
            <code> SESSION_SECRET</code> of at least 32 characters. Production
            also requires the database and never falls back to local files. Use
            an isolated journal with invented entries.
          </p>
          <p>
            The development and production servers bind to
            <code> 127.0.0.1</code>. <code>npm run dev</code> starts the local
            editor loop; <code>npm run build</code> followed by
            <code> npm start</code> checks the production server with its
            required configuration. Copy environment settings from{" "}
            <ExternalLink href={developerSource(".env.example")}>
              .env.example
            </ExternalLink>{" "}
            into your local environment and restart after changes. The{" "}
            <ExternalLink href={developerSource("package.json")}>
              package scripts
            </ExternalLink>{" "}
            are the command reference; <code>npm run secrets</code> generates
            credentials when you choose to enable authentication.
          </p>
        </div>
        <DeveloperCode
          label="Open The Project Locally"
          language="Shell"
          code={LOCAL_SETUP_EXAMPLE}
        />
        <div className={styles.detailGroup}>
          <Detail
            title="Daily Editing Configuration"
            context="One Explicit Journal, Server Only"
          >
            <p>
              Vercel invokes <code>/api/cron/journal-editing</code> once a day
              on the UTC schedule <code>15 5 * * *</code>, after Vienna’s 06:00
              tracking-day reset. Hobby execution can vary within the scheduled
              hour. This is best-effort daily work, not an exact-minute
              deadline; remaining eligible notes can be caught by a later run.
            </p>
            <p>
              Set <code>JOURNAL_EDITING_JOURNAL_ID</code> to the exact one
              journal eligible for scheduled review. The endpoint requires a server-side{" "}
              <code>OPENAI_API_KEY</code>, <code>DATABASE_URL</code> and an
              independent <code>CRON_SECRET</code> of at least 32 characters.
              Vercel supplies that secret as bearer authorization. Scope is
              never inferred from a browser session or password. Missing or
              invalid configuration fails closed. The optional{" "}
              <code>JOURNAL_EDITING_MODEL</code> defaults to{" "}
              <code>gpt-5.4-mini</code> and is separate from the retained
              insights endpoint’s <code>OPENAI_MODEL</code>. Redeploy after
              changing environment values; none belongs in a browser-prefixed
              variable, committed file or example export.
            </p>
            <p>
              Enable Writing review and daily reviews in Journal Check-In to
              queue suggestions for completed days. The provider receives eligible
              writing, relevant references and, when selected, same-day check-in
              context. Each new writing version can receive a suggestion. The
              journal owner can read it and choose Apply suggestion or Keep original.
            </p>
            <DeveloperCode
              label="Daily Editing Cron Entry"
              language="JSON Fragment"
              code={`{
  "crons": [
    {
      "path": "/api/cron/journal-editing",
      "schedule": "15 5 * * *"
    }
  ]
}`}
            />
            <p>
              Merge this entry with the existing <code>vercel.json</code>
              configuration, preserving its framework and region settings. Once
              configured, an owner-authorized first pass can use the same cron
              endpoint to process eligible backlog. Later daily invocations
              continue any remaining work.
            </p>
          </Detail>
          <Detail
            title="Choose Checks For The Change"
            context="Then Build"
            open
          >
            <p>
              Node tests sit beside their rules in each feature and in the
              shared and server libraries. Use a focused test while developing,
              then run the appropriate project checks. Generated themes,
              palettes and icons have dedicated drift checks.
            </p>
            <DeveloperCode
              label="Project Verification Commands"
              language="Shell"
              code={VALIDATION_EXAMPLE}
            />
            <p>
              For a visible change, inspect both system modes and a narrow phone
              width. Include empty, filled and long-content states when the
              component uses them. Exercise focus, keyboard activation and
              reduced motion when behavior or animation changes.
            </p>
          </Detail>
          <Detail
            title="Regenerate From Source"
            context="Keep Artifacts Together"
          >
            <DeveloperCode
              label="Generated Asset Workflows"
              language="Shell"
              code={GENERATED_ASSETS_EXAMPLE}
            />
            <p>
              Commit the generator inputs and their generated output together.
              The medication palette generator reads the installed Tailwind
              palette and converts it to opaque sRGB hex; a package update can
              therefore require regenerating the swatches and reviewing their
              appearance.
            </p>
          </Detail>
          <Detail
            title="When A Visual Change Is Ready"
            context="A Practical Review"
          >
            <ul className={styles.bulletList}>
              <li>
                The action is easy to find, text remains legible over its real
                background, and controls fit at phone widths.
              </li>
              <li>
                Primary and secondary content have a clear relationship; values
                include their units and keep stable alignment.
              </li>
              <li>
                Empty, loading, error and selected states have useful text and
                accessible names.
              </li>
              <li>
                Touch needs no hover, focus remains visible, and decorative
                motion has a quiet alternative.
              </li>
              <li>
                Any effect releases its timers, listeners, observers and
                generated elements when finished or unmounted.
              </li>
              <li>
                The change preserves recorded values and stored IDs unless its
                scope explicitly includes a tested migration.
              </li>
            </ul>
          </Detail>
        </div>
      </Section>

      <Section
        id="github"
        number="15"
        title="GitHub & Contributions"
        context="Build It Together"
        icon="confetti"
      >
        <div className={styles.githubCard} data-card-entry>
          <div className={styles.githubHeading}>
            <GithubLogoIcon size={30} weight="duotone" aria-hidden="true" />
            <div className={styles.githubTitle}>
              <h3
                id={guideHeadingId(
                  "developer-card",
                  "kingjulien1 / pill-happens",
                )}
                data-guide-outline-level="2"
                data-guide-outline-label={"kingjulien1 / pill-happens"}
              >
                kingjulien1 / pill-happens
              </h3>
              <span className={styles.repositoryTagline}>
                <span
                  className={styles.repositorySeparator}
                  aria-hidden="true"
                />
                Care, in the making.
              </span>
            </div>
          </div>
          <p className={styles.repositoryDescription}>
            Explore the code behind the journal, trace its changes, and follow
            the conversations that shape each improvement. Whether it’s a
            stubborn bug, a clearer screen, or a small idea for easier daily
            logging, there’s room to help make the next version feel better.
          </p>
          <ExternalLink
            href={DEVELOPER_REPOSITORY}
            className={styles.repositoryAction}
          >
            Open The Repository
          </ExternalLink>
          <div className={styles.githubFooter}>
            <div className={styles.githubLinks}>
              <ExternalLink href={`${DEVELOPER_REPOSITORY}/commits/main`}>
                Commits
              </ExternalLink>
              <ExternalLink href={`${DEVELOPER_REPOSITORY}/issues`}>
                Issues
              </ExternalLink>
              <ExternalLink href={`${DEVELOPER_REPOSITORY}/pulls`}>
                Pull Requests
              </ExternalLink>
              <ExternalLink href={developerSource("README.md")}>
                README
              </ExternalLink>
            </div>
            <p className={styles.repositoryCredit}>
              made with <span aria-label="love">❤️</span> by{" "}
              <a
                href="https://github.com/kingjulien1"
                target="_blank"
                rel="noreferrer"
              >
                @kingjulien1
              </a>
            </p>
          </div>
        </div>
        <ol className={styles.contributionSteps}>
          {CONTRIBUTION_STEPS.map((step, index) => (
            <li key={step.title} data-card-entry>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <div>
                <h3
                  id={guideHeadingId("developer-step", step.title)}
                  data-guide-outline-level="2"
                  data-guide-outline-label={step.title}
                >
                  {step.title}
                </h3>
                <p>{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className={styles.resourceGrid}>
          <ExternalLink
            href={`${DEVELOPER_REPOSITORY}/issues/new?template=bug_report.yml`}
            className={styles.resourceLink}
          >
            <ActionIcon name="retry" className="size-5" />
            <span>
              <strong>Report A Bug</strong>
              <small>Steps, Expected Result & Context</small>
            </span>
          </ExternalLink>
          <ExternalLink
            href={`${DEVELOPER_REPOSITORY}/issues/new?template=design_request.yml`}
            className={styles.resourceLink}
          >
            <ActionIcon name="log" className="size-5" />
            <span>
              <strong>Suggest A Change</strong>
              <small>Screen, Reference & Intended Feel</small>
            </span>
          </ExternalLink>
          <ExternalLink
            href={`${DEVELOPER_REPOSITORY}/compare`}
            className={styles.resourceLink}
          >
            <ActionIcon name="next" className="size-5" />
            <span>
              <strong>Open A Pull Request</strong>
              <small>Compare Your Focused Branch</small>
            </span>
          </ExternalLink>
          <ExternalLink
            href={developerSource("CONTRIBUTING.md")}
            className={styles.resourceLink}
          >
            <ActionIcon name="discover" className="size-5" />
            <span>
              <strong>Contribution Guide</strong>
              <small>Setup, Checks & Review Notes</small>
            </span>
          </ExternalLink>
        </div>
        <div className={styles.detailGroup}>
          <Detail
            title="What Makes A Useful Issue?"
            context="Enough To Reproduce"
          >
            <p>
              Include the screen, browser or installed-app context, viewport,
              system appearance and a short sequence that reproduces the
              behavior. State what happened and what you expected. Use synthetic
              medication names and records in screenshots or sample exports
              rather than posting personal journal content.
            </p>
            <p>
              For a design request, include the reference, the element you want
              to change, and the qualities to preserve. That keeps a visual
              discussion tied to a concrete component.
            </p>
          </Detail>
          <Detail
            title="What Belongs In A Pull Request?"
            context="A Reviewable Result"
          >
            <p>
              Start with the problem and resulting behavior. Add the relevant
              validation and before/after images for a visual change. Explain
              changes to stored data or generated assets, and point out any
              remaining limitation that affects the review.
            </p>
            <p>
              Use clear commits that describe one coherent change. Keep
              credentials, local journal files and personal exports out of
              commits. The project ignores environment files and
              <code> .data</code>; review your diff before pushing.
            </p>
          </Detail>
          <Detail
            title="Credit & Upstream Sources"
            context="Keep Attribution With The Work"
          >
            <p>
              Components use Next.js, React, Tailwind CSS and Base UI/shadcn
              patterns, with Phosphor and Lucide icon systems. The optional
              Grainient renderer and retired React Bits effects retain their
              upstream attribution and license notices. Review those notices and
              the upstream terms when reusing third-party material.
            </p>
            <div className={styles.upstreamLinks}>
              <ExternalLink href="https://nextjs.org/docs">
                Next.js
              </ExternalLink>
              <ExternalLink href="https://tailwindcss.com/docs">
                Tailwind CSS
              </ExternalLink>
              <ExternalLink href="https://ui.shadcn.com/docs/components/base/drawer">
                shadcn Drawer
              </ExternalLink>
              <ExternalLink href="https://reactbits.dev/backgrounds/iridescence">
                Iridescence
              </ExternalLink>
              <ExternalLink href="https://reactbits.dev/backgrounds/grainient">
                Grainient (Optional)
              </ExternalLink>
              <ExternalLink href="https://reactbits.dev/components/specular-button">
                Specular Button
              </ExternalLink>
            </div>
          </Detail>
        </div>
      </Section>
    </>
  );
}
