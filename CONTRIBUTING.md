# Contributing

Thanks for taking a look at `dsh-expert-panel`.

## Ground rules

This plugin has an explicit **axiom** and a short list of **safety invariants**. Changes that violate them are rejected regardless of how useful they look:

> **Axiom**: when the main model gets stuck, run one adversarial cross-model review under a hard budget-and-wrap-up contract, and compress the blind spots into a dispatch the main model can execute directly.

1. **Never ship a silent empty run.** Every expert run must end with prose or an explicit `emptyConclusion` marker.
2. **Evidence and review stages are hard read-only.** `write` / `edit` are denied at the tool level, not by prompt.
3. **No cross-session writes.** The plugin must not inject instructions into a session other than the one that summoned it.
4. **One gate, not two.** A model-initiated request shows a confirm card; a user's own `/expert` does not. Do not "unify" this.
5. **Keep the three budget guards**: `maxStepsPerExpert`, `expertTimeoutSeconds`, and the child tool guard.

## Before opening a PR

```bash
npm run build:client  # regenerate client.js when editing lib/contracts.js or src/client/*
npm test              # syntax check + architecture gate + all unit tests
npm run audit:paths   # local absolute-path gate
npm run check:sanitize
```

## Architecture boundaries (machine-enforced by `scripts/arch-check.mjs`)

- **Layer 0 (`lib/contracts.js`)**: Pure isomorphic contracts shared by Node and Web — zero Node built-ins, zero DOM globals.
- **Layer 1 (`lib/config-store.js`, `lib/session-analytics.js`)**: Schemastery `Config`, atomic settings persistence, session event analytics & projection cache.
- **Layer 2 (`lib/model-catalog.js`, `lib/prompts.js`, `lib/run-store.js`)**: DSH model-catalog mirror and route validation, prompt/dispatch templates, and the single owner of all mutable runtime state (`RunStore`).
- **Layer 3 (`lib/expert-engine.js`)**: Child guards, active-work watchdog, O3 wrap-up, bounded failover, and 3-stage pipeline engine.
- **Entry Adapters (`http-api.js`, `index.js`)**: Thin HTTP trust-fenced router and Cordis plugin composition root.
- **Client Modules (`src/client/*` + `src/client/panel.css`)**: Modular web UI assembled deterministically into `client.js` with zero third-party build tools (`npm run build:client`).

## What gets rejected

- A new feature that only adds narrative ("looks like collaboration") without changing what the dispatch says.
- Anything that runs a background timer, listens to global session events, or writes state while no one summoned the panel.
- A new HTTP action that starts subagents or mutates session state without going through `consult_expert_panel` or `/expert`.
- Direct edits to generated `client.js`, circular dependencies, or duplicating constants outside `lib/contracts.js`.

## Style

- ESM only (`"type": "module"`), zero runtime and zero dev dependencies.
- Host and client halves stay dependency-free beyond what DSH injects; `client.js` is assembled via the built-in zero-dep `scripts/build-client.mjs`.
- Keep the design tokens in `src/client/panel.css` at 5 font sizes / 8 spacing steps / 3 radii / 4 accents.
