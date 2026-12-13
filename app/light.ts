import { desktop } from './media';

const smooth = (n: number) => {
  const x = Math.min(1, Math.max(0, n));
  return x * x * (3 - 2 * x);
};
const f = (v: number) => String(Math.round(v * 1000) / 1000);
const find = (selector: string) => document.querySelector<HTMLElement>(selector)!;
const select = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)];

/** The artist's reflection plate is also the alpha of the travelling light.
 * Match the browser's real srcset choice and crop. Both stay inside the
 * table's coordinate system behind the player and do not move the cue. */
function practical(hero: HTMLElement, signal: AbortSignal) {
  const lamp = find('.lacquer');
  const src = document.querySelector<HTMLImageElement>('[data-layer=hero-reflection] img')!;
  const key = document.querySelector<HTMLButtonElement>('.light-toggle')!;
  let showing = true;
  function play() {
    const stop =
      !showing ||
      document.hidden ||
      key.getAttribute('aria-pressed') === 'true' ||
      document.querySelector('dialog[open],:is(input,textarea,select):focus') !== null;
    lamp.dataset.paused = String(stop);
  }
  function focus() {
    const ok =
      hero.dataset.media === 'decoded_or_ready' &&
      src.complete &&
      !!src.naturalWidth &&
      CSS.supports('mask-image', 'linear-gradient(black,transparent)');
    if (ok) {
      lamp.style.setProperty('--plate', 'url("' + src.currentSrc + '")');
      lamp.style.setProperty('--aim', getComputedStyle(src).objectPosition);
    }
    lamp.toggleAttribute('data-ready', ok);
    key.hidden = !ok;
    play();
  }
  const io = new IntersectionObserver(
    ([e]) => {
      showing = e.isIntersecting && e.intersectionRatio > 0.1;
      play();
    },
    { threshold: [0, 0.1, 0.25] },
  );
  io.observe(hero);
  const check = new MutationObserver(play);
  check.observe(document.body, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['open'],
  });
  const ready = new MutationObserver(focus);
  ready.observe(hero, { attributes: true, attributeFilter: ['data-media'] });
  src.addEventListener('load', focus, { signal });
  src.addEventListener('error', focus, { signal });
  window.addEventListener('resize', focus, { signal, passive: true });
  for (const event of ['focusin', 'focusout', 'visibilitychange'])
    document.addEventListener(event, play, { signal });
  key.addEventListener(
    'click',
    () => {
      key.setAttribute('aria-pressed', String(key.getAttribute('aria-pressed') !== 'true'));
      play();
    },
    { signal },
  );
  focus();
  signal.addEventListener(
    'abort',
    () => {
      io.disconnect();
      check.disconnect();
      ready.disconnect();
      key.hidden = true;
      delete lamp.dataset.ready;
      delete lamp.dataset.paused;
      lamp.style.removeProperty('--plate');
      lamp.style.removeProperty('--aim');
    },
    { once: true },
  );
}

// Scenery is pointer-transparent: find its real visible footprint without
// intercepting a click, advertising a link or following a touch pointer.
function finishes(signal: AbortSignal) {
  const regions = select('.macro .sphere,.portrait,.action-art,.street,.rack');
  let current: HTMLElement | null = null;
  let token = 0,
    x = 0,
    y = 0;
  function change(el: HTMLElement | null) {
    if (current === el) return;
    if (current) delete current.dataset.polished;
    current = el;
    if (current) current.dataset.polished = 'yes';
  }
  function release() {
    cancelAnimationFrame(token);
    token = 0;
    change(null);
  }
  function choose() {
    token = 0;
    for (const node of regions) {
      if (!node.isConnected || node.closest('[inert]') || !node.closest('[data-media=decoded_or_ready]'))
        continue;
      const rect = node.getBoundingClientRect();
      if (x < rect.left - 8 || x > rect.right + 8 || y < rect.top - 8 || y > rect.bottom + 8) continue;
      const clip = node.closest<HTMLElement>('section')!.getBoundingClientRect();
      if (y >= clip.top && y <= clip.bottom) {
        change(node);
        return;
      }
    }
    change(null);
  }
  document.addEventListener(
    'pointermove',
    (e) => {
      if (
        e.pointerType !== 'mouse' ||
        (e.target as Element)?.closest('button,a,dialog,summary') ||
        document.querySelector('dialog[open]')
      )
        return release();
      x = e.clientX;
      y = e.clientY;
      if (!token) token = requestAnimationFrame(choose);
    },
    { signal, passive: true },
  );
  document.documentElement.addEventListener('pointerleave', release, { signal });
  document.addEventListener('visibilitychange', release, { signal });
  for (const name of ['scroll', 'resize', 'blur', 'pagehide'])
    window.addEventListener(name, release, { signal, passive: true });
  signal.addEventListener('abort', release, { once: true });
}

type Stroke =
  | 'tag'
  | 'sign'
  | 'read'
  | 'note'
  | 'label'
  | 'rule'
  | 'emblem'
  | 'price'
  | 'ask'
  | 'picture'
  | 'number'
  | 'arrow'
  | 'glass'
  | 'panel'
  | 'turn'
  | 'ground'
  | 'band'
  | 'lift'
  | 'word'
  | 'brick'
  | 'wood'
  | 'field';
type Part = {
  node: HTMLElement;
  base: HTMLElement;
  stroke: Stroke;
  direction: number;
  delay: number;
  top: number;
  size: number;
  index: number;
};

/** One local playhead per physical reading unit, never an observer firing a timed reveal.
 * Offset dimensions, not a transformed bounding box, own the origin of each track. */
export function direct(signal: AbortSignal, wide: boolean) {
  const hero = find('#hero'),
    book = find('.book'),
    games = find('#games'),
    when = find('#when');
  const cover = find('.takeover'),
    meet = find('#tournaments'),
    voices = find('#reviews');
  const sections = select('main section,footer').filter((n) => n !== hero && !n.closest('dialog'));
  const world = document.documentElement;
  const root = document.body;
  const header = find('#club-header');
  // Newly appended and subsequently selected photos use their own actual
  // decoded responsive cue mask rather than the previous photo's cutout.
  function refreshCut(e: Event) {
    const image = e.target;
    if (!(image instanceof HTMLImageElement) || !image.complete || !image.naturalWidth) return;
    const cut = image.closest<HTMLElement>('.asset.shaft');
    if (cut) cut.style.setProperty('--cutout', 'url("' + image.currentSrc + '")');
  }
  root.addEventListener('load', refreshCut, { capture: true, signal });
  const air = find('.lacquer');
  const writes = new Map<HTMLElement, Set<string>>();
  const put = (el: HTMLElement, name: string, val: string) => {
    const props = writes.get(el) ?? new Set<string>();
    props.add(name);
    writes.set(el, props);
    if (el.style.getPropertyValue(name) !== val) el.style.setProperty(name, val);
  };
  const clean = (el: HTMLElement) => {
    for (const name of writes.get(el) ?? []) el.style.removeProperty(name);
    writes.delete(el);
  };
  practical(hero, signal);
  if (wide) finishes(signal);
  let frame = 0,
    dirty = true,
    staged = false,
    depth = 0;
  const score = new Map<HTMLElement, Part[]>();
  function measures() {
    dirty = false;
    staged = book.hasAttribute('data-sticky');
    for (const el of writes.keys()) if (!el.isConnected || el.closest('.book')) clean(el);
    score.clear();
    const out = meet.querySelector<HTMLElement>('.bounds')!;
    const bottom = meet.offsetHeight - out.offsetTop - out.offsetHeight;
    depth =
      wide &&
      desktop() &&
      innerHeight > 660 &&
      meet.offsetHeight + 55 < innerHeight &&
      voices.offsetHeight + 30 < innerHeight &&
      !meet.querySelector('details[open]') &&
      !voices.querySelector('details[open]') &&
      meet.dataset.media === 'decoded_or_ready'
        ? Math.floor(Math.max(0, Math.min(bottom - 10, voices.offsetHeight * 0.24, innerHeight * 0.085)))
        : 0;
    // The overlap is *only* the measured unoccupied felt below the note.
    // The negative margin cancels the in-flow tail and adds no travel.
    for (const base of sections) score.set(base, []);
    const ref = (el: HTMLElement, base: HTMLElement) => {
      let y = 0;
      for (
        let piece: HTMLElement | null = el;
        piece && piece !== base;
        piece = piece.offsetParent as HTMLElement | null
      )
        y += piece.offsetTop;
      return y;
    };
    function compose(selector: string, stroke: Stroke, direction = 1, delay = 0, alternate = false) {
      const ids = new Map<HTMLElement, number>();
      for (const node of select(selector)) {
        const base = node.closest<HTMLElement>('section,footer');
        if (
          !base ||
          !score.has(base) ||
          node.closest('dialog') ||
          !node.offsetWidth ||
          !node.offsetHeight ||
          node.closest('details:not([open]) .rest,.q:not([open]) > p') ||
          (staged && book.contains(base))
        )
          continue;
        const i = ids.get(base) ?? 0;
        ids.set(base, i + 1);
        const dir = alternate && i % 2 ? -direction : direction;
        score
          .get(base)!
          .push({
            node,
            base,
            stroke,
            direction: dir,
            delay: delay + (i % 3) * 0.016,
            top: ref(node, base),
            size: node.offsetHeight,
            index: i,
          });
      }
    }
    compose('main section:not(#hero) .tag', 'tag', -1);
    compose('#games h2,#group-example h2,#when h2,#venue h2,#reviews h2,#how-to h2', 'sign', -1, 0.015);
    compose('#rates h2,#tournaments h2,#faq h2,#contacts h2', 'sign', 1, 0.035);
    compose('.game-title,.stats h3,.place h3,.rate h3,.q summary span', 'label', -1, 0.016);
    compose(
      '.game-desc,.group-intro p:not(.tag),.when-action p,.rate-list>p:not(.note),.q>p,.place p,.place address span',
      'read',
      1,
      0.03,
    );
    compose('.stats dl>div', 'number', 1, 0.028);
    compose('.stats>p,.photo-grid figcaption', 'read', -1, 0.05);
    compose('main .note,footer .note,.quotes small', 'note', 1, 0.044);
    compose('.rate,.q', 'rule', 1, 0, true);
    compose('.rate>p', 'price', 1, 0.033);
    compose('.event h3', 'label', 1, 0.015, true);
    compose('.event p', 'read', -1, 0.03, true);
    compose('.quotes p', 'word', -1, 0, true);
    compose('.steps li', 'turn', 1, 0.015);
    compose(
      '.place .ask,.steps .ask,.event .ask,.rate .ask,.photo-controls .text-action,.story-actions button,.when .ask,.extra>summary,.stepper,#club-footer nav a,.to-top',
      'ask',
      1,
      0.045,
    );
    compose('.photo-grid .gallery-scene', 'picture', 1, 0.005, true);
    compose('.macro .fill:first-child,.shot-felt,.dusk-sky,.rack-rail', 'ground', 1);
    compose('[data-layer=games-cushion],.shot-rail,.action-tick,.wall-word', 'band', 1, 0.018);
    compose('.bent,.bronze', 'lift', 1, 0.021);
    compose('.street [data-layer=dusk-path],.street [data-layer=dusk-door]', 'brick', 1, 0.025);
    compose('.format-list>[data-id],.example', 'panel', 1);
    compose('.game-choice,.q>summary', 'arrow', 1, 0.012);
    compose(
      '.gallery-scene .table-set,.gallery-scene .chalk-piece,.rack-art .rack-shadows,.bent .sphere',
      'wood',
      1,
      0.015,
      true,
    );
    compose('.magnify', 'glass', 1, 0.075);
    compose('footer .brand', 'emblem', -1, 0.014);
    compose('footer, #faq,#contacts,#how-to,#reviews,#venue,#rates,#tournaments', 'field', 1);
    put(cover, '--cover', depth + 'px');
    cover.toggleAttribute('data-over', depth > 8);
  }
  // Body scroll never remeasures rows. A resize, real collection change or
  // optical reload recomputes offsets; accessibility/focus wins synchronously.
  function sample() {
    frame = 0;
    if (signal.aborted || document.hidden || document.querySelector('dialog[open]')) return;
    if (dirty || staged !== book.hasAttribute('data-sticky')) measures();
    const h = innerHeight,
      remaining = Math.max(0, world.scrollHeight - h - scrollY);
    const active = document.activeElement;
    const locked = !!active && active !== root;
    const span = hero.getBoundingClientRect(),
      near = games.getBoundingClientRect(),
      last = when.getBoundingClientRect();
    const left = cover.getBoundingClientRect(),
      front = voices.getBoundingClientRect();
    const views = [...score].map(([base, list]) => ({ list, base, rect: base.getBoundingClientRect() }));
    const hold = staged ? Number(book.dataset.progress) : 0;
    const seam = staged ? 1 - smooth(hold / 0.06) : 1;
    const glint = smooth((h * 0.94 - span.bottom) / (h * 0.49));
    const cut = smooth((h * 0.7 - span.bottom) / (h * 0.63));
    const pass = glint * (1 - cut);
    const dusk = staged ? smooth((hold - 0.88) / 0.1) : 1;
    const exit = smooth((h * 0.85 - last.bottom) / (h * 0.61));
    const takeover = depth > 8 ? smooth(-left.top / depth) : smooth((h * 0.8 - front.top) / (h * 0.69));
    put(air, '--depart', f(pass));
    // Keep the offer steady during the initial decision, then let its
    // lettering yield to the real edge of the table as it leaves the frame.
    put(hero, '--handoff', f(smooth(-span.top / Math.max(100, span.height * 0.67))));
    put(header, '--departure', f(smooth(-span.top / Math.min(110, h * 0.16))));
    put(games, '--roll', f(seam * Math.sin(Math.PI * smooth((h * 0.99 - near.top) / (h * 0.66)))));
    put(when, '--depart', f(dusk * Math.sin(Math.PI * exit)));
    put(voices, '--wipe', f(takeover));
    put(meet, '--sink', f(takeover));
    apply(views, h, remaining, locked ? active : null);
  }
  function apply(
    views: { rect: DOMRect; list: Part[]; base: HTMLElement }[],
    h: number,
    remaining: number,
    active: Element | null,
  ) {
    for (const { rect, list, base } of views) {
      if (rect.top > h + 110 || rect.bottom < -110) continue;
      const reading = active && active === base;
      for (const { node, stroke, direction: dir, delay, top, size, index } of list) {
        const y = rect.top + top;
        // A lamp rises above its support. Initialize the entire optical group
        // while any part of the parent is visible, in either scroll direction.
        if (
          (y > h + 85 || y + size < -85) &&
          !['wood', 'ground', 'lift', 'brick', 'band', 'picture'].includes(stroke)
        )
          continue;
        // A short lower margin means the footer must finish by the true bottom.
        const margin = Math.min(size * 0.26, h * 0.08);
        const available = h - y - margin;
        const span = Math.min(h * (0.206 + delay), Math.max(1, available + remaining - 12));
        const locked = reading || (active && node.contains(active));
        const inside = locked || remaining < 1 ? 1 : smooth(available / span);
        const away = locked ? 0 : smooth((h * 0.117 - y - Math.min(size * 0.43, h * 0.21)) / (h * 0.149));
        const start = 1 - inside;
        const open = inside * (1 - away);
        const lean = dir * (start - 0.68 * away) * (wide ? 1 : 0.64);
        const x = node.matches('.game-title,.game-desc,.game-title-box .tag') ? -Math.abs(lean) : lean;
        const amount = 1 - open;
        const dx = (n: number, v = 0) => put(node, 'translate', n || v ? f(n) + 'px ' + f(v) + 'px' : 'none');
        const fade = (a: number) => put(node, 'opacity', f(1 - amount * a));
        const value = (name: string, v: number) => put(node, name, f(v));
        switch (stroke) {
          case 'sign': // alternate the edge of the title; never mask live controls
            dx(x * 20);
            fade(0.23);
            put(
              node,
              'mask-image',
              amount > 0
                ? 'linear-gradient(' +
                    (dir > 0 ? 'to right' : 'to left') +
                    ',rgba(0,0,0,' +
                    f(1 - 0.84 * amount) +
                    '),black ' +
                    f(35 * amount) +
                    '%)'
                : 'none',
            );
            break;
          case 'tag':
            dx(x * 15);
            fade(0.16);
            break;
          case 'label':
            dx(x * 10);
            fade(0.18);
            break;
          case 'price':
            dx(x * 14);
            fade(0.12);
            break;
          case 'read':
            dx(x * 8, -(wide ? 5 : 3) * away);
            fade(0.16);
            break;
          case 'note':
            dx(0, (wide ? 6 : 4) * (start - away));
            break;
          case 'word':
            dx(x * 19);
            fade(0.19);
            put(node, 'scale', open === 1 ? 'none' : f(0.976 + 0.024 * open));
            break;
          case 'number':
            dx(0, (index % 2 ? -1 : 1) * 6 * (start - away));
            break;
          case 'turn':
            dx((wide ? 11 : 7) * x);
            value('--carry', open);
            break;
          case 'panel':
            value('--felt-line', open);
            break;
          case 'arrow':
            value('--rise', open);
            break;
          case 'ask':
            value('--button', open);
            fade(0.14);
            break;
          case 'rule':
            value('--rule', 0.16 + 0.84 * open);
            break;
          case 'emblem':
            dx(x * 13);
            value('--button', open);
            break;
          case 'picture':
            put(
              node,
              'clip-path',
              amount > 0
                ? 'inset(' +
                    f(3 * away) +
                    '% ' +
                    f((dir > 0 ? 6 : 0) * start) +
                    '% 0 ' +
                    f((dir < 0 ? 6 : 0) * start) +
                    '%)'
                : 'none',
            );
            value('--frame', open);
            break;
          case 'glass':
            dx(x * 9);
            break;
          case 'ground':
            put(node, 'scale', open === 1 ? 'none' : f(1 + 0.036 * amount));
            break;
          case 'band':
            value('--grain', open);
            break;
          case 'brick':
            put(node, 'filter', open === 1 ? 'none' : 'brightness(' + f(1 - 0.16 * amount) + ')');
            break;
          case 'lift':
            put(
              node,
              'clip-path',
              amount > 0
                ? 'polygon(0 0,100% 0,100% ' + f(100 - 21 * start) + '%,0 ' + f(100 - 14 * away) + '%)'
                : 'none',
            );
            break;
          case 'wood':
            value('--table-light', open);
            break;
          case 'field': {
            const edge = smooth((h * 0.97 - y) / (h * 0.51)) * (1 - smooth((h * 0.48 - y) / (h * 0.39)));
            const bridge =
              smooth((h * 0.79 - y - size) / (h * 0.42)) * (1 - smooth((h * 0.34 - y - size) / (h * 0.32)));
            value('--opening', edge);
            value('--outgoing', bridge);
            break;
          }
        }
      }
    }
  }
  function wake() {
    if (!frame && !signal.aborted) frame = requestAnimationFrame(sample);
  }
  function rebuild() {
    dirty = true;
    wake();
  }
  const changed = new ResizeObserver(rebuild);
  for (const s of [...sections, hero, book]) changed.observe(s);
  const items = new MutationObserver(rebuild);
  items.observe(root, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['class', 'open', 'data-id', 'data-media', 'data-sticky'],
  });
  for (const ev of ['resize', 'pageshow', 'duplet:reframe'])
    window.addEventListener(ev, rebuild, { signal, passive: true });
  // Flush local writes first. The desktop stage now owns its original typography.
  window.addEventListener(
    'duplet:take',
    () => {
      for (const el of writes.keys()) if (book.contains(el)) clean(el);
      rebuild();
    },
    { signal },
  );
  window.addEventListener('scroll', wake, { signal, passive: true });
  for (const ev of ['visibilitychange', 'focusin', 'focusout'])
    document.addEventListener(ev, wake, { signal });
  signal.addEventListener(
    'abort',
    () => {
      items.disconnect();
      changed.disconnect();
      cancelAnimationFrame(frame);
      for (const el of writes.keys()) clean(el);
      delete cover.dataset.over;
      score.clear();
    },
    { once: true },
  );
  rebuild();
  return rebuild;
}
