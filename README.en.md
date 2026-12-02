# DSH Expert Panel v0.3 · dsh-expert-panel

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node >= 20](https://img.shields.io/badge/node-%3E%3D20-339933.svg)](https://nodejs.org/en/download)

> The package and repository remain `dsh-expert-panel`; the Chinese product name is 「DSH 专家团」 (DSH Expert Panel).

## The one-sentence axiom

> **Only when the main model is stuck, run one adversarial cross-model review under a hard budget-and-wrap-up contract, and compress the unknown blind spots into a dispatch the main model can execute directly.**

The non-negotiable part is not “multiple models”; it is the **hard wrap-up contract** that guarantees a conclusion every time instead of an empty report after burning the budget.

## The only pipeline

| Stage | Who runs it | Permission | Output |
|---|---|---|---|
| **① Parallel evidence** | All `panelists`, in parallel | Read-only | Independent evidence with file/line references |
| **② Cross-review** | `reviewer` | Read-only | Challenges, overturns, and a converged plan |
| **③ Arbiter verdict** | `finalExpert` (optional) | May write | The verdict and work dispatch |

② cannot be skipped; ③ is controlled by `enableArbiter`.

There are **no** single-expert or in-session takeover side modes.

## Hard wrap-up contract

- **Step budget**: a wrap-up nudge at 60%; tool lock at 100%.
- **Active-work budget**: tool wait is excluded; at 70% the tool lock is set.
- **No empty conclusion**: an interrupted run without prose gets one automatic “wrap up only” round.
- **Fallback**: if there is still no prose, the last reasoning summary is returned and flagged as `emptyConclusion`.
- **Route failover**: if an expert fails with zero output on its first step (auth, upstream 403, stream timeout), the panel switches to another panelist route and keeps a complete failover chain; the card shows “route failover A → B” in place with the original failure.

## UI

### Run view

- **Empty roster**: the unusable composer is hidden; the panel shows the three-stage pipeline, model-directory status, and a single “Choose experts” CTA.
- **Start a review**: type the blocker and press “Start review”, or say “@专家 take a look” in the conversation. The panel calls the host `summon` endpoint and really starts `/expert`; it no longer copies a command and pretends it ran.
- **One review = one pipeline card**: ① evidence → ② cross-review → ③ arbiter, with stage state (done / partial / failed), expert count, and failover count.
- **Live budgets**: each running expert has step and active-work meters. The 60% marker is the wrap-up nudge; 70% time lock and 100% step lock turn amber with a lock icon and a one-line “wrapping up” note.
- **Completed state**: the dispatch is front and center. Expand to switch between Verdict / Trail / Task packet, copy, open the arbiter session, or ask a specific expert a follow-up in place.
- **Follow-up**: auto-focused input, Enter to send, Esc to cancel; sending locks the input; failures keep the text and offer retry.
- **Stop**: first click arms an inline confirmation focusing the safe Cancel button; it auto-cancels after 4.2 seconds; Esc cancels and restores focus.
- **Scope**: current session / all workspaces; the stats line keeps only reviews, steps, tokens, and failovers.

### Settings view

Ordered exactly like the pipeline:

1. **① Evidence roster** — host model directory grouped by provider; whole row clickable, keyboard-accessible, 44px touch target; click `↑` to promote #1 priority; the last remaining expert displays “keep at least one” with tactile nudge and reduced-motion-safe color feedback on click.
2. **② Cross-review** — defaults to “follow the first evidence expert”; can be pinned to a model and reasoning effort.
3. **③ Arbiter** — independent switch; when off, the review result is the final dispatch.
4. **Daily worker (optional)** — only changes the “hand back to” line in the dispatch.
5. **Approval & wrap-up** — approval switch; step presets 20/30/45/60/90 and active-work presets 10/15/20/30/45 minutes; 60% / 70% / 100% thresholds are visualized.

**Auto-save is the only save model**: edits are debounced by 180ms; the status pill shows “auto-save on → syncing… → synced · HH:mm → failed · retry”. There is no second “Save” button.

### Motion

One language, designed by state change:

- 4 durations (90 / 160 / 240 / 360ms) + 4 curves (`ease-out` / `ease-spring` / `ease-io` / `ease-exit`) + 3 distances (4 / 8 / 12px).
- Compositor-only (`transform` / `opacity` / `clip-path`): segmented indicators and shared filter underlines slide via `clip-path`, skeletons use `translateX` sheen, section jumps use a `::after` compositor ring, heights use `grid-template-rows: 0fr ↔ 1fr`, progress bars use `scaleX`.
- Numbers tween via direct DOM writes in `requestAnimationFrame` + `tabular-nums` (zero React re-renders per frame, interruptible mid-flight).
- Long histories stay smooth with lazy `Collapse` subtrees, memoized cards/Markdown, and progressive 20-item paging (measured CLS = 0 across 57-card stress tests).
- `prefers-reduced-motion` removes movement, breathing, sheen, shake, and interpolation; only clear state colors and text transitions remain.
- Dark/light (all semantic tokens, primary buttons, and done stage nodes meet WCAG AA contrast), 390px mobile, narrow windows, and wide screens are verified with zero horizontal overflow.

## The 8 config fields

Models are never typed by hand: the settings page reads the host `modelDirectories` service (provided by `@deepseek-ai/dsh-client-ui-model-selection`), the same catalog as the new-session model picker.

The repository ships **no default `provider` / `model`**. After installation, choose a roster in Settings (or run `/expert routes` to see available routes).

| Field | Type | Default | Meaning |
|---|---|---|---|
| `finalExpert` | `{ label, provider, model, reasoningEffort? }` | empty | ③ arbiter; falls back to the first panelist |
| `panelists` | array of the same object | `[]` | ① evidence experts; parallel count = array length |
| `reviewer` | optional object | empty | ② reviewer; falls back to the first panelist |
| `enableArbiter` | boolean | `true` | Run ③ or stop after ② |
| `workerModel` | optional object | empty | “Hand back to” target in the dispatch; does not change execution |
| `requireApproval` | boolean | `true` | Confirmation card for model-initiated summons; manual `/expert` never prompts |
| `maxStepsPerExpert` | number (4–90) | `30` | Per-expert step budget |
| `expertTimeoutSeconds` | number (60–3600) | `1800` | Per-expert active-work budget (tool wait excluded) |

## HTTP surface (5 actions)

| Method | Path | Meaning |
|---|---|---|
| GET | `/expert-panel/api/state` | Runs + `runGroups` + config |
| POST/PUT | `/expert-panel/api/config` | Save config (explicit clears supported) |
| GET | `/expert-panel/api/detail?childId=` | Child-session tool trail |
| POST | `/expert-panel/api/stop` | Interrupt an expert |
| POST | `/expert-panel/api/summon` | Start `/expert` or `ask` in an online session (409 if offline; never fakes success) |

Every route first passes the host `connection.requestRejection` 401/403 trust fence.

## Install

### A. Let the Agent use `plugin_manager` (recommended)

Tell the Agent “install `dsh-expert-panel`”. It will call `plugin_manager`:

- `action: "install_bundle"`, `target: github:veritaswiki/dsh-expert-panel` or `file:/abs/path/to/dsh-expert-panel`;
- then `action: "set_bundle"` to enable it.

### B. Link from source

```bash
git clone https://github.com/veritaswiki/dsh-expert-panel.git
cd dsh-expert-panel
dsh plugin --profile web add .
```

### Manual composition

```yaml
- insert:
    - id: expert-panel
      name: 'dsh-expert-panel'
```

- `client.js` changes: refresh the page.
- Host changes: hot-reloaded by the loader; restart the desktop app if needed.

### Configure the roster first

Open Settings → DSH Expert Panel → Settings and pick at least one evidence expert from the host model catalog. Until then, `/expert` only returns “no roster configured” and no model is called. Run `/expert routes` to inspect available routes.

> npm has the 0.2.1 stable release; this repository's `main` is 0.3.0. Prefer the GitHub spec or a local path until the npm release catches up.

## Development

```bash
npm install
npm run build:client  # regenerate client.js after editing lib/contracts.js or src/client/* (zero deps)
npm test              # syntax + architecture gate (arch-check) + 66 contract/engine/store/HTTP/client tests
npm run audit:paths   # local absolute-path gate
npm run check:sanitize
```

The codebase follows a strict acyclic layered architecture (`lib/contracts.js` pure isomorphic domain contracts → `lib/config-store.js` & `lib/session-analytics.js` → `lib/prompts.js` & `lib/run-store.js` → `lib/expert-engine.js` → `http-api.js` / `index.js`; web UI modules live in `src/client/*` + `src/client/panel.css` and assemble deterministically into `client.js` via `scripts/build-client.mjs`), enforced automatically by `scripts/arch-check.mjs` in `npm test` and CI.

The UI is verified with Playwright + Chromium mounting the real `client.js` against mocked host endpoints: empty roster, empty catalog, auto-save retry and poll isolation, live budget locks and failover, two-step stop confirmation, completed/degraded/failed/interrupted cards, multi-card follow-up focus, disconnect recovery, keyboard navigation, dark/light WCAG AA contrast checks, 390px mobile, reduced motion, and 57-card FPS/CLS stress benchmarks.

## Known limits

- **External models required.** All three stages run on your configured routes; the plugin does not infer locally. A zero-output first step can trigger a chained route failover; “we got a conclusion” does not prove the route you picked is healthy.
- **Every summon costs real money.** One review = N evidence experts + one reviewer (+ one arbiter when enabled), each running its step budget.
- **Cross-model latency is real.** End-to-end is usually tens of seconds to several minutes; budget limits force a staged conclusion.
- **Not a diff-level code review.** It produces a root-cause verdict and a work dispatch, not a line-by-line patch review.
- **The model picker depends on the host model-selection package.** If the host catalog is empty, the UI shows a degraded state and a reload button; it never falls back to hand-typed routes.
- **You must configure the roster.** With no panelists and no final expert, `/expert`, `consult_expert_panel`, and the system prompt all return the same setup hint; no implicit default model is used. A single configured expert doubles as evidence, reviewer, and arbiter.

## License

MIT