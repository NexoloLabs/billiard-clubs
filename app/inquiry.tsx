'use client';
import { useEffect, useState, useRef, type FormEvent } from 'react';
import { Copy, Num, Options, Panel, requestEvent } from './actions';
import { site } from './catalog';
import {
  gamers,
  desk,
  hour,
  localDay,
  rub,
  split,
  type Rate,
  type RequestSpec,
  type Intent,
} from './rules';
import { Icon } from './icons';

type Game = { game: string; players: number; tables: number; hours: number; day: string; time: string };
type Fields = Game & { level: string; group: string; note: string };
const dialogTitles: Record<Intent, string> = {
  table: 'Какой стол нужен?',
  join: 'Узнать об участии',
  host: 'Организовать встречу',
  visit: 'Спросить о визите',
};
const eventIds = { join: 'join-event', host: 'host-group', visit: 'visit' };
const ability = [
  ['any', 'Пока не знаю'],
  ['start', 'Начинающий'],
  ['amateur', 'Любитель'],
  ['advanced', 'Спортивный'],
] as const;
const initial: Fields = {
  game: '',
  players: 2,
  tables: 1,
  hours: 1,
  day: '',
  time: '',
  level: 'any',
  group: '',
  note: '',
};
const count = (n: number, unit: (k: number) => string) => n + ' ' + unit(n);
function formattedDay(day: string) {
  return day.split('-').reverse().join('.');
}
function errorsFor(f: Fields, kind: Intent) {
  const errors: Record<string, string> = {};
  if ((kind === 'table' || kind === 'host') && f.day) {
    if (f.day < localDay()) errors.day = 'Эта дата уже прошла. Выберите другую или очистите поле.';
    else if (kind === 'table' && f.time && new Date(f.day + 'T' + f.time).getTime() <= Date.now())
      errors.time = 'Это время уже прошло. Укажите другое или очистите поле.';
  }
  return errors;
}
function compose(spec: RequestSpec, f: Fields, rate?: Rate) {
  const game = rate ? 'Игра: ' + rate.title + '.' : 'Помогите выбрать игру.';
  const day = f.day ? 'Желаемая дата: ' + formattedDay(f.day) + '.' : '';
  let greeting = 'Добрый день!';
  const activity = spec.context ? 'Тема: ' + spec.context + '.' : '';
  const result = split(rate, f.players, f.tables, f.hours);
  switch (spec.kind) {
    case 'table':
      greeting +=
        ' Подскажите, есть ли свободные столы? ' +
        game +
        '\n' +
        count(f.players, gamers) +
        ', ' +
        count(f.tables, desk) +
        ' на ' +
        count(f.hours, hour) +
        '.';
      if (spec.practice) greeting += ' Хочу тренироваться самостоятельно.';
      if (spec.bank) greeting += ' Тема: дуплет через борт.';
      if (day) greeting += ' ' + day;
      if (f.time) greeting += ' Начало: ' + f.time + '.';
      if (result)
        greeting +=
          '\n' +
          (rate?.source === 'illustrative'
            ? 'Пример расчёта, не цена клуба: '
            : 'Предварительный расчёт: ') +
          rub(result.sum) +
          ' за игру. ' +
          result.splitText +
          '.';
      greeting += '\nСколько это будет стоить и что входит в цену?';
      break;
    case 'host':
      greeting +=
        ' Хотим провести встречу своей компанией. ' +
        game +
        ' ' +
        (f.group.trim() ? 'Состав: ' + f.group.trim() + '. ' : '') +
        day +
        ' Сколько столов нам понадобится, какие условия и стоимость?';
      break;
    case 'join':
      greeting +=
        ' Хочу сыграть в турнире. ' +
        game +
        (f.level !== 'any'
          ? ' Мой уровень: ' + ability.find(([k]) => k === f.level)?.[1]?.toLowerCase() + '.'
          : '') +
        ' Подскажите дату, уровень участников, регламент и взнос. Как записаться?';
      break;
    case 'visit':
      greeting += ' Подскажите адрес клуба, как найти вход и в какие часы вы работаете?';
      break;
  }
  return [greeting, activity, f.note.trim()].filter(Boolean).join('\n');
}
function Cost({ rate, f }: { rate?: Rate; f: Fields }) {
  const result = split(rate, f.players, f.tables, f.hours);
  return (
    <section id="split-cost" className="cost" aria-labelledby="split-title">
      <h3 id="split-title">Сколько с игрока?</h3>
      <div aria-live="polite" aria-atomic="true">
        {result ? (
          <>
            <div className="total">
              <span>
                {rate?.title} · {count(f.tables, desk)} · {count(f.hours, hour)}
              </span>
              <strong>{rub(result.sum)}</strong>
            </div>
            <div className="share">
              <span>{count(f.players, gamers)}</span>
              <strong>{result.splitText}</strong>
            </div>
          </>
        ) : (
          <p>Попросим клуб уточнить стоимость в сообщении.</p>
        )}
      </div>
      <p className="note">
        {rate?.source === 'verified'
          ? 'Предварительный расчёт.'
          : 'Пример расчёта. Не предложение клуба.'}{' '}
        Для другого количества укажите пожелания в вопросе.
      </p>
    </section>
  );
}
export function Inquiry({ rates }: { rates: Rate[] }) {
  const [purpose, select] = useState<RequestSpec | null>(null);
  const [form, setForm] = useState<Fields>(initial);
  const [step, advance] = useState<'options' | 'draft'>('options');
  const [correction, edit] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [channel, choose] = useState<string>(site.contact.channels[0].id);
  const previous = useRef<RequestSpec>({ kind: 'table' });
  const remembered = useRef<Partial<Record<Intent, Fields>>>({});
  const where = useRef<HTMLDivElement>(null);
  const [today, setToday] = useState('');
  useEffect(() => {
    const launch = (e: Event) => {
      let spec = (e as CustomEvent<RequestSpec>).detail;
      const old = previous.current;
      if (spec.kind === 'table' && Object.keys(spec).length === 1 && old.kind === 'table')
        spec = { kind: 'table', practice: old.practice, bank: old.bank };
      previous.current = spec;
      const last = remembered.current[spec.kind];
      select(spec);
      setForm((f) => ({
        ...(spec.kind === old.kind ? f : { ...(last ?? initial), note: f.note }),
        ...(spec.rate ? { game: spec.rate } : {}),
        ...(spec.players ? { players: spec.players } : {}),
        ...(spec.hours ? { hours: spec.hours } : {}),
        ...(spec.tables ? { tables: spec.tables } : {}),
      }));
      setErrors({});
      setToday(localDay());
      advance(spec.kind === 'visit' ? 'draft' : 'options');
    };
    document.addEventListener(requestEvent, launch);
    return () => document.removeEventListener(requestEvent, launch);
  }, []);
  useEffect(() => {
    if (!purpose) return;
    const panel = where.current?.closest('dialog');
    if (panel) {
      panel.scrollTop = 0;
      panel.querySelector<HTMLElement>('.close')?.focus({ preventScroll: true });
    }
  }, [step, purpose]);
  if (!purpose) return null;
  const spec = purpose;
  const { kind } = spec;
  const selected = rates.find((r) => r.id === form.game);
  const draft = compose(spec, form, selected);
  const message = correction[draft] ?? draft;
  function put<T extends keyof Fields>(key: T, value: Fields[T]) {
    const revised = { ...form, [key]: value };
    remembered.current[kind] = revised;
    setForm(revised);
    if (Object.keys(errors).length) setErrors(errorsFor(revised, kind));
  }
  function next(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const error = errorsFor(form, kind);
    setErrors(error);
    if (Object.keys(error).length) {
      document.getElementById('want-' + Object.keys(error)[0])?.focus();
      return;
    }
    advance('draft');
  }
  const choices: [string, string][] = [
    ...rates.map((r) => [r.id, r.title] as [string, string]),
    ['', 'Помогите выбрать'],
  ];
  return (
    <Panel
      id="inquiry"
      title={step === 'draft' ? 'Что написать клубу?' : dialogTitles[kind]}
      close={() => select(null)}
    >
      <div ref={where} id={kind === 'table' ? 'table-inquiry' : 'other-inquiry'} data-purpose={kind}>
        <div id={kind === 'table' ? 'table-details' : eventIds[kind]}>
          {step === 'options' ? (
            <form noValidate onSubmit={next} autoComplete="off">
              {spec.practice && (
                <p className="focus-note">
                  {spec.bank ? 'Дуплет через борт. ' : ''}Самостоятельная тренировка, без тренера.
                </p>
              )}
              {spec.context && <p>{spec.context}</p>}
              <Options label="Игра" value={form.game} choices={choices} set={(x) => put('game', x)} />
              {kind === 'table' && (
                <div className="fields triple">
                  <Num
                    label="Игроки"
                    value={form.players}
                    set={(x) => put('players', x)}
                    start={1}
                    end={8}
                  />
                  <Num
                    label="Столы"
                    value={form.tables}
                    set={(x) => put('tables', x)}
                    start={1}
                    end={2}
                  />
                  <Num label="Часы" value={form.hours} set={(x) => put('hours', x)} start={1} end={4} />
                </div>
              )}
              {kind === 'join' && (
                <Options
                  label="Ваш уровень"
                  value={form.level}
                  choices={ability}
                  set={(x) => put('level', x)}
                />
              )}
              {kind === 'host' && (
                <label className="field">
                  Состав группы
                  <input
                    value={form.group}
                    onChange={(e) => put('group', e.target.value)}
                    placeholder="Сколько игроков и гостей?"
                  />
                </label>
              )}
              {(kind === 'table' || kind === 'host') && (
                <>
                  <div className="fields">
                    <label className="field">
                      Желаемая дата
                      <input
                        id="want-day"
                        type="date"
                        min={today}
                        aria-invalid={!!errors.day}
                        aria-describedby={errors.day ? 'day-error' : 'wish-note'}
                        value={form.day}
                        onChange={(e) => put('day', e.target.value)}
                      />
                      {errors.day && (
                        <span role="alert" id="day-error">
                          {errors.day}
                        </span>
                      )}
                    </label>
                    {kind === 'table' && (
                      <label className="field">
                        Начало
                        <input
                          id="want-time"
                          type="time"
                          aria-invalid={!!errors.time}
                          aria-describedby={errors.time ? 'time-error' : 'wish-note'}
                          value={form.time}
                          onChange={(e) => put('time', e.target.value)}
                        />
                        {errors.time && (
                          <span role="alert" id="time-error">
                            {errors.time}
                          </span>
                        )}
                      </label>
                    )}
                  </div>
                  <p id="wish-note" className="note">
                    Можно пропустить. Это пожелания, не свободные часы.
                  </p>
                </>
              )}
              {kind === 'table' && <Cost rate={selected} f={form} />}
              <label className="field">
                Свой вопрос
                <textarea
                  id="personal-note"
                  rows={2}
                  placeholder="Если хотите что-то уточнить"
                  value={form.note}
                  onChange={(e) => put('note', e.target.value)}
                />
              </label>
              <button className="pill" type="submit">
                Составить сообщение
                <Icon name="arrow" />
              </button>
              <p className="note">Примеры игр и условий. Заявка не отправляется.</p>
            </form>
          ) : (
            <div id="message-draft">
              <label className="field">
                Текст сообщения
                <textarea
                  id="draft-text"
                  value={message}
                  rows={7}
                  onChange={(e) => edit({ ...correction, [draft]: e.target.value })}
                />
              </label>
              <Options
                label="Куда хотите написать?"
                value={channel}
                choices={site.contact.channels.map((c) => [c.id, c.name])}
                set={choose}
              />
              <p className="note">
                Каналы показаны для примера. Вставьте текст сами в чат{' '}
                {site.contact.channels.find((x) => x.id === channel)?.name}, когда узнаете контакт
                клуба.
              </p>
              <div className="dialog-actions">
                <button
                  type="button"
                  className="text-action"
                  onClick={() => (kind === 'visit' ? select(null) : advance('options'))}
                >
                  <Icon name="back" />
                  Назад
                </button>
                <Copy key={channel} content={message} target="draft-text" />
              </div>
              {!message.trim() && <p role="status">Введите текст, чтобы его скопировать.</p>}
              <p className="focus-note">{site.contact.reminder}</p>
            </div>
          )}
        </div>
      </div>
    </Panel>
  );
}
