const clamp = (x: number) => Math.max(0, Math.min(1, x));
const rise = (x: number) => {
  const v = clamp(x);
  return v * v * (3 - 2 * v);
};
const px = (n: number) => n.toFixed(2) + 'px';

export function aim(hero: HTMLElement, signal: AbortSignal) {
  const root = document.documentElement;
  const who = hero.querySelector<HTMLElement>('.hero-player')!;
  const back = hero.querySelector<HTMLElement>('[data-layer="hero-clean"]')!;
  const rail = hero.querySelector<HTMLElement>('.pane')!;
  const target = [0, 0, 0, 0],
    current = [0, 0, 0, 0];
  let raf = 0,
    last = 0;
  let resting = true;
  const render = (now: number) => {
    raf = 0;
    const mix = 1 - Math.exp(-Math.max(5, Math.min(40, now - (last || now - 16))) / (resting ? 123 : 78));
    last = now;
    let active = false;
    for (let i = 0; i < 4; i++) {
      current[i] += (target[i] - current[i]) * mix;
      if (Math.abs(target[i] - current[i]) > 0.012) active = true;
      else current[i] = target[i];
    }
    const [x, y, pan, tilt] = current;
    who.style.translate = px(x) + ' ' + px(y);
    back.style.translate = px(pan * 0.26) + ' ' + px(tilt * 0.3);
    rail.style.translate = px(pan) + ' ' + px(tilt);
    // Tiny optical overscan is proportional to travel, zero in the approved still.
    const bleed = (Math.abs(pan) + Math.abs(tilt)) * 0.0029;
    back.style.scale = String(1 + bleed * 0.37);
    rail.style.scale = String(1 + bleed);
    if (active) raf = requestAnimationFrame(render);
    else if (resting) reset();
  };
  const play = () => {
    if (!raf) raf = requestAnimationFrame(render);
  };
  function reset() {
    cancelAnimationFrame(raf);
    raf = 0;
    last = 0;
    current.fill(0);
    target.fill(0);
    for (const node of [back, rail, who]) {
      node.style.removeProperty('translate');
      node.style.removeProperty('scale');
    }
  }
  const leave = () => {
    target.fill(0);
    resting = true;
    if (!document.hidden) play();
    else reset();
  };
  function move(e: PointerEvent) {
    if (e.pointerType !== 'mouse') {
      delete root.dataset.mouse;
      leave();
      return;
    }
    root.dataset.mouse = 'true';
    const h = hero.getBoundingClientRect();
    if (e.clientY > h.bottom || e.clientY < h.top || document.querySelector('dialog[open]')) {
      if (!resting) leave();
      return;
    }
    const cx = who.offsetLeft + who.offsetWidth * 0.452 + h.left;
    const cy = who.offsetTop + who.offsetHeight * 0.453 + h.top;
    const dx = cx - e.clientX,
      dy = cy - e.clientY;
    const dist = Math.hypot(dx, dy * 0.58);
    const reach = who.offsetWidth * 0.8;
    const strength = rise(1 - dist / reach) * rise((dist - 8) / 42);
    resting = false;
    const allowance = Math.max(0, h.width - who.offsetLeft - who.offsetWidth * 0.974 - 2);
    target[0] = Math.min(
      allowance,
      (Math.min(12, who.offsetWidth * 0.022) * strength * dx) / Math.max(40, dist),
    );
    target[1] = (Math.min(3, who.offsetHeight * 0.005) * strength * dy) / Math.max(70, dist * 1.72);
    target[2] = (0.5 - (e.clientX - h.left) / h.width) * Math.min(17, h.width * 0.013);
    target[3] = (0.5 - (e.clientY - h.top) / h.height) * Math.min(7, h.height * 0.009);
    play();
  }
  document.addEventListener('pointermove', move, { passive: true, signal });
  document.documentElement.addEventListener('pointerleave', leave, { signal });
  window.addEventListener('blur', leave, { signal });
  document.addEventListener('visibilitychange', leave, { signal });
  document.addEventListener(
    'focusin',
    (e) => {
      if ((e.target as Element).closest('dialog')) leave();
    },
    { signal },
  );
  window.addEventListener(
    'scroll',
    () => {
      if (!resting) leave();
    },
    { passive: true, signal },
  );
  signal.addEventListener('abort', reset, { once: true });
}

/** Stable, untransformed measuring nodes. Style writes only after the geometry batch. */
export function localScenes(signal: AbortSignal, wide: boolean) {
  let raf = 0;
  type Cue = { base: HTMLElement; draw: (u: number) => void; local: boolean };
  const cues: Cue[] = [];
  const dirty = new Map<HTMLElement, Set<string>>();
  const set = (el: HTMLElement, name: string, val: string) => {
    const props = dirty.get(el) ?? new Set<string>();
    props.add(name);
    dirty.set(el, props);
    if (el.style.getPropertyValue(name) !== val) el.style.setProperty(name, val);
  };
  function attach(
    selector: string,
    start: number,
    end: number,
    local: boolean,
    make: (base: HTMLElement) => (u: number) => void,
  ) {
    document.querySelectorAll<HTMLElement>(selector).forEach((base) => {
      const paint = make(base);
      let previous = -1;
      cues.push({
        base,
        local,
        draw: (x) => {
          const t = rise((start - x) / (start - end));
          if (previous !== t || local) paint(t);
          previous = t;
        },
      });
    });
  }
  attach('.game-scene .sphere', 0.9, 0.48, true, (base) => {
    const resin = base.querySelector<HTMLElement>('.asset')!;
    return (t) => {
      set(resin, '--sheen', String(Math.sin(t * Math.PI) * 0.74));
      set(base, 'translate', px((1 - t) * -9) + ' 0');
    };
  });
  attach('.story-frame .portrait', 0.84, 0.49, true, (base) => (t) => {
    set(base, 'clip-path', 'inset(0 ' + ((1 - t) * 19).toFixed(2) + '% 0 0)');
  });
  attach('.action-art', 0.87, 0.39, true, (base) => {
    const line = base.querySelector<HTMLElement>('.shot-stick')!;
    const room = base.querySelector<HTMLElement>('[data-layer=shot-room]')!;
    return (t) => {
      set(line, '--sheen', String(Math.sin(t * Math.PI)));
      set(room, 'scale', String(1 + 0.024 * (1 - t)));
      set(room, 'translate', px((1 - t) * -3) + ' 0');
    };
  });
  attach('.dusk-art', 0.91, 0.37, true, (base) => {
    const pane = base.querySelector<HTMLElement>('.accent-glint')!;
    const trees = [...base.querySelectorAll<HTMLElement>('.left-elm,.right-elm')];
    return (t) => {
      set(pane, 'opacity', String(0.42 + 0.53 * Math.sin(Math.PI * t)));
      trees.forEach((v, i) => set(v, 'translate', px((1 - t) * (i ? 5 : -7)) + ' 0'));
    };
  });
  const registerGallery = () => {
    attach('.photo-grid .table-set', 0.91, 0.48, false, (base) => {
      const room = base.parentElement!.querySelector<HTMLElement>(':scope > .fill')!;
      const cone = base.querySelector<HTMLElement>('.bar-cone')!;
      const side = base.classList.contains('right') ? 1 : -1;
      const lead = !base.classList.contains('right');
      return (t) => {
        if (lead) {
          set(room, 'scale', String(1 + (1 - t) * (wide ? 0.036 : 0.021)));
          set(room, 'translate', px(side * (1 - t) * (wide ? 7 : 2)) + ' 0');
        }
        set(cone, 'opacity', String(0.53 + 0.47 * rise((t - (lead ? 0 : 0.18)) / 0.78)));
      };
    });
    attach('.photo-grid .chalk-piece', 0.88, 0.5, false, (base) => {
      const shaft = base.parentElement!.querySelector<HTMLElement>('.shaft')!;
      return (t) => {
        set(base, 'clip-path', 'inset(0 0 0 ' + ((1 - t) * 42).toFixed(2) + '%)');
        set(shaft, '--sheen', String(Math.sin(t * Math.PI)));
      };
    });
  };
  registerGallery();
  attach('.rack-art .rack', 0.82, 0.46, false, (base) => {
    const frame = base.querySelector<HTMLElement>('.asset')!;
    const felt = base.closest('.rack-art')!.querySelector<HTMLElement>('.fill')!;
    return (t) => {
      set(frame, '--rim', String(Math.sin(Math.PI * t) * 0.78));
      set(frame, '--pass', (t * 148 - 24).toFixed(2) + '%');
      set(felt, 'scale', String(1 + 0.015 * (1 - t)));
    };
  });
  const clear = (inside: boolean) => {
    for (const [el, props] of dirty) {
      if (inside && !el.closest('.book')) continue;
      for (const name of props) el.style.removeProperty(name);
      dirty.delete(el);
    }
  };
  let pinned = false;
  function paint() {
    raf = 0;
    if (document.hidden || document.querySelector('dialog[open]') || signal.aborted) return;
    const now = !!document.querySelector('.book[data-sticky]');
    if (now && !pinned) clear(true);
    pinned = now;
    const next: [Cue, number][] = [];
    for (const c of cues) {
      if ((c.local && pinned) || !c.base.offsetWidth || !c.base.closest('[data-media="decoded_or_ready"]'))
        continue;
      const box = c.base.getBoundingClientRect();
      // Lights and room plates extend beyond their lower trigger object.
      // Set the clamped end states even before a table enters; otherwise a
      // reverse approach sees a different crop from the forward approach.
      next.push([c, (box.top + box.height * 0.5) / innerHeight]);
    }
    for (const [c, x] of next) c.draw(x);
  }
  function wake() {
    if (!raf && !signal.aborted) raf = requestAnimationFrame(paint);
  }
  for (const name of ['scroll', 'resize', 'pageshow'])
    window.addEventListener(name, wake, { signal, passive: true });
  window.addEventListener(
    'duplet:take',
    () => {
      clear(true);
      pinned = true;
    },
    { signal },
  );
  window.addEventListener('duplet:reframe', wake, { signal });
  document.addEventListener('toggle', wake, { signal, capture: true });
  const obs = new MutationObserver((records) => {
    if (records.some((e) => e.type === 'childList')) {
      for (let i = cues.length - 1; i >= 0; i--)
        if (cues[i].base.closest('.photo-grid') || !cues[i].base.isConnected) cues.splice(i, 1);
      for (const key of dirty.keys()) if (!key.isConnected) dirty.delete(key);
      registerGallery();
    }
    wake();
  });
  obs.observe(document.querySelector('.photo-grid')!, {
    subtree: true,
    attributes: true,
    attributeFilter: ['class'],
    childList: true,
  });
  wake();
  signal.addEventListener(
    'abort',
    () => {
      obs.disconnect();
      cancelAnimationFrame(raf);
      clear(false);
    },
    { once: true },
  );
  return wake;
}
