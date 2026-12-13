'use client';
import { useState } from 'react';
import { Ask, Panel, Stepper } from './actions';
import { Art, Still } from './layers';
import { Icon } from './icons';
import { PairSheet } from './extras';
import { gamers, desk, hour } from './rules';
import { type Example, type Photo, capacities, site } from './catalog';
export function Stories({ items }: { items: Example[] }) {
  const [active, set] = useState(0);
  const selected = items[active];
  return (
    <>
      <div className="story-actions">
        <Ask
          look="round"
          spec={{
            kind: 'table',
            players: selected.players,
            tables: selected.tables,
            hours: selected.hours,
          }}
        >
          Взять за основу
        </Ask>
        <PairSheet />
      </div>
      <div className="story-frame">
        <div className="example" data-id={selected.id} aria-live="polite">
          <div className="portrait" data-assembly="player-profile">
            <Art name="interior" slot="example-blur" style="fill" />
            <Art name={selected.portrait} slot="example-person" style="profile-cut" />
          </div>
          <div className="stats">
            <h3>{selected.title}</h3>
            <dl>
              {(
                [
                  ['players', gamers],
                  ['tables', desk],
                  ['hours', hour],
                ] as const
              ).map(([field, word]) => (
                <div key={field}>
                  <dt>{word(selected[field])}</dt>
                  <dd>{selected[field]}</dd>
                </div>
              ))}
            </dl>
            <p>{selected.caption}</p>
          </div>
        </div>
        <Stepper label="Примеры партий" i={active} length={items.length} go={set} />
        <p className="note">
          {selected.source === 'illustrative' ? site.profile : 'Портрет дан для примера.'}
        </p>
      </div>
    </>
  );
}
export function Gallery({ photos }: { photos: Photo[] }) {
  const [chosen, set] = useState(0);
  const [view, viewing] = useState(false);
  const [current, focus] = useState(0);
  const [expanded, toggle] = useState(false);
  const body = photos[current];
  const visible = photos.slice(0, expanded ? photos.length : capacities.photos);
  return (
    <>
      <div className="photo-grid">
        {visible.map((photo, i) => (
          <figure key={photo.id} data-id={photo.id} className={chosen === i ? 'selected' : ''}>
            <button
              className="open-photo"
              type="button"
              aria-label={'Увеличить: ' + photo.alt}
              aria-haspopup="dialog"
              onClick={() => {
                focus(i);
                set(i);
                viewing(true);
              }}
            >
              <Still item={photo} />
              <span className="magnify">
                <Icon name="large" />
                <span>Увеличить</span>
              </span>
            </button>
            <figcaption>
              {photo.caption}
              {photo.source === 'illustrative' && <small>Иллюстрация, не фотография клуба.</small>}
            </figcaption>
          </figure>
        ))}
      </div>
      <div className="photo-controls">
        <Stepper label="Фотографии зала" i={chosen} length={visible.length} go={set} />
        {photos.length > capacities.photos && (
          <button
            type="button"
            className="text-action"
            aria-expanded={expanded}
            onClick={() => {
              if (expanded && chosen >= capacities.photos) set(0);
              toggle(!expanded);
            }}
          >
            {expanded ? site.more : 'Все кадры'}
            <Icon name={expanded ? 'less' : 'more'} />
          </button>
        )}
      </div>
      {view && (
        <Panel
          variant="wide-panel"
          id="gallery-dialog"
          title={site.headings.venue}
          close={() => {
            viewing(false);
          }}
          shift={(d) => focus((x) => Math.max(0, Math.min(x + d, photos.length - 1)))}
        >
          <div className="large-photo" aria-live="polite">
            <Still key={body.id} item={body} view />
            <p>{body.caption}</p>
            {body.source === 'illustrative' && <small>Иллюстрация, не фотография клуба.</small>}
            <Stepper label="Снимки крупно" i={current} length={photos.length} go={focus} />
          </div>
        </Panel>
      )}
    </>
  );
}
