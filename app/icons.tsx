import type { ReactNode } from 'react';

const library: Record<string, ReactNode> = {
  arrow: <path d="M2 12h19m-6-6 6 6-6 6" />,
  back: <path d="M22 12H3m6 6-6-6 6-6" />,
  up: <path d="M12 22V3M5 10l7-7 7 7" />,
  more: <path d="M4 12h16M12 4v16" />,
  less: <path d="M4 12h16" />,
  check: <path d="m3.75 12.5 5.3 5.3L20 6.4" />,
  close: <path d="M4 4l16 16M4 20 20 4" />,
  menu: <path d="M2 8h20M2 16h20" />,
  copy: (
    <>
      <rect x="3" y="7" width="13.5" height="14.5" rx="1" />
      <path d="M7.5 7V2.5H21V17h-4.5" />
    </>
  ),
  large: <path d="M15 3h6v6M13 11l8-8M3 15v6h6m-6 0 8-8" />,
  pool: (
    <>
      <circle cx="12" cy="12" r="10.1" />
      <path d="M3.3 6.9c3.4 4.9 12.3 10.1 18 10M5.2 4.7C11 4.4 19.2 9.1 22 14.3" />
      <circle cx="13" cy="10.3" r="3.1" />
      <path d="M6.1 14.5q.7 2.4 3.6 3.6" />
    </>
  ),
  pyramid: (
    <>
      <path d="M3 21.3a1.8 1.8 0 0 1-1.6-2.7l9-15.5a1.86 1.86 0 0 1 3.2 0l9 15.5a1.8 1.8 0 0 1-1.6 2.7Z" />
      {[
        [12, 8.4],
        [9.55, 12.7],
        [14.45, 12.7],
        [7.1, 17],
        [12, 17],
        [16.9, 17],
      ].map(([x, y]) => (
        <circle key={x + '-' + y} cx={x} cy={y} r={2.14} />
      ))}
    </>
  ),
  chalk: (
    <>
      <path d="m2 20.25 14.3-13 1.6 1.7L4 22.47ZM16.3 7.25l3.28-3.28 1.66 1.77-3.34 3.26M2 4.2l4.3-2.5 4.3 2.5v5L6 11.6l-4-2.4ZM2 4.2l4.2 2.45 4.4-2.45M6.2 6.65v4.75" />
      <circle cx="18.2" cy="18.5" r="3.8" />
      <path d="M16.4 17.8q.4-1.1 1.4-1.3" />
    </>
  ),
  cup: (
    <>
      <path d="M2 2h5v6H2m0 8h5v6H2M7 5h4v14H7M11 12h5m5-7h-5v14h5M2 8V2m0 20v-6" />
      <path d="M20 2h2v6h-2m0 8h2v6h-2" />
    </>
  ),
  mark: <path d="M1 2.75h22M4 20.5 10.55 5.9 20.6 15.7" />,
};
export type SymbolName =
  | 'arrow'
  | 'back'
  | 'up'
  | 'more'
  | 'less'
  | 'check'
  | 'close'
  | 'menu'
  | 'copy'
  | 'large'
  | 'pool'
  | 'pyramid'
  | 'chalk'
  | 'cup'
  | 'mark';
export function Icon({ name, className = '' }: { name: SymbolName; className?: string }) {
  const fine = ['pool', 'pyramid', 'chalk', 'cup'].includes(name);
  return (
    <svg
      className={'icon ' + className}
      data-icon={name}
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={fine ? 1 : 1.55}
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
      focusable="false"
    >
      {library[name]}
    </svg>
  );
}
