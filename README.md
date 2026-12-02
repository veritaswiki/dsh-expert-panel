# DSH Expert Panel

**English** | [简体中文](README.zh-CN.md)

[![CI](https://github.com/veritaswiki/dsh-expert-panel/actions/workflows/ci.yml/badge.svg)](https://github.com/veritaswiki/dsh-expert-panel/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/dsh-expert-panel.svg)](https://www.npmjs.com/package/dsh-expert-panel)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node >= 20](https://img.shields.io/badge/node-%3E%3D20-339933.svg)](https://nodejs.org/en/download)
[![DSH](https://img.shields.io/badge/DeepSeek%20Harness-0.2.2%2B-5b6cff.svg)](https://github.com/deepseek-ai/deepseek-harness)

> **When the main model is stuck, run one adversarial cross-model review under a hard budget-and-wrap-up contract, and turn the blind spots into a work dispatch the main model can execute.**

DSH Expert Panel is a [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (DSH) plugin. It is not "ask a few more models." It is a fixed three-stage pipeline: several experts gather evidence in parallel, a reviewer challenges every claim, and an arbiter closes with a verdict. Step and active-work budgets force a conclusion instead of letting a run exhaust its budget and return nothing.

The current release is **0.3.0**. Install with `dsh plugin --profile web add dsh-expert-panel`.

[Documentation](https://veritaswiki.github.io/dsh-expert-panel/) · [npm](https://www.npmjs.com/package/dsh-expert-panel) · [Releases](https://github.com/veritaswiki/dsh-expert-panel/releases)

![DSH Expert Panel run view](assets/screenshots/overview.png)

## Contents

- [Why this exists](#why-this-exists)
- [The three-stage pipeline](#the-three-stage-pipeline)
- [The wrap-up contract](#the-wrap-up-contract)
- [Model selection](#model-selection)
- [Installation](#installation)
- [Configuration](#configuration)
- [Usage](#usage)
- [HTTP API](#http-api)
- [Architecture](#architecture)
- [Internationalization](#internationalization)
- [Development and testing](#development-and-testing)
- [Troubleshooting](#troubleshooting)
- [Compatibility and limitations](#compatibility-and-limitations)
- [Contributing and security](#contributing-and-security)
- [License](#license)

## Why this exists

When the main model hits a wall, asking another model only changes the viewpoint. It does not add an **adversarial structure**: no one is responsible for overturning a wrong assumption, forcing a conclusion before the budget runs out, or turning the result into an executable task list.

DSH Expert Panel makes that structure repeatable:

- **Independent evidence.** Each evidence expert inspects the code and evidence on its own, without sharing intermediate conclusions.
- **Real cross-review.** The reviewer checks every claim, challenges it, overturns wrong conclusions, and converges on one plan.
- **Hard wrap-up.** Steps, active work, empty prose, and route failures all have explicit fallback paths.
- **Executable output.** The result is a dispatch with priorities, acceptance criteria, and a hand-back to the main model, not generic advice.

## The three-stage pipeline

| Stage | Who runs it | Permission | Output |
|---|---|---|---|
| **① Parallel evidence** | every configured `panelists` entry, in parallel | read-only | independent evidence reports with file and line references |
| **② Cross-review** | `reviewer` | read-only, mandatory | challenges every claim, overturns wrong conclusions, converges a plan |
| **③ Arbiter verdict** | `finalExpert` | may write | the verdict and work dispatch |

```text
① Independent evidence (N experts in parallel, read-only)
        ↓
② Cross-review (1 reviewer, read-only, mandatory)
        ↓
③ Arbiter verdict (1 arbiter, may write, controlled by enableArbiter)
        ↓
Verdict and work dispatch
```

There is no single-expert mode and no in-session takeover mode. When `enableArbiter` is `false`, only the first two stages run and the cross-review result becomes the final dispatch.

Stages ① and ② are read-only at the tool level: `write`, `edit`, and `create_worktree` are denied on the child agent, not merely discouraged by a prompt. Stage ③ may write, and its dispatch is delivered back to the session that summoned the panel.

## The wrap-up contract

The contract is enforced in code, not requested in a prompt. It is the main difference between this plugin and a generic multi-model chat.

| Guard | Trigger | Behavior |
|---|---|---|
| Step nudge | 60% of `maxStepsPerExpert` (at least 3 steps) | injects a "start wrapping up" instruction |
| Step lock | 100% of `maxStepsPerExpert` | the child tool guard blocks evidence-gathering tools |
| Active-work lock | 70% of `expertTimeoutSeconds`, excluding tool wait | sets `timeBudgetLocked` and locks tools |
| Empty-prose recovery | a run stops without formal prose | runs one automatic "wrap up only, no more evidence" round |
| Final fallback | still no prose | returns the last reasoning summary and flags `emptyConclusion`; a blank verdict is never left behind |
| Route failover | an expert fails with zero output within its first two steps | switches to an untried panelist route, preferring the same provider; up to 4 consecutive hops, never repeating a tried route |

Failover is visible in the panel as a `route failover A → B` chain with the original failure reason. The dispatch ledger also lists the complete chain. Only when every fallback route fails does the stage fail.

## Model selection

**The repository presets no `provider` or `model`.** The first step after installation is choosing a roster in Settings.

Every selectable model and reasoning effort comes from DSH's own model selection:

- The Settings dropdown reads the host `modelDirectories` service, provided by `@deepseek-ai/dsh-client-ui-model-selection`. It is the same catalog, provider display names, and reasoning efforts as the new-session model picker.
- On the Host, **every config save** validates each route and reasoning effort against DSH's `llm.listProviders()` / `listModels()` / `resolveModelInfo()`. The `consult_expert_panel` tool validates the saved roster again before it starts a review.
- Unlisted models and unlisted efforts are rejected on save and by the tool's pre-run check; the settings UI cannot persist them.
- `/expert routes` prints only the DSH catalog and states that hand-typed routes are unsupported.
- If the host catalog is unavailable, the plugin **fails closed**. Settings shows a degraded state with **Reload model catalog**; it never falls back to free-text routes. A config save returns `503`; an unlisted route returns `400`.

The settings UI is the only supported writer, so `/expert` and panel summons run a roster that was validated when it was saved. A hand-edited settings file is not a supported path; the next config save or `consult_expert_panel` run re-validates it.

This applies to evidence experts, the reviewer, the arbiter, and the daily main model. The plugin does not maintain a second model list.

## Installation

**Requirements:** DSH `>=0.2.2-rc.1 <0.3.0` and Node.js `>=20`.

### Option A: npm package

```bash
dsh plugin --profile web add dsh-expert-panel
```

The npm package is version `0.3.0`. If a registry mirror has not synced it yet, use the pinned GitHub ref or a local path below.

### Option B: pinned GitHub ref

```bash
dsh plugin --profile web add 'github:veritaswiki/dsh-expert-panel#v0.3.0'
```

The tag pins the exact 0.3.0 source. This is the most reproducible install when npm registry mirrors lag.

### Option C: install with `plugin_manager`

In DSH, ask the agent to install `dsh-expert-panel`. It calls `plugin_manager`:

- `action: "install_bundle"` with `target` set to `github:veritaswiki/dsh-expert-panel#v0.3.0`, or a local `file:/absolute/path/to/dsh-expert-panel`;
- then `action: "set_bundle"` to enable it.

### Option D: mount from source

```bash
git clone https://github.com/veritaswiki/dsh-expert-panel.git
cd dsh-expert-panel
dsh plugin --profile web add .
```

### Manual composition

Insert the plugin in the profile's `cordis.patch.yml`:

```yaml
- insert:
    - id: expert-panel
      name: 'dsh-expert-panel'
```

- `client.js` changes: refresh the page.
- Host-side changes: the loader hot-reloads them; restart the desktop app if needed.

### First step after installation

Open **Settings → DSH Expert Panel → Settings** and select at least one evidence expert from the model dropdown. Do the same for the arbiter, reviewer, and daily main model if needed. Until a roster exists, `/expert` returns a "no roster configured" message and calls no model. To inspect the catalog first, run `/expert routes`.

## Configuration

`index.js` exposes exactly 8 `Config` (Schemastery) keys. All are editable in **Settings → DSH Expert Panel → Settings**.

| Key | Type | Default | Constraints and behavior |
|---|---|---|---|
| `finalExpert` | `{ label?, provider, model, reasoningEffort? }` | unset | Stage ③ arbiter. When unset, the first evidence expert takes the role. |
| `panelists` | array of `{ label?, provider, model, reasoningEffort? }` | `[]` | Stage ① evidence experts. The parallel width equals the array length. At least one configured entry is required to run. |
| `reviewer` | `{ label?, provider, model, reasoningEffort? }` | unset | Stage ② reviewer. When unset, the first evidence expert takes the role. |
| `enableArbiter` | boolean | `true` | Enables stage ③. When `false`, only stages ① and ② run. |
| `workerModel` | `{ label?, provider, model, reasoningEffort? }` | unset | The "hand back to main" target printed in the dispatch. It does not affect pipeline execution. |
| `requireApproval` | boolean | `true` | Whether a model-initiated request shows a confirmation card. A user-issued `/expert` does not. The approval card times out after 240 seconds. |
| `maxStepsPerExpert` | integer | `30` | Range `4–90`, step `1`. Per-expert step budget; the guard forces wrap-up at the limit. |
| `expertTimeoutSeconds` | integer | `1800` | Range `60–3600`, step `1`. Per-expert active-work limit in seconds, excluding tool wait. |

`reasoningEffort` must be one of the efforts that the selected model declares in DSH's catalog. Unsupported efforts are rejected by the Host.

Settings are persisted to `~/.dsh/state/expert-panel-settings.json` (or `$DSH_HOME/state/expert-panel-settings.json` when `DSH_HOME` is set). The file contains non-secret configuration only.

## Usage

### Natural language and @mentions

Say `@Expert take a look at this blocker` in the conversation, or let the main model call the `consult_expert_panel` tool when it is genuinely stuck. The tool has one pipeline; there is no mode or tier parameter.

Required tool arguments:

| Argument | Purpose |
|---|---|
| `category` | One of `stuck_bug`, `architecture`, `multimodal_ui`, `algorithm_security`, `red_team_review` |
| `problem_summary` | Self-contained description of the blocker, including exact errors |
| `attempted_steps` | What has already been tried and why it was inconclusive |

Optional arguments include `relevant_files`, `note`, `expected_deliverable`, and the follow-up pair `followup_target` / `followup_question`.

### Slash commands

| Command | Purpose |
|---|---|
| `/expert <problem>` | Start a three-stage review. The arbiter is on by default. |
| `/expert ask <expert\|last> <question>` | Send a second or later round to an expert already summoned in this session. |
| `/expert routes` | List real routes and reasoning efforts from DSH's model catalog. |
| `/expert status` | Show the roster, session statistics, and resident experts. |
| `/expert <problem> --fork` | Let the experts inherit this session's full history. |

### The panel

- **Cold start with no roster.** The panel hides the unusable composer and shows the three-stage flow, catalog status, and a primary **Choose expert roster** button.
- **Start a review.** Describe the blocker and press **Start review**, or say `@Expert take a look` in the chat. The panel starts the current session's `/expert` through the host `summon` endpoint; it never copies a command to the clipboard and pretends it succeeded.
- **One review, one pipeline card.** Stages ① → ② → ③, expert count, and failover count are visible at a glance.
- **Live budgets.** Each running expert has step and active-work meters. The 60% mark nudges wrap-up; the 70% time lock and 100% step lock appear in amber with a lock icon.
- **Completed state.** The verdict and dispatch summary comes first. Expand to switch between **Verdict**, **Trail**, and **Dispatch**, copy in place, open the arbiter session, or follow up with a specific expert.
- **Follow-up.** The input autofocuses; Enter sends and Esc cancels. Sending locks the input; a failure preserves the text with a retry hint.
- **Wrap-up.** Stop a live review early. The first click becomes a confirmation bar focused on **Cancel**, auto-restores after 4.2 seconds, and Esc cancels and restores focus.

## HTTP API

All routes are served under `/expert-panel/api/`. Every request first passes the host `connection.requestRejection` trust fence; a rejected request returns `401` or `403` before URL, method, body, or host state is read.

| Method | Path | Description |
|---|---|---|
| `GET` | `/expert-panel/api/state` | Run records, `runGroups`, and configuration |
| `POST` / `PUT` | `/expert-panel/api/config` | Save configuration after validating it against DSH's catalog; supports explicit slot clearing |
| `GET` | `/expert-panel/api/detail?childId=` | Child-session tool trail |
| `POST` | `/expert-panel/api/stop` | Interrupt running experts |
| `POST` | `/expert-panel/api/summon` | Start `/expert` or `ask` from the panel against a live session |

Additional behavior:

- Request bodies are capped at 64 KB and must be valid JSON; oversized bodies return `413`, malformed JSON returns `400`.
- `childId` values are validated against path traversal before use.
- An unavailable model catalog returns `503`; an unlisted route or effort returns `400`.
- `summon` returns `409` when the target session is offline; it never reports a fake success. It returns `501` if the host did not register an `/expert` command handler.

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

The browser source is split across `src/client/*` and `src/client/panel.css`, then deterministically assembled into `client.js` by `scripts/build-client.mjs` with no external build tooling:

```text
C1  src/client/i18n.js            DSH locale dictionaries and t()
C2  src/client/host.js            host services, model catalog, polling
    src/client/ui-kit.js          primitives, motion, formatting
C3  src/client/settings-view.js   settings page
    src/client/monitor-view.js    run page
C4  src/client/app.js             panel composition and slot registration
```

`lib/contracts.js` is the single source of truth for stages, statuses, budget thresholds, label prefixes, failover rules, and config normalization. The Host and the browser share it so the two rule sets cannot drift.

## Internationalization

The panel registers an `expert-panel` namespace through DSH's `ctx.locale` and ships complete English and Simplified Chinese dictionaries:

- It follows **Settings → General → Language** live, with no page reload.
- `locale/en.json` and `locale/zh.json` provide the plugin title and description.
- Settings, run cards, follow-ups, the verdict/trail/dispatch tabs, empty states, errors, and ARIA labels all use the same dictionary.

Documentation is English-first:

- `README.md` is the canonical English guide; `README.zh-CN.md` is the Simplified Chinese edition.
- The GitHub Pages site opens in English, with an `EN / 中文` switcher. `?lang=zh` opens Chinese directly; an explicit switcher choice is remembered.

## Development and testing

```bash
npm install
npm run build:client  # regenerate client.js after editing lib/contracts.js or src/client/*
npm test              # syntax + architecture gate (arch-check) + 84 unit tests
npm run check:arch    # architecture and bundle-freshness gate
npm run audit:paths   # local absolute-path gate
npm run check:sanitize
npm pack --dry-run    # inspect the published file set
```

`npm test` covers contracts, configuration persistence, session analytics, prompts, the run store, the three-stage engine, HTTP trust fencing, model-catalog validation, client storage and bundling, i18n dictionaries, and the full pipeline. CI runs the suite on Node 20 and Node 22.

The package has no runtime or development dependencies; `@deepseek-ai/schemastery` is a peer dependency provided by DSH. `client.js` is generated and must not be edited directly.

## Troubleshooting

### `/expert` says no roster is configured

Open **Settings → DSH Expert Panel → Settings** and select at least one evidence expert. The plugin presets no models. Use `/expert routes` to inspect the catalog first.

### The model catalog is unavailable or a saved route is rejected

The Host could not read DSH's model catalog. Check the provider and model credentials in DSH, then choose **Reload model catalog** in the plugin settings. A `503` on config save means the catalog is unavailable; a `400` means the selected model or reasoning effort is not in the catalog. The settings UI has no free-text route input, and a hand-edited settings file is re-validated on the next config save or `consult_expert_panel` run.

### `summon` returns `409`

The target session is offline. Open the session and try again, or type `/expert` directly in the conversation. The panel deliberately does not queue a command for an offline session.

### A run ends with an empty conclusion

The run hit a budget or was interrupted before producing formal prose. The panel returns the last reasoning summary and flags `emptyConclusion`; open the **Trail** tab to inspect the evidence. Narrow the problem, raise `maxStepsPerExpert` or `expertTimeoutSeconds`, or retry with a different roster.

### npm installs an older version

Some registry mirrors lag behind npmjs. Install the pinned GitHub ref instead:

```bash
dsh plugin --profile web add 'github:veritaswiki/dsh-expert-panel#v0.3.0'
```

### DSH rejects the plugin at load time

Check the version contract: DSH `>=0.2.2-rc.1 <0.3.0` and Node.js `>=20`. The settings page depends on the host `@deepseek-ai/dsh-client-ui-model-selection` package.

## Compatibility and limitations

- **Requires DSH `>=0.2.2-rc.1 <0.3.0`.** Settings depends on the host `@deepseek-ai/dsh-client-ui-model-selection`.
- **External models must be available.** All three stages run on routes selected from DSH's catalog; the plugin does not run local inference.
- **Every summon has a real cost.** One review uses N evidence experts, one reviewer, and, when enabled, one arbiter. Each runs to its own step budget and is billed by the selected model.
- **Cross-model latency is noticeable.** The flow is parallel evidence, serial cross-review, then the arbiter. End-to-end usually takes tens of seconds to a few minutes; at a budget limit the run is forced to wrap up with a stage-appropriate conclusion.
- **It does not replace line-by-line diff review.** It produces a root-cause verdict and a work dispatch, not a line-by-line patch review. Landing changes still requires a human or the main model to verify each line.
- **The model catalog fails closed.** Saved routes that are no longer in the catalog are marked invalid and must be reselected before saving or running.
- **You must configure a roster.** With an empty `panelists` array, `/expert` returns a configuration hint, `consult_expert_panel` throws the same hint, and the system prompt carries the same warning. With one evidence expert, that expert also serves as reviewer and arbiter.

## Contributing and security

See [CONTRIBUTING.md](CONTRIBUTING.md) for architecture boundaries and the checks required before a pull request. Report a bypass of a safety invariant through a private security advisory as described in [SECURITY.md](SECURITY.md).

## License

MIT
