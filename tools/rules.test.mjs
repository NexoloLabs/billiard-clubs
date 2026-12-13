import test from 'node:test';
import assert from 'node:assert/strict';
import { split, pairs, ricochet, rub, noun, localDay } from '../app/rules.ts';
test('All legal amounts balance down to the last kopek', () => {
  for (const r of [800, 1000, 77.57, 0.01])
    for (let n = 1; n <= 8; n++)
      for (const t of [1, 2])
        for (let h = 1; h <= 4; h++) {
          const p = split({ rubles: r }, n, t, h);
          assert.equal(p.sum, p.per * n + p.rest);
          assert.equal(p.sum, Math.round(r * 100) * h * t);
          assert.ok(p.rest < n);
        }
  assert.equal(split({ rubles: 800 }, 4, 1, 2).splitText, 'По 400 ₽');
  assert.equal(split({ rubles: 800 }, 4, 2, 2).splitText, 'По 800 ₽');
  assert.equal(rub(35714), '357,14 ₽');
});
test('Unknown, out-of-range or fractional inputs never fabricate a price', () => {
  for (const [r, n, t, h] of [
    [0, 2, 1, 1],
    [null, 2, 1, 1],
    [-1, 2, 1, 1],
    [20, 9, 1, 1],
    [20, 0, 1, 1],
    [20, 1, 3, 1],
    [20, 1, 1, 5],
    [20, 1, 1, 1.5],
  ])
    assert.equal(split({ rubles: r }, n, t, h), null);
  assert.equal(split(undefined, 1, 1, 1), null);
});
test('Round robin never double-books or misses a pair', () => {
  for (let n = 3; n <= 8; n++)
    for (const t of [1, 2]) {
      const days = pairs(n, t),
        played = new Set();
      for (const { matches, waiting } of days) {
        assert.equal(new Set([...matches.flat(), ...waiting]).size, n);
        assert.equal(matches.flat().length + waiting.length, n);
        assert.ok(matches.length <= t);
        for (const pair of matches) played.add(pair.slice().sort().join(''));
      }
      assert.equal(played.size, (n * (n - 1)) / 2);
      assert.equal(days.flatMap((d) => d.matches).length, played.size);
    }
  assert.deepEqual(pairs(4, 2)[0].matches, [
    ['А', 'Б'],
    ['В', 'Г'],
  ]);
  assert.equal(pairs(4, 2).length, 3);
  assert.equal(pairs(2, 2).length, 0);
});
test('All six reflected paths share a physical opposite rail, clear the center pocket and have equal angles', () => {
  let all = new Set();
  for (const start of [0, 1, 2])
    for (const goal of [0, 1]) {
      const r = ricochet(start, goal);
      assert.ok(r.hit > 0 && r.hit < 2 && Math.abs(1 - r.hit) > 0.07);
      assert.ok(Math.abs((r.hit - r.x) / r.y - (r.end - r.hit)) < 1e-8);
      all.add(r.percent);
    }
  assert.equal(all.size, 6);
  assert.throws(() => ricochet(4, 0));
});
test('Local calendar and Russian number forms', () => {
  assert.equal(localDay(new Date(2026, 1, 3, 0, 1)), '2026-02-03');
  assert.deepEqual(
    [1, 4, 5, 11, 14, 24].map((n) => noun(n, ['a', 'b', 'c'])),
    ['a', 'b', 'c', 'c', 'c', 'b'],
  );
});
