# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versioning follows
[Semantic Versioning](https://semver.org/).

## [Unreleased]

### Changed

- Documentation is now English-first. `README.md` is the canonical English guide,
  `README.zh-CN.md` is the Simplified Chinese edition, and `README.en.md` remains
  as a compatibility pointer for existing links.
- Rewrote the README, Chinese README, GitHub Pages site, and this changelog against
  the 0.3.0 implementation: the three-stage pipeline, step and active-work budgets,
  bounded route failover, strict DSH model-catalog validation, all eight
  configuration keys, slash commands, HTTP API, architecture, i18n, and
  troubleshooting.
- The GitHub Pages site now opens in English regardless of browser locale, with a
  prominent `EN / 中文` switcher. `?lang=zh` opens Chinese directly, and an explicit
  switcher choice is remembered.
- `assets/screenshots/overview.png` is now the English UI; `overview.zh.png` is the
  Chinese UI. The Pages hero and each README use the matching language.
- `package.json` now lists `README.zh-CN.md` in `files` and uses an English-only
  description. `README.en.md` remains as a compatibility pointer for existing links.

## [0.3.0] - 2026-12-02

### Added

- **Real `POST /expert-panel/api/summon`.** The panel can start `/expert` or `ask`
  against an online session. When the panel is not bound to a session it identifies
  the only online session; when several are online it offers an inline target
  picker. An offline session returns `409` instead of copying a command to the
  clipboard and pretending it succeeded.
- **Evidence-roster priority.** A selected expert can be moved up with `↑`, which
  sets the default reviewer/arbiter and the failover order without removing and
  re-adding it.
- **Empty-roster cold start.** When no roster is configured, the unusable composer
  is hidden and the panel shows the three-stage flow, catalog status, and a
  **Choose expert roster** action. An empty host catalog shows a retryable degraded
  state and disables the empty dropdown.
- **Disconnected state.** When the host is unreachable, the panel shows a dedicated
  **Not connected to the DSH host** state with a reconnect action instead of
  incorrectly reporting an empty roster. The offline banner expands and collapses
  smoothly.
- **In-place completed-state actions.** Verdict / Trail / Dispatch tabs remove
  duplicate buttons and keep the card from jumping when tabs change; Markdown
  rendering covers headings, blockquotes, lists, code, and tables. Users can copy
  the full dispatch, open the arbiter session, or follow up with a specific expert.
  Follow-up input focuses per card; Enter sends and Esc cancels.
- **Wrap-up confirmation.** The first click becomes a confirmation bar focused on
  the safe **Cancel** action, with a GPU countdown bar; Esc cancels and restores
  focus to the trigger, clicking outside cancels, and the bar auto-restores after
  4.2 seconds. **Wrap up all** appears only when several batches are running.
- **Accessibility.** Semantic checkboxes, switches, and tabs; WAI-ARIA arrow/Home/End
  navigation; `focus-visible`; 44px touch targets; WCAG AA contrast in light and dark
  themes, including primary buttons and completed nodes; `aria-live` status
  announcements; reduced-motion support and non-motion color feedback.
- **Strict model-catalog source.** A new Host module, `lib/model-catalog.js`,
  validates every provider/model and reasoning effort on every config save through
  DSH's `llm.listProviders()` / `listModels()` / `resolveModelInfo()`. The
  `consult_expert_panel` tool validates the saved roster again before starting a
  review. Unlisted routes return `400` or refuse to start; an unavailable catalog
  fails closed with `503` or a clear message. Free-text routes are no longer
  accepted. `/expert routes` prints only the DSH catalog and states that hand-typed
  routes are unsupported.
- **Bilingual UI.** The client registers the `expert-panel` namespace through
  `ctx.locale` and ships complete English and Chinese dictionaries. Settings, runs,
  follow-ups, verdict/trail/dispatch tabs, empty states, errors, and ARIA labels
  follow DSH's language setting live. `locale/en.json` and `locale/zh.json` are
  updated in sync.
- **Bilingual GitHub Pages and README.** Added the `docs/` landing site and
  `.github/workflows/pages.yml`, and rewrote `README.md` / `README.en.md` with a
  language switcher, 0.3.0 features, DSH model-selection rules, architecture, and
  installation instructions.

### Changed

- **Product name is now DSH Expert Panel / DSH 专家团** across the UI, locale files,
  README, changelog, and setup guidance. The package and repository remain
  `dsh-expert-panel`.
- **Run page groups by review.** New `runGroups` collapse stages ① → ② → ③ into one
  pipeline card. History groups by `runId` and falls back to a flat list after a
  restart.
- **Live budget visualization.** Every running expert shows step (60% nudge, 100%
  lock) and active-work (70% wrap-up) meters. Step lock is labeled **100% tool
  lock**, time lock **70% tool lock**, the active tool shows **wrapping up**, and
  the running status dot uses the brand color.
- **Visible route failover.** `runExpert` records every switch in an append-only
  `failoverHistory` with source/target roles and deduplicates tried routes to prevent
  cycles. Consecutive failovers are preserved, the panel shows the hand-off, and the
  dispatch ledger lists the complete chain without duplicates.
- **Settings layout** is now ① evidence → ② review → ③ arbiter → daily main →
  gates and wrap-up. Reviewer and arbiter support **follow the first evidence
  expert**; the daily main model is labeled as the dispatch's hand-back target.
- **Autosave is the only save model.** 180ms debounce, serialized requests, sequence
  guards, and a save-status pill (unsaved / syncing / synced at HH:mm / failed with
  retry). The bottom **Save now** button was removed.
- **Motion system.** Four durations (90/160/240/360ms), four curves including
  `ease-spring`, and three travel distances (4/8/12px). All motion uses compositor
  properties: `clip-path` segmented indicators and shared filter underline,
  `translateX` skeleton sweep, `::after` anchor ring, direction-aware tab changes,
  interruptible `AnimatedNumber` with zero React re-renders, two-layer copy icon
  morph, lazy-mounted collapse layers, and 20-item progressive history. Full
  `prefers-reduced-motion` support.
- **Version 0.3.0.** `maxStepsPerExpert` accepts 4–90 and `expertTimeoutSeconds`
  accepts 60–3600, matching the settings presets and HTTP validation. The hidden
  20-step cap on read-only experts was removed.
- **Layered architecture and single-source contracts.** The backend is a strict
  acyclic layered deep-module design (`lib/contracts.js` → config/analytics →
  catalog/prompts/runs → engine → thin `http-api.js` / `index.js` adapters). The
  frontend is split into `src/client/*` + `src/client/panel.css` and assembled
  deterministically by the zero-dependency `scripts/build-client.mjs`, which checks
  ESM syntax, cross-file top-level identifier collisions, and byte-faithful `EP_CSS`.
  `scripts/arch-check.mjs` enforces the architecture in `npm test`, CI, and the
  release workflow.

### Removed

- **Legacy compatibility layers (breaking).** Removed the old `/argon` command
  alias, `@argon` / `argon` trigger words, and the `consult_argon_specialist` tool
  name. Removed the `normalizeConfig` fallback that reconstructed `panelists` from
  `finalExpert`; `panelists` is now the only roster source of truth. Removed the
  implicit `panel` / `review` / `diagnose` prefix stripping from `/expert` and the
  internal forwarding re-export layer in `http-api.js`.

### Fixed

- Fixed a temporal-dead-zone crash in the `tier` variable for `/expert` and panel
  summons, and forwarded attachments through the evidence, review, and arbiter
  stages.
- Fixed `maxPanelists` staying at its initial value after adding or removing
  panelists, which ran only part of the roster. The configured `panelists` array is
  now the single source of truth.
- Fixed failover child labels keeping the failed model name, infinite failover when
  every route returned zero output, and the stage bar still showing the original
  failed expert after failover.
- Fixed `POST /api/stop` interrupting completed history in the same session and
  `aborted` overwriting a wrapped-up record. It now interrupts only running children
  and locks the `interrupted` terminal state.
- Fixed follow-ups overwriting the original completed record and inheriting old step
  counts, which locked tools at step 0. `followupChild` state and its step/time
  counters are now isolated.
- Fixed **Leave empty** in Settings having no effect, failed saves being rolled back
  by the next poll, **Retry** losing the explicit clear signal, and polling/unmount
  save races.
- Fixed the unreachable **Keep at least one** badge for the last evidence expert,
  and added the badge, a subtle rejection shake, and a color cue under reduced
  motion.
- Fixed follow-up focus landing on the first card when several history cards exist,
  and history cards incorrectly showing **Start again** while a batch is running.
- Fixed the translucent clear button in an empty search box, truncated tool pills
  missing an ellipsis, the light-mode segmented-control groove and scroll background,
  dark-mode primary-button and completed-node contrast, and Markdown blockquote and
  `####` heading rendering.
- Fixed the first `localStorage` sync overwriting host configuration, inconsistent
  clamping between `maxStepsPerExpert` and the hidden 20-step read-only cap, stale
  copy, and hard-coded model names.

### Verified

- `npm test`: syntax checks, the machine-enforced architecture gate, and all 84 unit
  tests pass (contracts, atomic config persistence and rollback, session analytics,
  prompts and triggers, watchdog/O3 wrap-up/multi-turn follow-up/run store, HTTP
  trust fence and 400/413 boundaries, DSH model-catalog validation, client storage
  and bundler collision checks, English/Chinese dictionary completeness, and the
  full pipeline).
- `npm run audit:paths`, `npm run check:sanitize`, and `npm pack --dry-run` pass
  (zero hits, zero runtime/dev dependencies, 22 files).
- Local browser harness (real `client.js` + simulated host API) and Chromium
  interaction/visual inspection covered empty roster, empty catalog, evidence
  ordering/locking/search, save failure without poll rollback and retry,
  single/multiple/no session binding, live dual locks and failover, wrap-up safety
  focus and Esc focus restoration, completed/degraded/failed/wrapped cards,
  multi-card follow-up focus, keyboard navigation, disconnect recovery, light/dark
  themes, 1440/640/390px with zero horizontal overflow, WCAG AA contrast including
  primary buttons and completed stage nodes, reduced motion, and a 57-card
  scroll/switch stress pass (local scratch harness, not shipped).

## [0.2.1] - 2026-11-29

### Fixed

- Release publishing now uses GitHub OIDC / npm Trusted Publishing: Node 24 plus
  pinned npm `11.20.0` (npm requires `>=11.5.1` and Node `>=22.14.0`), with no
  `NODE_AUTH_TOKEN` / missing `NPM_TOKEN` secret. Avoids setup-node v4's token-based
  `.npmrc` generation by passing the explicit npm registry to the publish command.
  Retains `contents: write`, `id-token: write`, provenance, tag/version verification,
  syntax checks, and tests. npm package settings must configure the trusted publisher
  for GitHub owner `veritaswiki`, repository `dsh-expert-panel`, workflow
  `release.yml` (no environment), with direct `npm publish` allowed. Reference:
  <https://docs.npmjs.com/trusted-publishers/>.
- The HTTP audit found no standalone listener in `http-api.js` or `index.js`, but did
  find an unguarded host `webServer.register` prefix at `/expert-panel`. The plugin
  now injects `connection` alongside `webServer` and returns its 401/403 rejection at
  the start of the handler, before parsing URLs, reading bodies, or accessing data.
  The installed `dsh-client-connection/lib/index.js` method `requestRejection`
  delegates to `admit` for Host/Origin checks and authenticated live-Peer admission;
  `dsh-host-webserver/src/index.ts` dispatches custom handlers without that check.
- Replaced the absent `sessions.refreshSubagents` call with the installed
  `sessions.refreshProjections(sessionId)` contract, retaining parent refresh
  deduplication.

### Verified

- Inspected DSH **0.2.2-rc.5** installed locally. All six declared client injections
  have version `0.2.2-rc.5` and built `lib/client.js` files in
  `node_modules/@deepseek-ai/`: `dsh-client-ui-sidebar`, `dsh-client-ui-layout`,
  `dsh-client-ui-conversation`, `dsh-client-ui-session`, `dsh-client-ui-workspace`,
  and `dsh-client-ui-model-selection`.
- Sidebar `src/client/index.ts` and `lib/client.js` retain `sidebar.panellist`;
  layout `src/client/index.ts` retains the keyed `main` slot.
  `dsh-api-session-controller/src/client/contract/sessions.ts` retains `sessions.list`,
  `binding`, `refresh`, and `refreshProjections`; the built controller has no
  `refreshSubagents`. Workspace `src/client/navigation.ts` retains
  `uiWorkspace.openSession(SessionTarget)`; these symbols also remain in the bundles.
- Model-selection `src/client/service.ts` registers `modelDirectories`;
  `src/client/catalog.ts` and the bundle retain `catalog.store`, `load`, and `refresh`.
  The plugin's existing `modelDirectories.catalog` access still matches the JS shape,
  but `catalog` is TypeScript-private: this is not a public API guarantee.

### Changed

- Version `0.2.1`; engines: Node `>=20`, DSH `>=0.2.2-rc.1 <0.3.0`. Synchronized the
  stale package-lock root version and engines; dependency records are unchanged. The
  npm `0.2.1` release is live; this entry documents the OIDC setup.
- Added handler tests for 401/403 rejection before request/data access and admitted
  dispatch, plus a client parent-projection refresh regression test; no server is
  started.
- Local syntax checks and all 20 unit tests passed; release YAML parsed successfully.

### Validation limits

- Compatibility above is verified by installed-build inspection. Local syntax, unit
  tests, and workflow-YAML checks do not establish a live DSH/browser integration or
  GitHub OIDC publish. The declared rc.1 lower bound and Node 20 runtime were not
  exercised; tests ran on Node `v26.13.0` with npm `11.20.0`.

## [0.2.0] - 2026-11-11

### Changed

- **The expert roster now uses the host model catalog.** Settings no longer maintains
  its own model list or requires hand-typed `provider` / `model` values. The arbiter,
  evidence, reviewer, and daily main slots all read the host `modelDirectories`
  service: provider display names, model names, and available reasoning efforts come
  from the host and are presented as grouped dropdowns.
- Added `@deepseek-ai/dsh-client-ui-model-selection` to `dsh.client.inject`; raised
  `engines.dsh` to `>=0.2.2-rc.1`, the first host version with that package.

### Removed

- `collectAvailableModels()` and the `availableModels` field in state snapshots (the
  self-maintained candidate list).
- Hand-typed route inputs, built-in default model seeds, and hard-coded reasoning
  efforts.
- Every `provider` / `model` preset at the repository level. With no roster
  configured, the tool, `/expert`, and the system prompt all return the same
  configuration hint and start no child session.

### Compatibility

- The persisted shape remains `{ provider, model, label?, reasoningEffort? }`; no
  configuration migration is required.

## [0.1.0] - 2026-11-11

First public release. A first-principles rewrite of the plugin.

### Added

- Three-stage review pipeline: **① independent evidence → ② cross-review → ③ arbiter
  verdict**.
- Hard wrap-up contract:
  - step-budget nudge at 60%, tool lock at 100%;
  - active-work-time budget with `timeBudgetLocked` at 70% (tool wait excluded);
  - an automatic "wrap-up only" round when a run is aborted without prose;
  - an `emptyConclusion` flag plus reasoning fallback, so a hand-off is never blank.
- An unforgeable telemetry ledger inlined into the dispatch.

### Changed

- Config surface reduced to 8 fields; parallel width now derives from
  `panelists.length`.
- Settings collapsed from 6 cards to 2.
- Endpoint surface reduced from 12 actions to 4.

### Removed

- The session supervision subsystem (heuristic per-turn audit, nightly digest,
  sidebar badge, macOS notifications, suggestion / expert-analysis / one-click-execute
  flows). It monitored global session health, which is orthogonal to whether a summon
  solves the problem; its `analyze` path bypassed the approval gate while `act` wrote
  into other sessions.
- Shared-task DAG bookkeeping (`createExpertTeamTask` and related code): pure
  accounting with no control flow.
- The team-board digest injected into the expert prompt: token noise.
- The `takeover` and `summon` endpoints and their UI entry points: backdoors around
  the conversation gate.
- Side modes: single-expert takeover and in-session model takeover.

> Version note: earlier internal iterations used sequence numbers that are not part
> of the public version history. The public series starts at 0.1.0.

[Unreleased]: https://github.com/veritaswiki/dsh-expert-panel/compare/v0.3.0...HEAD
[0.3.0]: https://github.com/veritaswiki/dsh-expert-panel/compare/v0.2.1...v0.3.0
[0.2.1]: https://github.com/veritaswiki/dsh-expert-panel/compare/v0.2.0...v0.2.1
[0.2.0]: https://github.com/veritaswiki/dsh-expert-panel/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/veritaswiki/dsh-expert-panel/releases/tag/v0.1.0
