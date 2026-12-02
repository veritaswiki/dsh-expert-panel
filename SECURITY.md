# Security

## Safety invariants

These are enforced in code, not by prompt instructions. A report that one of them can be bypassed is a vulnerability.

| # | Invariant | Where |
|---|---|---|
| 1 | **Evidence and cross-review stages deny file-mutation tools.** `write`, `edit`, and `create_worktree` are physically denied on the child agent at both tool-restriction and monotonic guard layers (read-only inspection tools remain available for code verification). | `lib/prompts.js` (`WRITE_DENY_CANDIDATES`) + `lib/expert-engine.js` (`agent.ctx.tools.restrict` + `ctx.tools.guard`) |
| 2 | **No delegation from a read-only stage.** A reviewer cannot spawn further subagents to do writes on its behalf. | `lib/prompts.js` (`DELEGATION_DENY_CANDIDATES`) + `lib/expert-engine.js` |
| 3 | **Budget guards are always on.** Step budget, active-work-time budget, initial-stall watchdog, and the child tool guard cannot be disabled by the expert itself. | `lib/contracts.js` (`BUDGET`) + `lib/expert-engine.js` |
| 4 | **No cross-session writes.** The plugin only ever writes into the session that summoned it. | `index.js` (`deliverToParent`) + `lib/prompts.js` (`createWakingUserMessage`) |
| 5 | **Trust-fenced local HTTP API.** Every `/expert-panel/api/*` request passes DSH's `connection.requestRejection` (401/403) check before URL, method, body, or host state access; request bodies are capped at 64 KB with strict JSON parsing (`400`/`413`), and `childId` lookups are validated against path traversal. | `http-api.js` + `lib/contracts.js` (`isValidChildId`) + `lib/session-analytics.js` |

## Scope

- The plugin does not store credentials. Model routes and keys come from the DSH profile configuration.
- Telemetry recorded in a run (steps, durations, token counts, tool names, touched file paths) is surfaced locally and inlined into the dispatch. It is not transmitted anywhere else.
- State written to disk: `~/.dsh/state/expert-panel-settings.json` (non-secret configuration only).

## Reporting

Open a private security advisory on the repository, or email the maintainer listed in `package.json`. Please do not file a public issue for a bypass of any invariant above.
