'use client';
import { useState } from 'react';
import { Panel, Copy, Options, Num, openInquiry } from './actions';
import { Icon } from './icons';
import { pairs, ricochet, desk, gamers, type RequestSpec } from './rules';
function proceed(spec: RequestSpec, close: () => void) {
  close();
  requestAnimationFrame(() => openInquiry(spec));
}
export function PairSheet() {
  const [active, set] = useState(false);
  const [players, num] = useState(4);
  const [tables, choose] = useState(2);
  const rows = pairs(players, tables);
  const lines = rows.map(({ matches, waiting }, i) =>
    [
      String(i + 1) + '-й заход',
      ...matches.map(([a, b], j) => 'Стол ' + (j + 1) + ': ' + a + ' против ' + b),
      ...(waiting.length ? ['Пропускают: ' + waiting.join(', ')] : []),
    ].join('\n'),
  );
  const tableCount = players === 2 ? 1 : tables;
  const text =
    players +
    ' ' +
    gamers(players) +
    ', ' +
    tableCount +
    ' ' +
    desk(tableCount) +
    '\n\n' +
    lines.join('\n\n');
  return (
    <>
      <button type="button" className="under" aria-haspopup="dialog" onClick={() => set(true)}>
        Кто с кем играет?
      </button>
      {active && (
        <Panel id="pair-schedule" title="Кто с кем играет?" close={() => set(false)}>
          <div className="fields">
            <Num label="Игроки" start={2} end={8} value={players} set={num} />
            {players >= 3 && <Num label="Столы" start={1} end={2} value={tables} set={choose} />}
          </div>
          {players < 3 ? (
            <p role="status">Для двоих хватит одного стола. Сыграйте друг с другом.</p>
          ) : (
            <>
              <p className="note" role="status">
                Каждый сыграет с каждым один раз. Заходов: {rows.length}.{' '}
                {players === 3 && tables === 2 ? 'Второй стол останется свободным.' : ''} Обозначьте
                себя буквами.
              </p>
              <ol className="match-list">
                {rows.map(({ matches, waiting }, i) => (
                  <li key={i} data-round={i + 1}>
                    <p className="tag">{i + 1}-й заход</p>
                    <div className="pair-grid">
                      {matches.map(([a, b], j) => (
                        <p key={j} className="pair">
                          <span>Стол {j + 1}</span>
                          {a} против {b}
                        </p>
                      ))}
                    </div>
                    {waiting.length > 0 && (
                      <p className="note">
                        {waiting.length === 1 ? 'Пропускает' : 'Пропускают'}: {waiting.join(', ')}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
              <Copy content={text} label="Скопировать пары" />
            </>
          )}
          <button
            type="button"
            className="pill"
            onClick={() => proceed({ kind: 'table', players, tables: tableCount }, () => set(false))}
          >
            Использовать
            <Icon name="arrow" />
          </button>
          <p className="note">
            В запрос перейдут число игроков и столов. Длительность игры выберите отдельно.
          </p>
        </Panel>
      )}
    </>
  );
}
export function BankShot() {
  const [active, set] = useState(false);
  const [start, ball] = useState(1);
  const [pocket, goal] = useState(1);
  const { x, y, end, hit, percent } = ricochet(start, pocket);
  const result = 'Точка на дальнем борту: ' + percent + '% его длины от левого края.';
  return (
    <>
      <button type="button" className="under" aria-haspopup="dialog" onClick={() => set(true)}>
        Дуплет через борт
      </button>
      {active && (
        <Panel id="bank-shot" title="Дуплет через борт" close={() => set(false)}>
          <p>Направьте шар в угловую лузу через дальний борт.</p>
          <svg
            className="bank"
            viewBox="-20 -20 440 240"
            role="img"
            aria-label={'Цель: ' + (pocket ? 'правая' : 'левая') + ' угловая луза. ' + result}
          >
            <rect x="-12" y="-12" width="424" height="224" rx="8" fill="var(--plot)" />
            <rect
              x="0"
              y="0"
              width="400"
              height="200"
              stroke="currentColor"
              fill="none"
              strokeWidth="1.5"
            />
            {[0, 1, 2].flatMap((a) =>
              [0, 1].map((b) => (
                <circle
                  key={a + '_' + b}
                  cx={a * 200}
                  cy={b * 200}
                  r="9"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  fill="var(--page)"
                />
              )),
            )}
            <polyline
              data-path="reflection"
              points={[
                [x * 200, y * 200],
                [hit * 200, 0],
                [end * 200, 200],
              ]
                .map((pt) => pt.join(','))
                .join(' ')}
              stroke="var(--signal)"
              strokeWidth="2.7"
              fill="none"
            />
            <circle cx={x * 200} cy={y * 200} r="10.5" fill="currentColor" />
            <path d={'M ' + hit * 200 + ' -6 l6 6 -6 6 -6 -6 Z'} fill="var(--signal)" />
            <circle
              cx={end * 200}
              cy={200}
              r="15"
              stroke="var(--signal)"
              strokeWidth="2.5"
              fill="none"
            />
          </svg>
          <p className="focus-note" role="status">
            {result}
          </p>
          <Options
            label="Положение шара"
            value={String(start)}
            choices={[
              ['0', 'Слева'],
              ['1', 'В центре'],
              ['2', 'Справа'],
            ]}
            set={(v) => ball(+v)}
          />
          <Options
            label="Угловая луза"
            value={String(pocket)}
            choices={[
              ['0', 'Левая'],
              ['1', 'Правая'],
            ]}
            set={(v) => goal(+v)}
          />
          <p className="note">Учебная схема без учёта вращения, скорости и упругости борта.</p>
          <div className="dialog-actions">
            <button
              className="text-action"
              type="button"
              onClick={() => {
                ball(1);
                goal(1);
              }}
            >
              Сбросить
            </button>
            <button
              className="pill"
              type="button"
              onClick={() => proceed({ kind: 'table', practice: true, bank: true }, () => set(false))}
            >
              Хочу потренироваться
              <Icon name="arrow" />
            </button>
          </div>
        </Panel>
      )}
    </>
  );
}
