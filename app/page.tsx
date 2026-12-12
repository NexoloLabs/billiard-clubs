import { Motion } from "./motion";
import { copy, formats, type Format } from "./club";
import { Club, Navigation, PlayerInfo, Request } from "./controls";
import { Arrow, Glyph, Mark } from "./drawings";

function Logo() {
  return <span className={copy.name.length>7?"logo longName":"logo"}><Mark/><span>{copy.name}</span></span>;
}

function Caption({n}:{n:string}) {
  return <span className="caption">{copy.imageNotice} · {n}</span>;
}
function Ask({id,label=copy.inquiry,outline=false}:{id:string,label?:string,outline?:boolean}) {
  return <Request variant={outline?"pill":"disc"} id={id}>
    <span className="label">{label}</span>
    <span className="arrowWrap"><Arrow/></span>
  </Request>;
}
function Card({item}:{item:Format}) {
  return <Request variant="option" format={item} id={"format-"+item.id}>
    <Glyph type={item.kind}/><span className="optionName">{item.title}</span>
    <span className="explain">{item.description}</span>
    <span className="sr">Открыть запрос на стол</span>
  </Request>;
}
function Heading({words}:{words:string[]}) {
  return <h2>{words[0]} <em>{words[1]}</em></h2>;
}

export default function Home() {
  return <Club>
    <a className="skip" href="#formats">Перейти к форматам игры</a>
    <main>
      <section id="hero" aria-labelledby="headline" className="open shot">
        <div className="frame" aria-hidden="true">
          <div className="hall" data-layer="hall">
            <picture>
              <source media="(max-width: 600px)" srcSet="/art/hall-s.webp 920w, /art/hall-m.webp 1650w" sizes="140vw"/>
              <img className="fill" fetchPriority="high" alt="" width="1829" height="860" src="/art/hall.webp" srcSet="/art/hall-s.webp 920w, /art/hall.webp 1829w" sizes="(max-width: 800px) 140vw, 106vw" />
            </picture>
          </div>
          <div className="player" data-layer="player">
            <img alt="" width="1122" height="1402" fetchPriority="high" src="/art/player.webp" srcSet="/art/player-s.webp 640w, /art/player-m.webp 960w, /art/player.webp 1122w" sizes="(max-width: 800px) 94vw, 44vw"/>
          </div>
          <div className="readingShade"/>
        </div>
        <header><a href="#hero" aria-label={copy.name+" — в начало"}><Logo/></a><Navigation/><Ask id="askTop" outline/></header>
        <div className="lead">
          <p className="eyebrow">{copy.type}</p>
          <h1 id="headline">{copy.title[0]}<br/>{copy.title[1]}<br/><em>{copy.title[2]}</em></h1>
          <p className="bodyCopy">{copy.description}</p>
          <Ask id="askHero"/>
        </div>
        <div className="index" aria-hidden="true">Игра<br/>Тренировки<br/>Турниры</div>
        <Caption n="01"/>
      </section>
      <section id="formats" className="detail shot" aria-label={copy.formats.label} tabIndex={-1}>
        <div className="frame" aria-hidden="true">
          <img alt="" data-layer="cloth" className="fill cloth" src="/art/cloth.webp" width="2160" height="720" loading="lazy" decoding="async"/>
          <div className="orb" data-layer="ball">
            <span className="cast"/><span className="contact"/>
            <img src="/art/ball.webp" alt="" width="860" height="860" loading="lazy" decoding="async"/>
            <span className="reflection"/>
          </div>
        </div>
        <div className="detailTitle"><p className="eyebrow">{copy.formats.label}</p>
          <Heading words={copy.formats.title}/>
        </div>
        <div className="formatChoices">
          {formats.length ? <div className="formatsGrid">{formats.map(item=><Card item={item} key={item.id}/>)}</div> :
           <><p>Расскажите, как хотите сыграть.</p><Ask id="askOpen"/></>}
        </div>
        <Caption n="02"/>
      </section>
      <section id="players" className="people shot" aria-label={copy.people.label} tabIndex={-1}>
        <div className="peopleTitle">
          <p className="eyebrow">{copy.people.label}</p><Heading words={copy.people.title}/>
          <p className="bodyCopy">{copy.people.description}</p>
          <Ask id="askPlayers" label={copy.people.action}/>
        </div>
        <div className="record">
          <img alt="" width="640" height="960" data-layer="face" src="/art/face.webp" loading="lazy" decoding="async"/>
          <PlayerInfo/>
        </div>
        <div className="playing">
          <img className="fill" data-layer="shot" alt="" width="1402" height="1122" src="/art/shot.webp" loading="lazy" decoding="async"/>
          <span className="tick" aria-hidden="true"/>
        </div>
        <Caption n="03"/>
      </section>
    </main>
    <footer id="time" className="dusk shot" tabIndex={-1}>
      <div className="frame" aria-hidden="true">
        <img alt="" data-layer="dusk" className="fill venue" src="/art/dusk.webp" width="2160" height="720" loading="lazy" decoding="async"/>
        <div className="fade"/>
      </div>
      <div className="closingTitle">
        <p className="eyebrow">{copy.closing.label}</p>
        <Heading words={copy.closing.title}/>
      </div>
      <div className="closingAction">
        <p>{copy.closing.note}</p>
        <Ask id="askTime" outline/>
      </div>
      <a className="lastMark" href="#hero" aria-label={copy.name+" — в начало"}><Logo/></a>
      <Caption n="04"/>
    </footer>
    <Motion/>
    <noscript><p>Для подготовки текста включите JavaScript или скопируйте вопрос: «Здравствуйте! Подскажите, когда есть свободный стол и сколько стоит час игры?»</p></noscript>
  </Club>;
}
