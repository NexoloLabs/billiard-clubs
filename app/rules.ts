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
  practice?: boolean;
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
export function localDay(now = new Date()) {
  return [
    String(now.getFullYear()),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-');
}
