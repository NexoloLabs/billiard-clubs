import { getImageProps } from 'next/image';
import type { ReactNode } from 'react';
import { artwork, type AssetName } from './artwork';
import { Icon } from './icons';
import { site, type Photo } from './catalog';

const sizes: Partial<Record<AssetName, string>> = {
  'title-main': '(max-width:700px) 53vw, (max-width:1050px) 31vw, 28vw',
  'title-formats': '(max-width:700px) 43vw, 23vw',
  'title-group': '(max-width:700px) 71vw, 23vw',
  'title-when': '(max-width:700px) 47vw, 26vw',
  'word-upper': '(max-width:700px) 86px, (max-width:1000px) 110px, 12vw',
  'word-wall': '(max-width:700px) 14vw, 6vw',
  player: '(max-width:700px) 76vw,(max-width:1050px) 54vw,43vw',
  'player-b': '(max-width:880px) 100vw,35vw',
  portrait: '(max-width:700px) 45vw,(max-width:880px) 25vw,16vw',
  ball: '(max-width:700px) 32vw,17vw',
  rack: '(max-width:700px) 42vw,28vw',
  table: '(max-width:700px) 80vw,44vw',
  'table-east': '(max-width:700px) 70vw,38vw',
  lamp: '(max-width:700px) 40vw,22vw',
  'lamp-east': '(max-width:700px) 38vw,19vw',
  chalk: '(max-width:700px) 25vw,15vw',
  cue: '(max-width:880px) 110vw,53vw',
  rail: '(max-width:880px) 122vw,42vw',
  'west-trees': '(max-width:700px) 83vw,42vw',
  'east-trees': '(max-width:700px) 60vw,31vw',
  felt: '(max-width:700px) 145vw,100vw',
  cushion: '(max-width:700px) 145vw,100vw',
  interior: '(max-width:700px) 120vw,78vw',
  entrance: '(max-width:700px) 199vw,100vw',
  wall: '(max-width:700px) 199vw,100vw',
  paving: '(max-width:700px) 199vw,100vw',
  'window-light': '(max-width:700px) 125vw,80vw',
};

type ArtProps = { name: AssetName; slot: string; style?: string; critical?: boolean };
export function Art({ name, slot, style = '', critical = false }: ArtProps) {
  const [width, height, small] = artwork[name];
  const size = slot.includes('view-')
    ? name === 'table' || name === 'table-east'
      ? '(max-width:700px) 71vw,780px'
      : name === 'chalk'
        ? '(max-width:700px) 34vw,334px'
        : '(max-width:700px) 110vw,1280px'
    : (sizes[name] ?? '100vw');
  const phone = ({ ceiling: 'ceiling-m', glass: 'glass-m', glints: 'glints-m' } as Record<string, string>)[
    name
  ];
  // Next/Image computes the responsive native props. Keep decoding in the
  // readiness coordinator: a client wrapper would call decode() on every
  // lazy art layer again during hydration, ahead of the actual first frame.
  const { props } = getImageProps({
    unoptimized: true,
    draggable: false,
    width,
    height,
    alt: '',
    src: '/art/' + name + '.webp',
    loading: critical ? 'eager' : 'lazy',
    fetchPriority: critical ? 'high' : 'low',
  });
  return (
    <span className={'asset ' + style} data-layer={slot} aria-hidden="true">
      <picture data-object={name}>
        {phone && (
          <source media="(max-width: 700px) and (orientation: portrait)" srcSet={'/art/' + phone + '.webp'} />
        )}
        {!!small && (
          <source
            sizes={size}
            srcSet={'/art/' + name + '-sm.webp ' + small + 'w, /art/' + name + '.webp ' + width + 'w'}
          />
        )}
        <img {...props} alt="" />
      </picture>
    </span>
  );
}
export function Sign({
  name,
  children,
}: {
  name: 'title-main' | 'title-formats' | 'title-group' | 'title-when';
  children: ReactNode;
}) {
  return (
    <>
      <span className="sr">{children}</span>
      <Art name={name} slot={name} critical={name === 'title-main'} />
    </>
  );
}
export function Brand({ footer = false }: { footer?: boolean }) {
  return (
    <a className="brand" href="#hero" aria-label={site.name + ', наверх'}>
      <Icon name="mark" />
      <Art name="word-upper" slot={footer ? 'word-footer' : 'word-header'} critical={!footer} />
    </a>
  );
}
export function HeroArt() {
  return (
    <div className="scene hero-art" aria-hidden="true">
      <div className="glass-room" data-assembly="club-room">
        <Art name="ceiling" slot="hero-clean" style="fill" critical />
        <span className="pane" data-assembly="partition" data-support="pool-table">
          <Art name="glass" slot="hero-partition" style="fill" critical />
          <Art name="glints" slot="hero-reflection" style="fill accent-glint" critical />
          <span className="lacquer" data-light="table-return" />
        </span>
      </div>
      <div className="hero-player" data-assembly="standing-player" data-support="two-handed-cue">
        <Art name="player" slot="hero-athlete" style="fill" critical />
      </div>
      <span className="hero-shadow" data-light="hero-type" />
    </div>
  );
}
function Sphere({ slot }: { slot: string }) {
  return (
    <span className="sphere" data-assembly={slot}>
      <span className="cast" data-light={slot + '-cast'} />
      <span className="contact" data-light={slot + '-occlusion'} />
      <Art name="ball" slot={slot + '-resin'} />
    </span>
  );
}
export function Macro() {
  return (
    <div className="scene macro" aria-hidden="true">
      <div className="macro-plate">
        <Art name="felt" slot="games-felt" style="fill" />
        <Art name="cushion" slot="games-cushion" style="fill" />
        <span className="macro-shade" data-light="macro-type" />
      </div>
      <Sphere slot="games-ball" />
    </div>
  );
}
export function Shot() {
  return (
    <div className="scene action-art" aria-hidden="true">
      <Art name="interior" slot="shot-room" style="fill" />
      <Art name="felt" slot="shot-felt" style="shot-felt" />
      <Art name="rail" slot="shot-rail" style="shot-rail" />
      <div className="bent" data-assembly="shot-setup">
        <span className="bridge-shadow" data-light="shot-fingers-cast" />
        <Art name="player-b" slot="shot-player" style="fill" />
        <Art name="cue" slot="shot-cue" style="shot-stick" />
        <Art name="hand-rear" slot="shot-hand" style="hand-rear" />
        <Art name="hand-bridge" slot="shot-bridge" style="hand-front" />
        <Sphere slot="shot-ball" />
      </div>
      <span className="action-tick" data-light="action-line" />
    </div>
  );
}
export function Dusk() {
  return (
    <div className="scene dusk-art" aria-hidden="true">
      <div className="dusk-edge">
        <div className="street" data-assembly="forecourt">
          <Art name="sky" slot="dusk-sky" style="dusk-sky" />
          <Art name="paving" slot="dusk-path" style="fill" />
          <Art name="west-trees" slot="dusk-elm" style="left-elm" />
          <Art name="east-trees" slot="dusk-linden" style="right-elm" />
          <Art name="entrance" slot="dusk-door" style="fill" />
          <span className="bronze" data-assembly="inscribed-wall">
            <Art name="wall" slot="dusk-wall" style="fill" />
            <span className="wall-word" data-assembly="plaque">
              <Icon name="mark" />
              <Art name="word-wall" slot="dusk-letters" />
            </span>
          </span>
          <Art name="window-light" slot="dusk-glint" style="fill accent-glint" />
        </div>
        <span className="dusk-shade" data-light="dusk-type" />
      </div>
    </div>
  );
}
/** Use the distinct lower luminous strips of the west/centre and east
 * artwork, not the transparent rectangle or a floating wall gradient.
 * Points are in lamp-width units (1000 maps to the painted lamp width).
 * The whole rig, including the open end of the cone, follows the mount. */
function TableBeam({ slot, side }: { slot: string; side: 'center' | 'left' | 'right' }) {
  const east = side === 'right';
  const density = side === 'center' ? 1 : 0.83;
  const cutoff = east ? 'M-320 412 L1320 347 V935 H-320 Z' : 'M-320 349 L1320 412 V935 H-320 Z';
  const penumbra = east
    ? 'M25 400 L974 361 Q1162 622 1294 935 H-143 Q-66 585 25 400Z'
    : 'M25 361 L974 397 Q1032 579 1210 935 H-290 Q-205 667 25 361Z';
  return (
    <svg
      className="bar-cone bar-cone--emitter"
      data-light={slot + '-glow'}
      viewBox="-320 345 1640 590"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={slot + '-falloff'} gradientUnits="userSpaceOnUse" x1="501" y1="376" x2={east ? '602' : '412'} y2="886">
          <stop stopColor="#f3e7c7" stopOpacity={0.33 * density} />
          <stop offset=".18" stopColor="#eddfc2" stopOpacity={0.22 * density} />
          <stop offset=".47" stopColor="#d7e1df" stopOpacity={0.096 * density} />
          <stop offset=".75" stopColor="#c8d6d1" stopOpacity={0.027 * density} />
          <stop offset="1" stopColor="#c8d6d1" stopOpacity="0" />
        </linearGradient>
        <filter id={slot + '-penumbra'} x="-20%" y="-28%" width="140%" height="156%">
          <feGaussianBlur stdDeviation="25 9" />
        </filter>
        <clipPath id={slot + '-source'}>
          <path d={cutoff} />
        </clipPath>
      </defs>
      <g clipPath={'url(#' + slot + '-source)'}>
        <path
          d={penumbra}
          fill={'url(#' + slot + '-falloff)'}
          filter={'url(#' + slot + '-penumbra)'}
        />
      </g>
    </svg>
  );
}
function Table({ id, side }: { id: string; side: 'center' | 'left' | 'right' }) {
  const k = id + '-' + side;
  return (
    <span className={'table-set ' + side} data-assembly={k}>
      <span className="table-shadow" data-light={k + '-shadow'} />
      <Art name={side === 'right' ? 'table-east' : 'table'} slot={k + '-table'} />
      <span className="bar-light" data-assembly={k + '-lamp'}>
        <TableBeam slot={k} side={side} />
        <Art name={side === 'right' ? 'lamp-east' : 'lamp'} slot={k + '-lamp-source'} />
      </span>
    </span>
  );
}
export function Still({ item, view = false }: { item: Photo; view?: boolean }) {
  const id = (view ? 'view-' : '') + item.id;
  return (
    <span role="img" aria-label={item.alt} className={'scene gallery-scene ' + item.scene} data-assembly={id}>
      {item.scene === 'still' ? (
        <>
          <Art name="felt" slot={id + '-felt'} style="fill" />
          <span className="chalk-piece" data-assembly={id + '-cube'}>
            <span className="chalk-shadow" data-light={id + '-cast'} />
            <Art name="chalk" slot={id + '-chalk'} />
          </span>
          <Art name="cue" slot={id + '-cue'} style="shaft" />
        </>
      ) : (
        <>
          <Art name="interior" slot={id + '-hall'} style="fill" />
          {item.scene === 'aisle' ? (
            <>
              <Table id={id} side="left" />
              <Table id={id} side="right" />
            </>
          ) : (
            <Table id={id} side="center" />
          )}
        </>
      )}
    </span>
  );
}
export function Rack() {
  return (
    <div className="scene rack-art" aria-hidden="true">
      <Art name="felt" slot="meet-velvet" style="fill" />
      <Art name="rail" slot="meet-rail" style="rack-rail" />
      <div className="rack" data-assembly="rack">
        <span className="rack-shadows" data-light="rack-cast">
          <Art name="rack" slot="meet-frame" />
        </span>
      </div>
    </div>
  );
}
