import type { RequestSpec, Rate } from './rules';
export type Source = 'illustrative' | 'verified';
export type Item = { id: string; source: Source };
export type Link = Item & { label: string; target: string };
export type Format = Item & {
  label: string;
  detail: string;
  icon: 'pool' | 'pyramid' | 'chalk' | 'cup';
  target?: string;
  ask?: RequestSpec;
};
export type Example = Item & {
  title: string;
  caption: string;
  players: number;
  tables: number;
  hours: number;
  portrait: 'portrait';
};
export type Photo = Item & { scene: 'wide' | 'aisle' | 'still'; alt: string; caption: string };
export type Match = Item & { title: string; desc: string; action: string; kind: 'join' | 'host' };
export type Review = Item & { body: string };
export type Question = Item & { question: string; answer: string };
export type Place = Item & {
  name: string;
  prompt: string;
  address?: string;
  hours?: string;
  telephone?: string;
};
export type ContactChannel = {
  id: 'telegram' | 'max' | 'whatsapp';
  name: string;
  display?: string;
  destination: null;
};
export type Calendar = {
  menu: Link[];
  formats: Format[];
  examples: Example[];
  rates: Rate[];
  photos: Photo[];
  events: Match[];
  reviews: Review[];
  questions: Question[];
  places: Place[];
};
const demo = <T extends { id: string }>(items: T[]) =>
  items.map((x) => ({ ...x, source: 'illustrative' as const }));
export const site = {
  name: 'Дуплет',
  title: 'Бильярдный клуб «Дуплет» | Демонстрация',
  description:
    'Пример сайта бильярдного клуба: выбор стола и составление вопроса об игре. Без бронирования и отправки данных.',
  top: 'Бильярдный клуб',
  action: 'Выбрать стол',
  h1: 'Кий. Прицел. Удар.',
  offer: 'Пул и русская пирамида. Выберите стол и укажите, когда хотите играть.',
  formats: 'Во что сыграем?',
  sample: 'Вчетвером за столом',
  when: 'Когда играем?',
  next: 'Назовите удобный день и время',
  introGroup: 'Играйте парами или по очереди.',
  demo: 'Пример, не предложение клуба.',
  footer: 'Демонстрационный сайт. Запросы не отправляются.',
  introNote: 'Пример клуба и условий.',
  formatsNote: 'Примеры форматов игры.',
  whenNote: 'Иллюстрация, не адрес клуба.',
  profile: 'Данные и изображение приведены для примера.',
  more: 'Свернуть',
  activity: ['Пул', 'Пирамида', 'Турниры'],
  steps: ['Выберите игру', 'Укажите пожелания', 'Скопируйте вопрос'],
  headings: {
    rates: 'Сколько стоит час за столом?',
    venue: 'Как устроен зал',
    events: 'Сыграть или собрать своих?',
    reviews: 'После партии',
    faq: 'Перед игрой',
    steps: 'От выбора до ответа клуба',
    contacts: 'Как попасть в клуб?',
  },
  contact: {
    channels: [
      { id: 'telegram', name: 'Telegram', destination: null },
      { id: 'max', name: 'MAX', destination: null },
      { id: 'whatsapp', name: 'WhatsApp', destination: null },
    ] as ContactChannel[],
    reminder: 'Ничего не отправлено. Стол не забронирован.',
  },
};
export const capacities = {
  menu: 4,
  formats: 4,
  examples: 1,
  rates: 2,
  photos: 3,
  events: 2,
  reviews: 2,
  questions: 5,
  places: 1,
} as const;
export const illustrative: Calendar = {
  menu: demo([
    { id: 'nav-games', label: 'Игра', target: 'games' },
    { id: 'nav-rates', label: 'Цены', target: 'rates' },
    { id: 'nav-cup', label: 'Турниры', target: 'tournaments' },
    { id: 'nav-contact', label: 'Контакты', target: 'contacts' },
  ]),
  formats: demo<Omit<Format, 'source'>>([
    {
      id: 'activity-pool',
      label: 'Пул',
      detail: 'Выбрать стол для пула',
      icon: 'pool',
      target: 'rate-pool',
    },
    {
      id: 'activity-pyramid',
      label: 'Пирамида',
      detail: 'Узнать цену за час',
      icon: 'pyramid',
      target: 'rate-pyramid',
    },
    {
      id: 'activity-practice',
      label: 'Тренировка',
      detail: 'Заняться самостоятельно',
      icon: 'chalk',
      ask: { kind: 'table', practice: true },
    },
    {
      id: 'activity-cup',
      label: 'Турнир',
      detail: 'Узнать условия участия',
      icon: 'cup',
      target: 'tournaments',
    },
  ]),
  examples: demo<Omit<Example, 'source'>>([
    {
      id: 'group-four',
      title: 'Пример игры',
      caption: 'Для двух одновременных партий возьмите два стола.',
      players: 4,
      tables: 1,
      hours: 2,
      portrait: 'portrait',
    },
  ]),
  rates: demo([
    { id: 'pool', title: 'Пул', rubles: 800 },
    { id: 'pyramid', title: 'Пирамида', rubles: 1000 },
  ]),
  photos: demo<Omit<Photo, 'source'>>([
    {
      id: 'photo-room',
      scene: 'wide',
      alt: 'Стол под светильником в затемнённом зале',
      caption: 'Спросите, где можно спокойно сыграть вдвоём.',
    },
    {
      id: 'photo-aisle',
      scene: 'aisle',
      alt: 'Проход между столами',
      caption: 'Если играете компанией, попросите два стола рядом.',
    },
    {
      id: 'photo-tip',
      scene: 'still',
      alt: 'Мел у наклейки кия на сукне',
      caption: 'Уточните, входят ли кии и шары в стоимость часа.',
    },
  ]),
  events: demo<Omit<Match, 'source'>>([
    {
      id: 'event-join',
      title: 'Играть в турнире',
      desc: 'Уточните уровень соперников, дату, взнос и правила встречи.',
      action: 'Узнать об участии',
      kind: 'join',
    },
    {
      id: 'event-host',
      title: 'Собрать своих',
      desc: 'Назовите число игроков и день игры. Спросите, сколько столов понадобится.',
      action: 'Организовать встречу',
      kind: 'host',
    },
  ]),
  reviews: demo([
    { id: 'review-pairs', body: 'Играли парами, чтобы никто не ждал.' },
    { id: 'review-second', body: 'В следующий раз возьмём два стола.' },
  ]),
  questions: demo([
    {
      id: 'faq-hour',
      question: 'За что я плачу?',
      answer:
        'В примере стоимость указана за каждый стол на час. Цена не зависит от числа игроков. Реальный тариф и дополнительные расходы нужно уточнить у клуба.',
    },
    {
      id: 'faq-count',
      question: 'Сколько столов нужно на четверых?',
      answer:
        'За одним можно сыграть парами или по очереди. Для двух одновременных партий один на один понадобятся два стола.',
    },
    {
      id: 'faq-cue',
      question: 'Можно прийти без своего кия?',
      answer: 'Спросите, есть ли кии и шары на нужное время и входят ли они в цену стола.',
    },
    {
      id: 'faq-tournament',
      question: 'Как узнать условия турнира?',
      answer:
        'Нажмите «Узнать об участии» в разделе «Турниры». В сообщении уже будут вопросы о дате, правилах, уровне и взносе.',
    },
    {
      id: 'faq-confirm',
      question: 'Как понять, что время подтверждено?',
      answer:
        'Время подтверждает сам клуб. На этом сайте вы только готовите текст вопроса. Выбор даты ничего не резервирует.',
    },
  ]),
  places: demo([
    {
      id: 'place-club',
      name: 'Дуплет',
      prompt: 'Уточните адрес, ориентир у входа и часы работы на нужный день.',
    },
  ]),
};
export function complete<T extends Item>(records: T[], examples: T[], capacity: number): T[] {
  const ids = new Set(records.map((x) => x.id));
  const fillers = examples.filter((x) => !ids.has(x.id));
  return records.concat(fillers.slice(0, Math.max(0, capacity - records.length)));
}
export function assemble(data: Partial<Calendar> = {}): Calendar {
  function rows<K extends keyof Calendar>(k: K): Calendar[K] {
    return complete<Item>(data[k] ?? [], illustrative[k], capacities[k]) as Calendar[K];
  }
  const rates = rows('rates');
  const formats = rows('formats').map((x) =>
    x.target?.startsWith('rate-') &&
    !rates.slice(0, capacities.rates).some((r) => 'rate-' + r.id === x.target)
      ? { ...x, target: 'rates' }
      : x,
  );
  return {
    menu: rows('menu'),
    formats,
    examples: rows('examples'),
    rates,
    photos: rows('photos'),
    events: rows('events'),
    reviews: rows('reviews'),
    questions: rows('questions'),
    places: rows('places'),
  };
}
export function hasSamples(xs: readonly Item[]) {
  return xs.some((x) => x.source === 'illustrative');
}
export function isMixed(xs: readonly Item[]) {
  return hasSamples(xs) && xs.some((x) => x.source === 'verified');
}
