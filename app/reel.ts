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
      0.32 * height + 0.315 * distance,
      Math.max(0.31 * height, h1 * 1.06),
      0.31 * height + 0.48 * get('.action-art').offsetWidth,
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
    const retire = (selector: string, a: number, b: number) => {
      const node = get(selector);
      if (node) bind(clock(0, a, b), (t) => alpha(node, 1 - t));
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
    const enter = (selector: string, x: number, y: number, dx = 0) => {
      const el = get(selector);
      if (el)
        bind(clock(1, x, y), (t) => {
          alpha(el, t);
          if (dx) shift(el, (1 - t) * dx, 0);
        });
    };
    const background = clock(0, 0.26, 0.93);
    const lastLight = clock(1, 0.305, 0.651);
    const closeHall = clock(1, 0.49, 0.685);
    const aperture = clock(1, 0.579, 0.745);
    const duskArt = get('.dusk-art');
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
      alpha(windowLayer, k * (1 - closeHall()));
      // Hold the window clear of the incoming sky until the player has
      // left. The edge follows the real room opening, not a second panel.
      const gate = 62 + 46 * aperture();
      set(duskArt, 'mask-image', gate >= 107.99 || !l
        ? 'none' : 'linear-gradient(90deg,black ' + mark(gate - 6) + '%,transparent ' + mark(gate + 3.75) + '%)');
      alpha(sky, l);
      alpha(pavement, l);
      alpha(duskGrade, l);
      set(graphite, '--cold', mark(1 - k));
      set(graphite, '--warm', mark(l));
      set(windowLayer, 'scale', mark(1 + 0.128 * (1 - k) + 0.07 * l));
    });
    // Keep each caption intact. The exit of a format leaves room for the
    // rolling object; its shadow and point of contact are never cropped.
    retire('.game-title-box', 0.35, 0.435);
    retire('#games > .note', 0.105, 0.195);
    retire('#games > .extra', 0.103, 0.19);
    const cushion = get('[data-layer=games-cushion]');
    bind(clock(0, 0.25, 0.64), (t) => {
      alpha(cushion, 1 - t);
      shift(cushion, 0, -t * h0 * 0.06);
    });
    elements.forEach((choice, i) => {
      const release = 0.115 + 0.117 * (i / Math.max(1, elements.length - 1));
      bind(clock(0, release, release + 0.105), (t) => alpha(choice, 1 - t));
    });
    const carry = clock(0, 0.18, 0.842, 'power1.inOut');
    const shrink = clock(0, 0.205, 0.75);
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
    // First handoff: the title changes like a print cut, not a curtain
    // crossing letters. Cast, bridge hand and cue remain one foreground.
    const expose = (n: HTMLElement, t: number) => alpha(n, t);
    span('.group-intro', 0.442, 0.534, 0.375, 0.461, expose);
    span('.story-actions', 0.548, 0.655, 0.321, 0.414, expose);
    span('.example', 0.578, 0.684, 0.266, 0.382, (n, t) => {
      alpha(n, t);
      set(n, '--edge-alpha', mark(t));
    });
    span('.portrait .profile-cut', 0.552, 0.809, 0.244, 0.411, (n, t) => {
      set(n, 'scale', mark(1 + 0.09 * (1 - t)));
    });
    span('.story-frame > .note', 0.607, 0.727, 0.265, 0.37, expose);
    span('.story-frame > .stepper', 0.63, 0.736, 0.266, 0.366, expose);
    span('.shot-felt', 0.345, 0.525, 0.535, 0.632, expose);
    span('.shot-rail', 0.395, 0.668, 0.55, 0.657, (n, t, z) => {
      alpha(n, t);
      shift(n, (1 - t) * (z ? -29 : 14), 0);
    });
    span('.bent', 0.702, 0.848, 0.508, 0.602, expose);
    span('.action-tick', 0.824, 0.952, 0.325, 0.511, (n, t) => mask(n, t, 'west'));
    // Second handoff: the hall opens onto the sunset from the ground
    // upwards. The two titles have disjoint windows; no word is sliced.
    enter('.left-elm', 0.365, 0.726, -28);
    enter('.right-elm', 0.561, 0.831, 23);
    const doorway = get('[data-layer=dusk-door]');
    bind(clock(1, 0.406, 0.64), (t) => {
      alpha(doorway, t);
      set(doorway, 'transform-origin', '50% 62%');
      set(doorway, 'scale', mark(1 + 0.055 * (1 - t)));
    });
    enter('.bronze', 0.591, 0.737);
    bind(clock(1, 0.693, 0.966), (t) =>
      alpha(get('[data-layer=dusk-glint]'), t * (0.42 + 0.54 * Math.sin(t * Math.PI))),
    );
    enter('.when-intro', 0.463, 0.518);
    enter('.when > .note', 0.51, 0.62);
    enter('.when-action p', 0.745, 0.847);
    enter('.when-action .pill', 0.793, 0.902);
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
      const next = p < phase(0, 0.443) ? 0 : p < phase(1, 0.464) ? 1 : 2;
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
