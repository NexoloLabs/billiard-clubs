import test from 'node:test';
import assert from 'node:assert/strict';
import { rub, noun, gamers, desk, hour, localDay } from '../app/rules.ts';
test('Local calendar and Russian number forms', () => {
  assert.equal(localDay(new Date(2026, 1, 3, 0, 1)), '2026-02-03');
  assert.deepEqual(
    [1, 4, 5, 11, 14, 24].map((n) => noun(n, ['a', 'b', 'c'])),
    ['a', 'b', 'c', 'c', 'c', 'b'],
  );
});
test('Hourly rent displays both whole rubles and fractional amounts', () => {
  assert.equal(rub(35714), '357,14 ₽');
  assert.equal(rub(80000), '800 ₽');
  assert.equal(rub(100000).replace(/\s/g, ' '), '1 000 ₽');
});
test('Inquiry uses the correct nouns for every available rental parameter', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8].map(gamers), [
    'игрок', 'игрока', 'игрока', 'игрока', 'игроков', 'игроков', 'игроков', 'игроков',
  ]);
  assert.deepEqual([1, 2].map(desk), ['стол', 'стола']);
  assert.deepEqual([1, 2, 3, 4].map(hour), ['час', 'часа', 'часа', 'часа']);
});
