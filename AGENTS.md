<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Builder and Director

The primary Codex agent is the Builder and owns all edits, coordination and code quality.
Handle small tasks independently. For meaningful design work, implement first, then ask
the native director subagent for one independent review. Supply the changed paths,
relevant user feedback and visual evidence when available. For an explicit review-only
request, review the existing interface without implementing anything.
Apply worthwhile in-scope findings yourself. Reuse the same Director only for unresolved
design questions, up to four review rounds per task. Never delegate recursively or add
other roles. Optional creative ideas need explicit user approval before implementation.
Use TASTE.md for preferences the user explicitly approves as lasting guidance.
The user makes the final visual decision. This workflow adds no mandatory checks,
builds, watchers or background jobs. Existing project requirements still apply.

## Choosing checks

For small color, spacing, or animation changes, a quick visual check of the affected
screen is usually enough. For an isolated behavior change, run the relevant tests.
Use the full suite when journal data, calculations, tracking-day boundaries, or a
broad release are involved. Start with the test summary and inspect failures as needed.

## Production releases

Publish completed application changes to the main production deployment and verify the live alias after each change request, unless the user requests a local-only or preview change.
