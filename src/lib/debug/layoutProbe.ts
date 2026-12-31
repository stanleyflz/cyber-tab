/**
 * Opt-in layout stability probe for diagnosing UI elements that visually "jump" during
 * desktop switches. Disabled by default; enable in DevTools console with:
 *
 *   localStorage.setItem('cybertab:debug-layout', '1'); location.reload();
 *
 * Reports are printed to the console and kept (max 20) on `window.__cybertabLayoutProbe`.
 */

const FLAG_KEY = 'cybertab:debug-layout';
const MAX_REPORTS = 20;

interface LayoutSnapshot {
  t: number;
  left: number;
  top: number;
  width: number;
  height: number;
  scrollY: number;
  innerWidth: number;
  innerHeight: number;
  visualViewportTop: number;
  visualViewportScale: number;
  docHeight: number;
  bodyOverflow: string;
  bodyPaddingRight: string;
}

export interface LayoutProbeReport {
  label: string;
  at: string;
  base: LayoutSnapshot;
  deviations: LayoutSnapshot[];
  containingBlockAncestors: string[];
}

declare global {
  interface Window {
    __cybertabLayoutProbe?: LayoutProbeReport[];
  }
}

export function isLayoutProbeEnabled(): boolean {
  try {
    return typeof window !== 'undefined' && window.localStorage.getItem(FLAG_KEY) === '1';
  } catch {
    return false;
  }
}

function round(value: number): number {
  return Math.round(value * 10) / 10;
}

function takeSnapshot(el: HTMLElement, start: number): LayoutSnapshot {
  const rect = el.getBoundingClientRect();
  const bodyStyle = window.getComputedStyle(document.body);
  const scrollRoot = document.scrollingElement ?? document.documentElement;
  return {
    t: round(performance.now() - start),
    left: round(rect.left),
    top: round(rect.top),
    width: round(rect.width),
    height: round(rect.height),
    scrollY: round(window.scrollY),
    innerWidth: window.innerWidth,
    innerHeight: window.innerHeight,
    visualViewportTop: round(window.visualViewport?.offsetTop ?? 0),
    visualViewportScale: round(window.visualViewport?.scale ?? 1),
    docHeight: scrollRoot.scrollHeight,
    bodyOverflow: bodyStyle.overflow,
    bodyPaddingRight: bodyStyle.paddingRight,
  };
}

function geometryChanged(a: LayoutSnapshot, b: LayoutSnapshot): boolean {
  return (
    Math.abs(a.left - b.left) > 0.5 ||
    Math.abs(a.top - b.top) > 0.5 ||
    Math.abs(a.width - b.width) > 0.5 ||
    Math.abs(a.height - b.height) > 0.5 ||
    Math.abs(a.visualViewportTop - b.visualViewportTop) > 0.5 ||
    a.visualViewportScale !== b.visualViewportScale
  );
}

/**
 * Lists ancestors that would re-parent a `position: fixed` descendant (transform, filter,
 * backdrop-filter, perspective, will-change, or paint/layout containment).
 */
export function findFixedContainingBlockAncestors(el: HTMLElement): string[] {
  const hits: string[] = [];
  let node = el.parentElement;
  while (node && node !== document.documentElement) {
    const style = window.getComputedStyle(node);
    const reasons: string[] = [];
    if (style.transform !== 'none') reasons.push(`transform:${style.transform}`);
    if (style.filter !== 'none') reasons.push(`filter:${style.filter}`);
    if (style.backdropFilter && style.backdropFilter !== 'none') {
      reasons.push(`backdrop-filter:${style.backdropFilter}`);
    }
    if (style.perspective !== 'none') reasons.push(`perspective:${style.perspective}`);
    if (/transform|filter|perspective/.test(style.willChange)) {
      reasons.push(`will-change:${style.willChange}`);
    }
    if (/paint|layout|strict|content/.test(style.contain)) reasons.push(`contain:${style.contain}`);
    if (reasons.length > 0) {
      const id = node.id ? `#${node.id}` : '';
      const cls = typeof node.className === 'string' ? `.${node.className.split(' ').slice(0, 3).join('.')}` : '';
      hits.push(`${node.tagName.toLowerCase()}${id}${cls} -> ${reasons.join(', ')}`);
    }
    node = node.parentElement;
  }
  return hits;
}

/**
 * Samples an element's on-screen geometry every animation frame for `durationMs` and
 * logs any frame where it deviates from the first frame.
 */
export function probeElementStability(el: HTMLElement, label: string, durationMs = 1000): () => void {
  const start = performance.now();
  const base = takeSnapshot(el, start);
  const deviations: LayoutSnapshot[] = [];
  let rafId = 0;
  let stopped = false;

  const finish = () => {
    if (stopped) return;
    stopped = true;
    const report: LayoutProbeReport = {
      label,
      at: new Date().toISOString(),
      base,
      deviations,
      containingBlockAncestors: findFixedContainingBlockAncestors(el),
    };
    const store = (window.__cybertabLayoutProbe ??= []);
    store.push(report);
    if (store.length > MAX_REPORTS) store.splice(0, store.length - MAX_REPORTS);

    const title = `[CyberTab layout probe] ${label}: ${deviations.length === 0 ? 'stable' : `${deviations.length} shifted frame(s)`}`;
    console.groupCollapsed(title);
    console.table([base, ...deviations]);
    if (report.containingBlockAncestors.length > 0) {
      console.warn('Ancestors that re-parent position:fixed:', report.containingBlockAncestors);
    }
    console.groupEnd();
  };

  const tick = () => {
    if (stopped) return;
    const snap = takeSnapshot(el, start);
    if (geometryChanged(snap, base)) deviations.push(snap);
    if (snap.t < durationMs) {
      rafId = window.requestAnimationFrame(tick);
    } else {
      finish();
    }
  };
  rafId = window.requestAnimationFrame(tick);

  return () => {
    window.cancelAnimationFrame(rafId);
    finish();
  };
}
