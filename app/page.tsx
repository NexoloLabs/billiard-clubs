import type { ReactNode } from 'react';
import {
  site,
  assemble,
  capacities,
  hasSamples,
  isMixed,
  type Item,
  type Link,
  type Format,
  type Match,
  type Review,
  type Question,
  type Place,
} from './catalog';
import { rub, type Rate } from './rules';
import { Ask, Menu } from './actions';
import { Brand, Sign, HeroArt, Dusk, Macro, Shot, Rack } from './layers';
import { Stories, Gallery } from './stories';
import { Icon } from './icons';
import { Inquiry } from './inquiry';

function More<T extends Item>({
  items,
  capacity,
  label,
  render,
  group,
}: {
  items: T[];
  capacity: number;
  label: string;
  render: (item: T) => ReactNode;
  group: string;
}) {
  if (items.length <= capacity) return null;
  return (
    <details className={'extra more-' + group}>
      <summary>
        <span className="closed-label">{label}</span>
        <span className="opened-label">{site.more}</span>
        <Icon name="more" />
        <Icon name="less" />
      </summary>
      <div className={'rest ' + group}>{items.slice(capacity).map(render)}</div>
    </details>
  );
}
function Note({ items, children }: { items: readonly Item[]; children?: ReactNode }) {
  return hasSamples(items) ? (
    <p className="note">
      {isMixed(items) ? 'Помеченные примеры не подтверждены клубом.' : (children ?? site.demo)}
    </p>
  ) : null;
}
function Flag({ item, mixed }: { item: Item; mixed: boolean }) {
  return mixed && item.source === 'illustrative' ? <small>Пример</small> : null;
}
function Header({ items }: { items: Link[] }) {
  return (
    <header
      id="club-header"
      className={
        'bounds ' +
        (items.slice(0, 4).some((x) => x.label.length > 12)
          ? 'many-links'
          : items.length > 4
            ? 'extra-links'
            : '')
      }
    >
      <Brand />
      <Menu items={items} />
      <Ask>{site.action}</Ask>
    </header>
  );
}
function Games({ formats }: { formats: Format[] }) {
  const many = formats.slice(0, 4).some((x) => x.label.length > 12 || x.detail.length > 38);
  const render = (x: Format) => {
    const visuals = (
      <>
        <Icon name={x.icon} className="game-symbol" />
        <span className="game-title">{x.label}</span>
        <span className="game-desc">{x.detail}</span>
        <Flag item={x} mixed={isMixed(formats)} />
      </>
    );
    return (
      <div key={x.id} data-id={x.id}>
        {x.target ? (
          <a className="game-choice" href={'#' + x.target}>
            {visuals}
          </a>
        ) : (
          <Ask look="game-choice" spec={x.ask ?? { kind: 'table', context: x.label }}>
            {visuals}
          </Ask>
        )}
      </div>
    );
  };
  return (
    <section id="games" tabIndex={-1} className={many ? 'many-games' : ''} aria-labelledby="formats-title">
      <div className="game-scene">
        <Macro />
        <div className="game-title-box">
          <p className="tag">Игра</p>
          <h2 id="formats-title">
            <Sign name="title-formats">{site.formats}</Sign>
          </h2>
        </div>
        <div className="format-list">{formats.slice(0, capacities.formats).map(render)}</div>
      </div>
      <More
        items={formats}
        capacity={capacities.formats}
        label="Все форматы"
        group="format-list"
        render={render}
      />
      <Note items={formats}>{site.formatsNote}</Note>
    </section>
  );
}
function Rates({ items }: { items: Rate[] }) {
  const draw = (item: Rate) => (
    <div
      id={'rate-' + item.id}
      tabIndex={-1}
      data-id={item.id}
      className={item.title.length > 15 || (item.rubles ?? 0) > 99999 ? 'rate long' : 'rate'}
      key={item.id}
    >
      <h3>
        {item.title}
        <Flag item={item} mixed={isMixed(items)} />
      </h3>
      <p>
        {item.rubles ? (
          <>
            <b>{rub(item.rubles * 100)}</b> <span>за стол в час</span>
          </>
        ) : (
          'По запросу'
        )}
      </p>
      <Ask look="text-action" spec={{ kind: 'table', rate: item.id }} label={'Выбрать: ' + item.title}>
        Выбрать
      </Ask>
    </div>
  );
  const pool = items.find((r) => r.id === 'pool');
  return (
    <section className="bounds breathing rates" id="rates" aria-labelledby="rates-title">
      <div className="intro">
        <p className="tag">Цены</p>
        <h2 id="rates-title">{site.headings.rates}</h2>
      </div>
      <div className="rate-list">
        {items.slice(0, capacities.rates).map(draw)}
        <More
          items={items}
          capacity={capacities.rates}
          label="Все тарифы"
          group="rates-extra"
          render={draw}
        />
        {pool?.rubles && pool.source === 'illustrative' ? (
          <p>Один стол для пула на два часа: {rub(pool.rubles * 200)}.</p>
        ) : null}
        <Note items={items} />
      </div>
    </section>
  );
}
function Events({ items }: { items: Match[] }) {
  const row = (x: Match) => (
    <div key={x.id} data-id={x.id} className="event">
      <h3>
        {x.title}
        <Flag item={x} mixed={isMixed(items)} />
      </h3>
      <p>{x.desc}</p>
      <Ask look="round" spec={{ kind: x.kind, context: x.source === 'verified' ? x.title : undefined }}>
        {x.action}
      </Ask>
    </div>
  );
  return (
    <section id="tournaments" className="breathing meet" aria-labelledby="event-title">
      <div className="rack-stage" aria-hidden="true">
        <Rack />
      </div>
      <div className="bounds">
        <div className="intro">
          <p className="tag">Турниры</p>
          <h2 id="event-title">{site.headings.events}</h2>
        </div>
        <div className="event-list">{items.slice(0, capacities.events).map(row)}</div>
        <More
          items={items}
          capacity={capacities.events}
          label="Все события"
          group="event-list"
          render={row}
        />
        <Note items={items}>Примеры форматов, не расписание турниров.</Note>
      </div>
    </section>
  );
}
function Voices({ items }: { items: Review[] }) {
  const row = (x: Review) => (
    <blockquote key={x.id} data-id={x.id}>
      <p>«{x.body}»</p>
      {x.source === 'illustrative' && <small>Вымышленный пример</small>}
    </blockquote>
  );
  return (
    <section id="reviews" className="bounds breathing voices" aria-labelledby="review-title">
      <div className="intro">
        <p className="tag">Отзывы</p>
        <h2 id="review-title">{site.headings.reviews}</h2>
      </div>
      <div className="quotes">{items.slice(0, capacities.reviews).map(row)}</div>
      <More items={items} capacity={capacities.reviews} label="Все отзывы" group="quotes" render={row} />
    </section>
  );
}
function Answers({ items }: { items: Question[] }) {
  const row = (x: Question) => (
    <details key={x.id} data-id={x.id} className="q">
      <summary>
        <span>
          {x.question}
          <Flag item={x} mixed={isMixed(items)} />
        </span>
        <Icon name="more" />
        <Icon name="less" />
      </summary>
      <p>{x.answer}</p>
    </details>
  );
  return (
    <section id="faq" className="bounds breathing faq" aria-labelledby="faq-title">
      <div className="intro">
        <p className="tag">Вопросы</p>
        <h2 id="faq-title">{site.headings.faq}</h2>
      </div>
      <div className="questions">
        {items.slice(0, capacities.questions).map(row)}
        <More
          items={items}
          capacity={capacities.questions}
          label="Ещё вопросы"
          group="questions"
          render={row}
        />
        <Note items={items}>Ответы для примера. Условия уточняйте у клуба.</Note>
      </div>
    </section>
  );
}
function Steps() {
  return (
    <section id="how-to" className="bounds breathing steps" aria-labelledby="steps-title">
      <div className="intro">
        <p className="tag">Как договориться</p>
        <h2 id="steps-title">{site.headings.steps}</h2>
      </div>
      <ol>
        {site.steps.map((x, i) => (
          <li key={x}>
            {x}
            {i < site.steps.length - 1 && <Icon name="arrow" />}
          </li>
        ))}
      </ol>
      <Ask>Составить запрос</Ask>
    </section>
  );
}
function Contacts({ items }: { items: Place[] }) {
  const row = (x: Place) => (
    <div key={x.id} className="place" data-id={x.id}>
      <div>
        {items.length > 1 && (
          <h3>
            {x.name}
            <Flag item={x} mixed={isMixed(items)} />
          </h3>
        )}
        {x.source === 'verified' && (
          <address>
            {[x.address, x.hours, x.telephone].filter(Boolean).map((s, i) => (
              <span key={i}>{s}</span>
            ))}
          </address>
        )}
        <p>{x.prompt}</p>
      </div>
      <Ask look="round" spec={{ kind: 'visit', context: x.source === 'verified' ? x.name : undefined }}>
        Спросить о визите
      </Ask>
    </div>
  );
  return (
    <section className="bounds breathing contacts" id="contacts" aria-labelledby="contacts-title">
      <p className="tag">Контакты</p>
      <h2 id="contacts-title">{site.headings.contacts}</h2>
      {items.slice(0, capacities.places).map(row)}
      <More items={items} capacity={capacities.places} label="Все залы" group="places" render={row} />
      <Note items={items}>Адрес и часы работы не подтверждены.</Note>
    </section>
  );
}
function Footer({ items }: { items: Link[] }) {
  const link = (x: Link) => (
    <a key={x.id} href={'#' + x.target}>
      {x.label}
    </a>
  );
  return (
    <footer id="club-footer" className="bounds">
      <Brand footer />
      <nav aria-label="Меню в подвале">
        {items.slice(0, capacities.menu).map(link)}
        <More items={items} capacity={capacities.menu} label="Все разделы" group="links" render={link} />
      </nav>
      <a className="to-top" href="#hero">
        Наверх
        <Icon name="up" />
      </a>
      <p className="note">{site.footer}</p>
    </footer>
  );
}
export default function Page() {
  const { menu, formats, examples, rates, photos, events, reviews, questions, places } = assemble();
  return (
    <>
      <a href="#hero-title" className="skip">
        К содержанию
      </a>
      <Header items={menu} />
      <main>
        <section id="hero" aria-labelledby="hero-title">
          <HeroArt />
          <div className="hero-label" aria-hidden="true">
            {site.activity.map((text) => (
              <span key={text}>{text}</span>
            ))}
          </div>
          <button
            type="button"
            className="light-toggle"
            hidden
            aria-pressed="false"
            aria-label="Пауза движения и света в зале"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path className="stop" d="M8 5v14m8-14v14" fill="none" stroke="currentColor" strokeWidth="3" />
              <path className="play" d="M7 4v16l12-8z" fill="currentColor" />
            </svg>
          </button>
          <div className="offer">
            <p className="tag">{site.top}</p>
            <h1 id="hero-title" tabIndex={-1}>
              <Sign name="title-main">{site.h1}</Sign>
            </h1>
            <p className="offer-copy">{site.offer}</p>
            <Ask look="round">{site.action}</Ask>
            <p className="note">{site.introNote}</p>
          </div>
        </section>
        <div className="book">
          <div className="lens">
            <div className="lens-air" aria-hidden="true" />
            <Games formats={formats} />
            <section id="group-example" tabIndex={-1} className="group" aria-labelledby="example-title">
              <div className="group-intro">
                <p className="tag">Партия</p>
                <h2 id="example-title">
                  <Sign name="title-group">{site.sample}</Sign>
                </h2>
                <p>{site.introGroup}</p>
              </div>
              <Stories items={examples} />
              <Shot />
            </section>
            <section id="when" tabIndex={-1} className="when" aria-labelledby="when-title">
              <Dusk />
              <div className="when-intro">
                <p className="tag">Ваша игра</p>
                <h2 id="when-title">
                  <Sign name="title-when">{site.when}</Sign>
                </h2>
              </div>
              <div className="when-action">
                <p>{site.next}</p>
                <Ask>{site.action}</Ask>
              </div>
              <p className="note">{site.whenNote}</p>
            </section>
          </div>
        </div>
        <Rates items={rates} />
        <section id="venue" className="bounds breathing venue" aria-labelledby="venue-title">
          <div className="intro">
            <p className="tag">Зал и инвентарь</p>
            <h2 id="venue-title">{site.headings.venue}</h2>
          </div>
          <Gallery photos={photos} />
        </section>
        <div className="takeover">
          <Events items={events} />
        </div>
        <Voices items={reviews} />
        <Answers items={questions} />
        <Steps />
        <Contacts items={places} />
      </main>
      <Footer items={menu} />
      <Inquiry rates={rates} />
    </>
  );
}
