import { React, h } from './react-shim.js';
import { useT } from './i18n.js';

export const memoize = typeof React.memo === 'function' ? React.memo : (fn) => fn;

export function formatDuration(ms, { compact = false } = {}) {
  if (!Number.isFinite(ms) || ms <= 0) return '0s';
  const sec = Math.round(ms / 1000);
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  if (m < 60) return compact || s === 0 ? `${m}m` : `${m}m ${s}s`;
  const hours = Math.floor(m / 60);
  return `${hours}h ${m % 60}m`;
}

export function formatCompactDuration(ms) {
  return formatDuration(ms, { compact: true });
}

export function formatTokens(n) {
  if (!Number.isFinite(n) || n <= 0) return '0';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(Math.round(n));
}

export function formatClock(ts) {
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

export function formatRelative(ts, t) {
  if (!Number.isFinite(ts) || ts <= 0) return '';
  const diff = Date.now() - ts;
  if (diff < 60_000) return template(t, '刚刚');
  if (diff < 3_600_000) return template(t, '{count} 分钟前', { count: Math.floor(diff / 60_000) });
  const date = new Date(ts);
  const today = new Date();
  if (date.toDateString() === today.toDateString()) return template(t, '今天 {time}', { time: formatClock(ts) });
  return `${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${formatClock(ts)}`;
}

export function shortCwd(cwd) {
  if (typeof cwd !== 'string' || !cwd) return '';
  const parts = cwd.replace(/\/+$/g, '').split('/').filter(Boolean);
  return parts.slice(-2).join('/');
}

export function shortRoute(route, t) {
  const text = String(route || '');
  if (!text) return template(t, '未配置');
  const parts = text.split('/');
  return parts.length > 1 ? parts.slice(-2).join('/') : text;
}

export function focusSafely(el, opts) {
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

export function useReducedMotion() {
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

export function smoothScrollTo(el, reduced, block = 'start') {
  if (!el || typeof el.scrollIntoView !== 'function') return;
  try {
    el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block });
  } catch {
    el.scrollIntoView();
  }
}

export function autoGrowTextarea(el, maxHeight = 160) {
  if (!el) return;
  el.style.height = 'auto';
  el.style.height = `${Math.min(maxHeight, Math.max(48, el.scrollHeight))}px`;
}

export function useNow(intervalMs, enabled) {
  const [now, setNow] = React.useState(() => Date.now());
  React.useEffect(() => {
    if (!enabled) return undefined;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs, enabled]);
  return now;
}

export function AnimatedNumber({ value, format = (n) => String(Math.round(n)), duration = 360 }) {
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

export function useToast() {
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

export async function copyText(text) {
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

export const ICONS = {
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

export function Icon({ name, size = 16, className, style, title }) {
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

export function Spinner({ size = 14 }) {
  return h('span', { className: 'ep-spin', style: { width: size, height: size }, 'aria-hidden': true });
}

export function Button({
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

export function CopyButton({ text, label, copiedLabel, variant = 'ghost', size = 'sm', toast, toastMessage, className, title }) {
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

export function IconButton({ icon, label, onClick, disabled, title, className, size = 15 }) {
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

export function Switch({ checked, onChange, label, description, disabled }) {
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

export function Collapse({ open, children, className, lazy = false }) {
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

export function handleTablistKeyDown(event, items, currentId, onChange) {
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
export function useTabIndicator(value, count, inset = 0) {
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

export function SegmentedControl({ items, value, onChange, ariaLabel, variant = 'default', className }) {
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

export function FilterTabs({ items, value, onChange, ariaLabel }) {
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

export function TargetChipTabs({ items, value, onChange, ariaLabel, className }) {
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

export function Pill({ children, tone = 'muted', icon, title, className }) {
  return h(
    'span',
    { className: ['ep-pill', `ep-pill-${tone}`, className].filter(Boolean).join(' '), title },
    icon ? h(Icon, { name: icon, size: 12 }) : null,
    children,
  );
}

export function StatusDot({ status }) {
  return h('span', { className: `ep-status-dot ep-status-${status || 'completed'}`, 'aria-hidden': true });
}

export function ConfirmButton({ label, confirmLabel, onConfirm, busy, icon = 'stop', size = 'sm', title }) {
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

export function SaveStatusPill({ state, onRetry }) {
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

export function Toast({ toast, onDismiss, onPause, onResume }) {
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

export function ConnectionBanner({ status, error, onRetry }) {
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

export function DisconnectedState({ error, onRetry }) {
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

export function Skeleton({ lines = 3, className }) {
  return h(
    'div',
    { className: ['ep-skeleton', className].filter(Boolean).join(' '), 'aria-hidden': true },
    ...Array.from({ length: lines }, (_, index) => h('span', { key: index, className: `ep-skeleton-line ep-skeleton-line-${(index % 3) + 1}` })),
  );
}

export function Meter({ label, value, max, marker, locked, tone, formatValue, hint, lockLabel }) {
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

export const Markdown = memoize(function Markdown({ text, className }) {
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
