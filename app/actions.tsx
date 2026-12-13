'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from './icons';
import type { Link } from './catalog';
import type { RequestSpec } from './rules';

export const requestEvent = 'duplet:request';
export function openInquiry(detail: RequestSpec) {
  document.dispatchEvent(new CustomEvent(requestEvent, { detail }));
}
export function Ask({
  spec = { kind: 'table' },
  children,
  look = 'pill',
  label,
}: {
  spec?: RequestSpec;
  children: ReactNode;
  look?: 'pill' | 'round' | 'plain' | 'text-action' | 'game-choice';
  label?: string;
}) {
  return (
    <button
      type="button"
      className={'ask ' + look}
      aria-label={label}
      aria-haspopup="dialog"
      onClick={() => openInquiry(spec)}
    >
      {look === 'round' && (
        <span className="arrow-circle">
          <Icon name="arrow" />
        </span>
      )}
      <span>{children}</span>
      {look !== 'round' && look !== 'plain' && look !== 'game-choice' && <Icon name="arrow" />}
    </button>
  );
}
export function Panel({
  id,
  title,
  close,
  children,
  variant = '',
  shift,
}: {
  id: string;
  title: string;
  close: () => void;
  children: ReactNode;
  variant?: string;
  shift?: (delta: number) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const box = ref.current!;
    const who = document.activeElement as HTMLElement | null;
    box.showModal();
    box.querySelector<HTMLButtonElement>('.close')?.focus({ preventScroll: true });
    return () => {
      box.close();
      if (who?.isConnected) who.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      id={id}
      ref={ref}
      aria-labelledby={id + '-heading'}
      className={'panel ' + variant}
      onKeyDown={(e) => {
        if (shift && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
          e.preventDefault();
          shift(e.key === 'ArrowRight' ? 1 : -1);
        }
      }}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="panel-body">
        <div className="panel-title">
          <h2 id={id + '-heading'}>{title}</h2>
          <button className="square close" type="button" onClick={close} aria-label="Закрыть">
            <Icon name="close" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Menu({ items }: { items: Link[] }) {
  const [active, set] = useState(false);
  const inline = items.length > 4 || items.some((l) => l.label.length > 12);
  return (
    <>
      <nav className="top-nav" aria-label="Меню клуба">
        {items.slice(0, 4).map((x) => (
          <a key={x.id} href={'#' + x.target}>
            {x.label}
          </a>
        ))}
        {inline && (
          <button type="button" aria-expanded={active} aria-haspopup="dialog" onClick={() => set(true)}>
            Ещё
          </button>
        )}
      </nav>
      <button
        className="menu-toggle"
        type="button"
        aria-label="Меню"
        aria-expanded={active}
        aria-haspopup="dialog"
        onClick={() => set(true)}
      >
        <Icon name="menu" />
        <span>Меню</span>
      </button>
      {active && (
        <Panel id="club-menu" title="Разделы" close={() => set(false)} variant="compact">
          <nav className="menu-list" aria-label="Разделы страницы">
            {items.map((x) => (
              <a key={x.id} href={'#' + x.target} onClick={() => set(false)}>
                {x.label}
                <Icon name="arrow" />
              </a>
            ))}
          </nav>
        </Panel>
      )}
    </>
  );
}
export function Stepper({
  label,
  i,
  length,
  go,
}: {
  label: string;
  i: number;
  length: number;
  go: (x: number) => void;
}) {
  if (length < 2) return null;
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button
        type="button"
        className="square"
        aria-label="Назад"
        disabled={i <= 0}
        onClick={() => go(Math.max(0, i - 1))}
      >
        <Icon name="back" />
      </button>
      <span aria-live="polite">
        {i + 1} / {length}
      </span>
      <button
        type="button"
        className="square"
        aria-label="Далее"
        disabled={i >= length - 1}
        onClick={() => go(Math.min(length - 1, i + 1))}
      >
        <Icon name="arrow" />
      </button>
    </div>
  );
}
export function Options({
  label,
  value,
  choices,
  set,
}: {
  label: string;
  value: string;
  choices: readonly (readonly [string, string])[];
  set: (s: string) => void;
}) {
  return (
    <fieldset className="choice-set">
      <legend>{label}</legend>
      <div className="choices">
        {choices.map(([id, text]) => (
          <button type="button" key={id} aria-pressed={value === id} onClick={() => set(id)}>
            {text}
            {value === id && <Icon name="check" />}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
export function Num({
  label,
  value,
  set,
  start,
  end,
}: {
  label: string;
  value: number;
  set: (n: number) => void;
  start: number;
  end: number;
}) {
  return (
    <label className="field">
      {label}
      <select value={value} onChange={(e) => set(+e.currentTarget.value)}>
        {Array.from({ length: end - start + 1 }, (_, i) => (
          <option key={i} value={i + start}>
            {i + start}
          </option>
        ))}
      </select>
    </label>
  );
}
export function Copy({
  content,
  label = 'Скопировать',
  target,
}: {
  content: string;
  label?: string;
  target?: string;
}) {
  const [attempt, set] = useState<{ value: string; ok: boolean } | null>(null);
  const current = attempt?.value === content ? attempt : null;
  const fallback = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (!current || current.ok) return;
    const item = target ? (document.getElementById(target) as HTMLTextAreaElement) : fallback.current;
    item?.focus();
    item?.select();
  }, [current, target]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(content);
      set({ value: content, ok: true });
    } catch {
      set({ value: content, ok: false });
    }
  }
  return (
    <div className="copy-action">
      <button type="button" className="text-action" disabled={!content.trim()} onClick={copy}>
        <Icon name="copy" />
        {label}
      </button>
      <span role="status">
        {current ? (current.ok ? 'Текст скопирован.' : 'Скопируйте выделенный текст вручную.') : ''}
      </span>
      {!target && current && !current.ok && (
        <textarea ref={fallback} aria-label="Текст для копирования" readOnly rows={5} value={content} />
      )}
    </div>
  );
}
