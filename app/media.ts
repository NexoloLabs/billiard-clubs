/** Readiness is about the browser's selected image, including ART direction changes. */
const decoded = new WeakMap<HTMLImageElement, string>();
const running = new WeakMap<HTMLImageElement, { url: string; done: Promise<boolean> }>();
const source = (image: HTMLImageElement) => image.currentSrc || image.src;
const statuses = new WeakMap<Element, number>();
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// A touchscreen is optional on a fine-pointer laptop. A tablet reporting a
// desktop UA (iPadOS) is still a touch-first device, even with a trackpad.
export const precise = () =>
  !reduced() &&
  !/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) &&
  !(navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) &&
  matchMedia('(hover:hover) and (pointer:fine)').matches;
export const desktop = () => precise() && matchMedia('(min-width:1051px)').matches;

export function limit<T>(item: Promise<T>, ms: number) {
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('resource timeout')), ms);
  });
  return Promise.race([item, timeout]).finally(() => clearTimeout(timer));
}
export function readyPhoto(image: HTMLImageElement): Promise<boolean> {
  const url = source(image);
  if (decoded.get(image) === url && image.naturalWidth) return Promise.resolve(true);
  const old = running.get(image);
  if (old?.url === url) return old.done;
  if (image.loading !== 'eager') image.loading = 'eager';
  image.dataset.loading = 'loading';
  const test = async () => {
    try {
      if (typeof image.decode === 'function') await limit(image.decode(), 4200);
      else if (!image.complete)
        await limit(
          new Promise<void>((resolve, reject) => {
            image.addEventListener('load', () => resolve(), { once: true });
            image.addEventListener('error', () => reject(new Error('decode')), { once: true });
          }),
          4200,
        );
      if (!image.complete || !image.naturalWidth) throw new Error('empty');
      if (source(image) !== url) return readyPhoto(image);
      decoded.set(image, url);
      if (image.closest('.rack,.shot-stick,.shaft,.street .accent-glint'))
        image.closest<HTMLElement>('.asset')?.style.setProperty('--cutout', 'url("' + url + '")');
      image.dataset.loading = 'decoded_or_ready';
      image.closest('.asset')?.removeAttribute('data-art-error');
      return true;
    } catch {
      if (source(image) !== url) return readyPhoto(image);
      image.dataset.loading = 'failed';
      const alt = image
        .closest('picture')
        ?.querySelector('source[sizes]')
        ?.getAttribute('srcset')
        ?.split(',')[0]
        .trim()
        .split(' ')[0];
      // One bounded retry against another real density. Never mark failure as decoded.
      if (alt && !image.dataset.tried && !image.closest('picture')?.querySelector('source[media]')) {
        image.dataset.tried = '1';
        const backup = new Image();
        backup.src = url.endsWith(alt) ? image.src : alt;
        try {
          await limit(backup.decode(), 1100);
          if (backup.naturalWidth) {
            const container = image.closest<HTMLElement>('.asset');
            if (container) container.style.setProperty('--stand-in', 'url("' + backup.src + '")');
          }
        } catch {
          /* The local low-res stand-in remains available. */
        }
      }
      image.closest('.asset')?.setAttribute('data-art-error', 'true');
      image.dataset.loading = 'fallback_ready';
      return false;
    }
  };
  const done = test().finally(() => {
    if (running.get(image)?.url === url) running.delete(image);
  });
  running.set(image, { url, done });
  return done;
}

export async function prepare(section: HTMLElement) {
  const epoch = (statuses.get(section) ?? 0) + 1;
  statuses.set(section, epoch);
  const images = Array.from(section.querySelectorAll('img')).filter(
    (img) => img.offsetWidth && !img.closest('dialog:not([open])'),
  );
  if (!section.dataset.media) section.dataset.media = 'loading';
  const ok = (await Promise.all(images.map(readyPhoto))).every(Boolean);
  if (epoch === statuses.get(section)) section.dataset.media = ok ? 'decoded_or_ready' : 'fallback_ready';
  return ok;
}

export async function prepareType() {
  const css = getComputedStyle(document.body);
  const lead = css.getPropertyValue('--display').split(',')[0];
  const text = css.getPropertyValue('--text').split(',')[0];
  const sample = 'Дуплет Кий Ёё A Б 0 1 2 3 4 5 6 7 8 9 ₽ м²';
  try {
    const faces = ['500 24px ' + lead, '400 16px ' + text, '600 16px ' + text];
    const set = await limit(Promise.all(faces.map((f) => document.fonts.load(f, sample))), 4600);
    await limit(document.fonts.ready, 1200);
    return set.every((f) => f.length > 0) && faces.every((f) => document.fonts.check(f, sample));
  } catch {
    return false;
  }
}

export const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
export function visible(el: HTMLElement, margin = 0) {
  const rect = el.getBoundingClientRect();
  return rect.top < innerHeight + margin && rect.bottom > -margin;
}
