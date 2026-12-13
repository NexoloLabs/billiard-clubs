/** Desktop-only. One stationary lens, driven by native scroll, no secondary clock. */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { Reel } from './show';
import { desktop } from './media';

const cap = (n: number) => Math.max(0, Math.min(1, n));
const mark = (n: number) => String(Math.round(n * 10000) / 10000);
const mid = (a: number, b: number) => (a + b) * 0.5;
type Clock = () => number;
type Pair = { x: number; y: number; width: number; height: number };
type Patch = (t: number) => void;
type StageLifetime = Reel & { redraw(): void };

let suspended = false;
export function rest() {
  gsap.registerPlugin(ScrollTrigger);
  if (!suspended && !ScrollTrigger.getAll().length) {
    ScrollTrigger.disable(false, false);
    suspended = true;
  }
}
export function mount(wrap: HTMLElement, scenes: HTMLElement[]): Reel | undefined {
  const sheet = wrap.querySelector<HTMLElement>('.lens')!;
  const [forms, group, when] = scenes;
  if (!forms || !group || !when || !desktop()) return;
  gsap.registerPlugin(ScrollTrigger);
  // Global re-enable would add another orientation listener on every preference
  // switch. After the first teardown the same GSAP playhead follows the passive
  // controller below, with the same measured origin, end and native scroll.
  const own = new AbortController();
  const { signal } = own;
  let instance: StageLifetime | undefined;
  let updating = false,
    refreshId = 0;
  let last = '';
  const viewport = () => Math.floor(document.documentElement.clientHeight);
  const shape = () =>
    [
      window.innerWidth,
      viewport(),
      ...scenes.map((s) => s.offsetHeight),
      ...scenes.map((s) => s.scrollHeight),
      ...wrap.querySelectorAll<HTMLElement>('[data-id]'),
    ]
      .map((e) => (typeof e === 'number' ? e : e.dataset.id))
      .join('_');
  const current = () => scenes.find((s) => s.getBoundingClientRect().bottom > 1 && !s.inert) ?? when;
  // The flow wrapper is display:contents; the sticky box has intentional
  // negative overlaps. Preserve the actual adjacent content, not the lens.
  const entrance = document.getElementById('hero')!;
  const exit = document.getElementById('rates')!;
  const extent = () => ({
    top: entrance.getBoundingClientRect().bottom,
    bottom: exit.getBoundingClientRect().top,
  });
  function refresh() {
    if (updating || signal.aborted) return;
    const signature = shape();
    if (signature === last && instance) {
      instance.refresh();
      return;
    }
    updating = true;
    const wasSticky = !!instance;
    const here = current();
    const box = extent();
    const above = box.bottom <= 1;
    const keep = here.getBoundingClientRect().top < innerHeight * 0.76 && box.top < 0;
    instance?.clear();
    instance = undefined;
    const ok =
      desktop() &&
      !wrap.querySelector('.extra[open]') &&
      viewport() > 660 &&
      scenes.every((s) => s.offsetHeight + 48 < viewport() && s.dataset.media === 'decoded_or_ready');
    if (ok) instance = create();
    document.documentElement.dataset.sequence = instance ? 'active' : 'natural';
    if (above && (wasSticky || instance)) {
      window.scrollBy({ top: extent().bottom - box.bottom, behavior: 'instant' });
    } else if (keep && (wasSticky || instance)) {
      const target = instance?.seek(here) ?? scrollY + here.getBoundingClientRect().top;
      window.scrollTo({ top: target, behavior: 'instant' });
    }
    instance?.redraw();
    last = shape();
    updating = false;
    window.dispatchEvent(new Event('duplet:reframe'));
  }
  function create(): StageLifetime {
    const height = viewport();
    // Geometry is taken from the actual stationary content and its folded/unfolded rows.
    const [h0, h1, h2] = scenes.map((s) => s.getBoundingClientRect().height);
    const get = (s: string) => sheet.querySelector<HTMLElement>(s)!;
    const ball = get('.macro .sphere'),
      arrival = get('.bent .sphere');
    const sphereRect = (node: HTMLElement): Pair => {
      const b = node.getBoundingClientRect();
      const f = sheet.getBoundingClientRect();
      return { x: b.x - f.x, y: b.y - f.y, width: b.width, height: b.height };
    };
    const elements = [...forms.querySelectorAll<HTMLElement>('.game-scene .format-list > [data-id]')];
    const distance = Math.abs(arrival.getBoundingClientRect().left - ball.getBoundingClientRect().left);
    const pace = [
      Math.max(0.24 * height, h0 * (0.52 + 0.05 * elements.length)),
      0.3 * height + 0.22 * distance,
      Math.max(0.26 * height, h1 * 0.9),
      0.28 * height + 0.4 * get('.action-art').offsetWidth,
      Math.max(0.22 * height, h2 * 0.85),
    ];
    const travel = Math.round(pace.reduce((a, b) => a + b, 0));
    const endpoints = pace.map((_, i) => cap(pace.slice(0, i + 1).reduce((a, b) => a + b, 0) / travel));
    const [a, b, c, d] = endpoints;
    const holds = [a * 0.5, mid(b, c), mid(d, 1)];
    const phase = (index: 0 | 1, x: number) => (index === 0 ? a + (b - a) * x : c + (d - c) * x);
    const lengths: Record<string, string> = {
      '--stage-height': height + 'px',
      '--travel': travel + 'px',
      '--first-overlap':
        Math.min(
          (height - h0) / 2,
          Math.max(0, document.querySelector('#hero')!.getBoundingClientRect().height - 1),
        ) + 'px',
      '--last-overlap':
        Math.min(
          (height - h2) / 2,
          Math.max(0, document.querySelector('#rates')!.getBoundingClientRect().height - 1),
        ) + 'px',
    };
    for (const [name, value] of Object.entries(lengths)) wrap.style.setProperty(name, value);
    window.dispatchEvent(new Event('duplet:take'));
    wrap.dataset.sticky = 'yes';
    wrap.dataset.holds = holds.map(mark).join(',');
    wrap.dataset.edges = [a, b, c, d].map(mark).join(',');
    // At rest use the two real source anchors. In the corridor one proxy owns resin and both shadows.
    const saved = new Map<HTMLElement, Set<string>>();
    function set(node: HTMLElement, name: string, value: string) {
      let names = saved.get(node);
      if (!names) {
        names = new Set<string>();
        saved.set(node, names);
      }
      names.add(name);
      if (node.style.getPropertyValue(name) !== value) node.style.setProperty(name, value);
    }
    // A previous natural-flow pass may have set a local offset. Measure the still, never an animated box.
    ball.style.removeProperty('translate');
    const start = sphereRect(ball),
      end = sphereRect(arrival);
    const shared = ball.cloneNode(true) as HTMLElement;
    shared.removeAttribute('data-assembly');
    shared.querySelectorAll<HTMLElement>('[data-layer],[data-light]').forEach((n) => {
      n.removeAttribute('data-layer');
      n.removeAttribute('data-light');
    });
    shared.setAttribute('aria-hidden', 'true');
    shared.classList.add('shared-ball');
    shared.style.cssText = 'left:0;top:0;width:' + start.width + 'px;transform-origin:0 0';
    sheet.append(shared);
    const track = gsap.timeline({ paused: true, defaults: { ease: 'sine.inOut' } });
    const clock = (idx: 0 | 1, x: number, y: number, ease = 'sine.inOut'): Clock => {
      const state = { value: 0 },
        at = phase(idx, x),
        finish = phase(idx, y);
      track.to(state, { value: 1, duration: finish - at, ease }, at);
      return () => state.value;
    };
    const tracks: Array<() => void> = [];
    function bind(source: Clock, apply: Patch) {
      tracks.push(() => apply(cap(source())));
    }
    const alpha = (node: HTMLElement, value: number) => {
      set(node, 'opacity', mark(value));
      if (node.matches('[data-id],.story-actions,.stepper,.when-action .pill,.extra'))
        set(node, 'pointer-events', value < 0.82 ? 'none' : '');
    };
    const shift = (node: HTMLElement, x: number, y: number) =>
      set(node, 'translate', mark(x) + 'px ' + mark(y) + 'px');
    function mask(node: HTMLElement, u: number, dir = 'east') {
      if (u >= 0.99999) {
        set(node, 'clip-path', 'none');
        return;
      }
      const n = mark(100 * (1 - u)) + '%';
      const edge =
        dir === 'east'
          ? '0 ' + n + ' 0 0'
          : dir === 'west'
            ? '0 0 0 ' + n
            : dir === 'south'
              ? '0 0 ' + n + ' 0'
              : n + ' 0 0 0';
      set(node, 'clip-path', 'inset(' + edge + ')');
    }
    const out = (selector: string, x: number, y: number, dx: number, dy: number) => {
      const el = get(selector);
      if (el)
        bind(clock(0, x, y), (t) => {
          alpha(el, 1 - t);
          shift(el, t * dx, t * dy);
        });
    };
    const span = (
      selector: string,
      x: number,
      y: number,
      z: number,
      w: number,
      draw: (node: HTMLElement, t: number, exit: number) => void,
    ) => {
      const el = get(selector);
      if (!el) return;
      const enter = clock(0, x, y),
        exit = clock(1, z, w);
      tracks.push(() => draw(el, enter() * (1 - exit()), exit()));
    };
    const enter = (selector: string, x: number, y: number, dx: number, dy: number) => {
      const el = get(selector);
      if (el)
        bind(clock(1, x, y), (t) => {
          alpha(el, t);
          shift(el, (1 - t) * dx, (1 - t) * dy);
        });
    };
    const background = clock(0, 0.12, 0.84);
    const lastLight = clock(1, 0.12, 0.78);
    const felt = get('[data-layer=games-felt]');
    const shade = get('.macro-shade');
    const windowLayer = get('[data-layer=shot-room]');
    const sky = get('[data-layer=dusk-sky]');
    const pavement = get('[data-layer=dusk-path]');
    const duskGrade = get('.dusk-shade');
    const graphite = get('.lens-air');
    tracks.push(() => {
      const k = background(),
        l = lastLight();
      // Continuous base stays opaque: only the old felt, inset window and new warm sky blend.
      alpha(felt, 1 - k);
      alpha(shade, 1 - k);
      alpha(windowLayer, k * (1 - l));
      alpha(sky, l);
      alpha(pavement, l);
      alpha(duskGrade, l);
      set(graphite, '--cold', mark(1 - k));
      set(graphite, '--warm', mark(l));
      set(windowLayer, 'scale', mark(1 + 0.025 * (1 - k)));
    });
    out('.game-title-box .tag', 0.014, 0.217, -17, -3);
    out('#games > .note', 0, 0.23, 0, 6);
    out('#games > .extra', 0, 0.22, -7, 0);
    out('[data-layer=games-cushion]', 0.122, 0.49, 0, 9);
    elements.forEach((choice, i) => {
      const delay = 0.13 * (i / Math.max(1, elements.length - 1));
      bind(clock(0, delay, delay + 0.2, 'power1.inOut'), (t) => {
        alpha(choice, 1 - t);
        shift(choice, -(12 + 4 * i) * t, 0);
      });
    });
    bind(clock(0, 0.06, 0.36), (t) => mask(get('[data-layer=title-formats]'), 1 - t, 'south'));
    const carry = clock(0, 0.214, 0.867, 'power1.inOut');
    const shrink = clock(0, 0.215, 0.795);
    tracks.push(() => {
      const t = carry(),
        r = shrink();
      const between = t > 0 && t < 1;
      const ratio = 1 - (1 - end.width / start.width) * r;
      const x = start.x + (end.x - start.x) * t;
      const ground = start.y + start.height + (end.y + end.height - start.y - start.height) * t;
      const y = ground - start.height * ratio;
      set(shared, 'visibility', between ? 'visible' : 'hidden');
      set(
        shared,
        'transform',
        'translate3d(' + mark(x) + 'px,' + mark(y) + 'px,0) scale(' + mark(ratio) + ')',
      );
      set(ball, 'visibility', t === 0 ? 'visible' : 'hidden');
      set(arrival, 'visibility', t === 1 ? 'visible' : 'hidden');
    });
    span('.group-intro .tag', 0.39, 0.65, 0.16, 0.34, (n, t) => {
      alpha(n, t);
      shift(n, 0, (1 - t) * -8);
    });
    span('[data-layer=title-group]', 0.423, 0.69, 0.19, 0.4, (n, t, z) => mask(n, t, z ? 'west' : 'south'));
    span('.group-intro p:last-child', 0.58, 0.78, 0.13, 0.31, (n, t) => {
      alpha(n, t);
      shift(n, (t - 1) * 11, 0);
    });
    span('.story-actions', 0.83, 1, 0.04, 0.235, (n, t) => {
      alpha(n, t);
      shift(n, 0, (1 - t) * 5);
    });
    span('.portrait', 0.59, 0.849, 0.09, 0.34, (n, t, z) => mask(n, t, z ? 'west' : 'east'));
    span('.example', 0.574, 0.786, 0.12, 0.341, (n, t) => set(n, '--edge-alpha', mark(t)));
    span('.stats', 0.69, 0.943, 0, 0.168, (n, t, z) => {
      alpha(n, t);
      shift(n, (1 - t) * (z ? -12 : 16), 0);
    });
    span('.story-frame > .note', 0.82, 0.98, 0.02, 0.22, (n, t) => alpha(n, t));
    span('.story-frame > .stepper', 0.855, 1, 0.03, 0.225, (n, t) => alpha(n, t));
    span('.shot-felt', 0.318, 0.61, 0.27, 0.546, (n, t) => alpha(n, t));
    span('.shot-rail', 0.342, 0.655, 0.377, 0.59, (n, t, z) => {
      alpha(n, t);
      shift(n, (1 - t) * (z ? -29 : 14), 0);
    });
    span('.bent', 0.427, 0.847, 0.162, 0.502, (n, t, z) => {
      if (t >= 0.99999) {
        set(n, 'clip-path', 'none');
        alpha(n, 1);
        return;
      }
      const cut = 122 * t - 12;
      set(
        n,
        'clip-path',
        z
          ? 'polygon(0 0,100% 0,100% ' + mark(cut) + '%,0 ' + mark(cut - 9) + '%)'
          : 'polygon(0 0,' + mark(cut) + '% 0,' + mark(cut + 10) + '% 100%,0 100%)',
      );
      alpha(n, cap(t * 5));
    });
    span('.action-tick', 0.789, 0.942, 0.075, 0.22, (n, t) => mask(n, t, 'north'));
    enter('.left-elm', 0.32, 0.71, -17, 0);
    enter('.right-elm', 0.435, 0.78, 15, 0);
    bind(clock(1, 0.41, 0.777), (t) => mask(get('[data-layer=dusk-door]'), t, 'north'));
    bind(clock(1, 0.535, 0.824), (t) => mask(get('.bronze'), t, 'west'));
    bind(clock(1, 0.594, 0.94), (t) =>
      alpha(get('[data-layer=dusk-glint]'), t * (0.42 + 0.54 * Math.sin(t * Math.PI))),
    );
    enter('.when-intro .tag', 0.469, 0.702, 0, -8);
    bind(clock(1, 0.52, 0.802), (t) => mask(get('[data-layer=title-when]'), t, 'east'));
    enter('.when > .note', 0.734, 0.925, 0, 4);
    enter('.when-action p', 0.65, 0.88, 12, 0);
    enter('.when-action .pill', 0.82, 1, 6, 0);
    track.to({ end: 0 }, { end: 1, duration: 1 }, 0);
    let at = scrollY + wrap.getBoundingClientRect().top;
    let lastP = -1;
    let chapter = -1;
    function draw() {
      if (document.hidden || signal.aborted) return;
      const p = cap((scrollY - at) / travel);
      if (p === lastP) return;
      lastP = p;
      track.progress(p, true);
      for (const apply of tracks) apply();
      const next = p < phase(0, 0.39) ? 0 : p < phase(1, 0.4) ? 1 : 2;
      if (next !== chapter) {
        const prev = document.activeElement;
        chapter = next;
        scenes.forEach((el, i) => {
          el.inert = i !== chapter;
        });
        if (
          !updating &&
          prev instanceof HTMLElement &&
          prev.closest('section[inert]') &&
          !prev.closest('dialog')
        ) {
          scenes[chapter].tabIndex = -1;
          scenes[chapter].focus({ preventScroll: true });
        }
      }
      wrap.dataset.progress = mark(p);
    }
    const trigger = suspended ? undefined : ScrollTrigger.create({
      id: 'duplet:table',
      trigger: wrap,
      start: 'top top',
      end: () => '+=' + travel,
      onUpdate: draw,
      onRefresh() {
        at = scrollY + wrap.getBoundingClientRect().top;
        draw();
      },
    });
    function update() {
      at = scrollY + wrap.getBoundingClientRect().top;
      lastP = -1;
      trigger?.refresh();
      draw();
    }
    const handlers = new AbortController();
    window.addEventListener('scroll', draw, { passive: true, signal: handlers.signal });
    draw();
    function seek(node: HTMLElement) {
      const i = scenes.findIndex((s) => s === node || s.contains(node));
      return i < 0 ? undefined : at + travel * holds[i];
    }
    const available = (s: Element) =>
      [
        ...s.querySelectorAll<HTMLElement>(
          'a[href],button:not(:disabled),summary,input:not(:disabled),select,textarea',
        ),
      ].filter((el) => el.offsetWidth > 0 && !el.closest('details:not([open]) .rest,dialog:not([open])'));
    function tab(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const active = document.activeElement;
      const step = e.shiftKey ? -1 : 1;
      const items = available(scenes[chapter]);
      let next = -1;
      if (items.length && active === items[step === 1 ? items.length - 1 : 0]) next = chapter + step;
      else if (step === 1 && active === document.querySelector('.offer .round')) next = 0;
      else if (step === -1 && active === available(document.querySelector('#rates')!)[0]) next = 2;
      if (next < 0 || next > 2) {
        if (
          active instanceof HTMLElement &&
          active.closest('section') === scenes[chapter] &&
          ((lastP > a && lastP < b) || (lastP > c && lastP < d))
        ) {
          window.scrollTo({ top: at + holds[chapter] * travel, behavior: 'instant' });
          draw();
        }
        return;
      }
      const target = available(scenes[next]);
      e.preventDefault();
      window.scrollTo({ top: at + holds[next] * travel, behavior: 'instant' });
      draw();
      const nextElement = target[step === 1 ? 0 : target.length - 1] ?? scenes[next];
      nextElement.focus({ preventScroll: true });
    }
    return {
      tab,
      seek,
      refresh: update,
      redraw: draw,
      align: draw,
      clear() {
        handlers.abort();
        trigger?.kill();
        track.kill();
        shared.remove();
        for (const [node, props] of saved) for (const property of props) node.style.removeProperty(property);
        for (const scene of scenes) scene.inert = false;
        for (const name of Object.keys(lengths)) wrap.style.removeProperty(name);
        delete wrap.dataset.sticky;
        delete wrap.dataset.holds;
        delete wrap.dataset.progress;
        delete wrap.dataset.edges;
      },
    };
  }
  const obs = new ResizeObserver(() => {
    if (updating || signatureUnchanged()) return;
    schedule();
  });
  const signatureUnchanged = () => shape() === last;
  const schedule = () => {
    cancelAnimationFrame(refreshId);
    refreshId = requestAnimationFrame(refresh);
  };
  scenes.forEach((s) => obs.observe(s));
  const counts = new MutationObserver(schedule);
  counts.observe(wrap, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['data-id', 'open'],
  });
  refresh();
  return {
    refresh,
    align: () => instance?.redraw(),
    seek: (node) => instance?.seek(node),
    tab: (e) => instance?.tab(e),
    clear() {
      own.abort();
      obs.disconnect();
      counts.disconnect();
      cancelAnimationFrame(refreshId);
      const here = current(),
        rect = extent();
      instance?.clear();
      rest();
      if (rect.bottom <= 1) window.scrollBy({ top: extent().bottom - rect.bottom, behavior: 'instant' });
      else if (rect.top < 0)
        window.scrollTo({ top: scrollY + here.getBoundingClientRect().top, behavior: 'instant' });
    },
  };
}
