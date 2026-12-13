import { desktop, frame, prepare, prepareType, readyPhoto, reduced, visible } from './media';
import { aim, localScenes } from './surfaces';
import { direct } from './light';
import { bindControls } from './controls';

export type Reel = {
  clear(): void;
  refresh(): void;
  align(): void;
  seek(node: HTMLElement): number | undefined;
  tab(e: KeyboardEvent): void;
};
const scenes = 'header, main section, footer';
const need = (name: string) => document.querySelector<HTMLElement>(name)!;
const mediaChanges = [
  '(prefers-reduced-motion: reduce)',
  '(hover: hover)',
  '(pointer: fine)',
  '(min-width:1051px)',
];

export function startShow() {
  const life = new AbortController();
  const { signal } = life;
  const root = document.documentElement;
  const opening = need('#curtain');
  const area = need('.book');
  const hero = need('#hero');
  const units = [...document.querySelectorAll<HTMLElement>(scenes)];
  const chapters = [...area.querySelectorAll<HTMLElement>('section')];
  let reel: Reel | undefined;
  let redraw: (() => void) | undefined;
  let cleanup: AbortController | undefined;
  let cycle = 0;
  let timer = 0;
  let presented = false;
  let request = 0;
  let first = !!root.dataset.enter && scrollY <= 1 && !location.hash;
  const fromHistory = performance.getEntriesByType('navigation')[0] as
    PerformanceNavigationTiming | undefined;
  if (fromHistory?.type === 'back_forward') first = false;
  const controls = bindControls(signal, () => reel);
  function open() {
    if (signal.aborted || presented) return;
    presented = true;
    const wasWaiting = root.dataset.enter === 'waiting';
    root.removeAttribute('data-enter');
    opening.setAttribute('aria-busy', 'false');
    opening.hidden = true;
    performance.mark('duplet:offer');
    if (
      !first ||
      !wasWaiting ||
      reduced() ||
      scrollY > 1 ||
      location.hash ||
      hero.dataset.media !== 'decoded_or_ready'
    )
      return;
    const entry = hero.querySelector<HTMLElement>('.hero-player .asset')!;
    const shine = hero.querySelector<HTMLElement>('.accent-glint')!;
    const phone = !desktop();
    const timing = { duration: phone ? 300 : 455, easing: 'cubic-bezier(.16,.76,.26,1)' };
    const actor = entry.getBoundingClientRect();
    const clearance = Math.max(0, hero.getBoundingClientRect().right - actor.x - actor.width * 0.974 - 1);
    const throwX = Math.min(actor.width * (phone ? 0.018 : 0.032), clearance);
    const run = [
      entry.animate([{ translate: throwX.toFixed(2) + 'px 0' }, { translate: '0 0' }], timing),
      shine.animate([{ opacity: 0.95 }, { opacity: getComputedStyle(shine).opacity }], {
        ...timing,
        duration: phone ? 220 : 350,
      }),
    ];
    for (const [i, node] of [
      ...document.querySelectorAll<HTMLElement>(
        '#club-header .brand .icon, #club-header .brand .asset, .top-nav a, .menu-toggle .icon, .hero-label, .offer .tag',
      ),
    ].entries()) {
      if (!node.offsetWidth) continue;
      run.push(
        node.animate(
          [
            { translate: (i === 0 ? -7 : 6) + 'px 0', opacity: 0.76 },
            { translate: '0 0', opacity: 1 },
          ],
          { ...timing, duration: (phone ? 145 : 212) + Math.min(i, 7) * 18 },
        ),
      );
    }
    cleanup?.signal.addEventListener('abort', () => run.forEach((a) => a.cancel()), { once: true });
    performance.mark('duplet:entry');
  }
  async function loadReel(id: number, inner: AbortSignal) {
    if (!desktop() || innerHeight <= 660 || !chapters.every((e) => e.offsetHeight + 48 < innerHeight)) return;
    root.dataset.sequence = 'loading';
    try {
      const [mod, allowed] = await Promise.all([import('./reel'), Promise.all(chapters.map(prepare))]);
      if (inner.aborted || cycle !== id) return;
      if (!allowed.every(Boolean)) {
        root.dataset.sequence = 'fallback_ready';
        mod.rest();
        return;
      }
      // Use natural flow while delayed. Never rearrange a chapter someone is reading.
      if (
        scrollY > hero.offsetHeight &&
        chapters[chapters.length - 1].getBoundingClientRect().bottom > 1 &&
        !location.hash &&
        !presented
      ) {
        root.dataset.sequence = 'natural';
        mod.rest();
        return;
      }
      const retain = location.hash && (!presented || document.activeElement?.id === location.hash.slice(1));
      reel = mod.mount(area, chapters);
      root.dataset.sequence = reel ? 'active' : 'natural';
      if (reel && retain) controls.restore();
      redraw?.();
    } catch {
      if (!inner.aborted) root.dataset.sequence = 'fallback_ready';
    }
  }

  function profile() {
    const id = ++cycle;
    cleanup?.abort();
    reel?.clear();
    reel = undefined;
    delete root.dataset.sequence;
    delete root.dataset.mouse;
    cleanup = new AbortController();
    const inner = cleanup.signal;
    if (reduced()) {
      root.dataset.profile = 'reduced';
      redraw = undefined;
      return;
    }
    const fine = desktop();
    root.dataset.profile = fine ? 'desktop' : 'flow';
    if (fine) aim(hero, inner);
    const local = localScenes(inner, fine);
    const follow = direct(inner, fine);
    redraw = () => {
      local();
      follow();
    };
    void loadReel(id, inner);
  }

  const io = new IntersectionObserver(
    (records) => {
      for (const entry of records) {
        if (!entry.isIntersecting) continue;
        const section = entry.target as HTMLElement;
        void prepare(section).then(() => {
          if (!signal.aborted) redraw?.();
        });
      }
    },
    { rootMargin: '90% 0px' },
  );
  function resize() {
    if (!presented) return;
    if (reel && (!desktop() || innerHeight <= 660)) {
      profile();
    }
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      if (signal.aborted) return;
      for (const unit of units.filter((e) => visible(e, innerHeight))) void prepare(unit);
      if (reel) reel.refresh();
      else if (desktop() && innerHeight > 660 && root.dataset.sequence !== 'loading') profile();
      redraw?.();
    }, 110);
  }
  const rebind = () => {
    cancelAnimationFrame(request);
    if (presented && reduced()) {
      profile();
      return;
    }
    request = requestAnimationFrame(() => {
      if (!presented) return;
      profile();
    });
  };
  mediaChanges.forEach((query) => matchMedia(query).addEventListener('change', rebind, { signal }));
  window.addEventListener('resize', resize, { passive: true, signal });
  window.addEventListener(
    'pageshow',
    (e) => {
      if (e.persisted) {
        first = false;
        open();
        resize();
      }
    },
    { signal },
  );
  document.addEventListener(
    'visibilitychange',
    () => {
      if (!document.hidden) {
        reel?.refresh();
        redraw?.();
      }
    },
    { signal },
  );
  document.addEventListener(
    'click',
    (e) => {
      if ((e.target as Element)?.closest('[data-emergency]')) {
        first = false;
        open();
      }
    },
    { signal },
  );
  async function boot() {
    performance.mark('duplet:hydrated');
    root.dataset.readiness = 'loading';
    const target = location.hash
      ? document.getElementById(location.hash.slice(1))?.closest<HTMLElement>('section')
      : null;
    const firstFrame = () => units.filter((el) => el === hero || el === target || visible(el));
    // The next chapter may show just a sliver. Its off-screen assets must
    // not compete with the hero. The full scene stays still until prepare().
    async function prepareView(section: HTMLElement) {
      if (section === hero || section === target || section.matches('header')) return prepare(section);
      const seen = [...section.querySelectorAll('img')].filter(
        (img) => img.offsetWidth && visible(img) && !img.closest('dialog:not([open])'),
      );
      return (await Promise.all(seen.map(readyPhoto))).every(Boolean);
    }
    const geometry = () => [innerWidth, innerHeight, devicePixelRatio].join('/');
    let measured = geometry();
    const [fonts, initial] = await Promise.all([prepareType(), Promise.all(firstFrame().map(prepareView))]);
    let media = initial;
    // A rotation during a slow font or image request may select different sources.
    for (let i = 0; !signal.aborted && i < 3 && measured !== geometry(); i++) {
      measured = geometry();
      await frame();
      media = await Promise.all(firstFrame().map(prepareView));
    }
    if (signal.aborted) return;
    root.dataset.fonts = fonts ? 'decoded_or_ready' : 'fallback_ready';
    root.dataset.readiness = fonts && media.every(Boolean) ? 'decoded_or_ready' : 'fallback_ready';
    profile();
    await frame();
    if (signal.aborted) return;
    controls.restore();
    performance.mark('duplet:ready');
    open();
    for (const section of units) io.observe(section);
  }
  void boot().catch(() => {
    if (signal.aborted) return;
    root.dataset.readiness = 'fallback_ready';
    first = false;
    open();
  });
  return () => {
    life.abort();
    io.disconnect();
    cleanup?.abort();
    reel?.clear();
    clearTimeout(timer);
    cancelAnimationFrame(request);
    delete root.dataset.profile;
    delete root.dataset.mouse;
    delete root.dataset.sequence;
  };
}
