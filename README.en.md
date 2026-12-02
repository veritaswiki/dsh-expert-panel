# DSH Expert Panel · dsh-expert-panel

[中文](README.md) | **English**

[![CI](https://github.com/veritaswiki/dsh-expert-panel/actions/workflows/ci.yml/badge.svg)](https://github.com/veritaswiki/dsh-expert-panel/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/dsh-expert-panel.svg)](https://www.npmjs.com/package/dsh-expert-panel)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node >= 20](https://img.shields.io/badge/node-%3E%3D20-339933.svg)](https://nodejs.org/en/download)
[![DSH](https://img.shields.io/badge/DeepSeek%20Harness-0.2.2%2B-5b6cff.svg)](https://github.com/deepseek-ai/deepseek-harness)

> **When the main model is stuck, run one adversarial cross-model review under a hard budget-and-wrap-up contract, and compress the unknown into a verdict and work dispatch the main model can execute directly.**

DSH Expert Panel is a [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (DSH) plugin. It is not "ask a few more models." It is a fixed three-stage pipeline: several experts gather evidence in parallel, a reviewer challenges every claim, and an arbiter closes with a verdict. Every summon is protected by step and active-work budgets so it reaches a conclusion instead of burning the budget and returning nothing.

The current release is **0.3.0**; install with `dsh plugin --profile web add dsh-expert-panel`.

![DSH Expert Panel run view](assets/screenshots/overview.png)

## Contents

- [Why it exists](#why-it-exists)
- [The three-stage adversarial review](#the-three-stage-adversarial-review)
- [Key features](#key-features)
- [Model selection: only from DSH's model picker](#model-selection-only-from-dshs-model-picker)
- [Installation](#installation)
- [Configuration](#configuration)
- [Usage](#usage)
- [HTTP API](#http-api)
- [Architecture](#architecture)
- [Development and testing](#development-and-testing)
- [Compatibility and limitations](#compatibility-and-limitations)
- [License](#license)

## Why it exists

When the main model hits a wall, the usual move is to ask another model. But another model only changes the viewpoint; it does not change the **adversarial structure**. Nobody is responsible for overturning a wrong assumption, forcing a conclusion before the budget runs out, or turning the result into an executable task list.

DSH Expert Panel makes that a repeatable process:

- **Multiple viewpoints**: evidence experts inspect code and evidence independently, without sharing intermediate conclusions;
- **Real adversarial review**: the reviewer checks every claim, challenges it, overturns wrong conclusions, and converges on one plan;
- **Hard wrap-up**: steps, active work, empty prose, and route failures all have explicit fallback paths;
- **Executable output**: the result is not generic advice but a dispatch with priorities, acceptance criteria, and a hand-back to the main model.

## The three-stage adversarial review

| Stage | Who runs it | Permission | Output |
|---|---|---|---|
| **① Parallel evidence** | all `panelists`, in parallel | read-only | independent evidence reports with file/line references |
| **② Cross-review** | `reviewer` | read-only | challenges every claim, overturns wrong conclusions, converges a plan |
| **③ Arbiter verdict** | `finalExpert` (toggleable) | can write | the verdict and work dispatch |

The pipeline is fixed:

```text
① Independent evidence (N in parallel, read-only)
        ↓
② Cross-review (1 reviewer, read-only, mandatory)
        ↓
③ Arbiter verdict (1 arbiter, can write, controlled by enableArbiter)
        ↓
Verdict and work dispatch
```

There is **no** single-expert or in-session takeover bypass. Turning stage ③ off runs only the first two stages; the cross-review result becomes the final dispatch.

## Key features

### The hard wrap-up contract

This is the real differentiator, not "multi-model" by itself:

- **Step wrap-up**: at 60% of the step budget a "start wrapping up" nudge is injected; at 100% a tool guard locks evidence-gathering tools;
- **Time wrap-up**: when active work time (excluding tool wait) reaches 70%, `timeBudgetLocked` is set and tools lock;
- **No empty verdict**: if interrupted without formal prose, one automatic "wrap up only, no more evidence" round runs;
- **Fallback**: if there is still no prose, the last reasoning summary is returned and flagged `emptyConclusion`; a blank verdict is never left behind;
- **Route failover**: if an expert fails at step 1 with zero output (auth, upstream 403, stream timeout), the panel switches to another evidence expert's route and keeps the full failover chain visible as "route failover A → B" with the original failure reason.

### Model selection: only from DSH's model picker

**The repository presets no `provider` / `model`.** The first step after installation is choosing a roster in Settings.

- The settings dropdown reads the host `modelDirectories` service (provided by `@deepseek-ai/dsh-client-ui-model-selection`) — the same catalog, provider display names, and reasoning efforts as the new-session model picker;
- On the Host, **every config save** and **every review start** validates each route and reasoning effort against DSH's `llm.listProviders()` / `listModels()` / `resolveModelInfo()`;
- Unlisted models and unlisted reasoning efforts are rejected: they are neither persisted nor used to start an expert;
- `/expert routes` prints only the DSH model catalog and explicitly says hand-typed routes are unsupported;
- If the host catalog is unavailable, the plugin **fails closed**: Settings shows a degraded state with "Reload model catalog" and never falls back to hand-typed routes.

Every selectable model — evidence, reviewer, arbiter, and daily main — therefore comes strictly from DeepSeek Harness's model selection, not from a list maintained by this plugin.

### Bilingual UI

The panel registers an `expert-panel` namespace through DSH's `ctx.locale` and ships complete Chinese and English dictionaries:

- follows DSH's **Settings → General → Language** switch live, with no reload;
- `locale/zh.json` and `locale/en.json` provide the plugin title and description;
- settings, run cards, follow-ups, verdict/trail/dispatch tabs, empty states, errors, and ARIA labels all use the same dictionary.

### Motion and accessibility

One motion language, designed around state changes:

- 4 durations (90 / 160 / 240 / 360ms) + 4 curves (`ease-out` / `ease-spring` / `ease-io` / `ease-exit`) + 3 travel distances (4 / 8 / 12px);
- only compositor-friendly properties (`transform` / `opacity` / `clip-path`): segmented indicators and filter underlines slide with `clip-path`, skeletons sweep with `translateX`, anchor jumps use a `::after` compositing ring, height transitions use `grid-template-rows: 0fr ↔ 1fr`, progress bars use `scaleX`;
- numeric values are tweened by direct DOM writes via `requestAnimationFrame` + `tabular-nums`, with zero React frame re-renders and seamless mid-flight changes;
- long lists use lazy-mounted collapse layers, memoized cards/Markdown, and 20-item progressive disclosure;
- respects `prefers-reduced-motion`: no travel, breathing, sweep, shake, or interpolation, only clear state colors and copy changes;
- light and dark themes (semantic colors, primary buttons, and completed nodes meet WCAG AA), 390px phones, narrow windows, and wide screens were all tested without horizontal overflow.

## Installation

### Option A: install with `plugin_manager` (recommended)

In DSH, tell the agent "install `dsh-expert-panel`". It will call `plugin_manager`:

- `action: "install_bundle"` with `target` set to `github:veritaswiki/dsh-expert-panel`, or a local `file:/abs/path/to/dsh-expert-panel`;
- then `action: "set_bundle"` to enable it.

### Option B: mount from source into a profile

```bash
git clone https://github.com/veritaswiki/dsh-expert-panel.git
cd dsh-expert-panel
dsh plugin --profile web add .
```

### Option C: npm package

```bash
dsh plugin --profile web add dsh-expert-panel
```

> The npm package is `dsh-expert-panel@0.3.0`; if the registry has not synced yet, use the GitHub spec or a local path above.

### Manual composition

Insert it in the profile's `cordis.patch.yml`:

```yaml
- insert:
    - id: expert-panel
      name: 'dsh-expert-panel'
```

- `client.js` changes: refresh the page;
- Host-side changes: the loader hot-reloads them; restart the desktop app if needed.

### First step after installation

Open **Settings → DSH Expert Panel → Settings** and select at least one evidence expert from the model dropdown (the host model catalog). Do the same for the arbiter, reviewer, and daily main model if needed. Until a roster exists, `/expert` only returns "no roster configured" and calls no model. To inspect the catalog first, run `/expert routes`.

> The npm package is `dsh-expert-panel@0.3.0`; if the registry has not synced yet, use the GitHub spec or a local path above.

## Configuration

`index.js` exposes exactly 8 `Config` (Schemastery) keys, all editable in **Settings → DSH Expert Panel → Settings**.

| Field | Type | Default | Description |
|---|---|---|---|
| `finalExpert` | `{ label, provider, model, reasoningEffort? }` | empty (unconfigured) | ③ arbiter; when empty, the first evidence expert takes the role |
| `panelists` | array of the same object | `[]` | ① evidence experts; the parallel width equals this array's length (single source of truth) |
| `reviewer` | optional object of the same shape | empty | ② reviewer; when empty, the first evidence expert takes the role |
| `enableArbiter` | boolean | `true` | enables ③; when off, only the first two stages run |
| `workerModel` | optional object of the same shape | empty (unconfigured) | the "hand back to main" target in the dispatch; does not affect execution |
| `requireApproval` | boolean | `true` | whether a model-initiated request shows a confirmation card; a manual `/expert` does not |
| `maxStepsPerExpert` | number (4–90, step 1) | `30` | per-expert step budget; forces wrap-up at the limit |
| `expertTimeoutSeconds` | number (60–3600, step 1) | `1800` | per-expert active-work limit in seconds, excluding tool wait |

`reasoningEffort` must also come from the efforts that model declares in DSH's catalog; unsupported efforts are rejected by the Host.

## Usage

### Natural language / @mention

Say "@Expert take a look at this blocker" in the conversation, or let the main model call the `consult_expert_panel` tool when it is genuinely stuck.

### Slash commands

| Command | Purpose |
|---|---|
| `/expert <problem>` | start a three-stage review (arbiter on by default) |
| `/expert ask <expert\|last> <question>` | send a 2nd+ round follow-up to an expert already summoned in this session |
| `/expert routes` | list real routes and reasoning efforts from DSH's model catalog |
| `/expert status` | show the roster, session stats, and resident experts |
| `/expert <problem> --fork` | let the experts inherit this session's full history |

### The panel

- **Cold start with no roster**: no unusable composer; the panel shows the three-stage flow, catalog status, and a primary "Choose expert roster" button.
- **Start a review**: describe the blocker and press "Start review", or say "@Expert take a look" in the chat. The panel starts the current session's `/expert` through the host `summon` endpoint; it never copies a command to the clipboard and pretends it succeeded.
- **One review = one pipeline card**: ① parallel evidence → ② cross-review → ③ arbiter verdict, with stage state, expert count, and failover count visible at a glance.
- **Live budgets**: each running expert has step and active-work meters; the 60% mark nudges wrap-up, the 70% time lock and 100% step lock appear in amber with a lock icon.
- **Completed state**: the verdict and dispatch summary comes first; expand to switch between Verdict / Trail / Dispatch, copy in place, open the arbiter session, or follow up with a specific expert.
- **Follow-up**: the input autofocuses, Enter sends, Esc cancels; sending locks the input, and a failure preserves the text with a retry hint.
- **Wrap-up**: stop a live review early; the first click becomes a confirmation bar focused on Cancel, auto-restores after 4.2s, and Esc cancels and restores focus.

## HTTP API

| Method | Path | Description |
|---|---|---|
| GET | `/expert-panel/api/state` | run records + `runGroups` + config |
| POST/PUT | `/expert-panel/api/config` | save config (validated against DSH's catalog first; supports explicit slot clearing) |
| GET | `/expert-panel/api/detail?childId=` | child-session tool trail |
| POST | `/expert-panel/api/stop` | interrupt experts |
| POST | `/expert-panel/api/summon` | start `/expert` or `ask` from the panel against a live session (409 when offline, never a fake success) |

Every route first passes the host `connection.requestRejection` 401/403 trust fence. Config writes validate the model catalog before touching disk; an unavailable catalog returns 503 and an unlisted route returns 400.

## Architecture

The codebase uses an acyclic layered architecture, enforced by `scripts/arch-check.mjs` in `npm test` and CI:

```text
L0  lib/contracts.js              pure isomorphic domain contracts (zero Node / DOM dependencies)
L1  lib/config-store.js           persisted configuration
    lib/session-analytics.js      session evidence digest
L2  lib/model-catalog.js          DSH model-catalog mirror and route validation
    lib/prompts.js                prompts and dispatch formatting
    lib/run-store.js              run records and snapshots
L3  lib/expert-engine.js          three-stage engine, budgets, failover
L4  http-api.js                   HTTP surface (trust fence + catalog validation)
L5  index.js                      plugin wiring, tool, command, system prompt
```

The browser source is split across `src/client/*` + `src/client/panel.css` and deterministically assembled into `client.js` by `scripts/build-client.mjs` (zero external dependencies):

```text
C1  src/client/i18n.js            DSH locale dictionaries and t()
C2  src/client/host.js            host services, model catalog, polling
    src/client/ui-kit.js          primitives, motion, formatting
C3  src/client/settings-view.js   settings page
    src/client/monitor-view.js    run page
C4  src/client/app.js             panel composition and slot registration
```

`lib/contracts.js` is the single source of truth: stages, statuses, budget thresholds, label prefixes, and config normalization live there, shared by the Host and the browser so the two rule sets cannot drift.

## Development and testing

```bash
npm install
npm run build:client  # regenerate client.js after editing lib/contracts.js or src/client/*
npm test              # syntax + architecture gate (arch-check) + 84 contract/engine/store/HTTP/client/i18n tests
npm run audit:paths   # local absolute-path gate
npm run check:sanitize
```

UI verification uses a local browser harness (real `client.js` + simulated host API) and Chromium, covering empty roster, empty catalog, settings sync and retry, live dual locks and failover, wrap-up confirmation, completed/degraded/failed/wrapped cards, multi-card follow-ups, disconnect recovery, keyboard navigation, light/dark WCAG AA contrast calculations, 390px phones, reduced motion, and a 57-card scroll/switch stress pass (local scratch harness, not shipped).

## Compatibility and limitations

- **Requires DSH >= 0.2.2-rc.1**: Settings depends on the host `@deepseek-ai/dsh-client-ui-model-selection`; `engines.dsh` declares `<0.3.0`.
- **External models must be available.** All three stages run on the routes you select from DSH's model catalog; the plugin does not run local inference. If an expert fails at step 1 with zero output, it switches to another route (up to 4 consecutive hops, never repeating a tried route); only when every fallback fails does the stage fail.
- **Every summon has a real cost.** One review = N evidence experts + 1 reviewer (+ 1 arbiter when `enableArbiter` is on), each running to `maxStepsPerExpert`, billed by the selected model.
- **Cross-model latency is noticeable.** The flow is parallel evidence → serial cross-review → arbiter; end-to-end usually takes tens of seconds to a few minutes. At the step/time budget limit it is forced to wrap up with a stage-appropriate conclusion.
- **It does not replace line-by-line diff review.** It produces a root-cause verdict and a work dispatch, not a line-by-line patch review; landing changes still needs a human or the main model to verify each line.
- **The model catalog fails closed.** Settings shows a degraded state with "Reload model catalog" and never falls back to hand-typed routes; saved routes that are no longer in the catalog are marked invalid and must be reselected before saving or running.
- **You must configure a roster; the plugin presets no models.** With empty `panelists`, `/expert` returns a "configure a roster" hint, `consult_expert_panel` throws the same hint, and the system prompt carries the same warning. With one evidence expert, that expert also serves as reviewer and arbiter.

## License

MIT
