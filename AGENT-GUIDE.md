# Working with Builder and Director

Open this checkout in a trusted Codex session. Start a new session to pick up project
configuration changes. Speak to the Builder normally. It owns every edit and handles
small changes alone. For substantial design work it asks the Director for a critique,
applies worthwhile refinements, and leaves the final visual review to you.
One review is usually enough. Four rounds is the limit.

- Implementation — “Build a compact event history with the existing dialog controls.”
- Design review — “Ask the Director to critique the intake form. Give me findings only.”
- Creative ideas — “Suggest up to three improvements to the journal. Wait for my choice.”
- Personal taste — “Remember in TASTE.md that I prefer compact headers in dialogs.”

This checkout keeps its Codex defaults locally. To apply the same concurrency cap in
another checkout, set `max_concurrent_threads_per_session = 1` under `[agents]` in
`.codex/config.toml`. The Director definition lives in `.codex/agents/director.toml`.
