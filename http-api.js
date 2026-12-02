import { isValidChildId } from "./lib/contracts.js";
import {
  loadPersistedSettings,
  previewPersistedSettings,
  savePersistedSettings,
} from "./lib/config-store.js";
import { readHostModelCatalog, validateConfigAgainstCatalog } from "./lib/model-catalog.js";
import { createRunStore } from "./lib/run-store.js";

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function readJsonBody(req, maxBytes = 64 * 1024) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    const buf = Buffer.from(chunk);
    size += buf.length;
    if (size > maxBytes) throw new HttpError(413, "Request body too large");
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString("utf8");
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    throw new HttpError(400, "Invalid JSON request body");
  }
}

function sendJson(res, status, payload) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
  res.end(JSON.stringify(payload));
}

function resolveOnlineAgent(ctx, sessionId) {
  try {
    const agents = ctx.get("agents");
    let agent = agents?.get?.(sessionId);
    if (!agent && typeof agents?.roots === "function") {
      agent = [...agents.roots()].find((root) => root?.id === sessionId);
    }
    return agent;
  } catch {
    return undefined;
  }
}

export function registerExpertPanelHttp(ctx, { config = {}, store = createRunStore(config), handleCommand } = {}) {
  // Load persisted UI settings immediately on plugin activation
  loadPersistedSettings(config);

  ctx.inject(["webServer", "connection"], (webCtx) => {
    webCtx.effect(() =>
      webCtx.webServer.register({
        kind: "prefix",
        path: "/expert-panel",
        handler: async (req, res) => {
          // Trust fence MUST run before any URL, method, body, or host data access.
          const rejection = webCtx.connection.requestRejection(req);
          if (rejection !== undefined) {
            sendJson(res, rejection, { error: rejection === 401 ? "Unauthorized" : "Forbidden" });
            return;
          }

          try {
            let url;
            try {
              url = new URL(req.url ?? "/", "http://placeholder.invalid");
            } catch {
              throw new HttpError(400, "Invalid request URL");
            }
            if (!url.pathname.startsWith("/expert-panel/api/")) {
              res.writeHead(404);
              res.end();
              return;
            }
            const action = url.pathname.slice("/expert-panel/api/".length);

            if (req.method === "GET" && action === "state") {
              sendJson(res, 200, store.buildStateSnapshot(ctx));
              return;
            }
            if ((req.method === "POST" || req.method === "PUT") && action === "config") {
              const body = await readJsonBody(req);
              // Every selectable model must come from DSH's own model catalog.
              // Validate the effective post-patch config before touching disk so
              // a hand-written provider/model can never enter persisted settings.
              const next = previewPersistedSettings(config, body);
              const catalog = await readHostModelCatalog(ctx);
              if (!catalog.ok) {
                throw new HttpError(
                  503,
                  `${catalog.reason}。请先在 DSH 中配置 provider 与模型凭据，再保存专家阵容。`,
                );
              }
              const verdict = validateConfigAgainstCatalog(next, catalog.groups);
              if (!verdict.ok) throw new HttpError(400, verdict.errors.join("；"));
              savePersistedSettings(config, body);
              sendJson(res, 200, { ok: true, state: store.buildStateSnapshot(ctx) });
              return;
            }
            if (req.method === "GET" && action === "detail") {
              const childId = url.searchParams.get("childId") ?? "";
              if (!childId) {
                sendJson(res, 400, { error: "Missing childId" });
                return;
              }
              if (!isValidChildId(childId)) {
                sendJson(res, 400, { error: "Invalid childId" });
                return;
              }
              sendJson(res, 200, store.loadDetail(childId));
              return;
            }
            if (req.method === "POST" && action === "summon") {
              const body = await readJsonBody(req);
              const sessionId = typeof body?.sessionId === "string" ? body.sessionId.trim() : "";
              const command = typeof body?.command === "string" ? body.command.trim() : "";
              if (!sessionId || !command) {
                sendJson(res, 400, { error: "Missing sessionId or command" });
                return;
              }
              if (typeof handleCommand !== "function") {
                sendJson(res, 501, { error: "当前宿主没有注册 /expert 命令处理器" });
                return;
              }
              const agent = resolveOnlineAgent(ctx, sessionId);
              if (!agent) {
                sendJson(res, 409, {
                  error: "当前会话不在线，无法从面板发起；请在对话中直接输入 @专家 或 /expert。",
                });
                return;
              }
              const result = await handleCommand({ agent, rawInput: command, attachments: [] });
              sendJson(res, 200, {
                ok: result?.kind !== "error",
                kind: result?.kind ?? "success",
                text: result?.text ?? "",
              });
              return;
            }
            if (req.method === "POST" && action === "stop") {
              const body = await readJsonBody(req);
              const stoppedCount = store.stop({
                ctx,
                childId: body?.childId,
                sessionId: body?.sessionId,
              });
              sendJson(res, 200, { ok: true, stoppedCount });
              return;
            }
            sendJson(res, 404, { error: `Unknown endpoint: ${action}` });
          } catch (error) {
            const status = error instanceof HttpError ? error.status : 500;
            sendJson(res, status, { error: error instanceof Error ? error.message : String(error) });
          }
        },
      }),
    );
  });
}
