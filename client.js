// AUTO-GENERATED from lib/contracts.js + src/client/* — DO NOT EDIT DIRECTLY.
// Run `node scripts/build-client.mjs` (or `npm run build:client`) to regenerate.
window.__ModuleLoader__.load({
  id: 'dsh-expert-panel',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

/* ═══ src/client/panel.css ═══ */
const EP_CSS = `
/* ──────────────────────────────────────────────────────────────
   DSH 专家团 · 一套语言
   间距 4/8/12/16/24/32 · 字号 10.5/11.5/12.5/14.5/20
   圆角 8/10/14/999 · 统一语义色（Indigo 进行中 / Emerald 完成 / Amber 警告 / Red 异常）
   动效 token：4 档时长（90/160/240/360ms）· 4 条曲线 · 3 档位移（4/8/12px）
   ────────────────────────────────────────────────────────────── */

.ep-scroll-shell{
  height:100%;width:100%;box-sizing:border-box;
  overflow-y:auto;overflow-x:clip;
  overscroll-behavior:contain;
  -webkit-overflow-scrolling:touch;
  scrollbar-gutter:stable;
  --ep-accent:#5b6cff;
  --ep-accent-ink:#8593ff;
  --ep-accent-strong:#4f5ff0;
  --ep-accent-hover:#4353e3;
  --ep-accent-soft:color-mix(in srgb,#5b6cff 15%,transparent);
  --ep-link:#93a0ff;
  --ep-ok:#34d399;
  --ep-ok-fill:#059669;
  --ep-warn:#fbbf24;
  --ep-warn-fill:#d97706;
  --ep-err:#f87171;
  --ep-err-fill:#dc2626;
  --ep-base:var(--dsw-alias-bg-base,#09090b);
  --ep-surface:var(--dsw-alias-bg-layer-1,#18181b);
  --ep-surface-2:var(--dsw-alias-bg-layer-2,#27272a);
  --ep-fg:var(--dsw-alias-label-primary,#ececef);
  --ep-fg-2:var(--dsw-alias-label-secondary,#b4b4bd);
  --ep-fg-3:color-mix(in srgb,var(--dsw-alias-label-tertiary,#71717a) 40%,var(--dsw-alias-label-secondary,#a1a1aa));
  --ep-line:color-mix(in srgb,var(--dsw-alias-border-l1,#3f3f46) 58%,transparent);
  --ep-line-strong:color-mix(in srgb,var(--dsw-alias-border-l1,#3f3f46) 90%,transparent);
  --ep-mono:'SF Mono',ui-monospace,SFMono-Regular,Menlo,monospace;
  --ep-dur-xs:90ms;
  --ep-dur-sm:160ms;
  --ep-dur-md:240ms;
  --ep-dur-lg:360ms;
  --ep-ease-out:cubic-bezier(.22,1,.36,1);
  --ep-ease-spring:cubic-bezier(.32,1.28,.56,1);
  --ep-ease-io:cubic-bezier(.4,0,.2,1);
  --ep-ease-exit:cubic-bezier(.4,0,1,1);
  --ep-dist-xs:4px;
  --ep-dist-sm:8px;
  --ep-dist-md:12px;
  background:var(--ep-base);
  color:var(--ep-fg);
}

.ep-panel{
  min-height:100%;
  color:var(--ep-fg);
  font-family:-apple-system,BlinkMacSystemFont,'SF Pro Text','PingFang SC','Segoe UI',sans-serif;
  font-size:12.5px;line-height:1.6;
  padding:26px 24px 48px;
  display:flex;flex-direction:column;gap:18px;
  max-width:980px;margin:0 auto;min-width:0;
  font-feature-settings:'tnum' 1;
  -webkit-font-smoothing:antialiased;
  text-rendering:optimizeLegibility;
}

.ep-panel *{box-sizing:border-box}
.ep-panel button,.ep-panel input,.ep-panel textarea,.ep-panel select{font-family:inherit}
.ep-panel :focus-visible{outline:2px solid color-mix(in srgb,var(--ep-accent) 78%,transparent);outline-offset:2px}

.ep-monitor{display:flex;flex-direction:column;gap:16px;min-width:0}

/* ── 页头 ────────────────────────────────────────────── */
.ep-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;flex-wrap:wrap;min-width:0}
.ep-brand{display:flex;align-items:flex-start;gap:11px;min-width:0;flex:1}
.ep-mark{
  width:34px;height:34px;border-radius:11px;flex:none;display:grid;place-items:center;
  color:#fff;background:linear-gradient(145deg,#6d7cff,#4f5ff0 55%,#3d4bd6);
  box-shadow:0 6px 18px color-mix(in srgb,#5b6cff 24%,transparent),inset 0 1px 0 rgba(255,255,255,.24);
}
.ep-brand-copy{min-width:0}
.ep-brand-copy h1{margin:0;font-size:20px;font-weight:650;letter-spacing:-.02em;line-height:1.3}
.ep-brand-copy p{margin:3px 0 0;color:var(--ep-fg-2);opacity:.88;text-wrap:balance;font-size:12.5px;line-height:1.55;max-width:62ch}
.ep-head-right{display:flex;align-items:center;gap:10px;flex-wrap:wrap;justify-content:flex-end}

/* ── 分段控件（GPU clip-path 滑块，内凹槽 + 实色浮片无截断描边） */
.ep-seg{
  position:relative;display:inline-flex;align-items:center;gap:2px;
  padding:2px;border-radius:9px;
  background:color-mix(in srgb,var(--ep-base) 72%,var(--ep-surface));
  border:1px solid var(--ep-line);
  flex:none;isolation:isolate;contain:layout style;
}
.ep-seg-indicator{
  position:absolute;inset:2px;border-radius:7px;
  background:var(--ep-surface-2);
  z-index:0;pointer-events:none;
}
.ep-seg-indicator-anim{
  transition:clip-path var(--ep-dur-md) var(--ep-ease-out),opacity var(--ep-dur-xs) var(--ep-ease-io);
}
.ep-seg-btn{
  position:relative;z-index:1;border:none;background:transparent;color:var(--ep-fg-2);
  height:26px;padding:0 11px;border-radius:7px;font-size:12px;font-weight:500;cursor:pointer;
  display:inline-flex;align-items:center;gap:5px;white-space:nowrap;user-select:none;
  transition:color var(--ep-dur-sm) var(--ep-ease-io),transform var(--ep-dur-xs) var(--ep-ease-out);
}
.ep-seg-btn:active{transform:scale(.97)}
.ep-seg-btn-active{color:var(--ep-fg);font-weight:600}
.ep-seg-badge{
  min-width:16px;height:16px;padding:0 5px;border-radius:999px;display:inline-grid;place-items:center;
  background:var(--ep-accent-soft);color:var(--ep-accent-ink);
  font-size:10px;font-weight:650;font-variant-numeric:tabular-nums;
}
.ep-seg-dot{width:5px;height:5px;border-radius:999px;background:var(--ep-warn);box-shadow:0 0 0 3px color-mix(in srgb,var(--ep-warn) 16%,transparent)}
.ep-seg-small .ep-seg-btn{height:24px;padding:0 9px;font-size:11.5px}

/* ── 连接横幅 ────────────────────────────────────────── */
.ep-connection{
  display:flex;align-items:flex-start;gap:9px;padding:9px 12px;border-radius:10px;
  background:color-mix(in srgb,var(--ep-err) 9%,transparent);
  border:1px solid color-mix(in srgb,var(--ep-err) 26%,transparent);color:var(--ep-err);
}
.ep-connection-copy{display:flex;flex-direction:column;gap:1px;min-width:0;flex:1;color:var(--ep-fg-2)}
.ep-connection-copy strong{color:var(--ep-err);font-size:12px;font-weight:600}
.ep-connection-copy span{font-size:11.5px;line-height:1.5}

/* ── 发起区 ──────────────────────────────────────────── */
.ep-composer{
  display:flex;flex-direction:column;gap:10px;padding:16px;border-radius:14px;
  background:linear-gradient(180deg,color-mix(in srgb,var(--ep-accent) 5%,var(--ep-surface)),var(--ep-surface));
  border:1px solid color-mix(in srgb,var(--ep-accent) 18%,var(--ep-line));
  box-shadow:0 1px 2px rgba(0,0,0,.04);
  transition:border-color var(--ep-dur-sm) var(--ep-ease-io);
}
.ep-composer:focus-within{border-color:color-mix(in srgb,var(--ep-accent) 42%,var(--ep-line))}
.ep-composer-head{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.ep-composer-title{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:620;color:var(--ep-fg)}
.ep-composer-title svg{color:var(--ep-accent-ink)}
.ep-composer-preset{
  display:inline-flex;align-items:center;gap:4px;border:none;background:transparent;color:var(--ep-fg-3);
  font-size:11px;cursor:pointer;padding:3px 6px;border-radius:6px;max-width:100%;overflow:hidden;
  transition:background var(--ep-dur-xs) var(--ep-ease-io),color var(--ep-dur-xs) var(--ep-ease-io),transform var(--ep-dur-xs) var(--ep-ease-out);
}
.ep-composer-preset:active{transform:scale(.98)}
.ep-composer-preset span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:22ch}
.ep-composer-arrow{opacity:.55;flex:none}
.ep-composer-preset-chevron{opacity:.6;flex:none;transition:transform var(--ep-dur-sm) var(--ep-ease-out)}
.ep-composer-off{color:var(--ep-warn)!important}
.ep-composer-body{display:flex;align-items:flex-end;gap:10px;min-width:0}
.ep-textarea{
  flex:1;min-width:0;min-height:48px;max-height:160px;resize:none;overflow-y:auto;
  background:var(--ep-base);border:1px solid var(--ep-line);border-radius:10px;
  color:var(--ep-fg);padding:9px 11px;font-size:12.5px;line-height:1.55;
  transition:border-color var(--ep-dur-sm) var(--ep-ease-io),box-shadow var(--ep-dur-sm) var(--ep-ease-io);
}
.ep-textarea::placeholder{color:var(--ep-fg-3)}
.ep-textarea:focus{outline:none;border-color:color-mix(in srgb,var(--ep-accent) 62%,var(--ep-line));box-shadow:0 0 0 3px color-mix(in srgb,var(--ep-accent) 14%,transparent)}
.ep-composer-actions{display:flex;align-items:center;gap:6px;flex:none;padding-bottom:1px}
.ep-composer-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.ep-composer-hint{margin:0;color:var(--ep-fg-3);font-size:10.5px;display:flex;align-items:center;gap:4px;min-height:14px}
.ep-composer-hint-warn{color:var(--ep-warn)}
.ep-session-picker{display:inline-flex;align-items:center;gap:6px;font-size:10.5px;color:var(--ep-fg-3)}
.ep-session-select{
  height:24px;padding:0 8px;border:1px solid var(--ep-line);border-radius:6px;
  background:var(--ep-base);color:var(--ep-fg-2);font-size:10.5px;max-width:200px;cursor:pointer;
}

/* ── 多批次运行横幅（与进行中品牌色 Indigo 一致）──────── */
.ep-live-strip{
  display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:12px;
  background:color-mix(in srgb,var(--ep-accent) 8%,var(--ep-surface));
  border:1px solid color-mix(in srgb,var(--ep-accent) 26%,var(--ep-line));
}
.ep-live-dot{width:7px;height:7px;border-radius:999px;background:var(--ep-accent);flex:none;position:relative}
.ep-live-dot::after{content:'';position:absolute;inset:-4px;border-radius:999px;border:1.5px solid var(--ep-accent);opacity:.4;animation:ep-halo 2.2s var(--ep-ease-io) infinite;pointer-events:none}
.ep-live-copy{display:flex;flex-direction:column;gap:1px;min-width:0;flex:1}
.ep-live-copy strong{font-size:12px;font-weight:600;color:var(--ep-accent-ink)}
.ep-live-copy span{font-size:11px;color:var(--ep-fg-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ep-live-actions{display:flex;align-items:center;gap:6px;flex:none;flex-wrap:wrap}

/* ── 运行卡 ──────────────────────────────────────────── */
.ep-live-runs,.ep-history{display:flex;flex-direction:column;gap:12px;min-width:0}
.ep-history-more{display:flex;justify-content:center;padding:4px 0 8px}
.ep-run{
  display:flex;flex-direction:column;gap:12px;padding:16px;border-radius:14px;
  background:var(--ep-surface);border:1px solid var(--ep-line);
  contain:layout style;min-width:0;
  transition:border-color var(--ep-dur-sm) var(--ep-ease-io),background var(--ep-dur-sm) var(--ep-ease-io);
}
.ep-run-live{border-color:color-mix(in srgb,var(--ep-accent) 32%,var(--ep-line));background:linear-gradient(180deg,color-mix(in srgb,var(--ep-accent) 4.5%,var(--ep-surface)),var(--ep-surface))}
.ep-run-error{border-color:color-mix(in srgb,var(--ep-err) 30%,var(--ep-line))}
.ep-run-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;min-width:0}
.ep-run-head-main{min-width:0;flex:1}
.ep-run-title-row{display:flex;align-items:center;gap:8px;min-width:0}
.ep-run-title-row .ep-status-dot{transform:translateY(.5px)}
.ep-run-degraded-note{display:flex;align-items:center;gap:5px;margin:0;padding-left:2px;color:var(--ep-warn);font-size:10.5px;line-height:1.5}
.ep-run-title{margin:0;font-size:14.5px;font-weight:620;letter-spacing:-.01em;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ep-run-elapsed{font-size:11px;color:var(--ep-fg-3);font-family:var(--ep-mono);font-variant-numeric:tabular-nums;flex:none}
.ep-run-subtitle{margin:3px 0 0;color:var(--ep-fg-2);opacity:.86;font-size:11.5px;line-height:1.5;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:72ch}
.ep-run-head-meta{display:flex;flex-direction:column;align-items:flex-end;gap:4px;flex:none;max-width:42%}
.ep-run-meta{font-size:10.5px;color:var(--ep-fg-3);font-family:var(--ep-mono);font-variant-numeric:tabular-nums;text-align:right;line-height:1.5}

/* ── 三阶段（带平滑进度连接线）───────────────────────── */
.ep-stages{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;min-width:0}
.ep-stage{position:relative;padding-top:24px;min-width:0}
.ep-stage::before,.ep-stage::after{content:'';position:absolute;top:9.5px;left:22px;right:-8px;height:1.5px;border-radius:999px}
.ep-stage::before{background:var(--ep-line)}
.ep-stage::after{background:var(--ep-ok-fill);transform:scaleX(0);transform-origin:left center;transition:transform var(--ep-dur-lg) var(--ep-ease-out),background var(--ep-dur-sm) var(--ep-ease-io)}
.ep-stage:last-child::before,.ep-stage:last-child::after{display:none}
.ep-stage-done::after{transform:scaleX(1);background:color-mix(in srgb,var(--ep-ok-fill) 62%,var(--ep-line))}
.ep-stage-running::after{transform:scaleX(.52);background:var(--ep-accent)}
.ep-stage-degraded::after{transform:scaleX(1);background:color-mix(in srgb,var(--ep-warn-fill) 65%,var(--ep-line))}
.ep-stage-node{
  position:absolute;top:0;left:0;width:20px;height:20px;border-radius:999px;
  display:grid;place-items:center;font-size:10px;font-weight:650;line-height:1;
  background:var(--ep-surface);border:1px solid var(--ep-line);color:var(--ep-fg-3);
  transition:background var(--ep-dur-sm) var(--ep-ease-io),border-color var(--ep-dur-sm) var(--ep-ease-io),color var(--ep-dur-sm) var(--ep-ease-io),transform var(--ep-dur-sm) var(--ep-ease-out);
}
.ep-stage-done .ep-stage-node{background:var(--ep-ok-fill);border-color:var(--ep-ok-fill);color:#fff}
.ep-stage-running .ep-stage-node{background:var(--ep-accent);border-color:var(--ep-accent);color:#fff}
.ep-stage-running .ep-stage-node::after{
  content:'';position:absolute;inset:-4px;border-radius:999px;
  border:1.5px solid var(--ep-accent);opacity:.4;
  animation:ep-halo 2.2s var(--ep-ease-io) infinite;pointer-events:none;
}
.ep-stage-failed .ep-stage-node,.ep-stage-error .ep-stage-node{background:var(--ep-err-fill);border-color:var(--ep-err-fill);color:#fff}
.ep-stage-interrupted .ep-stage-node,.ep-stage-degraded .ep-stage-node{background:var(--ep-warn-fill);border-color:var(--ep-warn-fill);color:#fff}
.ep-stage-skipped .ep-stage-node{border-style:dashed;color:var(--ep-fg-3);background:transparent}
.ep-stage-off{opacity:.58}
.ep-stage-pulse{width:6px;height:6px;border-radius:999px;background:#fff;animation:ep-breathe 1.8s var(--ep-ease-io) infinite}
.ep-stage-dash{font-size:11px;line-height:1}
.ep-stage-copy{display:flex;flex-direction:column;gap:1px;min-width:0}
.ep-stage-title{font-size:12px;font-weight:620;color:var(--ep-fg);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ep-stage-meta{font-size:10.5px;color:var(--ep-fg-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:flex;gap:2px;min-width:0}
.ep-stage-meta span{overflow:hidden;text-overflow:ellipsis}
.ep-stage-state{font-weight:600}
.ep-stage-failover{color:var(--ep-warn)}
.ep-stages-compact .ep-stage{padding-top:22px}
.ep-stages-compact .ep-stage-title{font-size:11.5px}
.ep-stages-compact .ep-stage-meta{font-size:10px}
.ep-single-stage{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:11.5px;color:var(--ep-fg-3);min-width:0}
.ep-single-stage code{font-family:var(--ep-mono);font-size:10.5px;color:var(--ep-fg-3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}

/* ── 专家行与预算 ────────────────────────────────────── */
.ep-expert-list{display:flex;flex-direction:column;border-top:1px solid var(--ep-line)}
.ep-expert-row{display:flex;align-items:flex-start;gap:8px;padding:10px 0;border-bottom:1px solid var(--ep-line);min-width:0;flex-wrap:wrap}
.ep-expert-row:last-child{border-bottom:none;padding-bottom:0}
.ep-expert-row-source{opacity:.88}
.ep-expert-row-source .ep-expert-route{color:var(--ep-fg-2)}
.ep-expert-source{display:flex;align-items:center;gap:5px;flex:1 0 100%;padding:1px 0 0 15px;color:var(--ep-fg-3);font-size:10.5px;line-height:1.5;min-width:0}
.ep-expert-source span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ep-expert-source-link{border:none;background:none;padding:0;color:var(--ep-link);font:inherit;font-weight:550;cursor:pointer;white-space:nowrap}
.ep-expert-source-link:hover{text-decoration:underline}
.ep-expert-main{min-width:0;flex:1;display:flex;flex-direction:column;gap:6px}
.ep-expert-top{display:flex;align-items:center;gap:7px;flex-wrap:wrap;min-width:0}
.ep-expert-name{font-size:12px;font-weight:600;color:var(--ep-fg);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:34ch}
.ep-expert-route{font-family:var(--ep-mono);font-size:10.5px;color:var(--ep-fg-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:34ch}
.ep-expert-done{font-size:10.5px;color:var(--ep-fg-3);margin-left:auto;white-space:nowrap}
.ep-tool-chip{
  display:inline-flex;align-items:center;gap:5px;height:20px;padding:0 8px;border-radius:999px;
  background:var(--ep-accent-soft);color:var(--ep-accent-ink);
  font-family:var(--ep-mono);font-size:10px;max-width:min(34ch,100%);min-width:0;
  animation:ep-tool-in var(--ep-dur-sm) var(--ep-ease-out) both;
}
.ep-tool-text{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.ep-tool-idle{background:var(--ep-surface-2);color:var(--ep-fg-3)}
.ep-tool-dot{flex:none;width:5px;height:5px;border-radius:999px;background:currentColor;animation:ep-breathe 1.6s var(--ep-ease-io) infinite}
.ep-expert-meters{display:grid;grid-template-columns:1fr 1fr;gap:12px;min-width:0;max-width:560px}
.ep-expert-meters-static{display:flex;align-items:center;gap:12px;flex-wrap:wrap;font-family:var(--ep-mono);font-size:10.5px;color:var(--ep-fg-3)}
.ep-expert-lockline{grid-column:1 / -1;display:flex;align-items:center;gap:4px;font-size:10.5px;color:var(--ep-warn)}
.ep-expert-failover-note{color:var(--ep-warn);font-size:10px;white-space:nowrap}
.ep-tool-chip-locked{color:var(--ep-warn);background:color-mix(in srgb,var(--ep-warn) 11%,transparent)}
.ep-tool-chip-locked .ep-tool-dot{background:var(--ep-warn);animation:none}
.ep-meter{display:flex;flex-direction:column;gap:4px;min-width:0}
.ep-meter-head{display:flex;align-items:center;gap:5px;font-size:10.5px;color:var(--ep-fg-3);min-width:0}
.ep-meter-label{white-space:nowrap}
.ep-meter-value{margin-left:auto;font-family:var(--ep-mono);font-variant-numeric:tabular-nums;color:var(--ep-fg-2);white-space:nowrap}
.ep-meter-lock{display:inline-flex;align-items:center;gap:3px;color:var(--ep-warn);font-size:10px;font-weight:550;white-space:nowrap;animation:ep-lock-in var(--ep-dur-md) var(--ep-ease-spring) both}
.ep-meter-track{position:relative;height:4px;border-radius:999px;background:var(--ep-line);overflow:visible}
.ep-meter-fill{
  position:absolute;inset:0;border-radius:999px;background:var(--ep-accent);
  transform-origin:left center;transition:transform var(--ep-dur-lg) var(--ep-ease-out),background var(--ep-dur-sm) var(--ep-ease-io);
}
.ep-meter-warn .ep-meter-fill,.ep-meter-locked .ep-meter-fill{background:var(--ep-warn-fill)}
.ep-meter-muted .ep-meter-fill{background:color-mix(in srgb,var(--ep-fg-3) 72%,transparent)}
.ep-meter-marker{position:absolute;top:-3px;bottom:-3px;width:1px;background:color-mix(in srgb,var(--ep-fg-3) 55%,transparent);z-index:2;transition:background var(--ep-dur-sm) var(--ep-ease-io)}
.ep-meter-locked .ep-meter-marker{background:color-mix(in srgb,var(--ep-warn) 78%,transparent)}

/* ── 徽章 / 状态点 ───────────────────────────────────── */
.ep-pill{display:inline-flex;align-items:center;gap:4px;height:20px;padding:0 7px;border-radius:999px;background:var(--ep-surface-2);color:var(--ep-fg-3);font-size:10.5px;line-height:1;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}
.ep-pill svg{flex:none}
.ep-pill-warn{background:color-mix(in srgb,var(--ep-warn-fill) 15%,transparent);color:var(--ep-warn)}
.ep-pill-muted{background:var(--ep-surface-2);color:var(--ep-fg-3)}
.ep-status-dot{width:7px;height:7px;border-radius:999px;background:var(--ep-fg-3);flex:none;display:inline-block;transition:background var(--ep-dur-sm) var(--ep-ease-io)}
.ep-status-running{background:var(--ep-accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--ep-accent) 18%,transparent)}
.ep-status-locked{background:var(--ep-warn-fill);box-shadow:0 0 0 3px color-mix(in srgb,var(--ep-warn) 18%,transparent)}
.ep-status-completed,.ep-status-done{background:var(--ep-ok-fill)}
.ep-status-error,.ep-status-failed{background:var(--ep-err-fill)}
.ep-status-interrupted,.ep-status-degraded{background:var(--ep-warn-fill)}
.ep-tone-live{color:var(--ep-accent-ink)}
.ep-tone-ok{color:var(--ep-ok)}
.ep-tone-error{color:var(--ep-err)}
.ep-tone-warn{color:var(--ep-warn)}
.ep-tone-muted{color:var(--ep-fg-3)}

/* ── 裁决 ────────────────────────────────────────────── */
.ep-verdict{margin-top:2px;padding-left:12px;border-left:2px solid color-mix(in srgb,var(--ep-accent) 55%,transparent)}
.ep-verdict-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.ep-verdict-label{display:inline-flex;align-items:center;gap:5px;font-size:10.5px;font-weight:600;color:var(--ep-fg-3);letter-spacing:.02em}
.ep-verdict-text{margin:6px 0 0;font-size:12.5px;color:var(--ep-fg-2);line-height:1.65;white-space:pre-wrap;word-break:break-word}
.ep-verdict-more{display:inline-flex;align-items:center;gap:3px;border:none;background:none;padding:3px 0;margin:2px 0 0;color:var(--ep-link);font-size:11px;font-weight:500;cursor:pointer;transition:opacity var(--ep-dur-xs)}
.ep-verdict-more svg{transition:transform var(--ep-dur-sm) var(--ep-ease-out)}
.ep-verdict-warn{display:flex;align-items:flex-start;gap:5px;margin:8px 0 0;font-size:11px;color:var(--ep-warn);line-height:1.5}
.ep-verdict-warn-live{margin-top:0}
.ep-verdict-empty{display:flex;align-items:center;gap:6px;padding:6px 0;color:var(--ep-fg-3);font-size:11.5px}
.ep-run-actions{display:flex;align-items:center;gap:4px;flex-wrap:wrap;min-height:28px;padding-top:2px}
.ep-run-actions-spacer{flex:1;min-width:0}

/* ── Markdown 正文 ───────────────────────────────────── */
.ep-md{min-width:0;color:var(--ep-fg-2);font-size:12.5px;line-height:1.65;overflow-wrap:anywhere}
.ep-md h2,.ep-md h3,.ep-md h4{margin:12px 0 4px;color:var(--ep-fg);font-weight:650;line-height:1.4;letter-spacing:-.01em}
.ep-md h2{font-size:14px}
.ep-md h3{font-size:13.5px}
.ep-md h4{font-size:12.5px}
.ep-md h2:first-child,.ep-md h3:first-child,.ep-md h4:first-child{margin-top:0}
.ep-md p{margin:5px 0;white-space:pre-wrap}
.ep-md ul,.ep-md ol{margin:5px 0;padding-left:18px}
.ep-md li{margin:2px 0}
.ep-md strong{color:var(--ep-fg);font-weight:600}
.ep-md code{font-family:var(--ep-mono);font-size:11px;background:var(--ep-surface-2);border-radius:4px;padding:1px 4px;color:var(--ep-fg)}
.ep-md pre{margin:7px 0;padding:10px;background:var(--ep-base);border:1px solid var(--ep-line);border-radius:8px;overflow:auto;font-size:11px;line-height:1.55}
.ep-md pre code{background:none;padding:0;font-size:inherit;color:var(--ep-fg-2)}
.ep-md hr{border:none;border-top:1px solid var(--ep-line);margin:10px 0}
.ep-md blockquote{margin:7px 0;padding:6px 10px;border-left:2px solid color-mix(in srgb,var(--ep-accent) 52%,var(--ep-line));border-radius:0 7px 7px 0;background:color-mix(in srgb,var(--ep-surface-2) 55%,transparent);color:var(--ep-fg-2)}
.ep-md-table-wrap{max-width:100%;overflow-x:auto;margin:6px 0;border:1px solid var(--ep-line);border-radius:8px;scrollbar-gutter:stable}
.ep-md table{width:100%;min-width:520px;border-collapse:collapse;font-size:11px}
.ep-md th,.ep-md td{padding:5px 7px;text-align:left;vertical-align:top;border-bottom:1px solid var(--ep-line)}
.ep-md tr:last-child td{border-bottom:none}
.ep-md th{color:var(--ep-fg-3);font-weight:600;white-space:nowrap;background:var(--ep-surface-2)}
.ep-md td{color:var(--ep-fg-2)}

/* ── 折叠 / 详情（有来有去 · 聚焦安全）────────────────── */
.ep-collapse{
  display:grid;grid-template-rows:0fr;opacity:0;
  transition:grid-template-rows var(--ep-dur-md) var(--ep-ease-out),opacity var(--ep-dur-sm) var(--ep-ease-io);
}
.ep-collapse-open{grid-template-rows:1fr;opacity:1}
.ep-collapse-inner{
  overflow:hidden;min-height:0;
  transform:translateY(calc(var(--ep-dist-xs) * -1));
  transition:transform var(--ep-dur-md) var(--ep-ease-out);
}
.ep-collapse-open>.ep-collapse-inner{transform:none}
.ep-collapse-settled>.ep-collapse-inner{visibility:hidden}

.ep-detail{display:flex;flex-direction:column;gap:10px;padding-top:10px;border-top:1px dashed var(--ep-line);min-width:0}
.ep-detail-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.ep-detail-meta{font-size:10.5px;color:var(--ep-fg-3);font-family:var(--ep-mono);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ep-detail-body{display:flex;flex-direction:column;gap:8px;min-width:0;padding:2px}
.ep-detail-empty{margin:0;color:var(--ep-fg-3);font-size:11.5px}
.ep-detail-error{display:flex;align-items:center;gap:6px;color:var(--ep-err);font-size:11.5px;flex-wrap:wrap}
.ep-packet-wrap{display:flex;flex-direction:column;gap:6px;min-width:0}
.ep-trail-targets,.ep-followup-targets{display:flex;align-items:center;gap:4px;flex-wrap:wrap}
.ep-target-chip{
  border:1px solid var(--ep-line);background:transparent;color:var(--ep-fg-3);
  height:24px;padding:0 9px;border-radius:999px;font-size:10.5px;cursor:pointer;
  max-width:26ch;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;user-select:none;
  transition:background var(--ep-dur-xs) var(--ep-ease-io),color var(--ep-dur-xs) var(--ep-ease-io),border-color var(--ep-dur-xs) var(--ep-ease-io),transform var(--ep-dur-xs) var(--ep-ease-out);
}
.ep-target-chip:active{transform:scale(.96)}
.ep-target-chip-on{background:var(--ep-accent-soft);border-color:transparent;color:var(--ep-accent-ink);font-weight:600}
.ep-trail{display:flex;flex-direction:column;gap:8px;min-width:0}
.ep-trail-verdict{padding-left:10px;border-left:2px solid var(--ep-line-strong)}
.ep-file-chips{display:flex;align-items:center;gap:5px;flex-wrap:wrap;font-size:10.5px;color:var(--ep-fg-3)}
.ep-file-chips code{font-family:var(--ep-mono);font-size:10px;background:var(--ep-surface-2);border-radius:5px;padding:2px 5px;color:var(--ep-fg-2);max-width:24ch;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ep-timeline{display:flex;flex-direction:column;gap:1px;max-height:320px;overflow:auto;border-top:1px solid var(--ep-line);padding-top:4px;scrollbar-gutter:stable}
.ep-timeline-item{display:grid;grid-template-columns:42px 92px minmax(0,1fr);gap:8px;align-items:baseline;padding:5px 4px;border-radius:6px;font-size:10.5px;min-width:0;transition:background var(--ep-dur-xs)}
.ep-timeline-step{font-family:var(--ep-mono);color:var(--ep-fg-3);font-variant-numeric:tabular-nums}
.ep-timeline-tool{font-family:var(--ep-mono);color:var(--ep-fg-2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ep-timeline-sum{color:var(--ep-fg-3);overflow-wrap:anywhere;min-width:0}
.ep-packet-text{max-height:360px;overflow:auto;font-family:var(--ep-mono);font-size:11px;background:var(--ep-base);border:1px solid var(--ep-line);border-radius:8px;padding:10px;scrollbar-gutter:stable}

/* ── 追问 ────────────────────────────────────────────── */
.ep-followup-wrap{padding-top:4px}
.ep-followup{display:flex;flex-direction:column;gap:8px;padding:10px;border:1px solid var(--ep-line);border-radius:10px;background:var(--ep-base)}
.ep-followup-row{display:flex;align-items:flex-end;gap:6px;flex-wrap:wrap}
.ep-followup-input{min-height:44px;flex:1;min-width:180px;background:var(--ep-surface)}
.ep-followup-error{display:flex;align-items:center;gap:5px;margin:2px 0 0;font-size:10.5px;color:var(--ep-err)}

/* ── 冷启动 ──────────────────────────────────────────── */
.ep-empty-roster{
  display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px;
  max-width:660px;margin:8px auto;padding:34px 28px 28px;border-radius:18px;
  background:linear-gradient(180deg,color-mix(in srgb,var(--ep-accent) 7%,var(--ep-surface)),var(--ep-surface));
  border:1px solid color-mix(in srgb,var(--ep-accent) 18%,var(--ep-line));
  box-shadow:0 1px 2px rgba(0,0,0,.04);
}
.ep-empty-mark{width:52px;height:52px;border-radius:16px;display:grid;place-items:center;color:#fff;background:linear-gradient(145deg,#6d7cff,#4f5ff0 55%,#3d4bd6);box-shadow:0 10px 28px color-mix(in srgb,#5b6cff 28%,transparent),inset 0 1px 0 rgba(255,255,255,.24)}
.ep-empty-title{margin:6px 0 0;text-wrap:balance;font-size:18px;font-weight:650;letter-spacing:-.02em;line-height:1.35}
.ep-empty-text{margin:0;max-width:52ch;text-wrap:balance;word-break:keep-all;overflow-wrap:break-word;color:var(--ep-fg-3);font-size:12.5px;line-height:1.6}
.ep-nowrap{white-space:nowrap}
.ep-cold-steps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;width:100%;margin:16px 0 4px;text-align:left}
.ep-cold-step{display:flex;align-items:flex-start;gap:8px;padding:10px;border-radius:10px;background:color-mix(in srgb,var(--ep-surface) 60%,transparent);border:1px solid var(--ep-line);min-width:0}
.ep-cold-step-active{border-color:color-mix(in srgb,var(--ep-accent) 22%,var(--ep-line));background:color-mix(in srgb,var(--ep-accent-soft) 55%,transparent)}
.ep-cold-index{width:20px;height:20px;border-radius:999px;flex:none;display:grid;place-items:center;font-size:10px;font-weight:650;background:var(--ep-surface-2);color:var(--ep-fg-3)}
.ep-cold-step-active .ep-cold-index{background:var(--ep-accent-strong);color:#fff}
.ep-cold-copy{display:flex;flex-direction:column;gap:1px;min-width:0}
.ep-cold-copy strong{font-size:11.5px;font-weight:620;color:var(--ep-fg)}
.ep-cold-copy span{font-size:10.5px;color:var(--ep-fg-3);line-height:1.45}
.ep-empty-actions{display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap;margin-top:10px;width:100%}
.ep-empty-hint{display:inline-flex;align-items:center;gap:4px;font-size:10.5px;color:var(--ep-fg-3)}
.ep-empty-trust{display:inline-flex;align-items:center;gap:4px;margin:6px 0 0;font-size:10.5px;color:var(--ep-fg-3)}
.ep-catalog-empty{display:flex;align-items:flex-start;gap:9px;width:100%;padding:10px 12px;border-radius:10px;background:color-mix(in srgb,var(--ep-warn) 8%,transparent);border:1px solid color-mix(in srgb,var(--ep-warn) 26%,transparent);color:var(--ep-warn);text-align:left}
.ep-catalog-empty-compact{margin-top:8px}
.ep-catalog-copy{display:flex;flex-direction:column;gap:1px;min-width:0;flex:1;color:var(--ep-fg-2)}
.ep-catalog-copy strong{font-size:11.5px;font-weight:600;color:var(--ep-warn)}
.ep-catalog-copy span{font-size:10.5px;line-height:1.5;color:var(--ep-fg-3)}

/* ── 历史空态 / 统计 / 筛选（单一下划线滑块）────────────── */
.ep-empty-history{display:flex;flex-direction:column;align-items:center;text-align:center;gap:6px;padding:24px 16px;border-radius:14px;border:1px dashed var(--ep-line);background:color-mix(in srgb,var(--ep-surface) 45%,transparent)}
.ep-empty-history-icon{width:36px;height:36px;border-radius:11px;display:grid;place-items:center;color:var(--ep-fg-3);background:var(--ep-surface-2)}
.ep-empty-history-icon-error{color:var(--ep-err);background:color-mix(in srgb,var(--ep-err) 11%,transparent)}
.ep-empty-history h3{margin:2px 0 0;font-size:13px;font-weight:620}
.ep-empty-history p{margin:0;max-width:48ch;color:var(--ep-fg-3);font-size:11.5px;line-height:1.55}
.ep-empty-history-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:center;margin-top:6px}
.ep-run-stats{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:11px;color:var(--ep-fg-2);min-width:0;padding:2px 0}
.ep-run-stats-label{font-weight:600;color:var(--ep-fg-2)}
.ep-stat-inline{display:inline-flex;align-items:center;gap:3px;white-space:nowrap}
.ep-stat-inline+.ep-stat-inline::before{content:'·';color:var(--ep-line-strong);margin-right:3px}
.ep-stat-inline .ep-num{font-family:var(--ep-mono);font-variant-numeric:tabular-nums;color:var(--ep-fg-2)}
.ep-stat-warn{color:var(--ep-warn)}
.ep-stat-warn .ep-num{color:var(--ep-warn)}
.ep-history-head{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.ep-history-label{font-size:12px;font-weight:600;color:var(--ep-fg-2)}
.ep-history-hint{font-size:10.5px;color:var(--ep-fg-3)}
.ep-filter{position:relative;display:inline-flex;align-items:center;gap:14px;padding-bottom:2px}
.ep-filter-ink{
  position:absolute;left:0;right:0;bottom:0;height:2px;border-radius:999px;
  background:var(--ep-accent);pointer-events:none;
}
.ep-filter-ink-anim{transition:clip-path var(--ep-dur-md) var(--ep-ease-out),opacity var(--ep-dur-xs) var(--ep-ease-io)}
.ep-filter-btn{
  position:relative;border:none;background:none;padding:0 0 5px;cursor:pointer;color:var(--ep-fg-3);
  font-size:12px;font-weight:500;display:inline-flex;align-items:center;gap:4px;user-select:none;
  transition:color var(--ep-dur-xs) var(--ep-ease-io),transform var(--ep-dur-xs) var(--ep-ease-out);
}
.ep-filter-btn:active{transform:scale(.97)}
.ep-filter-btn-active{color:var(--ep-fg);font-weight:600}
.ep-filter-count{font-family:var(--ep-mono);font-size:10px;color:var(--ep-fg-3);background:var(--ep-surface-2);border-radius:999px;padding:1px 5px;line-height:1.4;transition:background var(--ep-dur-sm),color var(--ep-dur-sm)}
.ep-filter-btn-active .ep-filter-count{color:var(--ep-accent-ink);background:var(--ep-accent-soft)}

/* ── 设置 ────────────────────────────────────────────── */
.ep-settings{display:flex;flex-direction:column;gap:14px;max-width:900px;margin:0 auto;width:100%;min-width:0}
.ep-settings-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap}
.ep-settings-head h2{margin:0;font-size:17px;font-weight:650;letter-spacing:-.02em}
.ep-settings-head p{margin:3px 0 0;color:var(--ep-fg-3);font-size:11.5px}
.ep-settings-section{
  position:relative;display:flex;flex-direction:column;gap:12px;padding:16px;border-radius:14px;
  background:var(--ep-surface);border:1px solid var(--ep-line);scroll-margin-top:16px;min-width:0;
}
.ep-section-flash::after{
  content:'';position:absolute;inset:-1px;border-radius:inherit;
  border:1.5px solid color-mix(in srgb,var(--ep-accent) 72%,transparent);
  pointer-events:none;animation:ep-section-ring var(--ep-dur-lg) var(--ep-ease-out) both;
}
.ep-section-head{display:flex;align-items:flex-start;gap:9px;min-width:0}
.ep-section-index{width:24px;height:24px;border-radius:999px;flex:none;display:grid;place-items:center;background:var(--ep-accent-soft);color:var(--ep-accent-ink);font-size:11px;font-weight:650}
.ep-section-copy{min-width:0;flex:1}
.ep-section-copy h3{margin:0;font-size:13.5px;font-weight:620;letter-spacing:-.01em;line-height:1.4}
.ep-section-copy p{margin:2px 0 0;color:var(--ep-fg-3);font-size:11px;line-height:1.5;max-width:64ch}
.ep-section-meta{flex:none;font-size:10.5px;color:var(--ep-fg-3);font-family:var(--ep-mono);background:var(--ep-surface-2);border-radius:999px;padding:2px 7px;white-space:nowrap}
.ep-pipe{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:2px 0 4px}
.ep-pipe-item{
  display:flex;align-items:flex-start;gap:8px;padding:10px;border:1px solid var(--ep-line);border-radius:10px;
  background:var(--ep-surface);color:var(--ep-fg-2);text-align:left;cursor:pointer;min-width:0;
  transition:background var(--ep-dur-sm) var(--ep-ease-io),border-color var(--ep-dur-sm) var(--ep-ease-io),opacity var(--ep-dur-sm) var(--ep-ease-io),transform var(--ep-dur-xs) var(--ep-ease-out);
}
.ep-pipe-item:active{transform:scale(.985)}
.ep-pipe-item-off{opacity:.55}
.ep-pipe-index{width:20px;height:20px;border-radius:999px;flex:none;display:grid;place-items:center;background:var(--ep-accent-soft);color:var(--ep-accent-ink);font-size:10px;font-weight:650}
.ep-pipe-copy{display:flex;flex-direction:column;gap:1px;min-width:0}
.ep-pipe-copy strong{font-size:11.5px;font-weight:620;color:var(--ep-fg)}
.ep-pipe-copy span{font-size:10.5px;color:var(--ep-fg-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.ep-roster{display:flex;flex-direction:column;gap:8px;min-width:0}
.ep-roster-toolbar{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.ep-roster-count{font-size:11px;color:var(--ep-fg-2);font-weight:600}
.ep-search{display:inline-flex;align-items:center;gap:5px;height:30px;padding:0 6px 0 8px;border:1px solid var(--ep-line);border-radius:8px;background:var(--ep-base);color:var(--ep-fg-3);min-width:190px;max-width:100%;transition:border-color var(--ep-dur-sm) var(--ep-ease-io),box-shadow var(--ep-dur-sm) var(--ep-ease-io)}
.ep-search:focus-within{border-color:color-mix(in srgb,var(--ep-accent) 60%,var(--ep-line));box-shadow:0 0 0 3px color-mix(in srgb,var(--ep-accent) 13%,transparent)}
.ep-search input{flex:1;min-width:0;border:none;background:transparent;color:var(--ep-fg);font-size:11.5px;outline:none}
.ep-search input::placeholder{color:var(--ep-fg-3)}
.ep-icon-btn.ep-search-clear{width:22px;height:22px;opacity:0;transform:scale(.82);pointer-events:none;transition:opacity var(--ep-dur-xs) var(--ep-ease-io),transform var(--ep-dur-sm) var(--ep-ease-out),background var(--ep-dur-xs)}
.ep-icon-btn.ep-search-clear:disabled{opacity:0;pointer-events:none}
.ep-icon-btn.ep-search-clear.ep-search-clear-on{opacity:1;transform:none;pointer-events:auto}
.ep-roster-groups{display:flex;flex-direction:column;gap:8px;max-height:520px;overflow:auto;scrollbar-gutter:stable;padding-right:2px;scrollbar-width:thin}
.ep-roster-group{display:flex;flex-direction:column;gap:2px}
.ep-roster-provider{font-size:10px;font-weight:600;color:var(--ep-fg-3);letter-spacing:.04em;text-transform:uppercase;padding:4px 8px 2px}
.ep-roster-item{
  display:flex;align-items:center;gap:4px;border-radius:8px;border:1px solid transparent;
  transition:background var(--ep-dur-xs) var(--ep-ease-io),border-color var(--ep-dur-xs) var(--ep-ease-io);
}
.ep-roster-item-on{background:var(--ep-accent-soft);border-color:color-mix(in srgb,var(--ep-accent) 24%,transparent)}
.ep-roster-item-disabled .ep-roster-row{cursor:not-allowed}
.ep-roster-row{
  flex:1;min-width:0;display:grid;grid-template-columns:18px minmax(0,1fr) auto;align-items:center;gap:8px;
  min-height:44px;padding:7px 8px;border:none;border-radius:7px;background:transparent;color:var(--ep-fg);text-align:left;cursor:pointer;
  transition:transform var(--ep-dur-xs) var(--ep-ease-out);
}
.ep-roster-row:active:not([aria-disabled='true']){transform:scale(.992)}
.ep-roster-check{
  width:16px;height:16px;border-radius:5px;border:1px solid var(--ep-line-strong);
  display:grid;place-items:center;color:#fff;
  transition:background var(--ep-dur-sm) var(--ep-ease-io),border-color var(--ep-dur-sm) var(--ep-ease-io),transform var(--ep-dur-sm) var(--ep-ease-spring);
}
.ep-roster-check-icon{opacity:0;transform:scale(.45);transition:opacity var(--ep-dur-xs) var(--ep-ease-io),transform var(--ep-dur-sm) var(--ep-ease-spring)}
.ep-roster-item-on .ep-roster-check{background:var(--ep-accent);border-color:var(--ep-accent)}
.ep-roster-item-on .ep-roster-check-icon{opacity:1;transform:scale(1)}
.ep-roster-copy{display:flex;flex-direction:column;gap:0;min-width:0}
.ep-roster-name{font-size:12px;color:var(--ep-fg);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ep-roster-route{font-family:var(--ep-mono);font-size:10px;color:var(--ep-fg-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ep-roster-tail{display:inline-flex;align-items:center;gap:6px;flex:none}
.ep-roster-order{font-family:var(--ep-mono);font-size:10px;color:var(--ep-accent-ink);font-weight:600}
.ep-roster-lock{font-size:10px;color:var(--ep-fg-3);background:var(--ep-surface-2);border-radius:999px;padding:2px 7px;white-space:nowrap;transition:color var(--ep-dur-sm) var(--ep-ease-io),background var(--ep-dur-sm) var(--ep-ease-io)}
.ep-roster-lock-warn{color:var(--ep-warn);background:color-mix(in srgb,var(--ep-warn-fill) 18%,transparent)}
.ep-roster-promote{margin-right:4px;color:var(--ep-fg-2)}
.ep-roster-note{margin:0;font-size:10.5px;color:var(--ep-fg-3);line-height:1.5}
.ep-roster-empty{padding:14px;text-align:center;color:var(--ep-fg-3);font-size:11.5px}
.ep-role{display:flex;flex-direction:column;gap:8px;padding:12px;border:1px solid var(--ep-line);border-radius:10px;background:color-mix(in srgb,var(--ep-base) 46%,transparent);min-width:0}
.ep-role-disabled{opacity:.58}
.ep-role-head{display:flex;align-items:flex-start;gap:8px;min-width:0}
.ep-role-icon{width:28px;height:28px;border-radius:9px;flex:none;display:grid;place-items:center;background:var(--ep-accent-soft);color:var(--ep-accent-ink)}
.ep-role-copy{display:flex;flex-direction:column;gap:1px;min-width:0}
.ep-role-title{font-size:12px;font-weight:620;color:var(--ep-fg)}
.ep-role-desc{font-size:10.5px;color:var(--ep-fg-3);line-height:1.45}
.ep-role-controls{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.ep-role-select{flex:1;min-width:200px}
.ep-role-effort{width:132px;flex:none}
.ep-role-hint{margin:0;font-size:10.5px;color:var(--ep-fg-3);line-height:1.5}
.ep-select-wrap{position:relative;display:flex;align-items:center;min-width:0}
.ep-select{appearance:none;-webkit-appearance:none;width:100%;height:34px;padding:0 30px 0 10px;border:1px solid var(--ep-line);border-radius:8px;background:var(--ep-base);color:var(--ep-fg);font-size:12px;cursor:pointer;transition:border-color var(--ep-dur-sm) var(--ep-ease-io),box-shadow var(--ep-dur-sm) var(--ep-ease-io)}
.ep-select:disabled{cursor:not-allowed;opacity:.65}
.ep-select:focus{outline:none;border-color:color-mix(in srgb,var(--ep-accent) 62%,var(--ep-line));box-shadow:0 0 0 3px color-mix(in srgb,var(--ep-accent) 14%,transparent)}
.ep-select-sm{height:30px;font-size:11px}
.ep-select-chevron{position:absolute;right:9px;color:var(--ep-fg-3);pointer-events:none}
.ep-budget{display:grid;grid-template-columns:1fr 1fr;gap:18px;min-width:0}
.ep-budget-item{display:flex;flex-direction:column;gap:7px;min-width:0}
.ep-budget-title{font-size:11px;font-weight:600;color:var(--ep-fg-2)}
.ep-chips{display:flex;align-items:center;gap:5px;flex-wrap:wrap}
.ep-chip{
  border:1px solid var(--ep-line);background:transparent;color:var(--ep-fg-3);
  height:26px;padding:0 9px;border-radius:999px;font-size:10.5px;cursor:pointer;white-space:nowrap;user-select:none;
  transition:background var(--ep-dur-xs) var(--ep-ease-io),color var(--ep-dur-xs) var(--ep-ease-io),border-color var(--ep-dur-xs) var(--ep-ease-io),transform var(--ep-dur-xs) var(--ep-ease-out);
}
.ep-chip:active{transform:scale(.95)}
.ep-chip-on{background:var(--ep-accent-soft);border-color:transparent;color:var(--ep-accent-ink);font-weight:600}
.ep-budget-preview{margin-top:2px}
.ep-budget-bar{position:relative;height:6px;border-radius:999px;background:var(--ep-line);margin:8px 0 6px}
.ep-budget-marker{position:absolute;top:-3px;bottom:-3px;width:1px;background:color-mix(in srgb,var(--ep-fg-3) 62%,transparent)}
.ep-budget-marker-lock{background:color-mix(in srgb,var(--ep-warn) 78%,transparent)}
.ep-budget-legend{display:flex;align-items:center;justify-content:space-between;gap:6px;font-family:var(--ep-mono);font-size:9.5px;color:var(--ep-fg-3)}
.ep-budget-legend-nudge{color:var(--ep-accent-ink)}
.ep-budget-legend-lock{color:var(--ep-warn)}
.ep-budget-hint{margin:0;font-size:10.5px;color:var(--ep-fg-3);line-height:1.5}
.ep-inline-note{display:flex;align-items:flex-start;gap:5px;margin:2px 0 0;font-size:10.5px;color:var(--ep-fg-3);line-height:1.5}
.ep-settings-foot{display:flex;align-items:center;gap:5px;font-size:10.5px;color:var(--ep-fg-3);padding:2px 0 8px}
.ep-save-pill{display:inline-flex;align-items:center;gap:5px;height:26px;padding:0 9px;border-radius:999px;border:1px solid var(--ep-line);font-size:10.5px;white-space:nowrap;color:var(--ep-fg-3);background:transparent;transition:color var(--ep-dur-sm),background var(--ep-dur-sm),border-color var(--ep-dur-sm)}
.ep-save-ok{color:var(--ep-ok);border-color:color-mix(in srgb,var(--ep-ok-fill) 30%,transparent);background:color-mix(in srgb,var(--ep-ok-fill) 9%,transparent)}
.ep-save-saving{color:var(--ep-accent-ink);border-color:color-mix(in srgb,var(--ep-accent) 28%,transparent);background:var(--ep-accent-soft)}
.ep-save-error{color:var(--ep-err);border-color:color-mix(in srgb,var(--ep-err-fill) 32%,transparent);background:color-mix(in srgb,var(--ep-err-fill) 9%,transparent)}
.ep-save-retry{border:none;background:none;color:inherit;text-decoration:underline;cursor:pointer;font:inherit;padding:0}
.ep-pill-swap{animation:ep-content-in var(--ep-dur-sm) var(--ep-ease-out) both}

/* ── 开关（Apple 触感：整行可点 · 微弹性拇指）─────────── */
.ep-switch-row{display:flex;align-items:flex-start;gap:10px;min-width:0}
.ep-switch-row-disabled{opacity:.55}
.ep-switch{
  position:relative;width:38px;height:22px;border-radius:999px;
  border:1px solid var(--ep-line-strong);background:var(--ep-line);flex:none;cursor:pointer;padding:0;
  transition:background var(--ep-dur-md) var(--ep-ease-io),border-color var(--ep-dur-md) var(--ep-ease-io);
}
.ep-switch-thumb{
  position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:999px;background:#fff;
  box-shadow:0 1px 3px rgba(0,0,0,.24);
  transform-origin:center;
  transition:transform var(--ep-dur-md) var(--ep-ease-spring);
}
.ep-switch:active:not(:disabled) .ep-switch-thumb{transform:scaleX(1.14)}
.ep-switch-on{background:var(--ep-accent);border-color:var(--ep-accent)}
.ep-switch-on .ep-switch-thumb{transform:translateX(16px)}
.ep-switch-on:active:not(:disabled) .ep-switch-thumb{transform:translateX(14px) scaleX(1.14)}
.ep-switch-copy{display:flex;flex-direction:column;gap:1px;min-width:0;cursor:pointer;user-select:none}
.ep-switch-row-disabled .ep-switch-copy{cursor:not-allowed}
.ep-switch-label{font-size:12px;color:var(--ep-fg);font-weight:500;line-height:1.5}
.ep-switch-desc{font-size:10.5px;color:var(--ep-fg-3);line-height:1.45}

/* ── 按钮 / 复制变形图标 / 旋转箭头 / 收尾二次确认 ────── */
.ep-btn{
  display:inline-flex;align-items:center;justify-content:center;gap:5px;
  height:30px;padding:0 11px;border-radius:8px;border:1px solid var(--ep-line);
  background:transparent;color:var(--ep-fg-2);font-size:12px;font-weight:500;line-height:1;
  cursor:pointer;white-space:nowrap;user-select:none;
  transition:background var(--ep-dur-xs) var(--ep-ease-io),border-color var(--ep-dur-xs) var(--ep-ease-io),color var(--ep-dur-xs) var(--ep-ease-io),transform var(--ep-dur-xs) var(--ep-ease-out),opacity var(--ep-dur-xs);
}
.ep-btn:active:not(:disabled){transform:scale(.97)}
.ep-btn:disabled{opacity:.42;cursor:not-allowed}
.ep-btn svg{flex:none}
.ep-btn-label{white-space:nowrap}
.ep-btn-primary{background:var(--ep-accent-strong);border-color:var(--ep-accent-strong);color:#fff;font-weight:600;box-shadow:0 1px 2px rgba(0,0,0,.12)}
.ep-btn-secondary{background:var(--ep-surface-2);border-color:transparent;color:var(--ep-fg-2)}
.ep-btn-ghost{background:transparent;border-color:transparent;color:var(--ep-fg-2)}
.ep-btn-danger{background:transparent;border-color:color-mix(in srgb,var(--ep-err) 40%,transparent);color:var(--ep-err)}
.ep-btn-danger-solid{background:var(--ep-err-fill);border-color:var(--ep-err-fill);color:#fff;font-weight:600}
.ep-btn-sm{height:26px;padding:0 9px;font-size:11px;border-radius:7px}
.ep-btn-lg{height:38px;padding:0 16px;font-size:13px;border-radius:9px}

.ep-copy-btn-ok{color:var(--ep-ok)!important}
.ep-morph-icon{position:relative;display:inline-grid;place-items:center;flex:none}
.ep-morph-a,.ep-morph-b{
  position:absolute;inset:0;
  transition:opacity var(--ep-dur-sm) var(--ep-ease-io),transform var(--ep-dur-sm) var(--ep-ease-spring);
}
.ep-morph-a{opacity:1;transform:scale(1) rotate(0deg)}
.ep-morph-b{opacity:0;transform:scale(.55) rotate(-14deg)}
.ep-morph-icon-done .ep-morph-a{opacity:0;transform:scale(.55) rotate(10deg)}
.ep-morph-icon-done .ep-morph-b{opacity:1;transform:scale(1) rotate(0deg)}

.ep-chevron-rot{transition:transform var(--ep-dur-md) var(--ep-ease-out)}
.ep-chevron-rot-open{transform:rotate(180deg)}

.ep-icon-btn{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border:none;border-radius:7px;background:transparent;color:var(--ep-fg-3);cursor:pointer;flex:none;transition:background var(--ep-dur-xs) var(--ep-ease-io),color var(--ep-dur-xs) var(--ep-ease-io),transform var(--ep-dur-xs) var(--ep-ease-out)}
.ep-icon-btn:active:not(:disabled){transform:scale(.93)}
.ep-icon-btn:disabled{opacity:.4;cursor:not-allowed}

.ep-confirm-wrap{
  position:relative;overflow:hidden;
  display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;min-height:30px;
  padding:4px 8px 6px;border-radius:9px;
  background:color-mix(in srgb,var(--ep-err-fill) 8%,var(--ep-surface));
  border:1px solid color-mix(in srgb,var(--ep-err) 30%,transparent);
  animation:ep-confirm-in var(--ep-dur-sm) var(--ep-ease-out) both;
}
.ep-confirm-copy{font-size:10.5px;color:var(--ep-fg-2);max-width:260px;line-height:1.45}
.ep-confirm-timer{
  position:absolute;left:0;right:0;bottom:0;height:2px;
  background:color-mix(in srgb,var(--ep-err) 55%,transparent);
  transform-origin:left center;
  animation:ep-countdown 4200ms linear both;
}

/* ── 加载 / 提示 / 骨架（纯 GPU 合成）───────────────────── */
.ep-spin{display:inline-block;border:1.6px solid currentColor;border-right-color:transparent;border-radius:999px;animation:ep-spin 720ms linear infinite;flex:none}
.ep-toast{
  position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:80;
  display:flex;align-items:center;gap:7px;padding:9px 11px;border-radius:10px;
  background:var(--ep-surface);border:1px solid var(--ep-line);border-left:3px solid var(--ep-accent);
  color:var(--ep-fg);font-size:12px;box-shadow:0 12px 36px rgba(0,0,0,.24);
  max-width:min(540px,calc(100vw - 24px));animation:ep-toast-in var(--ep-dur-md) var(--ep-ease-out) both;
}
.ep-toast-ok{border-left-color:var(--ep-ok-fill)}
.ep-toast-warn{border-left-color:var(--ep-warn-fill)}
.ep-toast-error{border-left-color:var(--ep-err-fill)}
.ep-toast-out{animation:ep-toast-out var(--ep-dur-sm) var(--ep-ease-exit) both}
.ep-toast-text{min-width:0;flex:1;line-height:1.45;overflow-wrap:anywhere}

.ep-skeleton{display:flex;flex-direction:column;gap:8px;padding:4px 0}
.ep-skeleton-line{
  position:relative;overflow:hidden;display:block;height:10px;border-radius:999px;
  background:color-mix(in srgb,var(--ep-line) 85%,transparent);
}
.ep-skeleton-line::after{
  content:'';position:absolute;inset:0;
  background:linear-gradient(90deg,transparent,color-mix(in srgb,var(--ep-fg) 8%,transparent),transparent);
  transform:translateX(-100%);
  animation:ep-sheen 1.4s var(--ep-ease-io) infinite;
}
.ep-skeleton-line-1{width:100%}
.ep-skeleton-line-2{width:74%}
.ep-skeleton-line-3{width:88%}
.ep-state-center{flex:1;display:grid;place-items:center;min-height:380px;padding:12px 0}
.ep-boot{display:flex;flex-direction:column;gap:14px;padding:8px 0}
.ep-num{font-variant-numeric:tabular-nums}

/* ── 统一状态切换入场类 ──────────────────────────────── */
.ep-rise{animation:ep-rise-in var(--ep-dur-md) var(--ep-ease-out) both}
.ep-content-in{animation:ep-content-in var(--ep-dur-sm) var(--ep-ease-out) both}
.ep-view-from-right{animation:ep-slide-from-right var(--ep-dur-md) var(--ep-ease-out) both}
.ep-view-from-left{animation:ep-slide-from-left var(--ep-dur-md) var(--ep-ease-out) both}
.ep-pane-from-right{animation:ep-slide-from-right var(--ep-dur-sm) var(--ep-ease-out) both}
.ep-pane-from-left{animation:ep-slide-from-left var(--ep-dur-sm) var(--ep-ease-out) both}
.ep-pop-in{animation:ep-pop-in var(--ep-dur-sm) var(--ep-ease-spring) both}
.ep-nudge{animation:ep-nudge var(--ep-dur-md) var(--ep-ease-io) both}

/* ── 悬停（仅指针设备）──────────────────────────────── */
@media (hover:hover){
  .ep-seg-btn:hover{color:var(--ep-fg)}
  .ep-composer-preset:hover{background:var(--ep-surface-2);color:var(--ep-fg-2)}
  .ep-composer-preset:hover .ep-composer-preset-chevron{transform:translateX(2px)}
  .ep-verdict-more:hover svg{transform:translateY(1.5px)}
  .ep-btn-primary:hover:not(:disabled){background:var(--ep-accent-hover);border-color:var(--ep-accent-hover)}
  .ep-btn-secondary:hover:not(:disabled){background:color-mix(in srgb,var(--ep-surface-2) 76%,var(--ep-fg-3));color:var(--ep-fg)}
  .ep-btn-ghost:hover:not(:disabled){background:var(--ep-surface-2);color:var(--ep-fg)}
  .ep-btn-danger:hover:not(:disabled){background:color-mix(in srgb,var(--ep-err) 11%,transparent);color:var(--ep-err)}
  .ep-btn-danger-solid:hover:not(:disabled){filter:brightness(1.06)}
  .ep-icon-btn:hover:not(:disabled){background:var(--ep-surface-2);color:var(--ep-fg)}
  .ep-run:hover{border-color:var(--ep-line-strong)}
  .ep-roster-item:hover:not(.ep-roster-item-disabled){background:var(--ep-surface-2)}
  .ep-roster-item-on:hover:not(.ep-roster-item-disabled){background:color-mix(in srgb,var(--ep-accent) 19%,transparent)}
  .ep-pipe-item:hover{background:var(--ep-surface-2);border-color:var(--ep-line-strong)}
  .ep-chip:hover{color:var(--ep-fg-2);border-color:var(--ep-line-strong)}
  .ep-chip-on:hover{color:var(--ep-accent-ink);border-color:transparent}
  .ep-target-chip:hover{color:var(--ep-fg-2);border-color:var(--ep-line-strong)}
  .ep-timeline-item:hover{background:var(--ep-surface-2)}
  .ep-filter-btn:hover{color:var(--ep-fg)}
  .ep-select:hover:not(:disabled){border-color:var(--ep-line-strong)}
}

/* ── 浅色主题（全语义色达 WCAG AA 对比度）─────────────── */
body[data-ds-light-theme] .ep-scroll-shell,
body[data-ds-light-theme] .ep-panel{
  --ep-accent:#4657e6;
  --ep-accent-ink:#3c4cd6;
  --ep-accent-strong:#3746cb;
  --ep-accent-hover:#2e3cb8;
  --ep-accent-soft:color-mix(in srgb,#4657e6 11%,transparent);
  --ep-link:#3c4cd6;
  --ep-ok:#047857;
  --ep-ok-fill:#059669;
  --ep-warn:#9a4208;
  --ep-warn-fill:#d97706;
  --ep-err:#dc2626;
  --ep-err-fill:#dc2626;
  --ep-base:#fafafa;
  --ep-surface:#ffffff;
  --ep-surface-2:#f4f4f5;
  --ep-fg:#18181b;
  --ep-fg-2:#3f3f46;
  --ep-fg-3:#52525b;
  --ep-line:color-mix(in srgb,#000 11%,transparent);
  --ep-line-strong:color-mix(in srgb,#000 22%,transparent);
}
body[data-ds-light-theme] .ep-mark,
body[data-ds-light-theme] .ep-empty-mark{box-shadow:0 8px 22px color-mix(in srgb,#4657e6 22%,transparent),inset 0 1px 0 rgba(255,255,255,.36)}
body[data-ds-light-theme] .ep-toast{box-shadow:0 12px 34px rgba(0,0,0,.12)}
body[data-ds-light-theme] .ep-seg{background:#ebebef;border-color:color-mix(in srgb,#000 10%,transparent)}
body[data-ds-light-theme] .ep-seg-indicator{background:#ffffff;box-shadow:none}
body[data-ds-light-theme] .ep-run-live{background:linear-gradient(180deg,color-mix(in srgb,#4657e6 4%,#fff),#fff)}
body[data-ds-light-theme] .ep-composer{background:linear-gradient(180deg,color-mix(in srgb,#4657e6 4.5%,#fff),#fff)}

/* ── 窄屏 ────────────────────────────────────────────── */
@media (max-width:760px){
  .ep-panel{padding:16px 12px 42px;gap:14px}
  .ep-head{flex-direction:column;align-items:stretch;gap:12px}
  .ep-head-right{justify-content:flex-start;width:100%}
  .ep-brand-copy h1{font-size:18px}
  .ep-brand-copy p{font-size:11.5px}
  .ep-composer{padding:12px}
  .ep-composer-head{flex-direction:column;align-items:flex-start;gap:4px}
  .ep-composer-preset{padding-left:0}
  .ep-composer-body{flex-direction:column;align-items:stretch}
  .ep-composer-actions{justify-content:flex-end}
  .ep-textarea,.ep-search input,.ep-select,.ep-session-select{font-size:16px}
  .ep-select{height:38px}
  .ep-select-sm{font-size:14px;height:34px}
  .ep-btn{min-height:34px}
  .ep-btn-sm{min-height:30px}
  .ep-icon-btn{width:34px;height:34px}
  .ep-live-strip{align-items:flex-start;flex-wrap:wrap}
  .ep-live-actions{width:100%;justify-content:flex-end}
  .ep-run{padding:13px;border-radius:12px}
  .ep-run-head{flex-direction:column;gap:6px}
  .ep-run-head-meta{align-items:flex-start;max-width:100%}
  .ep-run-meta{text-align:left}
  .ep-run-title{white-space:normal}
  .ep-run-subtitle{white-space:normal;max-width:100%}
  .ep-stages{grid-template-columns:1fr;gap:10px}
  .ep-stage{padding-top:0;padding-left:30px;min-height:34px}
  .ep-stage::before,.ep-stage::after{top:22px;left:9.25px;right:auto;bottom:-10px;width:1.5px;height:auto}
  .ep-stage::after{transform:scaleY(0);transform-origin:top center}
  .ep-stage-done::after,.ep-stage-degraded::after{transform:scaleY(1)}
  .ep-stage-running::after{transform:scaleY(.52)}
  .ep-stage:last-child::before,.ep-stage:last-child::after{display:none}
  .ep-stage-node{top:0}
  .ep-expert-meters{grid-template-columns:1fr;gap:7px}
  .ep-expert-top{gap:6px}
  .ep-expert-route{max-width:100%}
  .ep-expert-done{margin-left:0}
  .ep-run-actions .ep-btn{flex:0 1 auto}
  .ep-detail-head{flex-direction:column;align-items:flex-start}
  .ep-timeline-item{grid-template-columns:40px minmax(0,1fr);row-gap:2px}
  .ep-timeline-sum{grid-column:1 / -1}
  .ep-followup-row{flex-direction:column;align-items:stretch}
  .ep-followup-input{min-width:0}
  .ep-settings-section{padding:13px}
  .ep-pipe{grid-template-columns:1fr}
  .ep-role-controls{flex-direction:column;align-items:stretch}
  .ep-role-select{min-width:0}
  .ep-role-effort{width:100%}
  .ep-budget{grid-template-columns:1fr}
  .ep-roster-toolbar{flex-direction:column;align-items:stretch}
  .ep-search{width:100%}
  .ep-roster-groups{max-height:none}
  .ep-cold-steps{grid-template-columns:1fr}
  .ep-empty-roster{padding:24px 16px;border-radius:14px}
  .ep-empty-actions{flex-direction:column;align-items:stretch}
  .ep-empty-actions .ep-btn{width:100%}
  .ep-toast{bottom:12px;width:calc(100vw - 24px)}
  .ep-run-stats{gap:6px}
  .ep-history-head{align-items:flex-start;flex-direction:column}
  .ep-confirm-wrap{width:100%}
}

@media (max-width:420px){
  .ep-brand{gap:8px}
  .ep-mark{width:30px;height:30px;border-radius:10px}
  .ep-seg-btn{padding:0 9px}
  .ep-roster-name{max-width:100%}
  .ep-section-meta{display:none}
}

/* ── 减少动态效果 ────────────────────────────────────── */
@media (prefers-reduced-motion:reduce){
  .ep-panel *,.ep-panel *::before,.ep-panel *::after{
    animation-duration:.01ms!important;
    animation-iteration-count:1!important;
    transition-duration:.01ms!important;
    scroll-behavior:auto!important;
  }
  .ep-panel .ep-spin{
    animation-duration:1.8s!important;
    animation-iteration-count:infinite!important;
  }
  .ep-live-dot::after,.ep-stage-running .ep-stage-node::after,.ep-tool-dot,.ep-stage-pulse,.ep-skeleton-line::after,.ep-section-flash::after{animation:none!important}
  .ep-live-dot::after,.ep-stage-running .ep-stage-node::after,.ep-skeleton-line::after,.ep-section-flash::after{display:none}
  .ep-confirm-timer{display:none}
}

/* ── 关键帧（仅合成属性 transform / opacity）───────────── */
@keyframes ep-rise-in{from{opacity:0;transform:translateY(var(--ep-dist-md)) scale(.994)}to{opacity:1;transform:none}}
@keyframes ep-content-in{from{opacity:0;transform:translateY(var(--ep-dist-xs))}to{opacity:1;transform:none}}
@keyframes ep-slide-from-right{from{opacity:0;transform:translateX(var(--ep-dist-sm))}to{opacity:1;transform:none}}
@keyframes ep-slide-from-left{from{opacity:0;transform:translateX(calc(var(--ep-dist-sm) * -1))}to{opacity:1;transform:none}}
@keyframes ep-confirm-in{from{opacity:0;transform:translateX(var(--ep-dist-xs)) scale(.98)}to{opacity:1;transform:none}}
@keyframes ep-tool-in{from{opacity:0;transform:translateY(calc(var(--ep-dist-xs) * -1))}to{opacity:1;transform:none}}
@keyframes ep-pop-in{from{opacity:0;transform:scale(.68)}to{opacity:1;transform:scale(1)}}
@keyframes ep-lock-in{from{opacity:0;transform:translateY(calc(var(--ep-dist-xs) / 2)) scale(.82)}to{opacity:1;transform:none}}
@keyframes ep-nudge{0%,100%{transform:translateX(0)}28%{transform:translateX(-3px)}68%{transform:translateX(3px)}}
@keyframes ep-breathe{0%,100%{opacity:.5;transform:scale(.9)}50%{opacity:1;transform:scale(1.06)}}
@keyframes ep-halo{0%{opacity:.48;transform:scale(.94)}65%{opacity:0;transform:scale(1.45)}100%{opacity:0;transform:scale(1.45)}}
@keyframes ep-spin{to{transform:rotate(360deg)}}
@keyframes ep-sheen{from{transform:translateX(-100%)}to{transform:translateX(100%)}}
@keyframes ep-countdown{from{transform:scaleX(1)}to{transform:scaleX(0)}}
@keyframes ep-section-ring{0%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1.006)}}
@keyframes ep-toast-in{from{opacity:0;transform:translate(-50%,var(--ep-dist-sm)) scale(.985)}to{opacity:1;transform:translate(-50%,0) scale(1)}}
@keyframes ep-toast-out{from{opacity:1;transform:translate(-50%,0) scale(1)}to{opacity:0;transform:translate(-50%,var(--ep-dist-xs)) scale(.985)}}
`;

/* ═══ lib/contracts.js ═══ */
/**
 * Pure isomorphic domain contracts shared by the DSH host plugin (Node ESM)
 * and the web panel client bundle (assembled deterministically into client.js).
 *
 * Layer 0 invariant: ZERO Node built-in imports and ZERO browser DOM globals.
 * Every shared constant, business rule, status mapping, failover recovery
 * graph, and settings normalization rule lives here as the Single Source of Truth.
 */

const LABEL_PREFIX = "⚡专家团";

const BUDGET = Object.freeze({
  MIN_STEPS: 4,
  MAX_STEPS: 90,
  DEFAULT_STEPS: 30,
  STEP_PRESETS: Object.freeze([20, 30, 45, 60, 90]),
  MIN_TIMEOUT_S: 60,
  MAX_TIMEOUT_S: 3600,
  DEFAULT_TIMEOUT_S: 1800,
  TIMEOUT_PRESETS_S: Object.freeze([600, 900, 1200, 1800, 2700]),
  NUDGE_RATIO: 0.6,
  MIN_NUDGE_STEPS: 3,
  TIME_LOCK_RATIO: 0.7,
  APPROVAL_TIMEOUT_S: 240,
  MAX_DIGEST_EVENTS: 16,
  TIMELINE_LIMIT: 60,
  RUN_HISTORY_LIMIT: 50,
  SNAPSHOT_ROW_LIMIT: 100,
  CHILD_RETENTION_LIMIT: 300,
});

const UNSET_EXPERT = Object.freeze({ label: "未配置", provider: "", model: "" });

const PIPELINE_STAGES = Object.freeze([
  Object.freeze({
    id: "draft",
    index: 1,
    title: "独立取证",
    short: "取证",
    desc: "多位专家并行只读核查代码与证据",
  }),
  Object.freeze({
    id: "review",
    index: 2,
    title: "交叉互审",
    short: "互审",
    desc: "挑刺、推翻错误假设并收敛方案",
  }),
  Object.freeze({
    id: "arbiter",
    index: 3,
    title: "终裁定稿",
    short: "终裁",
    desc: "输出可直接执行的《裁决与后续工作部署指派单》",
  }),
]);

const STAGE_BY_ID = Object.freeze(
  Object.fromEntries(PIPELINE_STAGES.map((stage) => [stage.id, stage])),
);

const STATUS_TEXT = Object.freeze({
  running: "进行中",
  completed: "已完成",
  done: "完成",
  degraded: "部分完成",
  error: "失败",
  failed: "失败",
  interrupted: "已收尾",
  aborted: "已收尾",
  timeout: "超时收口",
  "max-steps": "步数收口",
  "max-tokens": "上限收口",
  skipped: "已关闭",
  pending: "等待",
});

const CONCLUDED_STATUSES = new Set(["completed", "aborted", "max-tokens", "max-steps", "timeout"]);

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function clampSteps(value, fallback = BUDGET.DEFAULT_STEPS) {
  return Number.isInteger(value) && value >= BUDGET.MIN_STEPS && value <= BUDGET.MAX_STEPS
    ? value
    : fallback;
}

function clampTimeoutSeconds(value, fallback = BUDGET.DEFAULT_TIMEOUT_S) {
  return Number.isInteger(value) && value >= BUDGET.MIN_TIMEOUT_S && value <= BUDGET.MAX_TIMEOUT_S
    ? value
    : fallback;
}

function stepNudgeAt(maxSteps) {
  const budget = Number(maxSteps) || BUDGET.DEFAULT_STEPS;
  return Math.max(BUDGET.MIN_NUDGE_STEPS, Math.floor(budget * BUDGET.NUDGE_RATIO));
}

function unconfiguredExpert(label = "未配置") {
  return { label, provider: "", model: "" };
}

function buildRunLabel(tierWord, expertLabel) {
  return `${LABEL_PREFIX}·${tierWord}·${expertLabel}`;
}

function parseRunLabel(label, fallbackExpert = "专家") {
  const raw = String(label || "");
  if (raw.startsWith(LABEL_PREFIX)) {
    const parts = raw
      .slice(LABEL_PREFIX.length)
      .split("·")
      .map((part) => part.trim())
      .filter(Boolean);
    return { tier: parts[0] || "会诊", expert: parts.slice(1).join(" · ") || fallbackExpert };
  }
  const tier = raw.includes("终裁")
    ? "终裁"
    : raw.includes("互审")
      ? "互审"
      : raw.includes("追问")
        ? "追问"
        : "会诊";
  return { tier, expert: raw || fallbackExpert };
}

function stageIdOf(input) {
  if (!input) return "draft";
  if (typeof input === "string") {
    if (input === "draft" || input === "review" || input === "arbiter" || input === "followup") return input;
    if (input === "final" || input.includes("终裁")) return "arbiter";
    if (input.includes("互审")) return "review";
    if (input.includes("追问")) return "followup";
    return "draft";
  }
  const tag = String(input.roleTag || input.stage || input.stageId || input.trigger || "");
  if (tag === "final" || tag === "arbiter" || tag === "upgrade") return "arbiter";
  if (tag === "review") return "review";
  if (tag === "followup") return "followup";
  if (tag === "draft" || tag === "panel") return "draft";
  const tier = String(input.tier || "");
  if (tier.includes("终裁")) return "arbiter";
  if (tier.includes("互审")) return "review";
  if (tier.includes("追问")) return "followup";
  return "draft";
}

function stageLabelOf(id) {
  if (id === "followup") return "多轮追问";
  return STAGE_BY_ID[id]?.title || "独立取证";
}

function shortStageLabel(id) {
  if (id === "followup") return "追问";
  return STAGE_BY_ID[id]?.short || "取证";
}

function statusTone(status) {
  if (status === "running") return "live";
  if (status === "error" || status === "failed") return "error";
  if (status === "interrupted" || status === "aborted" || status === "degraded") return "warn";
  if (status === "completed" || status === "done" || status === "timeout" || status === "max-steps" || status === "max-tokens") {
    return "ok";
  }
  return "muted";
}

function isConfiguredExpert(expert) {
  return Boolean(expert && isNonEmptyString(expert.provider) && isNonEmptyString(expert.model));
}

function expertKey(expert) {
  if (!isConfiguredExpert(expert)) return "";
  return `${expert.provider.trim()}/${expert.model.trim()}`;
}

function routeOf(expert, unsetText = "（未配置）") {
  return expertKey(expert) || unsetText;
}

function sameRoute(a, b) {
  const ka = expertKey(a);
  return Boolean(ka) && ka === expertKey(b);
}

function hasRoster(cfg) {
  return Boolean(cfg && Array.isArray(cfg.panelists) && cfg.panelists.some(isConfiguredExpert));
}

function resolveEffectiveRoles(cfg = {}) {
  const panelists = Array.isArray(cfg.panelists) ? cfg.panelists.filter(isConfiguredExpert) : [];
  const firstPanelist = panelists[0];
  const explicitFinal = isConfiguredExpert(cfg.finalExpert) ? cfg.finalExpert : undefined;
  const explicitReviewer = isConfiguredExpert(cfg.reviewer) ? cfg.reviewer : undefined;
  const finalAuto = cfg.finalAuto === true || !explicitFinal;
  const reviewerAuto = cfg.reviewerAuto === true || !explicitReviewer;
  const finalExpert = finalAuto ? firstPanelist : explicitFinal || firstPanelist;
  const reviewer = reviewerAuto ? firstPanelist || finalExpert : explicitReviewer || firstPanelist || finalExpert;
  const workerModel = isConfiguredExpert(cfg.workerModel) ? cfg.workerModel : null;
  return { panelists, firstPanelist, finalAuto, reviewerAuto, finalExpert, reviewer, workerModel };
}

function sanitizeExpert(raw, fallback) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return fallback;
  const provider = isNonEmptyString(raw.provider) ? raw.provider.trim() : fallback?.provider;
  const model = isNonEmptyString(raw.model) ? raw.model.trim() : fallback?.model;
  if (!provider || !model) return fallback;
  const label = isNonEmptyString(raw.label)
    ? raw.label.trim()
    : fallback?.label || model.split("/").pop() || model;
  const out = { label, provider, model };
  if (isNonEmptyString(raw.reasoningEffort)) {
    out.reasoningEffort = raw.reasoningEffort.trim();
  }
  return out;
}

/**
 * 显式清空（null / 空对象 / 全部字段均为空字符串）与「字段未传 / 畸形补丁」必须区分：
 * 前者表示「跟随第一位 / 不指定」，后者表示「保持原值」。
 */
function isClearingExpertPatch(raw) {
  if (raw === null) return true;
  if (typeof raw !== "object" || Array.isArray(raw)) return false;
  const keys = Object.keys(raw);
  if (keys.length === 0) return true;
  const allowed = new Set(["label", "provider", "model", "reasoningEffort"]);
  if (keys.some((key) => !allowed.has(key))) return false;
  for (const key of keys) {
    if (typeof raw[key] !== "string") return false;
  }
  return (
    !isNonEmptyString(raw.label) &&
    !isNonEmptyString(raw.provider) &&
    !isNonEmptyString(raw.model) &&
    !isNonEmptyString(raw.reasoningEffort)
  );
}

function normalizeConfig(raw = {}) {
  const cfg = typeof raw === "object" && raw !== null ? raw : {};
  const configuredFinal = sanitizeExpert(cfg.finalExpert, undefined);
  const configuredReviewer = sanitizeExpert(cfg.reviewer, undefined);
  const configuredPanelists = Array.isArray(cfg.panelists)
    ? cfg.panelists
        .map((entry, index) => sanitizeExpert(entry, { label: `专家 ${index + 1}`, provider: "", model: "" }))
        .filter(isConfiguredExpert)
    : [];

  // 取证阵容 panelists 是唯一阵容事实源；不再从 finalExpert 反向构造取证阵容。
  const panelists = configuredPanelists;
  const finalAuto = cfg.finalAuto === true || !configuredFinal;
  const reviewerAuto = cfg.reviewerAuto === true || !configuredReviewer;
  const firstPanelist = panelists[0];
  const finalExpert = finalAuto
    ? firstPanelist ?? unconfiguredExpert("终裁专家")
    : configuredFinal ?? firstPanelist ?? unconfiguredExpert("终裁专家");
  const reviewer = reviewerAuto
    ? firstPanelist ?? (isConfiguredExpert(finalExpert) ? finalExpert : unconfiguredExpert("互审官"))
    : configuredReviewer ?? firstPanelist ?? finalExpert;

  return {
    finalExpert,
    finalAuto,
    reviewerAuto,
    workerModel: sanitizeExpert(cfg.workerModel, undefined) ?? null,
    panelists,
    reviewer,
    // 并行取证数 = 已启用专家数（单一事实源）
    maxPanelists: Math.max(1, panelists.length),
    // 多轮评审是唯一流程：交叉互审恒开启
    crossReview: true,
    enableArbiter: cfg.enableArbiter !== false,
    defaultContextMode: "digest",
    requireApproval: cfg.requireApproval !== false,
    approvalTimeoutSeconds: BUDGET.APPROVAL_TIMEOUT_S,
    maxDigestEvents: BUDGET.MAX_DIGEST_EVENTS,
    maxStepsPerExpert: clampSteps(cfg.maxStepsPerExpert, BUDGET.DEFAULT_STEPS),
    expertTimeoutSeconds: clampTimeoutSeconds(cfg.expertTimeoutSeconds, BUDGET.DEFAULT_TIMEOUT_S),
  };
}

function applySettingsPatch(config, patch) {
  if (!patch || typeof patch !== "object") return config;
  if (typeof patch.enableArbiter === "boolean") {
    config.enableArbiter = patch.enableArbiter;
  }
  // 先落取证阵容：终裁 / 互审的「跟随第一位」需要读到最新的第一位。
  if (Array.isArray(patch.panelists)) {
    const cleaned = patch.panelists
      .map((item, idx) => sanitizeExpert(item, { label: `专家 ${idx + 1}`, provider: "", model: "" }))
      .filter(isConfiguredExpert);
    if (cleaned.length > 0) config.panelists = cleaned;
    else if (patch.panelists.length === 0) config.panelists = [];
    config.maxPanelists = Math.max(1, Array.isArray(config.panelists) ? config.panelists.length : 1);
  }
  const firstPanelist = Array.isArray(config.panelists) ? config.panelists[0] : undefined;
  if (typeof patch.finalAuto === "boolean") config.finalAuto = patch.finalAuto;
  if (typeof patch.reviewerAuto === "boolean") config.reviewerAuto = patch.reviewerAuto;
  if (patch.finalExpert !== undefined) {
    if (isClearingExpertPatch(patch.finalExpert)) {
      config.finalAuto = true;
    } else {
      const next = sanitizeExpert(patch.finalExpert, config.finalExpert);
      config.finalAuto = false;
      if (next) config.finalExpert = next;
    }
  }
  if (config.finalAuto) {
    config.finalExpert = firstPanelist ?? unconfiguredExpert("终裁专家");
  }
  if (patch.workerModel !== undefined) {
    config.workerModel = isClearingExpertPatch(patch.workerModel)
      ? null
      : sanitizeExpert(patch.workerModel, config.workerModel) ?? null;
  }
  if (patch.reviewer !== undefined) {
    if (isClearingExpertPatch(patch.reviewer)) {
      config.reviewerAuto = true;
    } else {
      const next = sanitizeExpert(patch.reviewer, config.reviewer);
      config.reviewerAuto = false;
      if (next) config.reviewer = next;
    }
  }
  if (config.reviewerAuto) {
    const configuredFinal = isConfiguredExpert(config.finalExpert) ? config.finalExpert : undefined;
    config.reviewer = firstPanelist ?? configuredFinal ?? unconfiguredExpert("互审官");
  }
  if (typeof patch.requireApproval === "boolean") {
    config.requireApproval = patch.requireApproval;
  }
  if (Number.isInteger(patch.maxStepsPerExpert) && patch.maxStepsPerExpert >= BUDGET.MIN_STEPS && patch.maxStepsPerExpert <= BUDGET.MAX_STEPS) {
    config.maxStepsPerExpert = patch.maxStepsPerExpert;
  }
  if (Number.isInteger(patch.expertTimeoutSeconds) && patch.expertTimeoutSeconds >= BUDGET.MIN_TIMEOUT_S && patch.expertTimeoutSeconds <= BUDGET.MAX_TIMEOUT_S) {
    config.expertTimeoutSeconds = patch.expertTimeoutSeconds;
  }
  return config;
}

function buildSavePayload(rawCfg) {
  const next = normalizeConfig(rawCfg);
  const emptySlot = { label: "", provider: "", model: "" };
  return {
    enableArbiter: next.enableArbiter !== false,
    requireApproval: next.requireApproval !== false,
    maxStepsPerExpert: next.maxStepsPerExpert,
    expertTimeoutSeconds: next.expertTimeoutSeconds,
    panelists: next.panelists,
    finalAuto: next.finalAuto === true,
    finalExpert: !next.finalAuto && isConfiguredExpert(next.finalExpert) ? next.finalExpert : emptySlot,
    reviewerAuto: next.reviewerAuto === true,
    reviewer: !next.reviewerAuto && isConfiguredExpert(next.reviewer) ? next.reviewer : emptySlot,
    workerModel: isConfiguredExpert(next.workerModel) ? next.workerModel : null,
  };
}

function extractFailoverEvents(record) {
  if (!record || typeof record !== "object") return [];
  if (Array.isArray(record.failoverHistory) && record.failoverHistory.length > 0) {
    return record.failoverHistory.filter(Boolean);
  }
  return record.failover ? [record.failover] : [];
}

function failoverEventKey(event) {
  if (!event || !event.from || !event.to) return "";
  return `${event.from}->${event.to}@${event.at || ""}`;
}

function dedupeFailoverEvents(records) {
  const seen = new Set();
  const out = [];
  for (const record of Array.isArray(records) ? records : []) {
    for (const event of extractFailoverEvents(record)) {
      const key = failoverEventKey(event);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      out.push(event);
    }
  }
  return out;
}

function countFailovers(records) {
  return dedupeFailoverEvents(records).length;
}

/**
 * 唯一权威的阶段状态机（前后端共用）：
 * 追踪多跳路由灾备链，只有链条终点拿到有效结论才算「已恢复」；
 * 单专家未恢复失败判 failed，多专家部分成功判 degraded，手动收尾判 interrupted。
 */
function computeStageState(items, optional = false) {
  const list = Array.isArray(items) ? items : [];
  if (list.length === 0) return optional ? "skipped" : "pending";
  const statusOf = (item) => item?.status || item?.activity || "completed";
  if (list.some((item) => statusOf(item) === "running")) return "running";

  const concluded = (item) => {
    if (item?.emptyConclusion === true) return false;
    return CONCLUDED_STATUSES.has(statusOf(item));
  };
  const routeKey = (item) => item?.expertRoute || item?.route || "";

  const edges = new Map();
  for (const item of list) {
    for (const event of extractFailoverEvents(item)) {
      if (!event?.from || !event?.to) continue;
      let nexts = edges.get(event.from);
      if (!nexts) {
        nexts = new Set();
        edges.set(event.from, nexts);
      }
      nexts.add(event.to);
    }
  }
  const concludedRoutes = new Set(list.filter(concluded).map(routeKey).filter(Boolean));
  const recovered = (item) => {
    if (concluded(item)) return false;
    const sources = extractFailoverEvents(item).filter((event) => event?.role === "source" && event.from && event.to);
    if (sources.length === 0) return false;
    const start = sources[sources.length - 1].to;
    const visited = new Set([routeKey(item)]);
    const queue = [start];
    while (queue.length > 0) {
      const route = queue.shift();
      if (!route || visited.has(route)) continue;
      visited.add(route);
      if (concludedRoutes.has(route)) return true;
      const nexts = edges.get(route);
      if (nexts) {
        for (const next of nexts) queue.push(next);
      }
    }
    return false;
  };

  const active = list.filter((item) => !recovered(item));
  if (active.length === 0) return "done";
  const doneCount = active.filter(concluded).length;
  if (doneCount === active.length) return "done";
  if (doneCount > 0) return "degraded";
  if (active.every((item) => statusOf(item) === "error")) return "failed";
  if (active.some((item) => statusOf(item) === "interrupted")) return "interrupted";
  return "degraded";
}

function rosterSetupHint(config, commandName = "expert") {
  if (hasRoster(config)) return null;
  return (
    `DSH 专家团还没有配置阵容：请打开「设置 → DSH 专家团 → 设置」，用宿主模型选择器至少选一位取证专家` +
    `（目录与「新会话窗口」选模型同源）；只想先看有哪些路由也可以执行 \`/${commandName} routes\`。仓库不预置任何默认模型。`
  );
}

function rosterLines(config) {
  const panelists = Array.isArray(config?.panelists) ? config.panelists.filter(isConfiguredExpert) : [];
  const lines =
    panelists.length > 0
      ? panelists.map(
          (expert, index) =>
            `${index + 1}. ${expert.label} — \`${routeOf(expert)}\`` +
            (expert.reasoningEffort ? ` (effort: ${expert.reasoningEffort})` : ""),
        )
      : ["（未配置取证专家）"];
  const finalExpert = config?.finalExpert ?? unconfiguredExpert("终裁专家");
  lines.push(
    `★ 终裁：${finalExpert.label} — \`${routeOf(finalExpert)}\`` +
      (finalExpert.reasoningEffort ? ` (effort: ${finalExpert.reasoningEffort})` : ""),
  );
  return lines;
}

function isValidChildId(childId) {
  return (
    typeof childId === "string" &&
    childId.length > 0 &&
    childId.length <= 128 &&
    childId !== "." &&
    /^[A-Za-z0-9._-]+$/.test(childId) &&
    !childId.includes("..")
  );
}

/* ═══ src/client/i18n.js ═══ */
/**
 * DSH client locale namespace owned by this plugin.
 * DSH's `ctx.locale` registry requires both baseline dictionaries (`zh` and
 * `en`); keys are the Chinese source strings so a missing translation still
 * renders readable copy instead of a raw key.
 */
const I18N_NS = 'expert-panel';

const EN = {
  'DSH 专家团': 'DSH Expert Panel',
  'DSH 专家团视图': 'DSH Expert Panel view',
  '本地阵容尚未同步到宿主': "The local roster hasn't synced to the host yet",
  '同步失败': 'Sync failed',
  '本地阵容尚未同步到宿主；可在设置页点「重试」。':
    "The local roster hasn't synced to the host yet. Use Retry on the Settings page.",
  '无法连接宿主': 'Cannot reach the host',
  '当前与宿主断连，恢复后即可发起评审。':
    'Disconnected from the host. You can start a review once the connection recovers.',
  '当前没有在线会话；先打开一个对话，或直接输入 @专家。':
    'No session is online. Open a conversation first, or type @Expert directly.',
  '已有评审在运行；先收尾或等它结束。':
    'A review is already running. Wrap it up or wait for it to finish.',
  '已发起评审': 'Review started',
  '未能发起评审': 'Could not start the review',
  '当前会话不在线，无法从面板追问。':
    "The current session is offline; you can't follow up from the panel.",
  '已发送追问': 'Follow-up sent',
  '追问未发送': 'Follow-up not sent',
  '已发送收尾信号；专家会汇总现有证据并释放主会话。':
    'Wrap-up signal sent. Experts will summarize the evidence they have and release the main session.',
  '收尾请求失败': 'Wrap-up request failed',
  '已发送全部收尾信号。': 'Wrap-up signal sent to all experts.',
  '全部收尾失败': 'Could not wrap up all experts',
  '未连接到 DSH 宿主；恢复后会自动刷新阵容与评审进度。':
    'Not connected to the DSH host. The roster and review progress refresh automatically when it recovers.',
  '先选至少 1 位取证专家；系统不会预置任何模型。':
    'Select at least one evidence expert first; the system presets no models.',
  '{count} 个评审批次进行中 · 步数与有效工时收口保护已开启':
    '{count} review batch(es) running · step and active-work wrap-up guards are on',
  '① 独立取证 → ② 交叉互审 → ③ 终裁定稿':
    '① Independent evidence → ② Cross-review → ③ Arbiter verdict',
  '① 独立取证 → ② 交叉互审（终裁已关闭）':
    '① Independent evidence → ② Cross-review (arbiter off)',
  '本会话': 'This session',
  '全部': 'All',
  '运行': 'Runs',
  '设置': 'Settings',
  '暂无在线会话；先打开一个对话，或在对话里直接输入 @专家。':
    'No session is online. Open a conversation, or type @Expert directly in the chat.',
  '评审记录范围': 'Review history scope',
  '历史记录': 'History',
  '运行中的批次不计入历史': 'Running batches are not counted in history',
  '显示更早的 {count} 条（剩余 {remaining} 条）':
    'Show {count} earlier (remaining: {remaining})',

  '宿主没有提供模型目录': 'The host did not provide a model catalog',
  '宿主模型目录读取失败': 'Could not read the host model catalog',
  '宿主还没有返回任何模型': 'The host has not returned any models yet',
  '需要宿主启用 @deepseek-ai/dsh-client-ui-model-selection。启用后这里会自动列出与新会话窗口同源的模型。':
    'Enable @deepseek-ai/dsh-client-ui-model-selection on the host. This list will then mirror the new-session model picker.',
  '修好 DSH 的 provider 配置后，点「重新加载模型目录」。':
    'Fix the DSH provider configuration, then choose Reload model catalog.',
  '先在 DSH 设置里配置 provider / 模型凭据，再回来点「重新加载模型目录」。':
    'Configure provider/model credentials in DSH Settings first, then come back and choose Reload model catalog.',
  '重新加载模型目录': 'Reload model catalog',
  '先组一支能互相挑刺的队伍': 'Build a team that challenges each other',
  '至少选 1 位取证专家。系统会自动编排 ':
    'Select at least one evidence expert. The system will orchestrate ',
  '① 独立取证': '① Independent evidence',
  '② 交叉互审': '② Cross-review',
  '（终裁已关闭）': ' (arbiter off)',
  '③ 终裁定稿': '③ Arbiter verdict',
  '选 2–3 位不同模型，盲区更少': 'Pick 2–3 different models to shrink blind spots',
  '默认由第一位取证专家承担': 'The first evidence expert handles this by default',
  '终裁可在设置关闭，只跑前两轮':
    'You can turn the arbiter off in Settings and run only the first two stages',
  '已关闭，只跑前两轮': 'Off; only the first two stages run',
  '选择专家阵容': 'Choose expert roster',
  '正在读取宿主模型目录…': 'Reading the host model catalog…',
  '已发现 {count} 个可选模型': 'Found {count} selectable models',
  '仓库不预置任何模型；未配置时 /expert 与 @专家 都不会启动。':
    'The repository presets no models; without a roster, /expert and @Expert start nothing.',
  '至少保留 1 位取证专家': 'Keep at least one evidence expert',
  '点击移出取证阵容': 'Click to remove from the evidence roster',
  '点击加入取证阵容': 'Click to add to the evidence roster',
  '至少保留 1 位': 'Keep at least one',
  '顺序决定默认互审/终裁与灾备优先级':
    'Order sets the default reviewer/arbiter and failover priority',
  '将 {label} 上移至 #{order}': 'Move {label} up to #{order}',
  '上移至 #{order}（提升默认互审/终裁与灾备优先级）':
    'Move up to #{order} (raises default reviewer/arbiter and failover priority)',
  '当前配置（宿主目录里没有）': 'Current configuration (missing from the host catalog)',
  '{count} 位取证 · 并行': '{count} evidence expert(s) · parallel',
  '搜索模型或 provider': 'Search models or providers',
  '清除搜索': 'Clear search',
  '没有匹配的模型。': 'No matching models.',
  '未勾选的模型不参与独立取证；勾选多位时可点 ↑ 调整 #1 优先级。至少保留 1 位取证专家。':
    'Unchecked models do not join evidence gathering. With several selected, use ↑ to change #1 priority. Keep at least one evidence expert.',
  '等待宿主提供模型目录…': 'Waiting for the host model catalog…',
  '跟随第一位取证专家': 'Follow the first evidence expert',
  '不指定': 'Not specified',
  '{label}（当前配置，宿主目录里没有）':
    '{label} (current configuration, missing from the host catalog)',
  '{title}推理档位': '{title} reasoning effort',
  '推理：默认': 'Effort: default',
  '推理：{name}': 'Effort: {name}',
  '推理：{effort}（当前值）': 'Effort: {effort} (current value)',
  '当前自动使用：{label}（{route}）': 'Currently automatic: {label} ({route})',
  '还没有取证阵容；先在 ① 里选至少 1 位。':
    'No evidence roster yet; select at least one model in ①.',
  '当前：{route}': 'Current: {route}',
  '不指定时，指派单会写「当前会话模型」。':
    'When unspecified, the dispatch says “current session model”.',
  '单次专家步数预算 · 当前 {steps} 步': 'Per-expert step budget · currently {steps} steps',
  '{value} 步': '{value} steps',
  '{percent}% 开始提示收口': '{percent}% wrap-up nudge',
  '100% 锁定工具': '100% tool lock',
  '{percent}% 提示收口': '{percent}% wrap-up nudge',
  '100% 锁工具': '100% tool lock',
  '达到 {percent}% 时注入收口提示；达到 100% 时锁定取证类工具，只允许输出结论。':
    'At {percent}% a wrap-up nudge is injected; at 100% evidence tools lock and only the conclusion can be written.',
  '单次有效工时上限 · 当前 {minutes} 分钟': 'Per-expert active-work limit · currently {minutes} min',
  '{minutes} 分钟': '{minutes} min',
  '有效工时 {percent}% 锁定工具': 'Active work {percent}% tool lock',
  '{percent}% 锁工具': '{percent}% tool lock',
  '有效工时不含工具执行等待；达到 {percent}% 时置位收口锁，强制专家先输出结论。':
    'Active work excludes tool wait time; at {percent}% the wrap-up lock forces experts to write a conclusion first.',
  '。': '.',
  '独立取证': 'Independent evidence',
  '取证': 'Evidence',
  '进行中': 'Running',
  '已完成': 'Completed',
  '完成': 'Done',
  '部分完成': 'Partially complete',
  '超时收口': 'Timed out',
  '步数收口': 'Step limit',
  '上限收口': 'Token limit',
  '等待': 'Waiting',
  '多位专家并行只读核查代码与证据':
    'Several experts inspect code and evidence in parallel, read-only',
  '挑刺、推翻错误假设并收敛方案':
    'Challenge claims, overturn wrong assumptions, and converge on a plan',
  '输出可直接执行的《裁决与后续工作部署指派单》':
    'Issue an executable verdict and work dispatch',
  '{count} 位 · {first}{etc}': '{count} expert(s) · {first}{etc}',
  ' 等': ' et al.',
  '未配置': 'Not configured',
  '交叉互审': 'Cross-review',
  '终裁定稿': 'Arbiter verdict',
  '已关闭': 'Off',
  '调整自动同步到宿主，下一轮评审立即生效。':
    'Changes sync to the host automatically and apply to the next review.',
  '至少选 1 位取证专家；未配置前不会启动任何模型。':
    'Select at least one evidence expert; no model starts before that.',
  '取证阵容': 'Evidence roster',
  '并行独立取证，只读；数量等于并行数。顺序决定默认互审/终裁与灾备优先级。':
    'Parallel independent evidence, read-only; the count equals the parallel width. Order sets the default reviewer/arbiter and failover priority.',
  '必填': 'Required',
  '固定开启。互审官逐条核对证据、推翻错误结论，收敛出唯一执行方案。':
    'Always on. The reviewer checks every claim, overturns wrong conclusions, and converges on one plan.',
  '互审官': 'Reviewer',
  '只读 · 单轮 · 严格防卡死': 'Read-only · one round · hang-proof',
  '跟随第一位取证专家（{label}）': 'Follow the first evidence expert ({label})',
  '终裁专家最终把关，并下发《裁决与后续工作部署指派单》。':
    'The arbiter makes the final call and issues the verdict and work dispatch.',
  '启用终裁专家': 'Enable arbiter',
  '互审收敛后，再由终裁专家定稿': 'After cross-review converges, the arbiter finalizes',
  '关闭后，互审结果直接作为最终指派单':
    'When off, the cross-review result becomes the final dispatch',
  '终裁专家': 'Arbiter',
  '可写 · 步数与有效工时双熔断': 'Can write · step and active-work circuit breakers',
  '终裁已关闭：流程只跑 ① 独立取证 → ② 交叉互审，更快更省。':
    'Arbiter off: only ① independent evidence → ② cross-review run; faster and cheaper.',
  '日常主力（可选）': 'Daily main model (optional)',
  '指派单的回交目标；不改变流水线执行。':
    'Hand-back target for the dispatch; does not change pipeline execution.',
  '日常主力模型': 'Daily main model',
  '仅用于指派单抬头与交接口径': 'Only used in the dispatch header and hand-off wording',
  '不指定（使用当前会话模型）': 'Not specified (use the current session model)',
  '门禁与收口': 'Approval & wrap-up',
  '系统用硬性预算保证每次召唤都有结论，不会无限跑下去。':
    'Hard budgets guarantee every summon reaches a conclusion instead of running forever.',
  '启动前人工确认': 'Ask for approval before starting',
  '主力模型主动申请时，弹一次极简确认卡；你手动 /expert 不弹':
    'When the main model requests the panel, show one minimal confirmation card; manual /expert does not prompt',
  '召唤即刻执行，零弹窗（更省事，也更容易误触）':
    'Run immediately with no prompt (fewer clicks, easier to trigger by accident)',
  '未配置阵容时，/expert、@专家 与 consult_expert_panel 都不会启动任何模型。':
    'Without a roster, /expert, @Expert, and consult_expert_panel start no models.',

  ' · {count} 位': ' · {count} expert(s)',
  '{label} 等 {count} 位': '{label} et al. ({count})',
  '专家': 'Expert',
  ' · {count} 灾备': ' · {count} failover(s)',
  ' · 只跑前两轮': ' · first two stages only',
  '当前会话还没有评审记录': 'No reviews in this session yet',
  '还没有评审记录': 'No reviews yet',
  '在上方输入问题即可开始，或在对话里直接说「@专家 帮我看看」。':
    'Type a question above to start, or say “@Expert take a look” in the chat.',
  '遇到复杂排障或方案分歧时，随时在上方发起；结论会自动沉淀在这里。':
    'Start one above whenever debugging gets complex or a plan is disputed; conclusions land here automatically.',
  '查看全部 {count} 条记录': 'View all {count} records',
  '概览': 'Overview',
  ' 次评审': ' review(s)',
  ' 步': ' steps',
  ' 次灾备': ' failovers',
  '发起一次多轮评审': 'Start a multi-round review',
  '打开设置调整阵容': 'Open Settings to adjust the roster',
  '① {count} 位取证': '① {count} evidence',
  '② {label}': '② {label}',
  '③ {label}': '③ {label}',
  '终裁已关闭': 'Arbiter off',
  '描述卡点、报错或方案分歧；也可以在对话里直接说「@专家 帮我看看」…':
    'Describe the blocker, error, or disputed plan; you can also say “@Expert take a look” in the chat…',
  '描述要评审的问题': 'Describe the problem to review',
  '@专家 ': '@Expert ',
  '复制 @专家': 'Copy @Expert',
  '已复制': 'Copied',
  '已复制「@专家 」，粘贴到对话输入框即可。':
    'Copied “@Expert ”; paste it into the chat input.',
  '发起中…': 'Starting…',
  '发起评审': 'Start review',
  'Enter 发起至「{title}」· Shift+Enter 换行 · 含步数与有效工时收口保护':
    'Enter to start in “{title}” · Shift+Enter for a new line · step and active-work wrap-up guards on',
  'Enter 发起 · Shift+Enter 换行 · 全程有步数与有效工时收口保护':
    'Enter to start · Shift+Enter for a new line · step and active-work wrap-up guards throughout',
  '目标会话': 'Target session',
  '选择发起评审的目标会话': 'Choose the target session for the review',
  '准备中': 'Preparing',
  '评审进行中 · {count} 个批次': 'Review in progress · {count} batch(es)',
  '{stage} · 已运行 {duration} · 预算与收口保护已开启':
    '{stage} · running for {duration} · budgets and wrap-up guards on',
  '查看进度': 'View progress',
  '全部收尾': 'Wrap up all',
  '停止所有运行中的专家，已产出的证据会保留并汇总。':
    'Stop all running experts; evidence already produced is kept and summarized.',
  '原路由 {from} 首步无输出（{reason}），已自动切换至 {to}':
    'Original route {from} produced no output on its first step ({reason}); switched automatically to {to}',
  '失败': 'Failed',
  '已收尾': 'Wrapped up',
  '已完成': 'Completed',
  '路由灾备': 'Route failover',
  '接替 {route}': 'Takes over from {route}',
  '原路由失败': 'Original route failed',
  '→ {route} 接替': '→ {route} takes over',
  '收尾中：{tool}': 'Wrapping up: {tool}',
  '正在收口': 'Wrapping up',
  '推理中': 'Reasoning',
  '步数': 'Steps',
  '{value} / {max} 步': '{value} / {max} steps',
  '60% 提示收口 · 100% 锁定工具': '60% wrap-up nudge · 100% tool lock',
  '有效工时': 'Active work',
  '70% 锁工具': '70% tool lock',
  '有效工时不含工具等待 · 70% 锁定工具':
    'Active work excludes tool wait · 70% tool lock',
  '步数已达上限，正在收口': 'Step budget reached; wrapping up',
  '有效工时已达 70%，正在收口': 'Active work reached 70%; wrapping up',
  '{steps} 步': '{steps} steps',
  '打开 {label} 子会话': 'Open {label} child session',
  '原路由 {label} 首步无输出（{reason}）':
    'Original route {label} produced no output on its first step ({reason})',
  '查看原路由轨迹': 'View original route trail',
  '选择追问对象': 'Choose follow-up target',
  '向 {label} 补充约束或追问（Enter 发送，Esc 取消）':
    'Add constraints or follow up with {label} (Enter to send, Esc to cancel)',
  '补充约束或追问本次评审（Enter 发送，Esc 取消）':
    'Add constraints or follow up on this review (Enter to send, Esc to cancel)',
  '输入追问内容': 'Enter follow-up text',
  '发送中…': 'Sending…',
  '发送追问': 'Send follow-up',
  '取消': 'Cancel',
  '裁决': 'Verdict',
  '轨迹': 'Trail',
  '任务单': 'Dispatch',
  '重试': 'Retry',
  '多轮追问': 'Multi-round follow-up',
  '多轮评审': 'Multi-round review',
  '评审进行中 · {stage}': 'Review in progress · {stage}',
  '评审中断': 'Review interrupted',
  '评审已收尾': 'Review wrapped up',
  '评审完成 · 部分专家失败': 'Review complete · some experts failed',
  '追问完成': 'Follow-up complete',
  '评审完成': 'Review complete',
  '刚刚': 'Just now',
  '{count} 步': '{count} steps',
  '{count} 次灾备': '{count} failover(s)',
  '无法读取子会话轨迹': 'Could not read the child session trail',
  '发送失败，内容已保留；可重试或打开子会话继续。':
    'Send failed; your text is preserved. Retry or open the child session to continue.',
  '{done}/{total} 位已产出结论{failed}':
    '{done}/{total} expert(s) produced conclusions{failed}',
  '，{count} 位失败': ', {count} failed',
  '，其余未完成': ', the rest did not finish',
  '；{stage}基于现有材料完成。': '; {stage} completed from the available material.',
  '终裁': 'arbiter',
  '汇总': 'summary',
  '打开 {label} 会话': 'Open {label} session',
  '打开{stage}会话': 'Open {stage} session',
  '{count} 位专家': '{count} expert(s)',
  '所属主会话：{title}': 'Parent session: {title}',
  '其他会话': 'Other session',
  '追问结论': 'Follow-up conclusion',
  '裁决与指派单': 'Verdict & dispatch',
  '展开完整指派单': 'Expand full dispatch',
  '本轮未产出正式正文，以上为推理摘要兜底。':
    'No formal prose was produced this round; the reasoning summary above is the fallback.',
  '评审中断，未生成指派单；可查看轨迹排查原因。':
    'Review interrupted; no dispatch was generated. Check the trail for the cause.',
  '本次评审还没有可展示的正文。': 'This review has no displayable prose yet.',
  '有专家已收尾但未产出正式正文，已保留推理摘要。':
    'An expert wrapped up without formal prose; the reasoning summary is preserved.',
  '评审详情': 'Review details',
  '还没有可展示的裁决正文。': 'No verdict prose to display yet.',
  '选择专家轨迹': 'Choose an expert trail',
  '{label} 的结论': "{label}'s conclusion",
  '修改文件': 'Modified files',
  '这次子会话没有记录到工具调用。': 'This child session recorded no tool calls.',
  '原始委派任务单': 'Original delegation prompt',
  '复制任务单': 'Copy dispatch',
  '没有记录到原始任务单。': 'No original dispatch was recorded.',
  '提前收尾': 'Wrap up early',
  '停止剩余取证，并用已产出的证据汇总。':
    'Stop the remaining evidence work and summarize what has been produced.',
  '收起追问': 'Hide follow-up',
  '追问': 'Follow up',
  '复制结论': 'Copy conclusion',
  '复制指派单': 'Copy dispatch',
  '重新发起': 'Start again',
  '收起详情': 'Hide details',
  '查看详情与轨迹': 'View details & trail',
  '查看轨迹': 'View trail',

  '{count} 分钟前': '{count} min ago',
  '今天 {time}': 'Today {time}',
  '复制': 'Copy',
  '复制失败，请手动选择文本': 'Copy failed; select the text manually',
  '确认收尾': 'Confirm wrap-up',
  '收尾中…': 'Wrapping up…',
  '确认': 'Confirm',
  '改动自动保存': 'Changes save automatically',
  '正在同步…': 'Syncing…',
  '已同步{time}': 'Synced{time}',
  '关闭提示': 'Dismiss',
  '未连接到 DSH 宿主': 'Not connected to the DSH host',
  '暂时无法读取评审进度或同步设置，请确认宿主服务运行中。':
    "Can't read review progress or sync settings right now. Make sure the host service is running.",
  '重新连接': 'Reconnect',
  '无法读取阵容与评审进度。连接恢复后会自动刷新；已保存的本地阵容不会丢失。':
    "Can't read the roster or review progress. They refresh automatically when the connection recovers; your saved local roster is not lost.",
  '已锁工具': 'Tools locked',
  '已触发收口锁': 'Wrap-up lock engaged',

  '请求超时，请稍后重试': 'Request timed out; try again shortly',
  '互审': 'Review',
  '历史会话': 'Past session',
};

/** Chinese dictionary is the key-set source of truth (identity values). */
const ZH = Object.freeze(
  Object.fromEntries(Object.keys(EN).map((key) => [key, key])),
);
const EN_DICT = Object.freeze(EN);

const I18nContext = React.createContext ? React.createContext(null) : null;

function formatTemplate(template, params) {
  const source = String(template ?? '');
  if (!params || typeof params !== 'object') return source;
  return source.replace(/\{(\w+)\}/g, (match, key) =>
    Object.prototype.hasOwnProperty.call(params, key) ? String(params[key]) : match,
  );
}

/** Build the translate function bound to this plugin's namespace. */
function createTranslator(locale) {
  let bound = null;
  try {
    if (locale && typeof locale.bind === 'function') bound = locale.bind(I18N_NS);
  } catch {
    bound = null;
  }
  return (key, params) => {
    if (bound) {
      try {
        return bound(key, params);
      } catch {
        /* fall through to the local template */
      }
    }
    return formatTemplate(key, params);
  };
}

let defaultTranslator = (key, params) => formatTemplate(key, params);

function setDefaultTranslator(translator) {
  defaultTranslator = typeof translator === 'function' ? translator : defaultTranslator;
}

/** Translate outside a React tree (errors created in host-facing helpers). */
function translate(key, params) {
  return defaultTranslator(key, params);
}

/** Translate inside a slot-rendered tree; the provider carries the live `t`. */
function useT() {
  const inherited = I18nContext && React.useContext ? React.useContext(I18nContext) : null;
  return inherited || defaultTranslator;
}

function I18nProvider({ t, children }) {
  if (!I18nContext) return children;
  return h(I18nContext.Provider, { value: typeof t === 'function' ? t : defaultTranslator }, children);
}

/**
 * Register this plugin's dictionaries with DSH's locale service. The caller
 * owns the returned disposer through `ctx.effect`.
 */
function registerI18n(ctx) {
  if (!ctx || !ctx.locale || typeof ctx.locale.register !== 'function') return () => {};
  return ctx.locale.register(I18N_NS, { zh: ZH, en: EN_DICT });
}

/* ═══ src/client/host.js ═══ */
const STORAGE_SLOT = 'expert-panel-ui-state-v3';

/**
 * 宿主 `modelDirectories` 服务（由 @deepseek-ai/dsh-client-ui-model-selection 提供）。
 * 设置页与「新会话窗口」读同一份目录；插件不维护自己的模型清单。
 */
let hostModelService = null;
let hostModelResolved = false;
const hostModelListeners = new Set();

function setHostModelService(service) {
  hostModelService = service || null;
  hostModelResolved = true;
  for (const listener of [...hostModelListeners]) {
    try {
      listener();
    } catch {
      /* 单个订阅者异常不影响其他订阅者 */
    }
  }
}

function useHostModelCatalog() {
  const [state, setState] = React.useState({ status: 'loading', groups: [], failures: [], error: '' });
  const [service, setService] = React.useState(() => hostModelService);

  // Stay subscribed for the lifetime of the hook so late injection or host
  // service hot-swap always updates the catalog cleanly without flashing 'unavailable'.
  React.useEffect(() => {
    setService(hostModelService);
    return subscribeHostModel(() => setService(hostModelService));
  }, []);

  React.useEffect(() => {
    const catalog = service && service.catalog;
    if (!catalog || typeof catalog.load !== 'function' || !catalog.store || typeof catalog.store.getSnapshot !== 'function') {
      if (hostModelResolved || service !== null) {
        setState({ status: 'unavailable', groups: [], failures: [], error: '' });
        return undefined;
      }
      // Give host inject() a brief grace window before marking catalog unavailable.
      setState((prev) => (prev.status === 'loading' ? prev : { status: 'loading', groups: [], failures: [], error: '' }));
      const graceTimer = setTimeout(() => {
        if (!hostModelService) {
          setState({ status: 'unavailable', groups: [], failures: [], error: '' });
        }
      }, 600);
      return () => clearTimeout(graceTimer);
    }

    let alive = true;
    const read = () => {
      if (!alive) return;
      let snapshot = null;
      try {
        snapshot = catalog.store.getSnapshot();
      } catch {
        snapshot = null;
      }
      const value = snapshot && snapshot.value ? snapshot.value : null;
      setState({
        status: value === null ? (snapshot && snapshot.status === 'error' ? 'error' : 'loading') : 'ready',
        groups: value && Array.isArray(value.groups) ? value.groups : [],
        failures: value && Array.isArray(value.failures) ? value.failures : [],
        error: snapshot && snapshot.error ? String(snapshot.error) : '',
      });
    };

    read();
    let off = null;
    try {
      off = catalog.store.subscribe(read);
    } catch {
      off = null;
    }
    try {
      Promise.resolve(catalog.load()).then(read).catch(read);
    } catch {
      /* 保持当前快照，UI 会显示降级提示 */
    }

    return () => {
      alive = false;
      try {
        if (typeof off === 'function') off();
      } catch {
        /* ignore */
      }
    };
  }, [service]);

  const reload = React.useCallback(() => {
    try {
      const catalog = service && service.catalog;
      if (!catalog) return;
      if (typeof catalog.refresh === 'function') catalog.refresh();
      else if (typeof catalog.load === 'function') catalog.load();
    } catch {
      /* 目录不可用时保持当前列表 */
    }
  }, [service]);

  return { ...state, reload };
}

function subscribeHostModel(listener) {
  hostModelListeners.add(listener);
  return () => {
    hostModelListeners.delete(listener);
  };
}

function flattenHostModels(groups) {
  const out = [];
  for (const group of Array.isArray(groups) ? groups : []) {
    const provider = group && group.id ? String(group.id) : '';
    if (!provider) continue;
    for (const model of Array.isArray(group.models) ? group.models : []) {
      if (!model || !model.id) continue;
      out.push({
        provider,
        model: String(model.id),
        label: model.name ? String(model.name) : String(model.id),
        reasoning: model.reasoning && typeof model.reasoning === 'object' ? model.reasoning : undefined,
      });
    }
  }
  return out;
}

function hostModelGroups(groups) {
  const out = [];
  for (const group of Array.isArray(groups) ? groups : []) {
    const provider = group && group.id ? String(group.id) : '';
    if (!provider) continue;
    const models = (Array.isArray(group.models) ? group.models : [])
      .filter((model) => model && model.id)
      .map((model) => ({ provider, model: String(model.id), label: model.name ? String(model.name) : String(model.id) }));
    if (models.length > 0) out.push({ id: provider, label: group.name ? String(group.name) : provider, models });
  }
  return out;
}

function readLocalSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_SLOT);
    return raw ? normalizeConfig(JSON.parse(raw)) : normalizeConfig({});
  } catch {
    return normalizeConfig({});
  }
}

function writeLocalSettings(cfg) {
  try {
    localStorage.setItem(STORAGE_SLOT, JSON.stringify(cfg));
  } catch {
    /* ignore */
  }
}

async function callHostApi(path, method = 'GET', body, timeoutMs = 12000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`/expert-panel/api/${path}`, {
      method,
      headers: { 'x-expert-panel-request': '1', ...(body !== undefined ? { 'content-type': 'application/json' } : {}) },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      signal: controller.signal,
    });
    const text = await res.text().catch(() => '');
    let data = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = { error: text || `HTTP ${res.status}` };
    }
    if (!res.ok) {
      const error = new Error(data?.error || `HTTP ${res.status}`);
      error.status = res.status;
      error.data = data;
      throw error;
    }
    return data;
  } catch (error) {
    if (error?.name === 'AbortError') throw new Error(translate('请求超时，请稍后重试'));
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

function stageFromRuns(id, list, optional = false) {
  const runs = Array.isArray(list) ? list : [];
  return {
    id,
    label: stageLabelOf(id),
    state: computeStageState(runs, optional),
    experts: runs.map((run) => ({
      childId: run.childId,
      label: run.expert || run.label || '专家',
      route: run.route || '',
      activity: run.activity || 'completed',
      steps: Number(run.steps) || 0,
      maxSteps: Number(run.maxSteps) || BUDGET.DEFAULT_STEPS,
      activeWorkMs: Number(run.budget?.activeWorkMs) || 0,
      timeLocked: run.budget?.timeLocked === true || run.timeLocked === true,
      stepLocked: run.budget?.stepLocked === true,
      failover: run.failover || null,
      failoverHistory: extractFailoverEvents(run),
      emptyConclusion: run.emptyConclusion === true,
      stageLabel: run.tier || stageLabelOf(id),
    })),
  };
}

function makeGroupFromRuns(runId, runs) {
  const list = Array.isArray(runs) ? [...runs] : [];
  const byStage = new Map();
  for (const run of list) {
    const stage = stageIdOf(run);
    if (!byStage.has(stage)) byStage.set(stage, []);
    byStage.get(stage).push(run);
  }
  const tiers = new Set(list.map((run) => run.tier));
  const followup = tiers.has('追问') || byStage.has('followup');
  const stageIds = followup
    ? ['followup']
    : list.length > 1 || tiers.has('互审') || tiers.has('终裁')
      ? ['draft', 'review', 'arbiter']
      : [stageIdOf(list[0] || {})];
  const stages = stageIds.map((id) => {
    const optional = id === 'arbiter' && !byStage.has('arbiter') && list.length > 1 && !tiers.has('终裁');
    return stageFromRuns(id, byStage.get(id) || [], optional);
  });
  const anyRunning = list.some((run) => run.activity === 'running');
  const anyError = list.length > 0 && list.every((run) => run.activity === 'error');
  const anyInterrupted = list.length > 0 && list.every((run) => run.activity === 'interrupted' || run.activity === 'aborted');
  const startedAt = list.reduce(
    (min, run) => Math.min(min, Number(run.startedAt) || Number(run.createdAt) || Date.now()),
    Number.POSITIVE_INFINITY,
  );
  const finishedAt = list.reduce((max, run) => Math.max(max, (Number(run.createdAt) || 0) + (Number(run.durationMs) || 0)), 0);
  return {
    runId,
    sessionId: list[0]?.sessionId || '',
    sessionTitle: list[0]?.sessionTitle || '',
    summary: list[0]?.summary || '',
    tier: followup ? 'followup' : tiers.has('终裁') ? 'review' : 'review_no_arbiter',
    status: anyRunning ? 'running' : anyError ? 'error' : anyInterrupted ? 'interrupted' : 'completed',
    startedAt: Number.isFinite(startedAt) ? startedAt : Date.now(),
    finishedAt: finishedAt || null,
    stages,
    runs: list,
    single: list.length === 1,
    failoverCount: countFailovers(list),
    timeLocked: list.some((run) => run.budget?.timeLocked || run.timeLocked),
    stepLocked: list.some((run) => run.budget?.stepLocked),
    emptyConclusion: list.some((run) => run.emptyConclusion),
  };
}

function finalizeGroup(group) {
  const runs = Array.isArray(group.runs)
    ? [...group.runs].sort((a, b) => {
        const order = { draft: 0, review: 1, arbiter: 2, followup: 3 };
        const delta = (order[stageIdOf(a)] ?? 9) - (order[stageIdOf(b)] ?? 9);
        return delta !== 0 ? delta : (Number(a.createdAt) || 0) - (Number(b.createdAt) || 0);
      })
    : [];
  const stageExperts = (Array.isArray(group.stages) ? group.stages : []).flatMap((stage) =>
    (Array.isArray(stage.experts) ? stage.experts : []).map((expert) => ({ ...expert, stageId: stage.id, stageLabel: stage.label })),
  );
  const experts =
    stageExperts.length > 0
      ? stageExperts
      : runs.map((run) => ({
          childId: run.childId,
          label: run.expert || '专家',
          route: run.route || '',
          activity: run.activity || 'completed',
          steps: Number(run.steps) || 0,
          maxSteps: Number(run.maxSteps) || BUDGET.DEFAULT_STEPS,
          activeWorkMs: Number(run.budget?.activeWorkMs) || 0,
          timeLocked: run.budget?.timeLocked === true,
          stepLocked: run.budget?.stepLocked === true,
          failover: run.failover || null,
          failoverHistory: extractFailoverEvents(run),
          emptyConclusion: run.emptyConclusion === true,
          stageId: stageIdOf(run),
          stageLabel: stageLabelOf(stageIdOf(run)),
        }));
  const finalRun =
    runs.find((run) => stageIdOf(run) === 'arbiter' && run.responsePreview) ||
    runs.find((run) => stageIdOf(run) === 'review' && run.responsePreview) ||
    [...runs].reverse().find((run) => run.responsePreview);
  const stageList = Array.isArray(group.stages) ? group.stages : [];
  const finalStageExpert =
    stageList.find((stage) => stage.id === 'arbiter' && stage.experts?.length > 0)?.experts?.[0] ||
    stageList.find((stage) => stage.id === 'review' && stage.experts?.length > 0)?.experts?.[0] ||
    stageList.find((stage) => stage.id === 'followup' && stage.experts?.length > 0)?.experts?.[0];
  const anyRunning = runs.some((run) => run.activity === 'running') || group.status === 'running';
  const startedAt = Number(group.startedAt) || Number(runs[0]?.startedAt) || Number(runs[0]?.createdAt) || Date.now();
  const finishedAt =
    Number(group.finishedAt) ||
    (runs.length > 0 ? Math.max(...runs.map((run) => (Number(run.createdAt) || 0) + (Number(run.durationMs) || 0))) : 0);
  const durationMs =
    finishedAt > startedAt ? finishedAt - startedAt : Math.max(0, ...runs.map((run) => Number(run.durationMs) || 0));
  const unique = new Set();
  let steps = 0;
  let tokens = 0;
  for (const run of runs) {
    if (unique.has(run.childId)) continue;
    unique.add(run.childId);
    steps += Number(run.steps) || 0;
    tokens += Number(run.totalTokens) || 0;
  }
  const expertSteps = experts.reduce((sum, expert) => sum + (Number(expert.steps) || 0), 0);
  if (steps < expertSteps) steps = expertSteps;
  if (tokens < (Number(group.tokens) || 0)) tokens = Number(group.tokens) || 0;
  const failoverCount = Number(group.failoverCount) || countFailovers([...runs, ...experts]);
  const activeStage = stageList.find((stage) => stage.state === 'running');
  return {
    ...group,
    runs,
    experts,
    finalRun,
    finalText: group.tier === 'followup' && group.finalText ? group.finalText : finalRun?.responsePreview || group.finalText || '',
    finalChildId: finalRun?.childId || finalStageExpert?.childId || experts[0]?.childId || '',
    promptText:
      group.tier === 'followup' && group.promptText
        ? group.promptText
        : runs.find((run) => run.promptPreview)?.promptPreview || group.promptText || '',
    steps,
    tokens,
    durationMs,
    failoverCount,
    isLive: anyRunning,
    status: anyRunning
      ? 'running'
      : group.status === 'error'
        ? 'error'
        : group.status === 'interrupted'
          ? 'interrupted'
          : group.status === 'degraded'
            ? 'degraded'
            : 'completed',
    sessionTitle: group.sessionTitle || runs[0]?.sessionTitle || '',
    summary: group.summary || runs[0]?.summary || runs[0]?.sessionTitle || '',
    activeStage: activeStage ? activeStage.id : null,
    emptyConclusion: Boolean(group.emptyConclusion) || runs.some((run) => run.emptyConclusion),
  };
}

function groupRuns(runs, runGroups) {
  const list = Array.isArray(runs) ? runs : [];
  const hostGroups = Array.isArray(runGroups) ? runGroups : [];
  const byRunId = new Map();
  for (const group of hostGroups) {
    if (!group || !group.runId) continue;
    byRunId.set(group.runId, { ...group, runs: [] });
  }
  const ungrouped = [];
  for (const run of list) {
    const group = run.runId ? byRunId.get(run.runId) : undefined;
    if (group) group.runs.push(run);
    else ungrouped.push(run);
  }
  // 追问组复用了原 childId 但独立记录了 finalText/promptText/currentTool：补齐 currentTool/steps/tokens 供实时展示
  for (const group of byRunId.values()) {
    if (group.tier === 'followup' && group.runs.length === 0 && group.currentTool && Array.isArray(group.childIds) && group.childIds[0]) {
      const fuExpert = group.stages?.[0]?.experts?.[0];
      group.runs.push({
        childId: group.childIds[0],
        activity: group.status === 'running' ? 'running' : group.status === 'interrupted' ? 'interrupted' : 'completed',
        currentTool: group.currentTool,
        steps: Number(fuExpert?.steps) || 0,
        totalTokens: Number(group.tokens) || 0,
        stage: 'followup',
      });
    }
  }
  const extra = new Map();
  for (const run of ungrouped) {
    const key = run.runId || `single:${run.childId}`;
    if (!extra.has(key)) extra.set(key, []);
    extra.get(key).push(run);
  }
  for (const [key, runList] of extra) {
    if (byRunId.has(key)) continue;
    byRunId.set(key, makeGroupFromRuns(key, runList));
  }
  return [...byRunId.values()]
    .map(finalizeGroup)
    .filter((group) => group.experts.length > 0 || group.runs.length > 0 || group.status === 'error' || Boolean(group.finalText))
    .sort((a, b) => (b.startedAt || 0) - (a.startedAt || 0));
}

function extractChildMetrics(childSummary, parentTeam, childId) {
  const pv = childSummary?.projectionValues ?? childSummary?.projections ?? {};
  const stats = pv.sessionStats ?? {};
  const usage = pv.tokenUsage?.totals ?? {};
  const timing = pv.subagentTiming ?? {};
  const modelSel = pv.modelSelection?.lastUsed ?? {};
  const outline = Array.isArray(pv.turnOutline?.turns) ? pv.turnOutline.turns : [];
  const lastTurn = outline.length > 0 ? outline[outline.length - 1] : null;
  const steps = Number(stats.steps) || 0;
  const turns = Number(stats.turns) || outline.length || 0;
  const totalTokens =
    (Number(usage.uncachedInputTokens) || 0) +
    (Number(usage.outputTokens) || 0) +
    (Number(usage.cacheReadTokens) || 0) +
    (Number(usage.cacheWriteTokens) || 0);
  const outputTokens = Number(usage.outputTokens) || 0;
  const activeMs =
    timing.active && Number.isFinite(timing.active.through) && Number.isFinite(timing.active.since)
      ? Math.max(0, timing.active.through - timing.active.since)
      : 0;
  const durationMs =
    (Number(timing.settledMs) || 0) + activeMs || (Number(stats.llmMs) || 0) + (Number(stats.toolMs) || 0);
  const completed = timing.lastTurnCompleted === true || (!childSummary?.running && steps > 0);
  const route = modelSel.provider && modelSel.model ? `${modelSel.provider}/${modelSel.model}` : modelSel.model || '';
  const members = Array.isArray(parentTeam?.members) ? parentTeam.members : [];
  const tasks = Array.isArray(parentTeam?.tasks) ? parentTeam.tasks : [];
  const member = members.find((entry) => entry && entry.id === childId);
  const memberTasks = tasks.filter((task) => task && (task.ownerId === childId || (member && task.ownerName === member.name)));
  return {
    steps,
    turns,
    totalTokens,
    outputTokens,
    durationMs,
    completed,
    route,
    promptPreview: typeof lastTurn?.prompt === 'string' ? lastTurn.prompt : '',
    responsePreview: typeof lastTurn?.response === 'string' ? lastTurn.response : '',
    teamMemberName: member?.name || '',
    teamTasks: memberTasks,
  };
}

/**
 * Single authoritative client panel store merging host HTTP snapshots with live
 * DSH session projections. Also computes `hasLive` across both flat runs and
 * `runGroups` (so live follow-ups keep 2s polling) and prunes removed sessions.
 */
function createPanelStore(ctx) {
  const listeners = new Set();
  let clientRows = [];
  let hostState = null;
  const stops = new Map();
  const refreshedParents = new Set();

  let snapshot = {
    rows: [],
    hostState: null,
    runGroups: [],
    activeSessions: null,
    hasLive: false,
  };

  const emit = () => {
    for (const listener of [...listeners]) {
      try {
        listener();
      } catch {
        /* ignore */
      }
    }
  };

  const rebuildMerged = () => {
    const map = new Map();
    if (Array.isArray(hostState?.runs)) {
      for (const run of hostState.runs) {
        if (run && run.childId) map.set(run.childId, { ...run });
      }
    }
    for (const run of clientRows) {
      if (!run || !run.childId) continue;
      const prev = map.get(run.childId);
      if (!prev) {
        map.set(run.childId, run);
      } else {
        map.set(run.childId, {
          ...prev,
          ...run,
          activity: prev.activity || run.activity,
          route: prev.route || run.route || '',
          steps: Math.max(prev.steps || 0, run.steps || 0),
          totalTokens: Math.max(prev.totalTokens || 0, run.totalTokens || 0),
          outputTokens: Math.max(prev.outputTokens || 0, run.outputTokens || 0),
          durationMs: Math.max(prev.durationMs || 0, run.durationMs || 0),
          promptPreview: prev.promptPreview || run.promptPreview || '',
          responsePreview: prev.responsePreview || run.responsePreview || '',
          teamMemberName: run.teamMemberName || prev.teamMemberName || '',
          teamTasks: (run.teamTasks && run.teamTasks.length > 0 ? run.teamTasks : prev.teamTasks) || [],
          runId: prev.runId || run.runId || '',
          stage: prev.stage || run.stage || 'draft',
          summary: prev.summary || run.summary || '',
          budget: prev.budget || run.budget,
          failover: prev.failover || run.failover || null,
          startedAt: prev.startedAt || run.startedAt || 0,
          emptyConclusion: prev.emptyConclusion || run.emptyConclusion,
          timeLocked: prev.timeLocked || run.timeLocked,
        });
      }
    }
    const rows = [...map.values()]
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
      .slice(0, BUDGET.SNAPSHOT_ROW_LIMIT);
    const runGroups = Array.isArray(hostState?.runGroups) ? hostState.runGroups : [];
    const activeSessions = Array.isArray(hostState?.activeSessions) ? hostState.activeSessions : null;
    const hasLive =
      rows.some((run) => run.activity === 'running') || runGroups.some((group) => group?.status === 'running');
    snapshot = { rows, hostState, runGroups, activeSessions, hasLive };
    emit();
  };

  const catalogOf = (binding, summary) => {
    try {
      const face = binding?.session?.projections?.faceOf?.('subagentCatalog');
      const snap = face?.getSnapshot?.();
      if (Array.isArray(snap)) return snap;
    } catch {
      /* fallback */
    }
    const pv = summary?.projectionValues ?? summary?.projections;
    if (Array.isArray(pv?.subagentCatalog)) return pv.subagentCatalog;
    if (Array.isArray(pv?.subagentCatalog?.head?.values)) return pv.subagentCatalog.head.values;
    return [];
  };

  const teamOf = (binding, summary) => {
    try {
      const face = binding?.session?.projections?.faceOf?.('agentTeam');
      const snap = face?.getSnapshot?.();
      if (snap && typeof snap === 'object') return snap;
    } catch {
      /* fallback */
    }
    const pv = summary?.projectionValues ?? summary?.projections;
    return pv?.agentTeam ?? null;
  };

  const reconcile = () => {
    const nextMap = new Map();
    const seenIds = new Set();
    try {
      const sessions = ctx.sessions ?? ctx.get?.('sessions');
      const listSnap = sessions?.list?.getSnapshot?.();
      const byId = listSnap?.byId ?? {};

      for (const summary of Object.values(byId)) {
        if (!summary || typeof summary.id !== 'string') continue;
        seenIds.add(summary.id);

        if (!summary.parentId && !refreshedParents.has(summary.id) && typeof sessions?.refreshProjections === 'function') {
          refreshedParents.add(summary.id);
          try {
            sessions.refreshProjections(summary.id).catch(() => {});
          } catch {
            /* ignore */
          }
        }

        const binding = sessions?.binding?.(summary.id);
        if (binding !== undefined && !stops.has(summary.id)) {
          try {
            const stopCat = binding.session.projections.faceOf('subagentCatalog').subscribe(reconcile);
            let stopTeam;
            try {
              stopTeam = binding.session.projections.faceOf('agentTeam').subscribe(reconcile);
            } catch {
              stopTeam = undefined;
            }
            stops.set(summary.id, () => {
              try {
                stopCat?.();
              } catch {
                /* ignore */
              }
              try {
                stopTeam?.();
              } catch {
                /* ignore */
              }
            });
          } catch {
            stops.set(summary.id, () => {});
          }
        }

        const catalog = catalogOf(binding, summary);
        const parentTeam = teamOf(binding, summary);
        for (const row of catalog) {
          const rowId = row?.id ?? row?.childId;
          const label = row?.label;
          if (typeof label !== 'string' || !label.startsWith(LABEL_PREFIX) || !rowId) continue;
          const childSummary = byId[rowId];
          const isRunning = row.activity === 'running' || childSummary?.running === true;
          const metrics = extractChildMetrics(childSummary, parentTeam, rowId);
          const parsed = parseRunLabel(label);
          nextMap.set(rowId, {
            sessionId: summary.id,
            sessionTitle: summary.displayTitle || summary.title || summary.id.slice(0, 8),
            cwd: summary.cwd || childSummary?.cwd || '',
            childId: rowId,
            runId: '',
            summary: '',
            activity: isRunning ? 'running' : row.activity ?? 'completed',
            mode: row.mode ?? 'continuable',
            createdAt: row.createdAt ?? row.childCreatedAt ?? childSummary?.createdAt ?? 0,
            startedAt: row.createdAt ?? row.childCreatedAt ?? childSummary?.createdAt ?? 0,
            stage: stageIdOf(parsed),
            ...parsed,
            ...metrics,
            failover: null,
            emptyConclusion: false,
            timeLocked: false,
          });
        }

        const pv = summary.projectionValues ?? summary.projections ?? {};
        const subLabel = pv.subagent?.label ?? pv.subagent?.identity?.label ?? '';
        if (typeof subLabel === 'string' && subLabel.startsWith(LABEL_PREFIX) && !nextMap.has(summary.id)) {
          const parentId = summary.parentId || '';
          const parentSummary = parentId ? byId[parentId] : undefined;
          const parentTeam = parentSummary ? teamOf(sessions?.binding?.(parentId), parentSummary) : null;
          const metrics = extractChildMetrics(summary, parentTeam, summary.id);
          const parsed = parseRunLabel(subLabel);
          nextMap.set(summary.id, {
            sessionId: parentId || summary.id,
            sessionTitle: parentSummary?.displayTitle || parentSummary?.title || (parentId ? parentId.slice(0, 8) : '历史会话'),
            cwd: summary.cwd || parentSummary?.cwd || '',
            childId: summary.id,
            runId: '',
            summary: '',
            activity: summary.running ? 'running' : 'completed',
            mode: pv.subagent?.mode ?? 'continuable',
            createdAt: summary.createdAt ?? summary.updatedAt ?? 0,
            startedAt: summary.createdAt ?? summary.updatedAt ?? 0,
            stage: stageIdOf(parsed),
            ...parsed,
            ...metrics,
            failover: null,
            emptyConclusion: false,
            timeLocked: false,
          });
        }
      }

      // Prune subscriptions and refresh markers for sessions removed from the host list.
      for (const [id, stopFn] of stops.entries()) {
        if (!seenIds.has(id)) {
          stops.delete(id);
          try {
            stopFn();
          } catch {
            /* ignore */
          }
        }
      }
      for (const id of refreshedParents) {
        if (!seenIds.has(id)) refreshedParents.delete(id);
      }
    } catch {
      return;
    }
    clientRows = [...nextMap.values()];
    rebuildMerged();
  };

  function mount() {
    ctx.effect(() => {
      reconcile();
      const sessions = ctx.sessions ?? ctx.get?.('sessions');
      let stopList;
      try {
        stopList = sessions?.list?.subscribe?.(reconcile);
      } catch {
        stopList = undefined;
      }
      return () => {
        try {
          stopList?.();
        } catch {
          /* ignore */
        }
        for (const stop of stops.values()) {
          try {
            stop();
          } catch {
            /* ignore */
          }
        }
        stops.clear();
        refreshedParents.clear();
      };
    }, 'expert-panel: run catalog watch');
  }

  return {
    mount,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSnapshot() {
      return snapshot;
    },
    setHostState(state) {
      hostState = state;
      rebuildMerged();
    },
  };
}

/* ═══ src/client/ui-kit.js ═══ */
const memoize = typeof React.memo === 'function' ? React.memo : (fn) => fn;

function formatDuration(ms, { compact = false } = {}) {
  if (!Number.isFinite(ms) || ms <= 0) return '0s';
  const sec = Math.round(ms / 1000);
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  if (m < 60) return compact || s === 0 ? `${m}m` : `${m}m ${s}s`;
  const hours = Math.floor(m / 60);
  return `${hours}h ${m % 60}m`;
}

function formatCompactDuration(ms) {
  return formatDuration(ms, { compact: true });
}

function formatTokens(n) {
  if (!Number.isFinite(n) || n <= 0) return '0';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(Math.round(n));
}

function formatClock(ts) {
  try {
    const date = new Date(ts);
    if (!Number.isFinite(date.getTime())) return '';
    return date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

function template(t, key, params) {
  if (typeof t === 'function') return t(key, params);
  return String(key).replace(/\{(\w+)\}/g, (match, name) =>
    params && Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : match,
  );
}

function formatRelative(ts, t) {
  if (!Number.isFinite(ts) || ts <= 0) return '';
  const diff = Date.now() - ts;
  if (diff < 60_000) return template(t, '刚刚');
  if (diff < 3_600_000) return template(t, '{count} 分钟前', { count: Math.floor(diff / 60_000) });
  const date = new Date(ts);
  const today = new Date();
  if (date.toDateString() === today.toDateString()) return template(t, '今天 {time}', { time: formatClock(ts) });
  return `${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${formatClock(ts)}`;
}

function shortCwd(cwd) {
  if (typeof cwd !== 'string' || !cwd) return '';
  const parts = cwd.replace(/\/+$/g, '').split('/').filter(Boolean);
  return parts.slice(-2).join('/');
}

function shortRoute(route, t) {
  const text = String(route || '');
  if (!text) return template(t, '未配置');
  const parts = text.split('/');
  return parts.length > 1 ? parts.slice(-2).join('/') : text;
}

function focusSafely(el, opts) {
  try {
    if (opts !== undefined) el?.focus?.(opts);
    else el?.focus?.();
  } catch {
    /* ignore */
  }
}

let reducedMotionMedia = null;
let reducedMotionValue = false;
const reducedMotionListeners = new Set();
let reducedMotionBound = false;

function ensureReducedMotion() {
  if (reducedMotionBound) return;
  reducedMotionBound = true;
  try {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    reducedMotionMedia = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotionValue = Boolean(reducedMotionMedia.matches);
    const onChange = () => {
      reducedMotionValue = Boolean(reducedMotionMedia?.matches);
      for (const listener of [...reducedMotionListeners]) {
        try {
          listener(reducedMotionValue);
        } catch {
          /* ignore */
        }
      }
    };
    if (typeof reducedMotionMedia.addEventListener === 'function') reducedMotionMedia.addEventListener('change', onChange);
    else if (typeof reducedMotionMedia.addListener === 'function') reducedMotionMedia.addListener(onChange);
  } catch {
    reducedMotionValue = false;
  }
}

function useReducedMotion() {
  const [reduced, setReduced] = React.useState(() => {
    ensureReducedMotion();
    return reducedMotionValue;
  });
  React.useEffect(() => {
    ensureReducedMotion();
    setReduced(reducedMotionValue);
    reducedMotionListeners.add(setReduced);
    return () => {
      reducedMotionListeners.delete(setReduced);
    };
  }, []);
  return reduced;
}

function smoothScrollTo(el, reduced, block = 'start') {
  if (!el || typeof el.scrollIntoView !== 'function') return;
  try {
    el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block });
  } catch {
    el.scrollIntoView();
  }
}

function autoGrowTextarea(el, maxHeight = 160) {
  if (!el) return;
  el.style.height = 'auto';
  el.style.height = `${Math.min(maxHeight, Math.max(48, el.scrollHeight))}px`;
}

function useNow(intervalMs, enabled) {
  const [now, setNow] = React.useState(() => Date.now());
  React.useEffect(() => {
    if (!enabled) return undefined;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs, enabled]);
  return now;
}

function AnimatedNumber({ value, format = (n) => String(Math.round(n)), duration = 360 }) {
  const reduced = useReducedMotion();
  const spanRef = React.useRef(null);
  const currentRef = React.useRef(Number(value) || 0);
  const formatRef = React.useRef(format);
  formatRef.current = format;
  const rafRef = React.useRef(0);

  React.useEffect(() => {
    const target = Number(value) || 0;
    const el = spanRef.current;
    if (!el) {
      currentRef.current = target;
      return undefined;
    }
    if (reduced || !Number.isFinite(target)) {
      cancelAnimationFrame(rafRef.current);
      currentRef.current = target;
      el.textContent = formatRef.current(target);
      return undefined;
    }
    const from = currentRef.current;
    if (from === target) {
      el.textContent = formatRef.current(target);
      return undefined;
    }
    cancelAnimationFrame(rafRef.current);
    let started = 0;
    const safeDuration = Math.max(1, Number(duration) || 360);
    const tick = (now) => {
      if (!started) started = now;
      const progress = Math.max(0, Math.min(1, (now - started) / safeDuration));
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = from + (target - from) * eased;
      currentRef.current = next;
      if (spanRef.current) spanRef.current.textContent = formatRef.current(next);
      if (progress < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        currentRef.current = target;
        if (spanRef.current) spanRef.current.textContent = formatRef.current(target);
      }
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [value, duration, reduced]);

  return h('span', { ref: spanRef, className: 'ep-num' }, format(currentRef.current));
}

function useToast() {
  const reduced = useReducedMotion();
  const [toast, setToast] = React.useState(null);
  const timerRef = React.useRef(0);
  const leaveRef = React.useRef(0);
  const leavingRef = React.useRef(false);
  const remainingRef = React.useRef(3600);
  const startedRef = React.useRef(0);

  const dismiss = React.useCallback(() => {
    clearTimeout(timerRef.current);
    clearTimeout(leaveRef.current);
    timerRef.current = 0;
    if (reduced) {
      leavingRef.current = false;
      setToast(null);
      return;
    }
    leavingRef.current = true;
    setToast((current) => (current ? { ...current, leaving: true } : null));
    leaveRef.current = setTimeout(() => {
      leavingRef.current = false;
      setToast(null);
    }, 170);
  }, [reduced]);

  const pause = React.useCallback(() => {
    if (!timerRef.current || leavingRef.current) return;
    clearTimeout(timerRef.current);
    timerRef.current = 0;
    const elapsed = Date.now() - startedRef.current;
    remainingRef.current = Math.max(800, remainingRef.current - elapsed);
  }, []);

  const resume = React.useCallback(() => {
    if (timerRef.current || leavingRef.current) return;
    startedRef.current = Date.now();
    timerRef.current = setTimeout(dismiss, remainingRef.current);
  }, [dismiss]);

  const show = React.useCallback(
    (text, tone = 'info') => {
      const message = String(text || '').trim();
      if (!message) return;
      leavingRef.current = false;
      clearTimeout(timerRef.current);
      clearTimeout(leaveRef.current);
      remainingRef.current = tone === 'error' ? 5000 : 3600;
      startedRef.current = Date.now();
      setToast({ id: Date.now(), text: message, tone, leaving: false });
      timerRef.current = setTimeout(dismiss, remainingRef.current);
    },
    [dismiss],
  );

  React.useEffect(
    () => () => {
      clearTimeout(timerRef.current);
      clearTimeout(leaveRef.current);
    },
    [],
  );

  return { toast, show, dismiss, pause, resume };
}

async function copyText(text) {
  const value = String(text ?? '');
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    /* fall through */
  }
  try {
    const area = document.createElement('textarea');
    area.value = value;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

const ICONS = {
  logo: {
    paths: [
      'M12 3.2l7.4 4.1v5.6c0 4.1-2.9 7.1-7.4 8.4-4.5-1.3-7.4-4.3-7.4-8.4V7.3L12 3.2z',
      'M8.7 12.2l2.1 2.1 4.5-4.6',
    ],
  },
  play: { paths: ['M8 5.5v13l11-6.5z'], fill: true },
  stop: { paths: ['M7 7h10v10H7z'], fill: true },
  check: { paths: ['M5 12.5l4.4 4.4L19 7.4'] },
  x: { paths: ['M6 6l12 12', 'M18 6L6 18'] },
  chevron: { paths: ['M6 9l6 6 6-6'] },
  chevronRight: { paths: ['M9 6l6 6-6 6'] },
  arrowUp: { paths: ['M12 19V5', 'M6 11l6-6 6 6'] },
  copy: { paths: ['M8 8h10v12H8z', 'M6 16H4V4h12v2'] },
  external: { paths: ['M14 4h6v6', 'M20 4l-9 9', 'M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4'] },
  message: { paths: ['M4 5h16v11H9l-5 4V5z'] },
  lock: { paths: ['M7 11V8a5 5 0 0 1 10 0v3', 'M6 11h12v9H6z'] },
  alert: { paths: ['M12 4l9 16H3L12 4z', 'M12 9v5', 'M12 17.2v.2'] },
  refresh: { paths: ['M20 7v5h-5', 'M4 17v-5h5', 'M6.1 8a7 7 0 0 1 11.6-2.3L20 8', 'M4 16l2.3 2.3A7 7 0 0 0 18 16'] },
  route: { paths: ['M5 18a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', 'M19 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', 'M7 16h5a3 3 0 0 0 3-3V8'] },
  users: { paths: ['M9 11a3.2 3.2 0 1 0 0-6.4A3.2 3.2 0 0 0 9 11z', 'M3.5 20a5.5 5.5 0 0 1 11 0', 'M16 5.2a3 3 0 0 1 0 5.6', 'M17.5 14.4a5.5 5.5 0 0 1 3 5.6'] },
  gavel: { paths: ['M14 4l6 6', 'M12.5 5.5l6 6', 'M4 20l7.5-7.5', 'M9.5 8.5l6 6'] },
  search: { paths: ['M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z', 'M21 21l-4.3-4.3'] },
  file: { paths: ['M6 3h8l4 4v14H6z', 'M14 3v5h4'] },
  terminal: { paths: ['M4 5h16v14H4z', 'M7 9l3 3-3 3', 'M13 15h4'] },
  eye: { paths: ['M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z', 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z'] },
  spark: { paths: ['M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z'] },
  shield: { paths: ['M12 3l7 3.8v5.4c0 4-2.7 6.9-7 8.3-4.3-1.4-7-4.3-7-8.3V6.8L12 3z'] },
  layers: { paths: ['M12 3l9 5-9 5-9-5 9-5z', 'M3 12l9 5 9-5', 'M3 16l9 5 9-5'] },
};

function Icon({ name, size = 16, className, style, title }) {
  const spec = ICONS[name] || ICONS.spark;
  return h(
    'svg',
    {
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 1.7,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      className,
      style,
      'aria-hidden': title ? undefined : true,
      role: title ? 'img' : undefined,
    },
    title ? h('title', null, title) : null,
    ...spec.paths.map((d, index) => h('path', { key: index, d, fill: spec.fill ? 'currentColor' : 'none' })),
  );
}

function Spinner({ size = 14 }) {
  return h('span', { className: 'ep-spin', style: { width: size, height: size }, 'aria-hidden': true });
}

function Button({
  children,
  variant = 'secondary',
  size = 'md',
  icon,
  iconNode,
  iconClassName,
  loading,
  disabled,
  onClick,
  title,
  className,
  type = 'button',
  ariaLabel,
  ariaPressed,
  ariaExpanded,
  buttonRef,
}) {
  const classes = ['ep-btn', `ep-btn-${variant}`, size !== 'md' ? `ep-btn-${size}` : '', className].filter(Boolean).join(' ');
  const lead = loading
    ? h(Spinner, { size: size === 'sm' ? 12 : 14 })
    : iconNode || (icon ? h(Icon, { name: icon, size: size === 'sm' ? 14 : 15, className: iconClassName }) : null);
  return h(
    'button',
    {
      ref: buttonRef,
      type,
      className: classes,
      onClick,
      disabled: disabled || loading,
      title,
      'aria-label': ariaLabel,
      'aria-pressed': ariaPressed,
      'aria-expanded': ariaExpanded,
      'aria-busy': loading ? true : undefined,
    },
    lead,
    children ? h('span', { className: 'ep-btn-label' }, children) : null,
  );
}

function CopyButton({ text, label, copiedLabel, variant = 'ghost', size = 'sm', toast, toastMessage, className, title }) {
  const t = useT();
  const resolvedLabel = label || t('复制');
  const resolvedCopiedLabel = copiedLabel || t('已复制');
  const [copied, setCopied] = React.useState(false);
  const timerRef = React.useRef(0);
  const mountedRef = React.useRef(true);

  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      clearTimeout(timerRef.current);
    };
  }, []);

  const onClick = async () => {
    const ok = await copyText(text);
    if (!mountedRef.current) return;
    if (ok) {
      setCopied(true);
      clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        if (mountedRef.current) setCopied(false);
      }, 1600);
      if (toastMessage && toast) toast.show(toastMessage, 'ok');
    } else if (toast) {
      toast.show(t('复制失败，请手动选择文本'), 'warn');
    }
  };

  const iconSize = size === 'sm' ? 14 : 15;
  return h(Button, {
    variant,
    size,
    className: ['ep-copy-btn', copied ? 'ep-copy-btn-ok' : '', className].filter(Boolean).join(' '),
    onClick,
    title: title || (copied ? resolvedCopiedLabel : resolvedLabel),
    ariaLabel: copied ? resolvedCopiedLabel : resolvedLabel,
    iconNode: h(
      'span',
      { className: `ep-morph-icon${copied ? ' ep-morph-icon-done' : ''}`, style: { width: iconSize, height: iconSize }, 'aria-hidden': true },
      h(Icon, { name: 'copy', size: iconSize, className: 'ep-morph-a' }),
      h(Icon, { name: 'check', size: iconSize, className: 'ep-morph-b' }),
    ),
    children: copied ? resolvedCopiedLabel : resolvedLabel,
  });
}

function IconButton({ icon, label, onClick, disabled, title, className, size = 15 }) {
  return h(
    'button',
    {
      type: 'button',
      className: ['ep-icon-btn', className].filter(Boolean).join(' '),
      onClick,
      disabled,
      title: title || label,
      'aria-label': label,
    },
    h(Icon, { name: icon, size }),
  );
}

function Switch({ checked, onChange, label, description, disabled }) {
  const id = React.useId();
  return h(
    'div',
    { className: `ep-switch-row${disabled ? ' ep-switch-row-disabled' : ''}` },
    h(
      'button',
      {
        id,
        type: 'button',
        role: 'switch',
        'aria-checked': checked,
        'aria-label': label,
        className: `ep-switch${checked ? ' ep-switch-on' : ''}`,
        onClick: () => {
          if (!disabled) onChange(!checked);
        },
        disabled,
      },
      h('span', { className: 'ep-switch-thumb' }),
    ),
    h(
      'label',
      { htmlFor: id, className: 'ep-switch-copy' },
      h('span', { className: 'ep-switch-label' }, label),
      description ? h('span', { className: 'ep-switch-desc' }, description) : null,
    ),
  );
}

function Collapse({ open, children, className, lazy = false }) {
  const reduced = useReducedMotion();
  const [mounted, setMounted] = React.useState(!lazy || open);
  const mountedRef = React.useRef(!lazy || open);
  const [shown, setShown] = React.useState(open);
  const [hidden, setHidden] = React.useState(!open);

  React.useEffect(() => {
    if (open) {
      setHidden(false);
      if (!mountedRef.current) {
        mountedRef.current = true;
        setMounted(true);
        if (reduced) {
          setShown(true);
          return undefined;
        }
        let raf1 = 0;
        let raf2 = 0;
        raf1 = requestAnimationFrame(() => {
          raf2 = requestAnimationFrame(() => setShown(true));
        });
        return () => {
          cancelAnimationFrame(raf1);
          cancelAnimationFrame(raf2);
        };
      }
      setShown(true);
      return undefined;
    }
    setShown(false);
    if (reduced) {
      setHidden(true);
      if (lazy) {
        mountedRef.current = false;
        setMounted(false);
      }
      return undefined;
    }
    const timer = setTimeout(() => {
      setHidden(true);
      if (lazy) {
        mountedRef.current = false;
        setMounted(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [open, reduced, lazy]);

  return h(
    'div',
    {
      className: ['ep-collapse', shown ? 'ep-collapse-open' : '', hidden ? 'ep-collapse-settled' : '', className].filter(Boolean).join(' '),
      'aria-hidden': open ? undefined : true,
    },
    h('div', { className: 'ep-collapse-inner' }, mounted ? children : null),
  );
}

function handleTablistKeyDown(event, items, currentId, onChange) {
  if (!Array.isArray(items) || items.length < 2) return;
  const index = items.findIndex((item) => item.id === currentId);
  if (index < 0) return;
  let nextIndex = -1;
  if (event.key === 'ArrowRight') nextIndex = (index + 1) % items.length;
  else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + items.length) % items.length;
  else if (event.key === 'Home') nextIndex = 0;
  else if (event.key === 'End') nextIndex = items.length - 1;
  if (nextIndex < 0 || nextIndex === index) return;
  event.preventDefault();
  onChange(items[nextIndex].id);
  const container = event.currentTarget.parentElement;
  focusSafely(container?.querySelectorAll('[role="tab"]')?.[nextIndex]);
}

/** Shared GPU clip-path sliding indicator measurement hook for tablists. */
function useTabIndicator(value, count, inset = 0) {
  const ref = React.useRef(null);
  const measuredOnceRef = React.useRef(false);
  const [geom, setGeom] = React.useState({ ready: false, animate: false, left: 0, right: 0, visible: false });

  const measure = React.useCallback(
    (allowAnimate) => {
      const root = ref.current;
      if (!root) return;
      const active = root.querySelector('[data-active="true"]');
      if (!active || active.offsetWidth <= 0) return;
      const trackWidth = Math.max(0, root.clientWidth - inset * 2);
      const left = Math.max(0, active.offsetLeft - inset);
      const right = Math.max(0, trackWidth - (left + active.offsetWidth));
      const animate = Boolean(allowAnimate && measuredOnceRef.current);
      measuredOnceRef.current = true;
      setGeom({ ready: true, animate, left, right, visible: true });
    },
    [inset],
  );

  React.useLayoutEffect(() => {
    measure(true);
    const onResize = () => measure(false);
    let observer;
    try {
      observer = new ResizeObserver(onResize);
      if (ref.current) observer.observe(ref.current);
    } catch {
      observer = undefined;
    }
    window.addEventListener('resize', onResize);
    return () => {
      try {
        observer?.disconnect();
      } catch {
        /* ignore */
      }
      window.removeEventListener('resize', onResize);
    };
  }, [measure, value, count]);

  return { ref, geom };
}

function SegmentedControl({ items, value, onChange, ariaLabel, variant = 'default', className }) {
  const { ref, geom } = useTabIndicator(value, items.length, 2);
  return h(
    'div',
    { className: ['ep-seg', `ep-seg-${variant}`, className].filter(Boolean).join(' '), role: 'tablist', 'aria-label': ariaLabel, ref },
    h('span', {
      className: `ep-seg-indicator${geom.animate ? ' ep-seg-indicator-anim' : ''}`,
      style: {
        clipPath: geom.ready ? `inset(0px ${geom.right}px 0px ${geom.left}px round 7px)` : 'inset(0px 100% 0px 0px round 7px)',
        opacity: geom.visible ? 1 : 0,
      },
      'aria-hidden': true,
    }),
    ...items.map((item) => {
      const active = value === item.id;
      return h(
        'button',
        {
          key: item.id,
          type: 'button',
          role: 'tab',
          tabIndex: active ? 0 : -1,
          'aria-selected': active,
          'data-active': active,
          className: `ep-seg-btn${active ? ' ep-seg-btn-active' : ''}`,
          onClick: () => onChange(item.id),
          onKeyDown: (event) => handleTablistKeyDown(event, items, value, onChange),
        },
        item.label,
        item.badge ? h('span', { className: 'ep-seg-badge' }, item.badge) : null,
        item.dot ? h('span', { className: 'ep-seg-dot', 'aria-hidden': true }) : null,
      );
    }),
  );
}

function FilterTabs({ items, value, onChange, ariaLabel }) {
  const { ref, geom } = useTabIndicator(value, items.length, 0);
  return h(
    'div',
    { className: 'ep-filter', role: 'tablist', 'aria-label': ariaLabel, ref },
    h('span', {
      className: `ep-filter-ink${geom.animate ? ' ep-filter-ink-anim' : ''}`,
      style: {
        clipPath: geom.ready ? `inset(0px ${geom.right}px 0px ${geom.left}px round 999px)` : 'inset(0px 100% 0px 0px round 999px)',
        opacity: geom.visible ? 1 : 0,
      },
      'aria-hidden': true,
    }),
    ...items.map((item) => {
      const active = value === item.id;
      return h(
        'button',
        {
          key: item.id,
          type: 'button',
          role: 'tab',
          tabIndex: active ? 0 : -1,
          'aria-selected': active,
          'data-active': active,
          className: `ep-filter-btn${active ? ' ep-filter-btn-active' : ''}`,
          onClick: () => onChange(item.id),
          onKeyDown: (event) => handleTablistKeyDown(event, items, value, onChange),
        },
        item.label,
        item.count !== undefined ? h('span', { className: 'ep-filter-count' }, item.count) : null,
      );
    }),
  );
}

function TargetChipTabs({ items, value, onChange, ariaLabel, className }) {
  if (!Array.isArray(items) || items.length < 2) return null;
  return h(
    'div',
    { className, role: 'tablist', 'aria-label': ariaLabel },
    ...items.map((item) => {
      const active = value === item.id;
      return h(
        'button',
        {
          key: item.id,
          type: 'button',
          role: 'tab',
          tabIndex: active ? 0 : -1,
          'aria-selected': active,
          className: `ep-target-chip${active ? ' ep-target-chip-on' : ''}`,
          onClick: () => onChange(item.id),
          onKeyDown: (event) => handleTablistKeyDown(event, items, value, onChange),
        },
        item.label,
      );
    }),
  );
}

function Pill({ children, tone = 'muted', icon, title, className }) {
  return h(
    'span',
    { className: ['ep-pill', `ep-pill-${tone}`, className].filter(Boolean).join(' '), title },
    icon ? h(Icon, { name: icon, size: 12 }) : null,
    children,
  );
}

function StatusDot({ status }) {
  return h('span', { className: `ep-status-dot ep-status-${status || 'completed'}`, 'aria-hidden': true });
}

function ConfirmButton({ label, confirmLabel, onConfirm, busy, icon = 'stop', size = 'sm', title }) {
  const t = useT();
  const resolvedConfirmLabel = confirmLabel || t('确认收尾');
  const [armed, setArmed] = React.useState(false);
  const timerRef = React.useRef(0);
  const wrapRef = React.useRef(null);
  const triggerRef = React.useRef(null);
  const cancelRef = React.useRef(null);
  const restoreFocusRef = React.useRef(false);

  const disarm = React.useCallback((restoreFocus = false) => {
    clearTimeout(timerRef.current);
    restoreFocusRef.current = restoreFocus;
    setArmed(false);
  }, []);

  React.useEffect(() => {
    if (!armed) {
      if (restoreFocusRef.current) {
        restoreFocusRef.current = false;
        focusSafely(triggerRef.current);
      }
      return undefined;
    }
    timerRef.current = setTimeout(() => {
      const hadFocus = Boolean(wrapRef.current && wrapRef.current.contains(document.activeElement));
      disarm(hadFocus);
    }, 4200);
    const onKey = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        disarm(true);
      }
    };
    const onOutsideClick = (event) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) disarm(false);
    };
    document.addEventListener('keydown', onKey, true);
    const attachTimer = setTimeout(() => {
      document.addEventListener('click', onOutsideClick);
    }, 0);
    const focusTimer = setTimeout(() => focusSafely(cancelRef.current), 20);
    return () => {
      clearTimeout(timerRef.current);
      clearTimeout(attachTimer);
      clearTimeout(focusTimer);
      document.removeEventListener('keydown', onKey, true);
      document.removeEventListener('click', onOutsideClick);
    };
  }, [armed, disarm]);

  if (!armed) {
    return h(Button, {
      buttonRef: triggerRef,
      variant: 'danger',
      size,
      icon,
      loading: busy,
      onClick: () => setArmed(true),
      title,
      children: busy ? t('收尾中…') : label,
    });
  }

  return h(
    'span',
    { ref: wrapRef, className: 'ep-confirm-wrap', role: 'group', 'aria-label': resolvedConfirmLabel },
    h('span', { className: 'ep-confirm-copy' }, resolvedConfirmLabel),
    h(Button, {
      variant: 'danger-solid',
      size: 'sm',
      icon: 'check',
      loading: busy,
      onClick: () => {
        disarm(false);
        onConfirm();
      },
      children: t('确认'),
    }),
    h(Button, {
      buttonRef: cancelRef,
      variant: 'ghost',
      size: 'sm',
      onClick: () => disarm(true),
      children: t('取消'),
    }),
    h('span', { className: 'ep-confirm-timer', 'aria-hidden': true }),
  );
}

function SaveStatusPill({ state, onRetry }) {
  const t = useT();
  const status = state?.status || 'idle';
  if (status === 'idle') {
    return h('span', { key: 'idle', className: 'ep-save-pill ep-save-idle' }, t('改动自动保存'));
  }
  if (status === 'saving') {
    return h('span', { key: 'saving', className: 'ep-save-pill ep-save-saving ep-pill-swap', role: 'status', 'aria-live': 'polite' }, h(Spinner, { size: 12 }), t('正在同步…'));
  }
  if (status === 'error') {
    return h(
      'span',
      { key: `error-${state.at || 0}`, className: 'ep-save-pill ep-save-error ep-nudge', role: 'status', 'aria-live': 'polite' },
      h(Icon, { name: 'alert', size: 12 }),
      h('span', { title: state.error }, t('同步失败')),
      h('button', { type: 'button', className: 'ep-save-retry', onClick: onRetry }, t('重试')),
    );
  }
  return h(
    'span',
    { key: `saved-${state.at || 0}`, className: 'ep-save-pill ep-save-ok ep-pill-swap', role: 'status', 'aria-live': 'polite' },
    h(Icon, { name: 'check', size: 12, className: 'ep-pop-in' }),
    t('已同步{time}', { time: state.at ? ` · ${formatClock(state.at)}` : '' }),
  );
}

function Toast({ toast, onDismiss, onPause, onResume }) {
  const t = useT();
  if (!toast) return null;
  const tone = toast.tone || 'info';
  const icon = tone === 'error' || tone === 'warn' ? 'alert' : tone === 'ok' ? 'check' : 'spark';
  return h(
    'div',
    {
      key: toast.id,
      className: `ep-toast ep-toast-${tone}${toast.leaving ? ' ep-toast-out' : ''}`,
      role: 'status',
      'aria-live': 'polite',
      onMouseEnter: onPause,
      onMouseLeave: onResume,
      onFocus: onPause,
      onBlur: onResume,
    },
    h(Icon, { name: icon, size: 15 }),
    h('span', { className: 'ep-toast-text' }, toast.text),
    h(IconButton, { icon: 'x', label: t('关闭提示'), onClick: onDismiss, size: 13 }),
  );
}

function ConnectionBanner({ status, error, onRetry }) {
  const t = useT();
  const offline = status === 'offline';
  return h(
    Collapse,
    { open: offline },
    h(
      'div',
      { className: 'ep-connection', role: 'status' },
      h(Icon, { name: 'alert', size: 15 }),
      h('div', { className: 'ep-connection-copy' }, h('strong', null, t('未连接到 DSH 宿主')), h('span', null, error || t('暂时无法读取评审进度或同步设置，请确认宿主服务运行中。'))),
      h(Button, { variant: 'secondary', size: 'sm', icon: 'refresh', onClick: onRetry, children: t('重新连接') }),
    ),
  );
}

function DisconnectedState({ error, onRetry }) {
  const t = useT();
  return h(
    'section',
    { className: 'ep-empty-history ep-rise' },
    h('div', { className: 'ep-empty-history-icon ep-empty-history-icon-error' }, h(Icon, { name: 'alert', size: 22 })),
    h('h3', null, t('未连接到 DSH 宿主')),
    h('p', null, error || t('无法读取阵容与评审进度。连接恢复后会自动刷新；已保存的本地阵容不会丢失。')),
    h('div', { className: 'ep-empty-history-actions' }, h(Button, { variant: 'primary', size: 'sm', icon: 'refresh', onClick: onRetry, children: t('重新连接') })),
  );
}

function Skeleton({ lines = 3, className }) {
  return h(
    'div',
    { className: ['ep-skeleton', className].filter(Boolean).join(' '), 'aria-hidden': true },
    ...Array.from({ length: lines }, (_, index) => h('span', { key: index, className: `ep-skeleton-line ep-skeleton-line-${(index % 3) + 1}` })),
  );
}

function Meter({ label, value, max, marker, locked, tone, formatValue, hint, lockLabel }) {
  const t = useT();
  const resolvedLockLabel = lockLabel || t('已锁工具');
  const safeMax = Number(max) > 0 ? Number(max) : 1;
  const safeValue = Math.max(0, Number(value) || 0);
  const ratio = Math.min(1, safeValue / safeMax);
  return h(
    'div',
    { className: ['ep-meter', locked ? 'ep-meter-locked' : '', tone ? `ep-meter-${tone}` : ''].filter(Boolean).join(' ') },
    h(
      'div',
      { className: 'ep-meter-head' },
      h('span', { className: 'ep-meter-label' }, label),
      h('span', { className: 'ep-meter-value' }, formatValue ? formatValue(safeValue, safeMax) : `${Math.round(safeValue)} / ${Math.round(safeMax)}`),
      locked ? h('span', { className: 'ep-meter-lock', title: hint || t('已触发收口锁') }, h(Icon, { name: 'lock', size: 11 }), resolvedLockLabel) : null,
    ),
    h(
      'div',
      {
        className: 'ep-meter-track',
        role: 'progressbar',
        'aria-label': label,
        'aria-valuemin': 0,
        'aria-valuemax': Math.round(safeMax),
        'aria-valuenow': Math.round(Math.min(safeValue, safeMax)),
      },
      h('span', { className: 'ep-meter-fill', style: { transform: `scaleX(${ratio})` } }),
      marker ? h('span', { className: 'ep-meter-marker', style: { left: `${marker * 100}%` }, title: hint }) : null,
    ),
  );
}

function inlineMarkdown(text, prefix) {
  const value = String(text ?? '');
  const parts = value.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).filter((part) => part !== '');
  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return h('strong', { key: `${prefix}-b-${index}` }, part.slice(2, -2));
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return h('code', { key: `${prefix}-c-${index}` }, part.slice(1, -1));
    }
    return h(React.Fragment, { key: `${prefix}-t-${index}` }, part);
  });
}

const Markdown = memoize(function Markdown({ text, className }) {
  const source = String(text ?? '').replace(/\r\n/g, '\n');
  const lines = source.split('\n');
  const blocks = [];
  let index = 0;
  let key = 0;
  const isSpecial = (line) =>
    /^```/.test(line.trim()) ||
    /^#{1,6}\s+/.test(line) ||
    /^---+$/.test(line.trim()) ||
    /^\s*>\s?/.test(line) ||
    /^\s*[-*]\s+/.test(line) ||
    /^\s*\d+\.\s+/.test(line) ||
    /^\s*\|/.test(line);

  while (index < lines.length) {
    const line = lines[index];
    if (line.trim() === '') {
      index += 1;
      continue;
    }
    if (/^```/.test(line.trim())) {
      const code = [];
      index += 1;
      while (index < lines.length && !/^```/.test(lines[index].trim())) {
        code.push(lines[index]);
        index += 1;
      }
      index += 1;
      blocks.push(h('pre', { key: `code-${key++}` }, h('code', null, code.join('\n'))));
      continue;
    }
    if (/^#{1,6}\s+/.test(line)) {
      const match = line.match(/^(#{1,6})\s+(.*)$/);
      const level = match[1].length;
      blocks.push(h(`h${Math.min(4, level + 1)}`, { key: `h-${key++}` }, inlineMarkdown(match[2], `h-${key}`)));
      index += 1;
      continue;
    }
    if (/^---+$/.test(line.trim())) {
      blocks.push(h('hr', { key: `hr-${key++}` }));
      index += 1;
      continue;
    }
    if (/^\s*>\s?/.test(line)) {
      const quotes = [];
      while (index < lines.length && /^\s*>\s?/.test(lines[index])) {
        quotes.push(lines[index].replace(/^\s*>\s?/, ''));
        index += 1;
      }
      blocks.push(h('blockquote', { key: `bq-${key++}` }, inlineMarkdown(quotes.join('\n'), `bq-${key}`)));
      continue;
    }
    if (/^\s*\|/.test(line)) {
      const rows = [];
      while (index < lines.length && /^\s*\|/.test(lines[index])) {
        rows.push(lines[index].trim());
        index += 1;
      }
      const cells = rows
        .map((row) => row.replace(/^\|/, '').replace(/\|$/, '').split('|').map((cell) => cell.trim()))
        .filter((row) => !row.every((cell) => /^:?-{2,}:?$/.test(cell)));
      if (cells.length > 0) {
        const [head, ...body] = cells;
        blocks.push(
          h(
            'div',
            { key: `table-${key++}`, className: 'ep-md-table-wrap' },
            h(
              'table',
              null,
              h('thead', null, h('tr', null, ...head.map((cell, i) => h('th', { key: i }, inlineMarkdown(cell, `th-${i}`))))),
              h(
                'tbody',
                null,
                ...body.map((row, r) =>
                  h(
                    'tr',
                    { key: r },
                    ...row.map((cell, c) =>
                      h(
                        'td',
                        { key: c },
                        ...String(cell)
                          .split('<br>')
                          .flatMap((part, p) =>
                            p === 0
                              ? [inlineMarkdown(part, `td-${r}-${c}-${p}`)]
                              : [h('br', { key: `br-${r}-${c}-${p}` }), inlineMarkdown(part, `td-${r}-${c}-${p}`)],
                          ),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        );
      }
      continue;
    }
    if (/^\s*[-*]\s+/.test(line)) {
      const items = [];
      while (index < lines.length && /^\s*[-*]\s+/.test(lines[index])) {
        items.push(lines[index].replace(/^\s*[-*]\s+/, ''));
        index += 1;
      }
      blocks.push(h('ul', { key: `ul-${key++}` }, ...items.map((item, i) => h('li', { key: i }, inlineMarkdown(item, `li-${i}`)))));
      continue;
    }
    if (/^\s*\d+\.\s+/.test(line)) {
      const items = [];
      while (index < lines.length && /^\s*\d+\.\s+/.test(lines[index])) {
        items.push(lines[index].replace(/^\s*\d+\.\s+/, ''));
        index += 1;
      }
      blocks.push(h('ol', { key: `ol-${key++}` }, ...items.map((item, i) => h('li', { key: i }, inlineMarkdown(item, `oli-${i}`)))));
      continue;
    }
    const paragraph = [];
    while (index < lines.length && lines[index].trim() !== '' && !isSpecial(lines[index])) {
      paragraph.push(lines[index]);
      index += 1;
    }
    if (paragraph.length > 0) {
      blocks.push(h('p', { key: `p-${key++}` }, inlineMarkdown(paragraph.join('\n'), `p-${key}`)));
    } else {
      index += 1;
    }
  }
  return h('div', { className: ['ep-md', className].filter(Boolean).join(' ') }, ...blocks);
});

/* ═══ src/client/settings-view.js ═══ */
function CatalogEmpty({ status, error, onReload, compact }) {
  const t = useT();
  const title =
    status === 'unavailable'
      ? t('宿主没有提供模型目录')
      : status === 'error'
        ? t('宿主模型目录读取失败')
        : t('宿主还没有返回任何模型');
  const desc =
    status === 'unavailable'
      ? t('需要宿主启用 @deepseek-ai/dsh-client-ui-model-selection。启用后这里会自动列出与新会话窗口同源的模型。')
      : status === 'error'
        ? error || t('修好 DSH 的 provider 配置后，点「重新加载模型目录」。')
        : t('先在 DSH 设置里配置 provider / 模型凭据，再回来点「重新加载模型目录」。');
  return h(
    'div',
    { className: `ep-catalog-empty${compact ? ' ep-catalog-empty-compact' : ''}` },
    h(Icon, { name: 'alert', size: 15 }),
    h('div', { className: 'ep-catalog-copy' }, h('strong', null, title), h('span', null, desc)),
    onReload ? h(Button, { variant: 'secondary', size: 'sm', icon: 'refresh', onClick: onReload, children: t('重新加载模型目录') }) : null,
  );
}

function EmptyRoster({ hostCatalog, onConfigure, onReload, arbiterEnabled = true, hasSwitchedTab = false }) {
  const t = useT();
  const modelCount = Array.isArray(hostCatalog.groups)
    ? hostCatalog.groups.reduce((acc, group) => acc + (Array.isArray(group.models) ? group.models.length : 0), 0)
    : 0;
  return h(
    'section',
    { className: `ep-empty-roster${hasSwitchedTab ? ' ep-view-from-left' : ' ep-rise'}` },
    h('div', { className: 'ep-empty-mark' }, h(Icon, { name: 'logo', size: 30 })),
    h('h2', { className: 'ep-empty-title' }, t('先组一支能互相挑刺的队伍')),
    h(
      'p',
      { className: 'ep-empty-text' },
      t('至少选 1 位取证专家。系统会自动编排 '),
      h('span', { className: 'ep-nowrap' }, t('① 独立取证')),
      ' → ',
      h('span', { className: 'ep-nowrap' }, t('② 交叉互审')),
      arbiterEnabled ? ' → ' : t('（终裁已关闭）'),
      arbiterEnabled ? h('span', { className: 'ep-nowrap' }, t('③ 终裁定稿')) : null,
      t('。'),
    ),
    h(
      'div',
      { className: 'ep-cold-steps', role: 'list' },
      ...PIPELINE_STAGES.map((stage, index) =>
        h(
          'div',
          { key: stage.id, className: `ep-cold-step${index === 0 ? ' ep-cold-step-active' : ''}`, role: 'listitem' },
          h('span', { className: 'ep-cold-index' }, String(stage.index)),
          h(
            'div',
            { className: 'ep-cold-copy' },
            h('strong', null, t(stage.title)),
            h(
              'span',
              null,
              index === 0
                ? t('选 2–3 位不同模型，盲区更少')
                : index === 1
                  ? t('默认由第一位取证专家承担')
                  : arbiterEnabled
                    ? t('终裁可在设置关闭，只跑前两轮')
                    : t('已关闭，只跑前两轮'),
            ),
          ),
        ),
      ),
    ),
    h(
      'div',
      { className: 'ep-empty-actions' },
      h(Button, { variant: 'primary', size: 'lg', icon: 'users', onClick: onConfigure, children: t('选择专家阵容') }),
      hostCatalog.status === 'loading'
        ? h('span', { className: 'ep-empty-hint' }, h(Spinner, { size: 12 }), t('正在读取宿主模型目录…'))
        : hostCatalog.status === 'ready' && modelCount > 0
          ? h('span', { className: 'ep-empty-hint' }, h(Icon, { name: 'check', size: 12 }), t('已发现 {count} 个可选模型', { count: modelCount }))
          : null,
    ),
    hostCatalog.status !== 'loading' && modelCount === 0
      ? h(CatalogEmpty, { status: hostCatalog.status, error: hostCatalog.error, onReload, compact: true })
      : null,
    h('p', { className: 'ep-empty-trust' }, h(Icon, { name: 'shield', size: 12 }), t('仓库不预置任何模型；未配置时 /expert 与 @专家 都不会启动。')),
  );
}

function SectionHead({ index, title, desc, meta }) {
  return h(
    'div',
    { className: 'ep-section-head' },
    h('span', { className: 'ep-section-index' }, index),
    h('div', { className: 'ep-section-copy' }, h('h3', null, title), desc ? h('p', null, desc) : null),
    meta ? h('span', { className: 'ep-section-meta' }, meta) : null,
  );
}

function ModelRow({ model, selected, order, selectedCount, disabled, onToggle, onPromote }) {
  const t = useT();
  const [refused, setRefused] = React.useState(false);
  const timerRef = React.useRef(0);
  const rafRef = React.useRef(0);
  React.useEffect(
    () => () => {
      cancelAnimationFrame(rafRef.current);
      clearTimeout(timerRef.current);
    },
    [],
  );

  const handleClick = () => {
    if (disabled) {
      setRefused(false);
      cancelAnimationFrame(rafRef.current);
      clearTimeout(timerRef.current);
      rafRef.current = requestAnimationFrame(() => {
        setRefused(true);
        timerRef.current = setTimeout(() => setRefused(false), 360);
      });
      return;
    }
    onToggle(model);
  };

  const canPromote = selected && order > 0 && selectedCount > 1 && typeof onPromote === 'function';

  return h(
    'div',
    { className: `ep-roster-item${selected ? ' ep-roster-item-on' : ''}${disabled ? ' ep-roster-item-disabled' : ''}${refused ? ' ep-nudge' : ''}` },
    h(
      'button',
      {
        type: 'button',
        role: 'checkbox',
        'aria-checked': selected,
        'aria-disabled': disabled || undefined,
        className: 'ep-roster-row',
        onClick: handleClick,
        title: disabled ? t('至少保留 1 位取证专家') : selected ? t('点击移出取证阵容') : t('点击加入取证阵容'),
      },
      h('span', { className: 'ep-roster-check', 'aria-hidden': true }, h(Icon, { name: 'check', size: 12, className: 'ep-roster-check-icon' })),
      h(
        'span',
        { className: 'ep-roster-copy' },
        h('span', { className: 'ep-roster-name' }, model.label),
        h('span', { className: 'ep-roster-route' }, `${model.provider}/${model.model}`),
      ),
      selected
        ? h(
            'span',
            { className: 'ep-roster-tail' },
            disabled ? h('span', { className: `ep-roster-lock${refused ? ' ep-roster-lock-warn' : ''}` }, t('至少保留 1 位')) : null,
            h('span', { key: order, className: 'ep-roster-order ep-pop-in', title: t('顺序决定默认互审/终裁与灾备优先级') }, `#${order + 1}`),
          )
        : null,
    ),
    canPromote
      ? h(IconButton, {
          icon: 'arrowUp',
          label: t('将 {label} 上移至 #{order}', { label: model.label, order }),
          title: t('上移至 #{order}（提升默认互审/终裁与灾备优先级）', { order }),
          onClick: () => onPromote(model),
          size: 13,
          className: 'ep-roster-promote',
        })
      : null,
  );
}

function RosterSection({ cfg, hostCatalog, modelOptions, modelGroups, onSave, searchRef }) {
  const t = useT();
  const [query, setQuery] = React.useState('');
  const selectedKeys = React.useMemo(() => (cfg.panelists || []).map(expertKey).filter(Boolean), [cfg.panelists]);
  const selectedCount = selectedKeys.length;

  const staleModels = React.useMemo(
    () =>
      (cfg.panelists || [])
        .filter((expert) => expert.provider && expert.model && !modelOptions.some((model) => model.provider === expert.provider && model.model === expert.model))
        .map((expert) => ({ provider: expert.provider, model: expert.model, label: expert.label || expert.model })),
    [cfg.panelists, modelOptions],
  );

  const filteredGroups = React.useMemo(() => {
    const needle = query.trim().toLowerCase();
    const matches = (model) => !needle || `${model.label} ${model.provider}/${model.model}`.toLowerCase().includes(needle);
    const stale = staleModels.filter(matches);
    const groups = stale.length > 0 ? [{ id: '__stale', label: t('当前配置（宿主目录里没有）'), models: stale }] : [];
    if (!needle) return [...groups, ...modelGroups];
    return [
      ...groups,
      ...modelGroups
        .map((group) => ({ ...group, models: group.models.filter(matches) }))
        .filter((group) => group.models.length > 0),
    ];
  }, [modelGroups, query, staleModels, t]);

  const toggle = (model, { allowEmpty = false } = {}) => {
    const key = `${model.provider}/${model.model}`;
    const current = Array.isArray(cfg.panelists) ? [...cfg.panelists] : [];
    const index = current.findIndex((expert) => expertKey(expert) === key);
    if (index >= 0) {
      if (current.length <= 1 && !allowEmpty) return;
      current.splice(index, 1);
    } else {
      current.push({ label: model.label, provider: model.provider, model: model.model });
    }
    onSave({ ...cfg, panelists: current });
  };

  const promote = (model) => {
    const key = `${model.provider}/${model.model}`;
    const current = Array.isArray(cfg.panelists) ? [...cfg.panelists] : [];
    const index = current.findIndex((expert) => expertKey(expert) === key);
    if (index <= 0) return;
    const [item] = current.splice(index, 1);
    current.splice(index - 1, 0, item);
    onSave({ ...cfg, panelists: current });
  };

  return h(
    'div',
    { className: 'ep-roster' },
    h(
      'div',
      { className: 'ep-roster-toolbar' },
      h('span', { className: 'ep-roster-count', 'aria-live': 'polite' }, t('{count} 位取证 · 并行', { count: selectedCount })),
      modelOptions.length > 6
        ? h(
            'label',
            { className: 'ep-search' },
            h(Icon, { name: 'search', size: 14 }),
            h('input', {
              ref: searchRef,
              type: 'search',
              value: query,
              placeholder: t('搜索模型或 provider'),
              onChange: (event) => setQuery(event.target.value),
              onKeyDown: (event) => {
                if (event.key === 'Escape' && query) {
                  event.preventDefault();
                  setQuery('');
                }
              },
              'aria-label': t('搜索模型或 provider'),
            }),
            h(IconButton, {
              icon: 'x',
              label: t('清除搜索'),
              onClick: () => {
                setQuery('');
                focusSafely(searchRef?.current);
              },
              size: 12,
              className: `ep-search-clear${query ? ' ep-search-clear-on' : ''}`,
              disabled: !query,
            }),
          )
        : null,
    ),
    hostCatalog.status === 'loading'
      ? h(Skeleton, { lines: 4 })
      : modelOptions.length === 0 && staleModels.length === 0
        ? h(CatalogEmpty, { status: hostCatalog.status, error: hostCatalog.error, onReload: hostCatalog.reload })
        : filteredGroups.length === 0
          ? h('div', { className: 'ep-roster-empty' }, t('没有匹配的模型。'))
          : h(
              React.Fragment,
              null,
              h(
                'div',
                { className: 'ep-roster-groups' },
                ...filteredGroups.map((group) =>
                  h(
                    'div',
                    { key: group.id, className: 'ep-roster-group' },
                    h('div', { className: 'ep-roster-provider' }, group.label),
                    ...group.models.map((model) => {
                      const key = `${model.provider}/${model.model}`;
                      const order = selectedKeys.indexOf(key);
                      const selected = order >= 0;
                      const stale = group.id === '__stale';
                      const disabled = selected && selectedCount <= 1 && !stale;
                      return h(ModelRow, {
                        key,
                        model,
                        selected,
                        order,
                        selectedCount,
                        disabled,
                        onToggle: stale ? (item) => toggle(item, { allowEmpty: true }) : toggle,
                        onPromote: stale ? undefined : promote,
                      });
                    }),
                  ),
                ),
              ),
              modelOptions.length === 0
                ? h(CatalogEmpty, { status: hostCatalog.status, error: hostCatalog.error, onReload: hostCatalog.reload, compact: true })
                : null,
            ),
    h('p', { className: 'ep-roster-note' }, t('未勾选的模型不参与独立取证；勾选多位时可点 ↑ 调整 #1 优先级。至少保留 1 位取证专家。')),
  );
}

function RolePicker({ title, desc, icon, expert, firstPanelist, modelOptions, modelGroups, onSave, allowAuto, auto, autoLabel, emptyLabel, disabled }) {
  const t = useT();
  const route = expertKey(expert);
  const isAuto = Boolean(allowAuto && (auto === true || (auto === undefined && firstPanelist && firstPanelist.provider && sameRoute(expert, firstPanelist))));
  const value = isAuto ? '' : route;
  const listed = modelOptions.some((model) => `${model.provider}/${model.model}` === route);
  const catalogEmpty = modelGroups.length === 0 && !route;
  const selectDisabled = Boolean(disabled || catalogEmpty);
  const efforts = React.useMemo(() => {
    const found = modelOptions.find((model) => `${model.provider}/${model.model}` === route);
    return found && found.reasoning && Array.isArray(found.reasoning.efforts) ? found.reasoning.efforts : [];
  }, [modelOptions, route]);

  const pick = (nextValue) => {
    if (nextValue === '') {
      if (allowAuto) onSave({ label: '', provider: '', model: '' });
      else onSave(null);
      return;
    }
    const found = modelOptions.find((model) => `${model.provider}/${model.model}` === nextValue);
    if (!found) return;
    onSave({
      label: found.label,
      provider: found.provider,
      model: found.model,
      ...(expert && expert.reasoningEffort && sameRoute(expert, found) ? { reasoningEffort: expert.reasoningEffort } : {}),
    });
  };

  const setEffort = (effort) => {
    if (!expert || !expert.provider || !expert.model) return;
    const next = { label: expert.label, provider: expert.provider, model: expert.model };
    if (effort) next.reasoningEffort = effort;
    onSave(next);
  };

  return h(
    'div',
    { className: `ep-role${selectDisabled ? ' ep-role-disabled' : ''}` },
    h(
      'div',
      { className: 'ep-role-head' },
      h('span', { className: 'ep-role-icon' }, h(Icon, { name: icon || 'users', size: 16 })),
      h('div', { className: 'ep-role-copy' }, h('span', { className: 'ep-role-title' }, title), desc ? h('span', { className: 'ep-role-desc' }, desc) : null),
    ),
    h(
      'div',
      { className: 'ep-role-controls' },
      h(
        'div',
        { className: 'ep-select-wrap ep-role-select' },
        h(
          'select',
          {
            className: 'ep-select',
            value,
            disabled: selectDisabled,
            'aria-label': title,
            onChange: (event) => pick(event.target.value),
          },
          catalogEmpty
            ? h('option', { value: '' }, t('等待宿主提供模型目录…'))
            : allowAuto
              ? h('option', { value: '' }, autoLabel || t('跟随第一位取证专家'))
              : h('option', { value: '' }, emptyLabel || t('不指定')),
          route && !listed
            ? h(
                'option',
                { value: route, disabled: true },
                t('{label}（当前配置，宿主目录里没有）', { label: expert.label || route }),
              )
            : null,
          ...modelGroups.map((group) =>
            h(
              'optgroup',
              { key: group.id, label: group.label },
              ...group.models.map((model) => h('option', { key: `${model.provider}/${model.model}`, value: `${model.provider}/${model.model}` }, model.label)),
            ),
          ),
        ),
        h(Icon, { name: 'chevron', size: 14, className: 'ep-select-chevron' }),
      ),
      !isAuto && (efforts.length > 0 || (expert && expert.reasoningEffort))
        ? h(
            'div',
            { className: 'ep-select-wrap ep-role-effort' },
            h(
              'select',
              {
                className: 'ep-select ep-select-sm',
                value: expert?.reasoningEffort || '',
                disabled: selectDisabled,
                'aria-label': t('{title}推理档位', { title }),
                onChange: (event) => setEffort(event.target.value || undefined),
              },
              h('option', { value: '' }, t('推理：默认')),
              ...efforts.map((effort) => {
                const eid = typeof effort === 'object' && effort !== null ? effort.id : effort;
                const ename = typeof effort === 'object' && effort !== null && effort.name ? String(effort.name) : String(eid);
                return h('option', { key: String(eid), value: String(eid) }, t('推理：{name}', { name: ename }));
              }),
              expert?.reasoningEffort &&
                !efforts.some((effort) => (typeof effort === 'object' && effort !== null ? effort.id : effort) === expert.reasoningEffort)
                ? h(
                    'option',
                    { value: expert.reasoningEffort, disabled: true },
                    t('推理：{effort}（当前值）', { effort: expert.reasoningEffort }),
                  )
                : null,
            ),
            h(Icon, { name: 'chevron', size: 13, className: 'ep-select-chevron' }),
          )
        : null,
    ),
    h(
      'p',
      { className: 'ep-role-hint' },
      isAuto && firstPanelist
        ? t('当前自动使用：{label}（{route}）', {
            label: firstPanelist.label,
            route: routeOf(firstPanelist, t('未配置')),
          })
        : isAuto
          ? t('还没有取证阵容；先在 ① 里选至少 1 位。')
          : route
            ? t('当前：{route}', { route: routeOf(expert, t('未配置')) })
            : allowAuto
              ? t('还没有取证阵容；先在 ① 里选至少 1 位。')
              : t('不指定时，指派单会写「当前会话模型」。'),
    ),
  );
}

function BudgetControl({ cfg, onSave }) {
  const t = useT();
  const steps = cfg.maxStepsPerExpert || BUDGET.DEFAULT_STEPS;
  const timeout = cfg.expertTimeoutSeconds || BUDGET.DEFAULT_TIMEOUT_S;
  const stepChoices = BUDGET.STEP_PRESETS.includes(steps) ? BUDGET.STEP_PRESETS : [...BUDGET.STEP_PRESETS, steps].sort((a, b) => a - b);
  const timeChoices = BUDGET.TIMEOUT_PRESETS_S.includes(timeout) ? BUDGET.TIMEOUT_PRESETS_S : [...BUDGET.TIMEOUT_PRESETS_S, timeout].sort((a, b) => a - b);
  const nudgePct = `${Math.round(BUDGET.NUDGE_RATIO * 100)}%`;
  const lockPct = `${Math.round(BUDGET.TIME_LOCK_RATIO * 100)}%`;

  return h(
    'div',
    { className: 'ep-budget' },
    h(
      'div',
      { className: 'ep-budget-item' },
      h('div', { className: 'ep-budget-title' }, t('单次专家步数预算 · 当前 {steps} 步', { steps })),
      h(
        'div',
        { className: 'ep-chips' },
        ...stepChoices.map((value) =>
          h(
            'button',
            {
              key: value,
              type: 'button',
              className: `ep-chip${steps === value ? ' ep-chip-on' : ''}`,
              onClick: () => onSave({ ...cfg, maxStepsPerExpert: value }),
              'aria-pressed': steps === value,
            },
            t('{value} 步', { value }),
          ),
        ),
      ),
      h(
        'div',
        { className: 'ep-budget-preview' },
        h(
          'div',
          { className: 'ep-budget-bar' },
          h('span', { className: 'ep-budget-marker', style: { left: nudgePct }, title: t('{percent}% 开始提示收口', { percent: nudgePct }) }),
          h('span', { className: 'ep-budget-marker ep-budget-marker-lock', style: { left: '100%' }, title: t('100% 锁定工具') }),
        ),
        h('div', { className: 'ep-budget-legend' }, h('span', null, '0'), h('span', { className: 'ep-budget-legend-nudge' }, t('{percent}% 提示收口', { percent: nudgePct })), h('span', { className: 'ep-budget-legend-lock' }, t('100% 锁工具'))),
      ),
      h('p', { className: 'ep-budget-hint' }, t('达到 {percent}% 时注入收口提示；达到 100% 时锁定取证类工具，只允许输出结论。', { percent: nudgePct })),
    ),
    h(
      'div',
      { className: 'ep-budget-item' },
      h('div', { className: 'ep-budget-title' }, t('单次有效工时上限 · 当前 {minutes} 分钟', { minutes: Math.round(timeout / 60) })),
      h(
        'div',
        { className: 'ep-chips' },
        ...timeChoices.map((value) =>
          h(
            'button',
            {
              key: value,
              type: 'button',
              className: `ep-chip${timeout === value ? ' ep-chip-on' : ''}`,
              onClick: () => onSave({ ...cfg, expertTimeoutSeconds: value }),
              'aria-pressed': timeout === value,
            },
            t('{minutes} 分钟', { minutes: Math.round(value / 60) }),
          ),
        ),
      ),
      h(
        'div',
        { className: 'ep-budget-preview' },
        h(
          'div',
          { className: 'ep-budget-bar ep-budget-bar-time' },
          h('span', { className: 'ep-budget-marker ep-budget-marker-lock', style: { left: lockPct }, title: t('有效工时 {percent}% 锁定工具', { percent: lockPct }) }),
        ),
        h('div', { className: 'ep-budget-legend' }, h('span', null, '0'), h('span', { className: 'ep-budget-legend-lock' }, t('{percent}% 锁工具', { percent: lockPct })), h('span', null, '100%')),
      ),
      h('p', { className: 'ep-budget-hint' }, t('有效工时不含工具执行等待；达到 {percent}% 时置位收口锁，强制专家先输出结论。', { percent: lockPct })),
    ),
  );
}

function PipelinePreview({ cfg, onJump }) {
  const t = useT();
  const { panelists, firstPanelist, reviewer, finalExpert } = resolveEffectiveRoles(cfg);
  const items = [
    {
      id: 'draft',
      title: t('独立取证'),
      value: t('{count} 位 · {first}{etc}', {
        count: panelists.length,
        first: firstPanelist ? firstPanelist.label : t('未配置'),
        etc: panelists.length > 1 ? t(' 等') : '',
      }),
    },
    { id: 'review', title: t('交叉互审'), value: reviewer ? reviewer.label : t('跟随第一位取证专家') },
    {
      id: 'arbiter',
      title: t('终裁定稿'),
      value: cfg.enableArbiter === false ? t('已关闭') : finalExpert ? finalExpert.label : t('跟随第一位取证专家'),
      off: cfg.enableArbiter === false,
    },
  ];
  return h(
    'div',
    { className: 'ep-pipe' },
    ...items.map((item, index) =>
      h(
        'button',
        { key: item.id, type: 'button', className: `ep-pipe-item${item.off ? ' ep-pipe-item-off' : ''}`, onClick: () => onJump(item.id) },
        h('span', { className: 'ep-pipe-index' }, String(index + 1)),
        h('span', { className: 'ep-pipe-copy' }, h('strong', null, item.title), h('span', null, item.value)),
      ),
    ),
  );
}

function SettingsView({ cfg, hostCatalog, onSave, saveState, onRetrySave, focusSection }) {
  const t = useT();
  const modelOptions = React.useMemo(() => flattenHostModels(hostCatalog.groups), [hostCatalog.groups]);
  const modelGroups = React.useMemo(() => hostModelGroups(hostCatalog.groups), [hostCatalog.groups]);
  const searchRef = React.useRef(null);
  const flashTimerRef = React.useRef(0);
  const flashRafRef = React.useRef(0);
  const [flashSection, setFlashSection] = React.useState('');
  const { firstPanelist, finalAuto, reviewerAuto, finalExpert, reviewer, workerModel } = resolveEffectiveRoles(cfg);
  const reduced = useReducedMotion();

  React.useEffect(
    () => () => {
      cancelAnimationFrame(flashRafRef.current);
      clearTimeout(flashTimerRef.current);
    },
    [],
  );

  const jump = React.useCallback(
    (id) => {
      const target = document.getElementById(`ep-section-${id}`);
      if (!target) return;
      smoothScrollTo(target, reduced, 'start');
      setFlashSection('');
      cancelAnimationFrame(flashRafRef.current);
      clearTimeout(flashTimerRef.current);
      flashRafRef.current = requestAnimationFrame(() => {
        setFlashSection(id);
        flashTimerRef.current = setTimeout(() => setFlashSection(''), 420);
      });
    },
    [reduced],
  );

  React.useEffect(() => {
    if (focusSection !== 'draft') return undefined;
    const timer = setTimeout(() => {
      jump('draft');
      focusSafely(searchRef.current);
    }, 80);
    return () => clearTimeout(timer);
  }, [focusSection, jump]);

  return h(
    'section',
    { className: 'ep-settings ep-view-from-right' },
    h(
      'header',
      { className: 'ep-settings-head' },
      h('div', null, h('h2', null, t('设置')), h('p', null, hasRoster(cfg) ? t('调整自动同步到宿主，下一轮评审立即生效。') : t('至少选 1 位取证专家；未配置前不会启动任何模型。'))),
      h(SaveStatusPill, { state: saveState, onRetry: onRetrySave }),
    ),
    h(PipelinePreview, { cfg, onJump: jump }),
    h(
      'section',
      { className: `ep-settings-section${flashSection === 'draft' ? ' ep-section-flash' : ''}`, id: 'ep-section-draft' },
      h(SectionHead, {
        index: '①',
        title: t('取证阵容'),
        desc: t('并行独立取证，只读；数量等于并行数。顺序决定默认互审/终裁与灾备优先级。'),
        meta: t('必填'),
      }),
      h(RosterSection, { cfg, hostCatalog, modelOptions, modelGroups, onSave, searchRef }),
    ),
    h(
      'section',
      { className: `ep-settings-section${flashSection === 'review' ? ' ep-section-flash' : ''}`, id: 'ep-section-review' },
      h(SectionHead, { index: '②', title: t('交叉互审'), desc: t('固定开启。互审官逐条核对证据、推翻错误结论，收敛出唯一执行方案。') }),
      h(RolePicker, {
        title: t('互审官'),
        desc: t('只读 · 单轮 · 严格防卡死'),
        icon: 'eye',
        expert: reviewer || UNSET_EXPERT,
        firstPanelist,
        modelOptions,
        modelGroups,
        onSave: (next) => onSave({ ...cfg, reviewerAuto: !next || !next.provider || !next.model, reviewer: next || { label: '', provider: '', model: '' } }),
        allowAuto: true,
        auto: reviewerAuto,
        autoLabel: firstPanelist ? t('跟随第一位取证专家（{label}）', { label: firstPanelist.label }) : t('跟随第一位取证专家'),
      }),
    ),
    h(
      'section',
      { className: `ep-settings-section${flashSection === 'arbiter' ? ' ep-section-flash' : ''}`, id: 'ep-section-arbiter' },
      h(SectionHead, { index: '③', title: t('终裁定稿'), desc: t('终裁专家最终把关，并下发《裁决与后续工作部署指派单》。') }),
      h(Switch, {
        checked: cfg.enableArbiter !== false,
        onChange: (checked) => onSave({ ...cfg, enableArbiter: checked }),
        label: t('启用终裁专家'),
        description: cfg.enableArbiter !== false ? t('互审收敛后，再由终裁专家定稿') : t('关闭后，互审结果直接作为最终指派单'),
      }),
      h(
        Collapse,
        { open: cfg.enableArbiter !== false },
        h(RolePicker, {
          title: t('终裁专家'),
          desc: t('可写 · 步数与有效工时双熔断'),
          icon: 'gavel',
          expert: finalExpert || UNSET_EXPERT,
          firstPanelist,
          modelOptions,
          modelGroups,
          onSave: (next) => onSave({ ...cfg, finalAuto: !next || !next.provider || !next.model, finalExpert: next || { label: '', provider: '', model: '' } }),
          allowAuto: true,
          auto: finalAuto,
          autoLabel: firstPanelist ? t('跟随第一位取证专家（{label}）', { label: firstPanelist.label }) : t('跟随第一位取证专家'),
        }),
      ),
      h(
        Collapse,
        { open: cfg.enableArbiter === false },
        h('p', { className: 'ep-inline-note' }, h(Icon, { name: 'check', size: 13 }), t('终裁已关闭：流程只跑 ① 独立取证 → ② 交叉互审，更快更省。')),
      ),
    ),
    h(
      'section',
      { className: 'ep-settings-section', id: 'ep-section-worker' },
      h(SectionHead, { index: '·', title: t('日常主力（可选）'), desc: t('指派单的回交目标；不改变流水线执行。') }),
      h(RolePicker, {
        title: t('日常主力模型'),
        desc: t('仅用于指派单抬头与交接口径'),
        icon: 'terminal',
        expert: workerModel || UNSET_EXPERT,
        firstPanelist,
        modelOptions,
        modelGroups,
        onSave: (next) => onSave({ ...cfg, workerModel: next }),
        allowAuto: false,
        emptyLabel: t('不指定（使用当前会话模型）'),
      }),
    ),
    h(
      'section',
      { className: 'ep-settings-section', id: 'ep-section-budget' },
      h(SectionHead, { index: '·', title: t('门禁与收口'), desc: t('系统用硬性预算保证每次召唤都有结论，不会无限跑下去。') }),
      h(Switch, {
        checked: cfg.requireApproval !== false,
        onChange: (checked) => onSave({ ...cfg, requireApproval: checked }),
        label: t('启动前人工确认'),
        description: cfg.requireApproval !== false ? t('主力模型主动申请时，弹一次极简确认卡；你手动 /expert 不弹') : t('召唤即刻执行，零弹窗（更省事，也更容易误触）'),
      }),
      h(BudgetControl, { cfg, onSave }),
    ),
    h(
      'footer',
      { className: 'ep-settings-foot' },
      h('span', null, h(Icon, { name: 'shield', size: 12 }), t('未配置阵容时，/expert、@专家 与 consult_expert_panel 都不会启动任何模型。')),
    ),
  );
}

/* ═══ src/client/monitor-view.js ═══ */
function StageRail({ stages, live, compact }) {
  const t = useT();
  const list = Array.isArray(stages) ? stages : [];
  return h(
    'div',
    { className: ['ep-stages', compact ? 'ep-stages-compact' : '', live ? 'ep-stages-live' : ''].filter(Boolean).join(' '), role: 'list' },
    ...list.map((stage, index) => {
      const spec = STAGE_BY_ID[stage.id];
      const state = stage.state || 'pending';
      const experts = Array.isArray(stage.experts) ? stage.experts : [];
      const activeExperts = experts.filter((expert) => expert.failover?.role !== 'source');
      const failovers = countFailovers(experts);
      const stateText = t(STATUS_TEXT[state] || state);
      const node =
        state === 'done'
          ? h(Icon, { name: 'check', size: 13, className: 'ep-pop-in' })
          : state === 'failed' || state === 'error'
            ? h(Icon, { name: 'x', size: 13, className: 'ep-pop-in' })
            : state === 'interrupted'
              ? h(Icon, { name: 'stop', size: 10, className: 'ep-pop-in' })
              : state === 'degraded'
                ? h(Icon, { name: 'alert', size: 12, className: 'ep-pop-in' })
                : state === 'skipped'
                  ? h('span', { className: 'ep-stage-dash' }, '—')
                  : state === 'running'
                    ? h('span', { className: 'ep-stage-pulse' })
                    : h('span', null, spec ? spec.index : index + 1);
      return h(
        'div',
        {
          key: stage.id || index,
          className: `ep-stage ep-stage-${state}${stage.id === 'arbiter' && state === 'skipped' ? ' ep-stage-off' : ''}`,
          role: 'listitem',
          'aria-current': state === 'running' ? 'step' : undefined,
          title: spec ? t(spec.desc) : undefined,
        },
        h('span', { className: 'ep-stage-node' }, node),
        h(
          'div',
          { className: 'ep-stage-copy' },
          h('span', { className: 'ep-stage-title' }, spec ? t(spec.title) : stage.label || stage.id),
          h(
            'span',
            { className: 'ep-stage-meta' },
            h('span', { className: `ep-stage-state ep-tone-${statusTone(state)}` }, stateText),
            stage.id === 'draft' && activeExperts.length > 0
              ? h('span', null, t(' · {count} 位', { count: activeExperts.length }))
              : null,
            stage.id !== 'draft' && (activeExperts.length > 0 || experts.length > 0)
              ? (() => {
                  const shown = activeExperts.length > 0 ? activeExperts : experts;
                  const label = shown.length > 1
                    ? t('{label} 等 {count} 位', { label: shown[0].label || t('专家'), count: shown.length })
                    : shown[0].label || t('专家');
                  return h('span', { title: shown.map((e) => e.route).filter(Boolean).join('\n') }, ` · ${label}`);
                })()
              : null,
            failovers > 0
              ? h('span', { className: 'ep-stage-failover' }, t(' · {count} 灾备', { count: failovers }))
              : null,
            stage.id === 'arbiter' && state === 'skipped' ? h('span', null, t(' · 只跑前两轮')) : null,
          ),
        ),
      );
    }),
  );
}

function EmptyHistory({ scope, otherCount = 0, onShowAll }) {
  const t = useT();
  return h(
    'section',
    { className: 'ep-empty-history ep-content-in' },
    h('div', { className: 'ep-empty-history-icon' }, h(Icon, { name: 'layers', size: 20 })),
    h('h3', null, scope === 'session' ? t('当前会话还没有评审记录') : t('还没有评审记录')),
    h(
      'p',
      null,
      scope === 'session'
        ? t('在上方输入问题即可开始，或在对话里直接说「@专家 帮我看看」。')
        : t('遇到复杂排障或方案分歧时，随时在上方发起；结论会自动沉淀在这里。'),
    ),
    scope === 'session' && otherCount > 0 && onShowAll
      ? h(
          'div',
          { className: 'ep-empty-history-actions' },
          h(Button, { variant: 'secondary', size: 'sm', icon: 'layers', onClick: onShowAll, children: t('查看全部 {count} 条记录', { count: otherCount }) }),
        )
      : null,
  );
}

function RunStats({ groups }) {
  const t = useT();
  const stats = React.useMemo(() => {
    const list = Array.isArray(groups) ? groups : [];
    let steps = 0;
    let tokens = 0;
    let failovers = 0;
    for (const group of list) {
      let groupSteps = Number(group.steps) || 0;
      let groupTokens = Number(group.tokens) || 0;
      if (groupSteps === 0 && groupTokens === 0) {
        const seen = new Set();
        for (const run of Array.isArray(group.runs) ? group.runs : []) {
          if (seen.has(run.childId)) continue;
          seen.add(run.childId);
          groupSteps += Number(run.steps) || 0;
          groupTokens += Number(run.totalTokens) || 0;
        }
      }
      steps += groupSteps;
      tokens += groupTokens;
      failovers += Number(group.failoverCount) || 0;
    }
    return { count: list.length, steps, tokens, failovers };
  }, [groups]);

  return h(
    'div',
    { className: 'ep-run-stats' },
    h('span', { className: 'ep-run-stats-label' }, t('概览')),
    h('span', { className: 'ep-stat-inline' }, h(AnimatedNumber, { value: stats.count }), h('span', null, t(' 次评审'))),
    h('span', { className: 'ep-stat-inline' }, h(AnimatedNumber, { value: stats.steps }), h('span', null, t(' 步'))),
    h('span', { className: 'ep-stat-inline' }, h(AnimatedNumber, { value: stats.tokens, format: (n) => formatTokens(n) }), h('span', null, ' tokens')),
    stats.failovers > 0
      ? h('span', { className: 'ep-stat-inline ep-stat-warn' }, h(Icon, { name: 'route', size: 12 }), h(AnimatedNumber, { value: stats.failovers }), h('span', null, t(' 次灾备')))
      : null,
  );
}

function RunComposer({ cfg, text, onText, onSubmit, busy, disabledReason, targetSession, selectableSessions = [], onSelectSession, onOpenSettings, toast }) {
  const t = useT();
  const ref = React.useRef(null);
  const disabled = Boolean(disabledReason);
  const { panelists, reviewer, finalExpert } = resolveEffectiveRoles(cfg);

  React.useEffect(() => {
    autoGrowTextarea(ref.current, 160);
  }, [text]);

  return h(
    'section',
    { className: 'ep-composer' },
    h(
      'div',
      { className: 'ep-composer-head' },
      h('span', { className: 'ep-composer-title' }, h(Icon, { name: 'spark', size: 15 }), t('发起一次多轮评审')),
      h(
        'button',
        { type: 'button', className: 'ep-composer-preset', onClick: onOpenSettings, title: t('打开设置调整阵容') },
        h('span', null, t('① {count} 位取证', { count: panelists.length })),
        h('span', { className: 'ep-composer-arrow', 'aria-hidden': true }, '→'),
        h('span', null, t('② {label}', { label: reviewer?.label || t('互审') })),
        cfg.enableArbiter !== false ? h('span', { className: 'ep-composer-arrow', 'aria-hidden': true }, '→') : null,
        cfg.enableArbiter !== false
          ? h('span', null, t('③ {label}', { label: finalExpert?.label || t('终裁') }))
          : h('span', { className: 'ep-composer-off' }, t('终裁已关闭')),
        h(Icon, { name: 'chevronRight', size: 12, className: 'ep-composer-preset-chevron' }),
      ),
    ),
    h(
      'div',
      { className: 'ep-composer-body' },
      h('textarea', {
        ref,
        className: 'ep-textarea',
        rows: 2,
        value: text,
        placeholder: t('描述卡点、报错或方案分歧；也可以在对话里直接说「@专家 帮我看看」…'),
        onChange: (event) => onText(event.target.value),
        onKeyDown: (event) => {
          if (event.key === 'Escape') {
            event.currentTarget.blur();
          } else if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent?.isComposing) {
            event.preventDefault();
            onSubmit();
          }
        },
        'aria-label': t('描述要评审的问题'),
        disabled: disabled || busy,
      }),
      h(
        'div',
        { className: 'ep-composer-actions' },
        h(CopyButton, {
          text: '@专家 ',
          label: t('复制 @专家'),
          copiedLabel: t('已复制'),
          variant: 'ghost',
          size: 'sm',
          toast,
          toastMessage: t('已复制「@专家 」，粘贴到对话输入框即可。'),
        }),
        h(Button, {
          variant: 'primary',
          size: 'md',
          icon: 'play',
          loading: busy,
          disabled: disabled || !text.trim(),
          onClick: onSubmit,
          children: busy ? t('发起中…') : t('发起评审'),
        }),
      ),
    ),
    h(
      'div',
      { className: 'ep-composer-foot' },
      disabledReason
        ? h('p', { className: 'ep-composer-hint ep-composer-hint-warn' }, h(Icon, { name: 'alert', size: 12 }), disabledReason)
        : h(
            'p',
            { className: 'ep-composer-hint' },
            targetSession?.autoPicked && targetSession.title
              ? t('Enter 发起至「{title}」· Shift+Enter 换行 · 含步数与有效工时收口保护', { title: targetSession.title })
              : t('Enter 发起 · Shift+Enter 换行 · 全程有步数与有效工时收口保护'),
          ),
      selectableSessions.length > 1 && onSelectSession
        ? h(
            'label',
            { className: 'ep-session-picker' },
            h('span', null, t('目标会话')),
            h(
              'select',
              {
                className: 'ep-session-select',
                value: targetSession?.id || '',
                onChange: (event) => onSelectSession(event.target.value),
                'aria-label': t('选择发起评审的目标会话'),
              },
              ...selectableSessions.map((session) =>
                h('option', { key: session.id, value: session.id }, session.title || session.id.slice(0, 8)),
              ),
            ),
          )
        : null,
    ),
  );
}

function LiveStrip({ groups, onStopAll, busy }) {
  const t = useT();
  const reduced = useReducedMotion();
  const now = useNow(1000, groups.length > 0);
  const first = groups[0];
  const elapsed = first ? Math.max(0, now - (first.startedAt || now)) : 0;
  const stage = first?.activeStage ? t(stageLabelOf(first.activeStage)) : t('准备中');
  return h(
    'section',
    { className: 'ep-live-strip ep-content-in' },
    h('span', { className: 'ep-live-dot' }),
    h(
      'div',
      { className: 'ep-live-copy' },
      h('strong', null, t('评审进行中 · {count} 个批次', { count: groups.length })),
      h('span', null, t('{stage} · 已运行 {duration} · 预算与收口保护已开启', { stage, duration: formatDuration(elapsed) })),
    ),
    h(
      'div',
      { className: 'ep-live-actions' },
      h(Button, {
        variant: 'ghost',
        size: 'sm',
        icon: 'layers',
        onClick: () => smoothScrollTo(document.getElementById('ep-live-runs'), reduced, 'start'),
        children: t('查看进度'),
      }),
      h(ConfirmButton, {
        label: t('全部收尾'),
        confirmLabel: t('停止所有运行中的专家，已产出的证据会保留并汇总。'),
        onConfirm: onStopAll,
        busy,
        icon: 'stop',
        size: 'sm',
      }),
    ),
  );
}

function ExpertRow({ expert, source, run, cfg, live, onOpen }) {
  const t = useT();
  const failover = expert.failover || run?.failover;
  const isSource = failover && failover.role === 'source';
  const failoverHistory = extractFailoverEvents(expert).length > 0 ? extractFailoverEvents(expert) : extractFailoverEvents(run);
  const failoverSources = failoverHistory.filter((event) => event?.role === 'source' && event.from && event.to);
  const failoverTitle =
    failoverSources.length > 0
      ? failoverSources
          .map((event) =>
            t('原路由 {from} 首步无输出（{reason}），已自动切换至 {to}', {
              from: event.from,
              reason: event.reason || 'error',
              to: event.to,
            }),
          )
          .join('\n')
      : '';
  const steps = Number(expert.steps) || 0;
  const maxSteps = Number(expert.maxSteps) || cfg.maxStepsPerExpert || BUDGET.DEFAULT_STEPS;
  const activeWorkMs = Number(expert.activeWorkMs) || 0;
  const timeoutMs = (cfg.expertTimeoutSeconds || BUDGET.DEFAULT_TIMEOUT_S) * 1000;
  const stepLocked = expert.stepLocked === true || steps >= maxSteps;
  const timeLocked = expert.timeLocked === true;
  const running = expert.activity === 'running';
  const locked = running && (stepLocked || timeLocked);
  const tool = run?.currentTool || '';
  const doneText = expert.activity === 'error' ? t('失败') : expert.activity === 'interrupted' ? t('已收尾') : t('已完成');

  return h(
    'div',
    { className: `ep-expert-row${running ? ' ep-expert-row-live' : ''}${isSource ? ' ep-expert-row-source' : ''}` },
    h(
      'div',
      { className: 'ep-expert-main' },
      h(
        'div',
        { className: 'ep-expert-top' },
        h(StatusDot, { status: locked ? 'locked' : expert.activity || (running ? 'running' : 'completed') }),
        h('span', { className: 'ep-expert-name' }, expert.label || t('专家')),
        h('code', { className: 'ep-expert-route', title: expert.route }, shortRoute(expert.route, t)),
        failover && !isSource
          ? h(
              Pill,
              {
                tone: 'warn',
                icon: 'route',
                title:
                  failoverTitle ||
                  t('原路由 {from} 首步无输出（{reason}），已自动切换至 {to}', {
                    from: failover.from,
                    reason: failover.reason || 'error',
                    to: failover.to,
                  }),
              },
              t('路由灾备'),
            )
          : null,
        failover && !isSource
          ? h('span', { className: 'ep-expert-failover-note' }, t('接替 {route}', { route: shortRoute(failover.from, t) }))
          : null,
        isSource ? h(Pill, { tone: 'muted', icon: 'route', title: failoverTitle || undefined }, t('原路由失败')) : null,
        isSource && failover?.to
          ? h('span', { className: 'ep-expert-failover-note' }, t('→ {route} 接替', { route: shortRoute(failover.to, t) }))
          : null,
        running && tool
          ? h(
              'span',
              { key: `${locked ? 'lock:' : 'tool:'}${tool}`, className: `ep-tool-chip${locked ? ' ep-tool-chip-locked' : ''}`, title: locked ? t('收尾中：{tool}', { tool }) : tool },
              h('span', { className: 'ep-tool-dot' }),
              h('span', { className: 'ep-tool-text' }, locked ? t('收尾中：{tool}', { tool }) : tool),
            )
          : running
            ? h('span', { key: locked ? 'lock:idle' : 'idle', className: `ep-tool-chip ep-tool-idle${locked ? ' ep-tool-chip-locked' : ''}` }, h('span', { className: 'ep-tool-text' }, locked ? t('正在收口') : t('推理中')))
            : null,
        !running ? h('span', { className: 'ep-expert-done' }, doneText) : null,
      ),
      live && running
        ? h(
            'div',
            { className: 'ep-expert-meters' },
            h(Meter, {
              label: t('步数'),
              value: steps,
              max: maxSteps,
              marker: BUDGET.NUDGE_RATIO,
              locked: stepLocked,
              tone: stepLocked ? 'warn' : 'accent',
              lockLabel: t('100% 锁工具'),
              formatValue: (value, max) => t('{value} / {max} 步', { value: Math.round(value), max: Math.round(max) }),
              hint: t('60% 提示收口 · 100% 锁定工具'),
            }),
            h(Meter, {
              label: t('有效工时'),
              value: activeWorkMs,
              max: timeoutMs,
              marker: BUDGET.TIME_LOCK_RATIO,
              locked: timeLocked,
              tone: timeLocked ? 'warn' : 'muted',
              lockLabel: t('70% 锁工具'),
              formatValue: (value, max) => `${formatCompactDuration(value)} / ${formatCompactDuration(max)}`,
              hint: t('有效工时不含工具等待 · 70% 锁定工具'),
            }),
            stepLocked || timeLocked
              ? h(
                  'span',
                  { className: 'ep-expert-lockline ep-content-in' },
                  h(Icon, { name: 'lock', size: 11 }),
                  stepLocked ? t('步数已达上限，正在收口') : t('有效工时已达 70%，正在收口'),
                )
              : null,
          )
        : h(
            'div',
            { className: 'ep-expert-meters ep-expert-meters-static' },
            h('span', null, t('{steps} 步', { steps })),
            h('span', null, formatCompactDuration(Number(run?.durationMs) || activeWorkMs)),
            h('span', null, `${formatTokens(Number(run?.totalTokens) || 0)} tok`),
            failover && !isSource
              ? h(
                  'span',
                  { className: 'ep-expert-failover-note' },
                  `${shortRoute(failover.from, t)} → ${shortRoute(failover.to, t)}`,
                )
              : null,
          ),
    ),
    h(IconButton, {
      icon: 'external',
      label: t('打开 {label} 子会话', { label: expert.label || t('专家') }),
      onClick: () => onOpen(expert.childId),
      size: 14,
    }),
    source
      ? h(
          'div',
          { className: 'ep-expert-source' },
          h(Icon, { name: 'route', size: 11 }),
          h('span', null, t('原路由 {label} 首步无输出（{reason}）', {
            label: source.label || t('专家'),
            reason: source.failover?.reason || 'error',
          })),
          h('button', { type: 'button', className: 'ep-expert-source-link', onClick: () => onOpen(source.childId) }, t('查看原路由轨迹')),
        )
      : null,
  );
}

function FollowupComposer({ open, experts, target, onTarget, text, onText, onSend, busy, error, onClose }) {
  const t = useT();
  const wrapRef = React.useRef(null);
  const ref = React.useRef(null);
  const selectable = React.useMemo(() => {
    const liveTargets = experts.filter((expert) => expert.failover?.role !== 'source');
    return liveTargets.length > 0 ? liveTargets : experts;
  }, [experts]);
  const targetItems = React.useMemo(
    () =>
      selectable.map((expert) => ({
        id: expert.childId,
        label: `${expert.label || t('专家')}${expert.stageId ? ` · ${t(shortStageLabel(expert.stageId))}` : expert.stageLabel ? ` · ${t(expert.stageLabel)}` : ''}`,
      })),
    [selectable, t],
  );
  const activeExpert = selectable.find((expert) => expert.childId === target) || selectable[0];

  React.useEffect(() => {
    if (!open) return undefined;
    const focusInput = (respectInside) => {
      if (respectInside && wrapRef.current && wrapRef.current.contains(document.activeElement)) return;
      focusSafely(ref.current, { preventScroll: true });
    };
    const raf = requestAnimationFrame(() => focusInput(false));
    const timer = setTimeout(() => focusInput(true), 180);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
    };
  }, [open]);

  React.useEffect(() => {
    autoGrowTextarea(ref.current, 140);
  }, [text]);

  return h(
    'div',
    { ref: wrapRef, className: 'ep-followup' },
    h(TargetChipTabs, {
      items: targetItems,
      value: target,
      onChange: onTarget,
      ariaLabel: t('选择追问对象'),
      className: 'ep-followup-targets',
    }),
    h(
      'div',
      { className: 'ep-followup-row' },
      h('textarea', {
        ref,
        rows: 2,
        className: 'ep-textarea ep-followup-input',
        placeholder: activeExpert
          ? t('向 {label} 补充约束或追问（Enter 发送，Esc 取消）', { label: activeExpert.label || t('专家') })
          : t('补充约束或追问本次评审（Enter 发送，Esc 取消）'),
        value: text,
        onChange: (event) => onText(event.target.value),
        onKeyDown: (event) => {
          if (event.key === 'Escape') {
            event.preventDefault();
            onClose();
          } else if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent?.isComposing) {
            event.preventDefault();
            onSend();
          }
        },
        'aria-label': t('输入追问内容'),
        disabled: busy,
      }),
      h(Button, {
        variant: 'primary',
        size: 'sm',
        icon: 'message',
        loading: busy,
        disabled: !text.trim() || !target,
        onClick: onSend,
        children: busy ? t('发送中…') : t('发送追问'),
      }),
      h(Button, { variant: 'ghost', size: 'sm', onClick: onClose, children: t('取消') }),
    ),
    h(
      Collapse,
      { open: Boolean(error) },
      h('p', { key: error || 'none', className: `ep-followup-error${error ? ' ep-nudge' : ''}` }, h(Icon, { name: 'alert', size: 12 }), error),
    ),
  );
}

const DETAIL_TABS = [
  { id: 'verdict', label: '裁决' },
  { id: 'trail', label: '轨迹' },
  { id: 'packet', label: '任务单' },
];

function DetailError({ message, onRetry }) {
  const t = useT();
  return h(
    'div',
    { className: 'ep-detail-error' },
    h(Icon, { name: 'alert', size: 13 }),
    message,
    h(Button, { variant: 'ghost', size: 'sm', icon: 'refresh', onClick: onRetry, children: t('重试') }),
  );
}

const RunCard = memoize(
  function RunCard({ group, cfg, live, hasLive, currentSessionId, stopBusy, onOpen, onStop, onFollowup, onRetry, toast }) {
    const t = useT();
    const detailTabs = React.useMemo(() => DETAIL_TABS.map((tab) => ({ ...tab, label: t(tab.label) })), [t]);
    const [expanded, setExpanded] = React.useState(false);
    const [detailTab, setDetailTab] = React.useState('verdict');
    const [detailDir, setDetailDir] = React.useState('right');
    const [selectedChild, setSelectedChild] = React.useState(group.finalChildId || group.experts[0]?.childId || '');
    const [detailByChild, setDetailByChild] = React.useState({});
    const [detailLoading, setDetailLoading] = React.useState('');
    const [detailErrorByChild, setDetailErrorByChild] = React.useState({});
    const [followupOpen, setFollowupOpen] = React.useState(false);
    const [followupText, setFollowupText] = React.useState('');
    const [followupTarget, setFollowupTarget] = React.useState(group.finalChildId || group.experts[0]?.childId || '');
    const [followupBusy, setFollowupBusy] = React.useState(false);
    const [followupError, setFollowupError] = React.useState('');
    const mountedRef = React.useRef(true);
    const detailCacheRef = React.useRef({});
    const detailInflightRef = React.useRef(new Set());
    const now = useNow(1000, live);

    React.useEffect(() => {
      mountedRef.current = true;
      return () => {
        mountedRef.current = false;
      };
    }, []);

    const runByChild = React.useMemo(() => {
      const map = new Map();
      for (const run of Array.isArray(group.runs) ? group.runs : []) map.set(run.childId, run);
      return map;
    }, [group.runs]);

    const experts = Array.isArray(group.experts) ? group.experts : [];
    const fallbackChildId = group.finalChildId || experts.find((e) => e.failover?.role !== 'source')?.childId || experts[0]?.childId || '';

    React.useEffect(() => {
      if (!selectedChild || !experts.some((expert) => expert.childId === selectedChild)) {
        if (fallbackChildId) setSelectedChild(fallbackChildId);
      }
      if (!followupTarget || !experts.some((expert) => expert.childId === followupTarget)) {
        if (fallbackChildId) setFollowupTarget(fallbackChildId);
      }
    }, [fallbackChildId, experts, selectedChild, followupTarget]);

    const finalText = group.finalText || '';
    const isTruncated = finalText.length > 680;
    const previewText = isTruncated ? `${finalText.slice(0, 680).trimEnd()}…` : finalText;
    const stageTitle = group.activeStage
      ? t(stageLabelOf(group.activeStage))
      : group.single
        ? t(stageLabelOf(stageIdOf(group.runs[0] || {})))
        : group.tier === 'followup'
          ? t('多轮追问')
          : t('多轮评审');
    const elapsed = Math.max(0, now - (group.startedAt || now));
    const degraded = (Array.isArray(group.stages) ? group.stages : []).some((stage) => stage.state === 'degraded');
    const title = live
      ? t('评审进行中 · {stage}', { stage: stageTitle })
      : group.status === 'error'
        ? t('评审中断')
        : group.status === 'interrupted'
          ? t('评审已收尾')
          : degraded
            ? t('评审完成 · 部分专家失败')
            : group.tier === 'followup'
              ? t('追问完成')
              : group.single
                ? t('历史记录')
                : t('评审完成');
    const subtitle = group.summary || group.sessionTitle || t('多轮评审');
    const meta = [
      formatRelative(group.startedAt, t) || t('刚刚'),
      !live && group.durationMs > 0 ? formatDuration(group.durationMs) : '',
      group.steps > 0 ? t('{count} 步', { count: group.steps }) : '',
      group.tokens > 0 ? `${formatTokens(group.tokens)} tokens` : '',
      group.failoverCount > 0 ? t('{count} 次灾备', { count: group.failoverCount }) : '',
    ].filter(Boolean);

    const loadDetail = React.useCallback(async (childId, force = false) => {
      if (!childId) return;
      if (!force && detailCacheRef.current[childId]) return;
      if (detailInflightRef.current.has(childId)) return;
      detailInflightRef.current.add(childId);
      setDetailLoading(childId);
      setDetailErrorByChild((prev) => (prev[childId] ? { ...prev, [childId]: '' } : prev));
      try {
        const data = await callHostApi(`detail?childId=${encodeURIComponent(childId)}`);
        if (!mountedRef.current) return;
        detailCacheRef.current[childId] = data;
        setDetailByChild((prev) => ({ ...prev, [childId]: data }));
      } catch (error) {
        if (!mountedRef.current) return;
        setDetailErrorByChild((prev) => ({ ...prev, [childId]: error.message || t('无法读取子会话轨迹') }));
      } finally {
        detailInflightRef.current.delete(childId);
        if (mountedRef.current) setDetailLoading((cur) => (cur === childId ? '' : cur));
      }
    }, [t]);

    const selectedExpertSteps = experts.find((expert) => expert.childId === selectedChild)?.steps || 0;
    React.useEffect(() => {
      if (expanded && (detailTab !== 'verdict' || !finalText)) {
        loadDetail(selectedChild, live && selectedExpertSteps > 0);
      }
    }, [expanded, detailTab, selectedChild, finalText, live, selectedExpertSteps, loadDetail]);

    const switchDetailTab = (next) => {
      if (next === detailTab) return;
      const prevIdx = DETAIL_TABS.findIndex((t) => t.id === detailTab);
      const nextIdx = DETAIL_TABS.findIndex((t) => t.id === next);
      setDetailDir(nextIdx >= prevIdx ? 'right' : 'left');
      setDetailTab(next);
      if (next !== 'verdict') loadDetail(selectedChild, live);
    };

    const sendFollowup = async () => {
      if (!followupText.trim() || !followupTarget) return;
      setFollowupBusy(true);
      setFollowupError('');
      const ok = await onFollowup(group, followupTarget, followupText.trim());
      if (!mountedRef.current) return;
      setFollowupBusy(false);
      if (ok) {
        setFollowupText('');
        setFollowupOpen(false);
      } else {
        setFollowupError(t('发送失败，内容已保留；可重试或打开子会话继续。'));
      }
    };

    const selectedDetail = detailByChild[selectedChild];
    const selectedDetailError = detailErrorByChild[selectedChild] || '';
    const selectedExpert = experts.find((expert) => expert.childId === selectedChild) || experts[0];
    const trailItems = React.useMemo(
      () =>
        experts.map((expert) => ({
          id: expert.childId,
          label: `${expert.label || t('专家')}${expert.stageId ? ` · ${t(shortStageLabel(expert.stageId))}` : expert.stageLabel ? ` · ${t(expert.stageLabel)}` : ''}`,
        })),
      [experts, t],
    );
    const baseVisible = live ? experts : experts.slice(0, 6);
    const sourceForTarget = new Map();
    for (const target of baseVisible) {
      const fo = target.failover;
      if (!fo || fo.role !== 'target' || !fo.from || !fo.to) continue;
      const source = baseVisible.find(
        (candidate) =>
          candidate.childId !== target.childId &&
          candidate.failover?.role === 'source' &&
          candidate.failover.from === fo.from &&
          candidate.failover.to === fo.to,
      );
      if (source) sourceForTarget.set(target.childId, source);
    }
    const hiddenSources = new Set([...sourceForTarget.values()].map((source) => source.childId));
    const visibleExperts = baseVisible.filter((expert) => !hiddenSources.has(expert.childId));
    const degradedStage = !live ? (Array.isArray(group.stages) ? group.stages : []).find((stage) => stage.state === 'degraded') : null;
    const degradedExperts = Array.isArray(degradedStage?.experts) ? degradedStage.experts : [];
    const degradedDone = degradedExperts.filter((expert) => expert.emptyConclusion !== true && CONCLUDED_STATUSES.has(expert.activity)).length;
    const degradedFailed = degradedExperts.filter((expert) => expert.activity === 'error').length;
    const finalStageId = group.finalRun
      ? stageIdOf(group.finalRun)
      : group.tier === 'followup'
        ? 'followup'
        : group.tier === 'review_no_arbiter'
          ? 'review'
          : (Array.isArray(group.stages) ? group.stages : []).some((s) => s.id === 'arbiter' && s.state !== 'skipped' && s.experts?.length > 0)
            ? 'arbiter'
            : experts[0]?.stageId || 'draft';
    const finalStageShort = t(shortStageLabel(finalStageId));
    const degradedSummary =
      degradedStage && degradedExperts.length > 0
        ? t('{done}/{total} 位已产出结论{failed}', {
            done: degradedDone,
            total: degradedExperts.length,
            failed: degradedFailed > 0 ? t('，{count} 位失败', { count: degradedFailed }) : t('，其余未完成'),
          }) +
          t('；{stage}基于现有材料完成。', {
            stage: finalStageShort === t('终裁') ? t('终裁') : t('汇总'),
          })
        : '';
    const canInspect = experts.length > 0 || Boolean(finalText) || expanded;
    const openSessionTarget = expanded && detailTab === 'trail' && selectedChild ? selectedChild : group.finalChildId;
    const openSessionLabel =
      expanded && detailTab === 'trail' && selectedExpert
        ? t('打开 {label} 会话', { label: selectedExpert.label })
        : t('打开{stage}会话', { stage: finalStageShort });
    const detailMetaText = group.finalRun
      ? `${finalStageShort} · ${group.finalRun.expert}`
      : experts.length === 1
        ? `${t(shortStageLabel(experts[0].stageId || finalStageId))} · ${experts[0].label}`
        : t('{count} 位专家', { count: experts.length });

    return h(
      'article',
      { className: `ep-run${live ? ' ep-run-live' : ''}${group.status === 'error' ? ' ep-run-error' : ''}`, 'aria-busy': live ? true : undefined },
      h(
        'header',
        { className: 'ep-run-head' },
        h(
          'div',
          { className: 'ep-run-head-main' },
          h(
            'div',
            { className: 'ep-run-title-row' },
            h(StatusDot, { status: live ? 'running' : degraded ? 'degraded' : group.status }),
            h('h3', { className: 'ep-run-title' }, title),
            live ? h('span', { className: 'ep-run-elapsed' }, formatDuration(elapsed)) : null,
          ),
          h('p', { className: 'ep-run-subtitle', title: subtitle }, subtitle),
        ),
        h(
          'div',
          { className: 'ep-run-head-meta' },
          group.sessionId && group.sessionId !== currentSessionId
            ? h(
                Pill,
                {
                  tone: 'muted',
                  icon: 'layers',
                  title: t('所属主会话：{title}', { title: group.sessionTitle || group.sessionId }),
                },
                shortCwd(group.sessionTitle) || t('其他会话'),
              )
            : null,
          h('span', { className: 'ep-run-meta' }, meta.join(' · ')),
        ),
      ),
      group.single
        ? h(
            'div',
            { className: 'ep-single-stage' },
            h(Pill, { tone: 'muted', icon: 'file' }, t(stageLabelOf(stageIdOf(group.runs[0] || {})))),
            h('span', null, group.experts[0]?.label || t('专家')),
            h('code', null, shortRoute(group.experts[0]?.route || '', t)),
          )
        : h(StageRail, { stages: group.stages, live, compact: !live }),
      degradedSummary ? h('p', { className: 'ep-run-degraded-note' }, h(Icon, { name: 'alert', size: 12 }), degradedSummary) : null,
      live
        ? h(
            'div',
            { className: 'ep-expert-list' },
            ...visibleExperts.map((expert) => h(ExpertRow, { key: expert.childId, expert, source: sourceForTarget.get(expert.childId), run: runByChild.get(expert.childId), cfg, live: true, onOpen })),
          )
        : null,
      !live && finalText
        ? h(
            Collapse,
            { open: !expanded },
            h(
              'div',
              { className: 'ep-verdict' },
              h('div', { className: 'ep-verdict-head' }, h('span', { className: 'ep-verdict-label' }, h(Icon, { name: 'gavel', size: 13 }), group.tier === 'followup' ? t('追问结论') : t('裁决与指派单'))),
              h(Markdown, { text: previewText }),
              isTruncated
                ? h(
                    'button',
                    {
                      type: 'button',
                      className: 'ep-verdict-more',
                      onClick: () => {
                        setDetailTab('verdict');
                        setExpanded(true);
                      },
                    },
                    t('展开完整指派单'),
                    h(Icon, { name: 'chevron', size: 12 }),
                  )
                : null,
              group.emptyConclusion
                ? h('p', { className: 'ep-verdict-warn' }, h(Icon, { name: 'alert', size: 12 }), t('本轮未产出正式正文，以上为推理摘要兜底。'))
                : null,
            ),
          )
        : !live && !finalText
          ? h(
              'div',
              { className: 'ep-verdict-empty' },
              h(Icon, { name: 'file', size: 15 }),
              h(
                'span',
                null,
                group.status === 'error'
                  ? t('评审中断，未生成指派单；可查看轨迹排查原因。')
                  : t('本次评审还没有可展示的正文。'),
              ),
            )
          : null,
      live && group.emptyConclusion
        ? h('div', { className: 'ep-verdict-warn ep-verdict-warn-live' }, h(Icon, { name: 'alert', size: 12 }), t('有专家已收尾但未产出正式正文，已保留推理摘要。'))
        : null,
      h(
        Collapse,
        { open: expanded, lazy: true },
        h(
          'div',
          { className: 'ep-detail' },
          h(
            'div',
            { className: 'ep-detail-head' },
            h(SegmentedControl, {
              items: detailTabs,
              value: detailTab,
              onChange: switchDetailTab,
              ariaLabel: t('评审详情'),
              variant: 'small',
            }),
            h('div', { className: 'ep-detail-meta' }, detailMetaText),
          ),
          detailTab === 'verdict'
            ? h(
                'div',
                { key: 'pane-verdict', className: `ep-detail-body ep-pane-from-${detailDir}` },
                finalText ? h(Markdown, { text: finalText }) : h('p', { className: 'ep-detail-empty' }, t('还没有可展示的裁决正文。')),
                group.emptyConclusion
                  ? h('p', { className: 'ep-verdict-warn' }, h(Icon, { name: 'alert', size: 12 }), t('本轮未产出正式正文，以上为推理摘要兜底。'))
                  : null,
              )
            : detailTab === 'trail'
              ? h(
                  'div',
                  { key: 'pane-trail', className: `ep-detail-body ep-pane-from-${detailDir}` },
                  h(TargetChipTabs, {
                    items: trailItems,
                    value: selectedChild,
                    onChange: setSelectedChild,
                    ariaLabel: t('选择专家轨迹'),
                    className: 'ep-trail-targets',
                  }),
                  detailLoading === selectedChild && !selectedDetail
                    ? h(Skeleton, { lines: 4 })
                    : selectedDetailError
                      ? h(DetailError, { message: selectedDetailError, onRetry: () => loadDetail(selectedChild, true) })
                      : selectedDetail
                        ? h(
                            'div',
                            { key: selectedChild, className: 'ep-trail ep-content-in' },
                            selectedDetail.responseText
                              ? h(
                                  'div',
                                  { className: 'ep-trail-verdict' },
                                  h(
                                    'div',
                                    { className: 'ep-verdict-label' },
                                    t('{label} 的结论', { label: selectedExpert?.label || t('专家') }),
                                  ),
                                  h(Markdown, { text: selectedDetail.responseText }),
                                )
                              : null,
                            selectedDetail.filesWritten?.length > 0
                              ? h('div', { className: 'ep-file-chips' }, h('span', null, t('修改文件')), ...selectedDetail.filesWritten.slice(0, 8).map((file) => h('code', { key: file, title: file }, file.split('/').pop())))
                              : null,
                            Array.isArray(selectedDetail.timeline) && selectedDetail.timeline.length > 0
                              ? h(
                                  'div',
                                  { className: 'ep-timeline' },
                                  ...selectedDetail.timeline.slice(-40).map((item, index) =>
                                    h(
                                      'div',
                                      { key: `${item.seq}-${index}`, className: 'ep-timeline-item' },
                                      h('span', { className: 'ep-timeline-step' }, `S${item.step || '?'}`),
                                      h('code', { className: 'ep-timeline-tool' }, item.tool),
                                      h('span', { className: 'ep-timeline-sum' }, item.summary),
                                    ),
                                  ),
                                )
                              : h('p', { className: 'ep-detail-empty' }, t('这次子会话没有记录到工具调用。')),
                          )
                        : h(Skeleton, { lines: 3 }),
                )
              : h(
                  'div',
                  { key: 'pane-packet', className: `ep-detail-body ep-pane-from-${detailDir}` },
                  detailLoading === selectedChild && !selectedDetail
                    ? h(Skeleton, { lines: 4 })
                    : selectedDetailError && !(selectedDetail?.promptText || group.promptText)
                      ? h(DetailError, { message: selectedDetailError, onRetry: () => loadDetail(selectedChild, true) })
                      : selectedDetail?.promptText || group.promptText
                        ? h(
                            'div',
                            { className: 'ep-packet-wrap ep-content-in' },
                            h(
                              'div',
                              { className: 'ep-verdict-head' },
                              h('span', { className: 'ep-verdict-label' }, t('原始委派任务单')),
                              h(CopyButton, { text: selectedDetail?.promptText || group.promptText, label: t('复制任务单'), copiedLabel: t('已复制'), toast }),
                            ),
                            h('div', { className: 'ep-verdict-text ep-packet-text' }, selectedDetail?.promptText || group.promptText),
                          )
                        : h('p', { className: 'ep-detail-empty' }, t('没有记录到原始任务单。')),
                ),
        ),
      ),
      h(
        'div',
        { className: 'ep-run-actions' },
        live
          ? h(ConfirmButton, {
              label: t('提前收尾'),
              confirmLabel: t('停止剩余取证，并用已产出的证据汇总。'),
              onConfirm: () => onStop(group.experts.find((expert) => expert.activity === 'running')?.childId, group.sessionId),
              busy: stopBusy,
              icon: 'stop',
              size: 'sm',
            })
          : experts.length > 0
            ? h(Button, {
                variant: 'ghost',
                size: 'sm',
                icon: 'message',
                ariaExpanded: followupOpen,
                onClick: () => setFollowupOpen((value) => !value),
                children: followupOpen ? t('收起追问') : t('追问'),
              })
            : null,
        !live && finalText
          ? h(CopyButton, { text: finalText, label: group.tier === 'followup' ? t('复制结论') : t('复制指派单'), copiedLabel: t('已复制'), variant: 'ghost', size: 'sm', toast })
          : null,
        !live && openSessionTarget
          ? h(Button, { variant: 'ghost', size: 'sm', icon: 'external', onClick: () => onOpen(openSessionTarget), children: openSessionLabel })
          : null,
        !live && !hasLive && (group.status === 'error' || group.status === 'interrupted')
          ? h(Button, { variant: 'secondary', size: 'sm', icon: 'refresh', onClick: () => onRetry(group.summary), children: t('重新发起') })
          : null,
        h('span', { className: 'ep-run-actions-spacer' }),
        canInspect
          ? h(Button, {
              variant: 'ghost',
              size: 'sm',
              icon: 'chevron',
              iconClassName: `ep-chevron-rot${expanded ? ' ep-chevron-rot-open' : ''}`,
              ariaExpanded: expanded,
              onClick: () => {
                if (!expanded && !finalText) setDetailTab('trail');
                setExpanded((value) => !value);
              },
              children: expanded ? t('收起详情') : finalText ? t('查看详情与轨迹') : t('查看轨迹'),
            })
          : null,
      ),
      h(
        Collapse,
        { open: followupOpen, lazy: true },
        h(
          'div',
          { className: 'ep-followup-wrap' },
          h(FollowupComposer, {
            open: followupOpen,
            experts,
            target: followupTarget,
            onTarget: setFollowupTarget,
            text: followupText,
            onText: setFollowupText,
            onSend: sendFollowup,
            busy: followupBusy,
            error: followupError,
            onClose: () => {
              setFollowupOpen(false);
              setFollowupError('');
            },
          }),
        ),
      ),
    );
  },
  (prev, next) => {
    if (prev.live || next.live) return false;
    if (
      prev.hasLive !== next.hasLive ||
      prev.currentSessionId !== next.currentSessionId ||
      prev.stopBusy !== next.stopBusy ||
      prev.onOpen !== next.onOpen ||
      prev.onStop !== next.onStop ||
      prev.onFollowup !== next.onFollowup ||
      prev.onRetry !== next.onRetry
    ) {
      return false;
    }
    const a = prev.group;
    const b = next.group;
    if (
      a.runId !== b.runId ||
      a.status !== b.status ||
      a.tier !== b.tier ||
      a.single !== b.single ||
      a.sessionId !== b.sessionId ||
      a.sessionTitle !== b.sessionTitle ||
      a.startedAt !== b.startedAt ||
      a.steps !== b.steps ||
      a.tokens !== b.tokens ||
      a.durationMs !== b.durationMs ||
      a.failoverCount !== b.failoverCount ||
      a.finalChildId !== b.finalChildId ||
      a.finalRun?.expert !== b.finalRun?.expert ||
      a.finalText !== b.finalText ||
      a.promptText !== b.promptText ||
      a.summary !== b.summary ||
      a.emptyConclusion !== b.emptyConclusion
    ) {
      return false;
    }
    const aStages = Array.isArray(a.stages) ? a.stages : [];
    const bStages = Array.isArray(b.stages) ? b.stages : [];
    if (aStages.length !== bStages.length) return false;
    for (let i = 0; i < aStages.length; i += 1) {
      if (aStages[i].id !== bStages[i].id || aStages[i].state !== bStages[i].state || (aStages[i].experts?.length || 0) !== (bStages[i].experts?.length || 0)) {
        return false;
      }
    }
    const aExp = Array.isArray(a.experts) ? a.experts : [];
    const bExp = Array.isArray(b.experts) ? b.experts : [];
    if (aExp.length !== bExp.length) return false;
    for (let i = 0; i < aExp.length; i += 1) {
      if (aExp[i].childId !== bExp[i].childId || aExp[i].label !== bExp[i].label || aExp[i].activity !== bExp[i].activity || aExp[i].failover?.role !== bExp[i].failover?.role) {
        return false;
      }
    }
    return true;
  },
);

/* ═══ src/client/app.js ═══ */
const PanelStyles = memoize(function PanelStyles() {
  return h('style', null, EP_CSS);
});

const EMPTY_PANEL_SNAPSHOT = Object.freeze({
  rows: [],
  hostState: null,
  runGroups: [],
  activeSessions: null,
  hasLive: false,
});

function ExpertPanel({ sessionId, store, openSession, t: slotT }) {
  const inheritedT = useT();
  const t = typeof slotT === 'function' ? slotT : inheritedT;
  const currentSessionId = typeof sessionId === 'string' && sessionId.trim() ? sessionId.trim() : undefined;
  let panelSnap = EMPTY_PANEL_SNAPSHOT;
  try {
    panelSnap = React.useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot) ?? EMPTY_PANEL_SNAPSHOT;
  } catch {
    panelSnap = EMPTY_PANEL_SNAPSHOT;
  }
  const { rows: allRuns, hostState, runGroups: hostRunGroups, activeSessions: rawActiveSessions } = panelSnap;

  const reduced = useReducedMotion();
  const hostCatalog = useHostModelCatalog();
  const toastCtl = useToast();
  const { toast, show: showToast, dismiss: dismissToast, pause: pauseToast, resume: resumeToast } = toastCtl;
  const [connection, setConnection] = React.useState({ status: 'connecting', error: '' });
  const [booted, setBooted] = React.useState(false);
  const [cfg, setCfg] = React.useState(() => readLocalSettings());
  const [activeTab, setActiveTab] = React.useState('monitor');
  const [hasSwitchedTab, setHasSwitchedTab] = React.useState(false);
  const [scope, setScope] = React.useState('auto');
  const [historyLimit, setHistoryLimit] = React.useState(20);
  const [pickedSessionId, setPickedSessionId] = React.useState('');
  const [focusSection, setFocusSection] = React.useState('');
  const [summonText, setSummonText] = React.useState('');
  const [summonBusy, setSummonBusy] = React.useState(false);
  const [stopBusy, setStopBusy] = React.useState(false);
  const [saveState, setSaveState] = React.useState({ status: 'idle', at: 0, error: '' });

  const cfgRef = React.useRef(cfg);
  const mountedRef = React.useRef(true);
  const hydratedRef = React.useRef(false);
  const savingRef = React.useRef(false);
  const saveFailedRef = React.useRef(false);
  const pendingSaveRef = React.useRef(null);
  const lastPayloadRef = React.useRef(null);
  const configVersionRef = React.useRef(0);
  const saveSeqRef = React.useRef(0);
  const inflightRef = React.useRef(Promise.resolve());
  const saveTimerRef = React.useRef(0);
  const focusTimerRef = React.useRef(0);
  const retryTimerRef = React.useRef(0);
  const toastApi = React.useMemo(() => ({ show: showToast, dismiss: dismissToast }), [showToast, dismissToast]);

  React.useEffect(() => {
    cfgRef.current = cfg;
  }, [cfg]);

  /** Unified serialized settings PUT pipeline shared by hydration and live edits. */
  const commitSave = React.useCallback(
    (payload, { isHydration = false } = {}) => {
      lastPayloadRef.current = payload;
      const seq = ++saveSeqRef.current;
      savingRef.current = true;
      saveFailedRef.current = false;
      if (!isHydration && mountedRef.current) {
        setSaveState({ status: 'saving', at: 0, error: '' });
      }
      const task = inflightRef.current.then(async () => {
        try {
          if (seq !== saveSeqRef.current || (isHydration && configVersionRef.current > 0)) return;
          const res = await callHostApi('config', 'PUT', payload, 12000);
          if (seq !== saveSeqRef.current || (isHydration && configVersionRef.current > 0)) return;
          saveFailedRef.current = false;
          if (res?.state) {
            store.setHostState(res.state);
            if (res.state.config && !pendingSaveRef.current) {
              const merged = normalizeConfig(res.state.config);
              cfgRef.current = merged;
              if (mountedRef.current) setCfg(merged);
              writeLocalSettings(merged);
            }
          }
          if (!isHydration && mountedRef.current) {
            setSaveState({ status: 'saved', at: Date.now(), error: '' });
          }
        } catch (error) {
          if (seq !== saveSeqRef.current || (isHydration && configVersionRef.current > 0)) return;
          saveFailedRef.current = true;
          if (mountedRef.current) {
            setSaveState({
              status: 'error',
              at: Date.now(),
              error: error?.message || (isHydration ? t('本地阵容尚未同步到宿主') : t('同步失败')),
            });
            if (isHydration) {
              showToast(t('本地阵容尚未同步到宿主；可在设置页点「重试」。'), 'warn');
            }
          }
        } finally {
          if (seq === saveSeqRef.current) savingRef.current = false;
        }
      });
      inflightRef.current = task;
      return task;
    },
    [store, showToast, t],
  );

  const hydrateFromHost = React.useCallback(
    async (raw) => {
      if (!mountedRef.current || configVersionRef.current > 0) return;
      const hostCfg = normalizeConfig(raw);
      const localCfg = readLocalSettings();
      if (!hasRoster(hostCfg) && hasRoster(localCfg)) {
        cfgRef.current = localCfg;
        setCfg(localCfg);
        await commitSave(buildSavePayload(localCfg), { isHydration: true });
      } else {
        cfgRef.current = hostCfg;
        setCfg(hostCfg);
        writeLocalSettings(hostCfg);
      }
    },
    [commitSave],
  );

  const pollHost = React.useCallback(async () => {
    const versionAtStart = configVersionRef.current;
    try {
      const data = await callHostApi('state', 'GET', undefined, 9000);
      if (!mountedRef.current) return null;
      store.setHostState(data);
      setConnection({ status: 'online', error: '' });
      if (!hydratedRef.current) {
        hydratedRef.current = true;
        await hydrateFromHost(data.config);
      } else if (
        !savingRef.current &&
        !pendingSaveRef.current &&
        !saveFailedRef.current &&
        configVersionRef.current === versionAtStart &&
        data.config
      ) {
        const next = normalizeConfig(data.config);
        setCfg((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
      }
      if (mountedRef.current) setBooted(true);
      return data;
    } catch (error) {
      if (!mountedRef.current) return null;
      setConnection({ status: 'offline', error: error.message || t('无法连接宿主') });
      setBooted(true);
      return null;
    }
  }, [hydrateFromHost, store, t]);

  React.useEffect(() => {
    mountedRef.current = true;
    let active = true;
    let inFlight = false;
    let timer = 0;
    let failures = 0;
    const tick = async () => {
      if (!active || inFlight) return;
      inFlight = true;
      try {
        if (document.visibilityState !== 'hidden') {
          const data = await pollHost();
          failures = data ? 0 : Math.min(failures + 1, 4);
        }
      } finally {
        inFlight = false;
      }
      if (!active) return;
      const base = store.getSnapshot().hasLive ? 2000 : 6000;
      const delay = document.visibilityState === 'hidden' ? 15000 : Math.min(base * (failures > 0 ? Math.pow(2, failures) : 1), 20000);
      clearTimeout(timer);
      timer = setTimeout(tick, delay);
    };
    tick();
    const onVisibility = () => {
      if (document.visibilityState === 'visible' && !inFlight) {
        clearTimeout(timer);
        tick();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      active = false;
      mountedRef.current = false;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [pollHost, store]);

  const flushSave = React.useCallback(() => {
    clearTimeout(saveTimerRef.current);
    const payload = pendingSaveRef.current;
    if (!payload) return;
    pendingSaveRef.current = null;
    commitSave(payload, { isHydration: false });
  }, [commitSave]);

  const handleSave = React.useCallback(
    (nextCfg) => {
      configVersionRef.current += 1;
      saveFailedRef.current = false;
      const payload = buildSavePayload(nextCfg);
      const display = normalizeConfig(nextCfg);
      cfgRef.current = display;
      setCfg(display);
      writeLocalSettings(display);
      pendingSaveRef.current = payload;
      lastPayloadRef.current = payload;
      setSaveState({ status: 'saving', at: 0, error: '' });
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(flushSave, 180);
    },
    [flushSave],
  );

  React.useEffect(
    () => () => {
      clearTimeout(saveTimerRef.current);
      clearTimeout(focusTimerRef.current);
      clearTimeout(retryTimerRef.current);
      const pending = pendingSaveRef.current;
      if (pending) {
        pendingSaveRef.current = null;
        inflightRef.current = inflightRef.current.then(() => callHostApi('config', 'PUT', pending)).catch(() => {});
      }
    },
    [],
  );

  const handleRetrySave = React.useCallback(() => {
    clearTimeout(saveTimerRef.current);
    configVersionRef.current += 1;
    saveFailedRef.current = false;
    pendingSaveRef.current = lastPayloadRef.current || buildSavePayload(cfgRef.current);
    flushSave();
  }, [flushSave]);

  const hostReportedSessions = Array.isArray(rawActiveSessions);
  const activeSessions = hostReportedSessions ? rawActiveSessions : [];
  const currentIsOnline = Boolean(
    currentSessionId && (hostReportedSessions ? activeSessions.some((s) => s.id === currentSessionId) : true),
  );
  const targetSession = React.useMemo(() => {
    if (currentSessionId && currentIsOnline) {
      const found = activeSessions.find((s) => s.id === currentSessionId);
      return { id: currentSessionId, title: found?.title || '', autoPicked: false };
    }
    if (pickedSessionId && activeSessions.some((s) => s.id === pickedSessionId)) {
      const found = activeSessions.find((s) => s.id === pickedSessionId);
      return { id: found.id, title: found.title || '', autoPicked: false };
    }
    if (activeSessions.length > 0) {
      const found = activeSessions.find((s) => s.status === 'running') || activeSessions[0];
      return { id: found.id, title: found.title || '', autoPicked: true };
    }
    return null;
  }, [currentSessionId, currentIsOnline, pickedSessionId, activeSessions]);

  const effectiveSessionId = targetSession?.id;
  const selectableSessions = !currentIsOnline && activeSessions.length > 1 ? activeSessions : [];

  const groups = React.useMemo(() => groupRuns(allRuns, hostRunGroups), [allRuns, hostRunGroups]);
  const liveGroups = groups.filter((group) => group.isLive);
  const historyGroups = groups.filter((group) => !group.isLive);
  const sessionGroups = groups.filter((group) => effectiveSessionId && group.sessionId === effectiveSessionId);
  const sessionHistory = sessionGroups.filter((group) => !group.isLive);
  const allHistory = historyGroups;
  const hasMultiSessionHistory = Boolean(effectiveSessionId && allHistory.length > sessionHistory.length);
  const effectiveScope = !hasMultiSessionHistory
    ? 'all'
    : scope === 'auto'
      ? sessionHistory.length > 0
        ? 'session'
        : 'all'
      : scope;
  const effectiveGroups = effectiveScope === 'session' ? sessionGroups : groups;
  const displayedHistory = effectiveScope === 'session' ? sessionHistory : allHistory;
  const rosterReady = hasRoster(cfg);
  const liveCount = liveGroups.length;
  const hostUnknown = connection.status === 'offline' && !hostState;

  const handleSummon = async () => {
    const command = summonText.trim();
    if (!command || summonBusy) return;
    if (connection.status === 'offline') {
      showToast(t('当前与宿主断连，恢复后即可发起评审。'), 'warn');
      return;
    }
    if (!effectiveSessionId) {
      showToast(t('当前没有在线会话；先打开一个对话，或直接输入 @专家。'), 'warn');
      return;
    }
    if (liveGroups.length > 0) {
      showToast(t('已有评审在运行；先收尾或等它结束。'), 'warn');
      return;
    }
    setSummonBusy(true);
    try {
      const res = await callHostApi('summon', 'POST', { sessionId: effectiveSessionId, command }, 20000);
      if (res.ok) {
        setSummonText('');
        showToast(String(res.text || t('已发起评审')).split('\n')[0], 'ok');
        await pollHost();
      } else {
        showToast(String(res.text || t('未能发起评审')), 'warn');
      }
    } catch (error) {
      showToast(error.message || t('未能发起评审'), 'error');
    } finally {
      setSummonBusy(false);
    }
  };

  const handleFollowup = React.useCallback(
    async (group, target, question) => {
      const targetSessionId = group.sessionId || effectiveSessionId;
      if (!targetSessionId || !target || !question) {
        showToast(t('当前会话不在线，无法从面板追问。'), 'warn');
        return false;
      }
      try {
        const res = await callHostApi('summon', 'POST', { sessionId: targetSessionId, command: `ask ${target} ${question}` }, 20000);
        if (res.ok) {
          showToast(String(res.text || t('已发送追问')).split('\n')[0], 'ok');
          await pollHost();
          return true;
        }
        showToast(String(res.text || t('追问未发送')), 'warn');
        return false;
      } catch (error) {
        showToast(error.message || t('追问未发送'), 'error');
        return false;
      }
    },
    [effectiveSessionId, pollHost, showToast, t],
  );

  const handleStop = React.useCallback(
    async (childId, targetSessionId) => {
      if (!childId && !targetSessionId) return;
      setStopBusy(true);
      try {
        await callHostApi('stop', 'POST', { childId, sessionId: targetSessionId || effectiveSessionId });
        showToast(t('已发送收尾信号；专家会汇总现有证据并释放主会话。'), 'ok');
        await pollHost();
      } catch (error) {
        showToast(error.message || t('收尾请求失败'), 'error');
      } finally {
        setStopBusy(false);
      }
    },
    [effectiveSessionId, pollHost, showToast, t],
  );

  const handleStopAll = async () => {
    const sessionIds = [...new Set(liveGroups.map((group) => group.sessionId).filter(Boolean))];
    if (sessionIds.length === 0) return;
    setStopBusy(true);
    try {
      await Promise.all(sessionIds.map((target) => callHostApi('stop', 'POST', { sessionId: target })));
      showToast(t('已发送全部收尾信号。'), 'ok');
      await pollHost();
    } catch (error) {
      showToast(error.message || t('全部收尾失败'), 'error');
    } finally {
      setStopBusy(false);
    }
  };

  const handleOpen = React.useCallback(
    (childId) => {
      if (childId) openSession(childId);
    },
    [openSession],
  );

  const handleTab = (next) => {
    if (next === activeTab) return;
    if (activeTab === 'settings') flushSave();
    setHasSwitchedTab(true);
    setActiveTab(next);
  };

  const handleConfigure = () => {
    setHasSwitchedTab(true);
    setActiveTab('settings');
    setFocusSection('draft');
    clearTimeout(focusTimerRef.current);
    focusTimerRef.current = setTimeout(() => setFocusSection(''), 600);
  };

  const handleRetryConnection = () => {
    setConnection({ status: 'connecting', error: '' });
    pollHost();
  };

  const handleRetryRun = React.useCallback(
    (summary) => {
      setActiveTab((prev) => {
        if (prev !== 'monitor') setHasSwitchedTab(true);
        return 'monitor';
      });
      if (summary) setSummonText(summary);
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = setTimeout(() => {
        const target = document.querySelector('.ep-composer .ep-textarea');
        smoothScrollTo(target, reduced, 'center');
        focusSafely(target);
      }, 80);
    },
    [reduced],
  );

  const subtitle = hostUnknown
    ? t('未连接到 DSH 宿主；恢复后会自动刷新阵容与评审进度。')
    : !rosterReady
      ? t('先选至少 1 位取证专家；系统不会预置任何模型。')
      : liveCount > 0
        ? t('{count} 个评审批次进行中 · 步数与有效工时收口保护已开启', { count: liveCount })
        : cfg.enableArbiter !== false
          ? t('① 独立取证 → ② 交叉互审 → ③ 终裁定稿')
          : t('① 独立取证 → ② 交叉互审（终裁已关闭）');
  const scopeItems = [
    { id: 'session', label: t('本会话'), count: sessionHistory.length },
    { id: 'all', label: t('全部'), count: allHistory.length },
  ];

  const header = h(
    'header',
    { className: 'ep-head' },
    h(
      'div',
      { className: 'ep-brand' },
      h('span', { className: 'ep-mark', 'aria-hidden': true }, h(Icon, { name: 'logo', size: 26 })),
      h('div', { className: 'ep-brand-copy' }, h('h1', null, t('DSH 专家团')), h('p', null, subtitle)),
    ),
    h(
      'div',
      { className: 'ep-head-right' },
      h(SegmentedControl, {
        items: [
          { id: 'monitor', label: t('运行'), badge: liveCount > 0 ? String(liveCount) : undefined },
          { id: 'settings', label: t('设置'), dot: !rosterReady && !hostUnknown },
        ],
        value: activeTab,
        onChange: handleTab,
        ariaLabel: t('DSH 专家团视图'),
      }),
    ),
  );

  const body =
    activeTab === 'settings'
      ? h(SettingsView, {
          cfg,
          hostCatalog,
          onSave: handleSave,
          saveState,
          onRetrySave: handleRetrySave,
          focusSection,
        })
      : !booted
        ? h('div', { className: 'ep-boot' }, h(Skeleton, { lines: 3 }), h(Skeleton, { lines: 2 }))
        : hostUnknown
          ? h('div', { className: 'ep-state-center' }, h(DisconnectedState, { error: connection.error, onRetry: handleRetryConnection }))
          : !rosterReady
            ? h(
                'div',
                { className: 'ep-state-center' },
                h(EmptyRoster, {
                  hostCatalog,
                  onConfigure: handleConfigure,
                  onReload: hostCatalog.reload,
                  arbiterEnabled: cfg.enableArbiter !== false,
                  hasSwitchedTab,
                }),
              )
            : h(
                'div',
                { className: `ep-monitor${hasSwitchedTab ? ' ep-view-from-left' : ' ep-content-in'}` },
                liveGroups.length > 1
                  ? h(LiveStrip, { groups: liveGroups, onStopAll: handleStopAll, busy: stopBusy })
                  : liveGroups.length === 0
                    ? h(RunComposer, {
                        cfg,
                        text: summonText,
                        onText: setSummonText,
                        onSubmit: handleSummon,
                        busy: summonBusy,
                        disabledReason:
                          connection.status === 'offline'
                            ? t('当前与宿主断连，恢复后即可发起评审。')
                            : effectiveSessionId
                              ? ''
                              : t('暂无在线会话；先打开一个对话，或在对话里直接输入 @专家。'),
                        targetSession,
                        selectableSessions,
                        onSelectSession: setPickedSessionId,
                        onOpenSettings: handleConfigure,
                        toast: toastApi,
                      })
                    : null,
                liveGroups.length > 0
                  ? h(
                      'div',
                      { className: 'ep-live-runs', id: 'ep-live-runs' },
                      ...liveGroups.map((group) =>
                        h(RunCard, {
                          key: group.runId,
                          group,
                          cfg,
                          live: true,
                          hasLive: true,
                          currentSessionId: effectiveSessionId,
                          stopBusy,
                          onOpen: handleOpen,
                          onStop: handleStop,
                          onFollowup: handleFollowup,
                          onRetry: handleRetryRun,
                          toast: toastApi,
                        }),
                      ),
                    )
                  : null,
                historyGroups.length > 0
                  ? h(
                      React.Fragment,
                      null,
                      h(RunStats, { groups: effectiveGroups }),
                      hasMultiSessionHistory || liveGroups.length > 0
                        ? h(
                            'div',
                            { className: 'ep-history-head' },
                            hasMultiSessionHistory
                              ? h(FilterTabs, {
                                  items: scopeItems,
                                  value: effectiveScope,
                                  onChange: (nextScope) => {
                                    setScope(nextScope);
                                    setHistoryLimit(20);
                                  },
                                  ariaLabel: t('评审记录范围'),
                                })
                              : h('span', { className: 'ep-history-label' }, t('历史记录')),
                            liveGroups.length > 0 ? h('span', { className: 'ep-history-hint' }, t('运行中的批次不计入历史')) : null,
                          )
                        : null,
                      displayedHistory.length > 0
                        ? h(
                            'div',
                            { key: effectiveScope, className: 'ep-history ep-content-in' },
                            ...displayedHistory.slice(0, historyLimit).map((group) =>
                              h(RunCard, {
                                key: group.runId,
                                group,
                                cfg,
                                live: false,
                                hasLive: liveGroups.length > 0,
                                currentSessionId: effectiveSessionId,
                                stopBusy,
                                onOpen: handleOpen,
                                onStop: handleStop,
                                onFollowup: handleFollowup,
                                onRetry: handleRetryRun,
                                toast: toastApi,
                              }),
                            ),
                            displayedHistory.length > historyLimit
                              ? h(
                                  'div',
                                  { className: 'ep-history-more' },
                                  h(Button, {
                                    variant: 'ghost',
                                    size: 'sm',
                                    icon: 'chevron',
                                    onClick: () => setHistoryLimit((n) => n + 20),
                                    children: t('显示更早的 {count} 条（剩余 {remaining} 条）', {
                                      count: Math.min(20, displayedHistory.length - historyLimit),
                                      remaining: displayedHistory.length - historyLimit,
                                    }),
                                  }),
                                )
                              : null,
                          )
                        : h(EmptyHistory, {
                            scope: effectiveScope,
                            otherCount: allHistory.length,
                            onShowAll: () => setScope('all'),
                          }),
                    )
                  : liveGroups.length === 0
                    ? h(EmptyHistory, { scope: effectiveScope })
                    : null,
              );

  return h(
    I18nProvider,
    { t },
    h(
      'div',
      { className: 'ep-scroll-shell' },
      h(PanelStyles),
      h(
        'div',
        { className: 'ep-panel' },
        header,
        hostUnknown ? null : h(ConnectionBanner, { status: connection.status, error: connection.error, onRetry: handleRetryConnection }),
        body,
        h(Toast, { toast, onDismiss: dismissToast, onPause: pauseToast, onResume: resumeToast }),
      ),
    ),
  );
}

function apply(ctx) {
  const store = createPanelStore(ctx);
  store.mount();

  async function openExpertSession(childId) {
    if (!childId) return;
    try {
      const sessions = ctx.sessions ?? ctx.get?.('sessions');
      const ui = ctx.uiWorkspace ?? ctx.get?.('uiWorkspace');
      if (sessions?.list?.getSnapshot && !sessions.list.getSnapshot()?.byId?.[childId]) {
        if (typeof sessions.refresh === 'function') {
          await sessions.refresh().catch(() => {});
        }
      }
      if (ui && typeof ui.openSession === 'function') {
        try {
          ui.openSession(childId);
        } catch {
          ui.openSession({ sessionId: childId });
        }
      }
    } catch (error) {
      console.warn('expert-panel: openSession error', error);
    }
  }

  function ExpertPanelIcon(props) {
    const size = typeof props?.size === 'number' ? props.size : 18;
    return h(
      'span',
      {
        style: { position: 'relative', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' },
        title: translate('DSH 专家团'),
      },
      h(Icon, { name: 'logo', size }),
    );
  }

  // Bind this plugin's dictionaries to DSH's live locale service. The slot
  // entry below declares the namespace so DSH hands the panel a new `t` on
  // every language switch, re-rendering the whole tree without a reload.
  const localeService = (() => {
    try {
      return ctx.locale ?? ctx.get?.('locale');
    } catch {
      return undefined;
    }
  })();
  if (localeService) {
    setDefaultTranslator(createTranslator(localeService));
    try {
      ctx.effect(() => registerI18n({ locale: localeService }), 'expert-panel: dictionaries');
    } catch {
      registerI18n({ locale: localeService });
    }
  } else {
    try {
      ctx.inject(['locale'], (scope) => {
        if (!scope.locale) return;
        setDefaultTranslator(createTranslator(scope.locale));
        ctx.effect(() => registerI18n({ locale: scope.locale }), 'expert-panel: dictionaries');
      });
    } catch {
      /* Older hosts without a locale service keep the Chinese source copy. */
    }
  }
  const hasLocale = Boolean(localeService && localeService.register);
  const panelT = createTranslator(localeService);

  try {
    const ready = typeof ctx.get === 'function' ? ctx.get('modelDirectories') : null;
    if (ready) setHostModelService(ready);
  } catch {
    /* 未就绪：等下面的 inject */
  }
  ctx.inject(['modelDirectories'], (scope) => {
    setHostModelService(scope.modelDirectories);
    try {
      const catalog = scope.modelDirectories && scope.modelDirectories.catalog;
      if (catalog && typeof catalog.load === 'function') catalog.load().catch(() => {});
    } catch {
      /* 目录不可用时设置页显示降级提示 */
    }
  });

  ctx.slots.inject('main', () =>
    ctx.slots.register(
      { name: 'main', key: 'expert-panel', ...(hasLocale ? { locale: I18N_NS } : {}) },
      (props) => h(ExpertPanel, { ...props, store, openSession: openExpertSession }),
    ),
  );
  ctx.slots.inject('sidebar.panellist', () =>
    ctx.slots.register(
      {
        name: 'sidebar.panellist',
        id: 'expert-panel',
        order: 16,
        label: () => panelT('DSH 专家团'),
      },
      ExpertPanelIcon,
    ),
  );
}

    return { inject: ['slots', 'sessions', 'uiWorkspace', 'locale'], apply };
  },
});
