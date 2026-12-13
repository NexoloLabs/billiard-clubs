import type { Reel } from './show';
import { reduced, readyPhoto } from './media';

type Flight = { top: number; hash: string; node: HTMLElement; start: number };
const shortcut = (hash: string) => {
  try {
    return document.getElementById(decodeURIComponent(hash.slice(1)));
  } catch {
    return null;
  }
};

export function bindControls(signal: AbortSignal, getReel: () => Reel | undefined) {
  let jump: Flight | undefined;
  let task = 0,
    frame = 0;
  let pendingHistory = 0;
  function cancel() {
    if (jump) window.scrollTo({ top: window.scrollY, behavior: 'instant' });
    jump = undefined;
    cancelAnimationFrame(task);
    cancelAnimationFrame(frame);
  }
  function focus(node: HTMLElement) {
    if (!node.isConnected || node.closest('[inert]')) return;
    if (!node.hasAttribute('tabindex') && !node.matches('button,a,input,select,textarea,summary'))
      node.tabIndex = -1;
    node.focus({ preventScroll: true });
  }
  function finish() {
    if (!jump) return;
    const { node, top, start } = jump;
    if (Math.abs(window.scrollY - top) <= 1 || performance.now() - start > 2100) {
      jump = undefined;
      focus(node);
      return;
    }
    frame = requestAnimationFrame(finish);
  }
  function move(node: HTMLElement, hash: string, animate: boolean) {
    const top = Math.max(
      0,
      Math.min(
        document.documentElement.scrollHeight - innerHeight,
        getReel()?.seek(node) ?? window.scrollY + node.getBoundingClientRect().top,
      ),
    );
    const smooth = animate && !reduced();
    jump = { node, top, hash, start: performance.now() };
    window.scrollTo({ top, behavior: smooth ? 'smooth' : 'instant' });
    if (smooth) frame = requestAnimationFrame(finish);
    else {
      jump = undefined;
      getReel()?.align();
      queueMicrotask(() => focus(node));
    }
  }
  function restore() {
    const node = shortcut(location.hash);
    if (!node || jump || node.closest('dialog')) return;
    move(node, location.hash, false);
  }
  function historyMoved() {
    cancel();
    cancelAnimationFrame(pendingHistory);
    pendingHistory = requestAnimationFrame(restore);
  }
  function onClick(e: MouseEvent) {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    const link = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
    if (!link || link.hasAttribute('download') || link.target) return;
    const hash = link.hash;
    const node = shortcut(hash);
    if (!node) return;
    e.preventDefault();
    cancel();
    task = requestAnimationFrame(() => {
      if (signal.aborted) return;
      if (location.hash !== hash) history.pushState(history.state, '', hash);
      move(node, hash, true);
    });
  }
  document.addEventListener('click', onClick, { capture: true, signal });
  for (const name of ['wheel', 'touchstart', 'pointerdown', 'resize'])
    window.addEventListener(name, cancel, { passive: true, signal });
  window.addEventListener('hashchange', historyMoved, { signal });
  window.addEventListener('popstate', historyMoved, { signal });
  document.addEventListener(
    'keydown',
    (e) => {
      if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' ', 'Tab', 'Escape'].includes(e.key))
        cancel();
      if (e.key === 'Tab' && !e.defaultPrevented && !document.querySelector('dialog[open]'))
        getReel()?.tab(e);
    },
    { signal },
  );
  // Record changes are authoritative. The transition never controls selection or copy.
  let previousPath = '';
  let lastTrace: Animation | undefined;
  let activeImage: HTMLElement | null = null;
  const live = new Set<Animation>();
  const run = (node: Element, keyframes: Keyframe[], opts: KeyframeAnimationOptions) => {
    const a = node.animate(keyframes, opts);
    live.add(a);
    void a.finished.then(
      () => live.delete(a),
      () => live.delete(a),
    );
    return a;
  };
  async function picture(node: HTMLElement) {
    const images = [...node.querySelectorAll('img')];
    const valid = await Promise.all(images.map(readyPhoto));
    if (
      signal.aborted ||
      reduced() ||
      !node.isConnected ||
      !node.offsetWidth ||
      valid.includes(false) ||
      activeImage !== node
    )
      return;
    run(
      node,
      [
        { clipPath: 'inset(0 9% 0 0)', opacity: 0.73 },
        { clipPath: 'inset(0)', opacity: 1 },
      ],
      {
        duration: matchMedia('(max-width:700px)').matches ? 155 : 235,
        easing: 'cubic-bezier(.16,.76,.26,1)',
      },
    );
  }
  function trace() {
    const path = document.querySelector<SVGPolylineElement>('#bank-shot [data-path=reflection]');
    const point = document.querySelector<SVGCircleElement>('#bank-shot [data-path=travel]');
    if (!path || !point) {
      previousPath = '';
      return;
    }
    const points = path.getAttribute('points') ?? '';
    const changed = !!previousPath && previousPath !== points;
    previousPath = points;
    if (!changed || reduced()) return;
    lastTrace?.cancel();
    const length = path.getTotalLength(),
      middle = path.points.getItem(1),
      from = path.points.getItem(0);
    const stop = Math.hypot(middle.x - from.x, middle.y - from.y) / length;
    const offsets = [0, 0.03, stop, Math.min(0.98, stop + 0.028), 0.94, 1];
    const keys = offsets.map((t, i) => {
      const p = path.getPointAtLength(i === 3 ? length * stop : t * length);
      return {
        offset: t,
        transform: 'translate(' + p.x + 'px,' + p.y + 'px)',
        opacity: i === 0 || i === 5 ? 0 : 1,
      };
    });
    lastTrace = run(point, keys, { duration: innerWidth <= 700 ? 470 : 680, easing: 'linear' });
  }
  const obs = new MutationObserver((records) => {
    let changed = false;
    for (const change of records) {
      const target = change.target as HTMLElement;
      if (target.closest('#bank-shot') || target.matches('body,main') || change.type === 'childList')
        changed = true;
      const frame = target.closest('.photo-grid,.large-photo,.story-frame');
      if (!frame) continue;
      if (change.type === 'attributes' && change.attributeName === 'class' && !target.matches('figure'))
        continue;
      const el = frame.querySelector<HTMLElement>(
        '.large-photo>.gallery-scene,figure.selected .gallery-scene,.portrait',
      );
      if (el && (el !== activeImage || change.attributeName === 'data-id')) {
        activeImage = el;
        void picture(el);
      }
    }
    if (changed) trace();
  });
  obs.observe(document.body, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['points', 'class', 'data-id'],
  });
  const stop = () => {
    lastTrace?.cancel();
    for (const a of live) a.cancel();
    live.clear();
  };
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener(
    'change',
    () => {
      cancel();
      stop();
    },
    { signal },
  );
  signal.addEventListener(
    'abort',
    () => {
      obs.disconnect();
      stop();
      cancelAnimationFrame(pendingHistory);
      cancel();
    },
    { once: true },
  );
  return { restore };
}
