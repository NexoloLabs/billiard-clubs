export type Rate = {
  id: string;
  source: 'verified' | 'illustrative';
  title: string;
  rubles: number | null;
};
export type Intent = 'table' | 'join' | 'host' | 'visit';
export type RequestSpec = {
  kind: Intent;
  rate?: string;
  players?: number;
  tables?: number;
  hours?: number;
  practice?: boolean;
  bank?: boolean;
  context?: string;
};
export function rub(cents: number) {
  return (
    (cents / 100).toLocaleString('ru-RU', {
      minimumFractionDigits: cents % 100 ? 2 : 0,
      maximumFractionDigits: 2,
    }) + ' ₽'
  );
}
export function split(r: Rate | undefined, players: number, tables: number, hours: number) {
  if (
    !r?.rubles ||
    ![players, tables, hours].every(Number.isInteger) ||
    r.rubles <= 0 ||
    players < 1 ||
    players > 8 ||
    tables < 1 ||
    tables > 2 ||
    hours < 1 ||
    hours > 4
  )
    return null;
  const sum = Math.round(r.rubles * 100) * tables * hours;
  const per = Math.floor(sum / players);
  const rest = sum % players;
  const splitText = rest
    ? players - rest + ' × ' + rub(per) + ', ' + rest + ' × ' + rub(per + 1)
    : 'По ' + rub(per);
  return { sum, per, rest, splitText };
}
export function noun(n: number, forms: readonly [string, string, string]) {
  const i = Math.abs(n) % 100,
    digit = i % 10;
  return i >= 11 && i <= 19
    ? forms[2]
    : digit === 1
      ? forms[0]
      : digit >= 2 && digit <= 4
        ? forms[1]
        : forms[2];
}
export const gamers = (n: number) => noun(n, ['игрок', 'игрока', 'игроков']);
export const desk = (n: number) => noun(n, ['стол', 'стола', 'столов']);
export const hour = (n: number) => noun(n, ['час', 'часа', 'часов']);
export function pairs(players: number, tables: number) {
  if (!Number.isInteger(players) || players < 3 || players > 8 || ![1, 2].includes(tables)) return [];
  const people = Array.from('АБВГДЕЖЗ'.slice(0, players));
  const rows: { matches: string[][]; waiting: string[] }[] = [];
  const even = players + (players % 2);
  const order = Array.from({ length: even / 2 }, (_, i) => people[i * 2] ?? '').concat(
    Array.from({ length: even / 2 }, (_, i) => people[even - 1 - 2 * i] ?? ''),
  );
  for (let r = 0; r < even - 1; r++) {
    const block: string[][] = [];
    for (let k = 0; k < even / 2; k++) {
      const a = order[k],
        b = order[even - 1 - k];
      if (a && b) block.push([a, b]);
    }
    for (let n = 0; n < block.length; n += tables) {
      const matches = block.slice(n, n + tables);
      const waiting = people.filter((p) => !matches.flat().includes(p));
      rows.push({ matches, waiting });
    }
    order.splice(1, 0, order.pop()!);
  }
  return rows;
}
export function ricochet(start: number, pocket: number) {
  if (!Number.isInteger(start) || start < 0 || start > 2 || ![0, 1].includes(pocket))
    throw new RangeError('Точка за пределами стола');
  const [x, y] = [
    [0.4, 0.35],
    [1, 0.58],
    [1.6, 0.35],
  ][start];
  const end = pocket * 2;
  const hit = (x + y * end) / (1 + y);
  return { x, y, end, hit, percent: Math.round(hit * 50) };
}
export function localDay(now = new Date()) {
  return [
    String(now.getFullYear()),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-');
}
