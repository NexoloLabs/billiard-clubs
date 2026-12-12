"use client";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { copy, formats, units, word, initialDraft, draftIssue, draftText, localDate, type Format, type Draft } from "./club";

type Client = { draft: Draft; changed: boolean; begin: (source: HTMLButtonElement, format?: Format) => void; };
const ClubContext = createContext<Client | null>(null);
function useClub() {
  const x = useContext(ClubContext);
  if(!x) throw Error("Нет контекста клуба");
  return x;
}
export function Request({children, variant, id, format}:{children: ReactNode; variant:string; id?:string; format?:Format}) {
  const { begin } = useClub();
  return <button type="button" className={variant} id={id} aria-haspopup="dialog" aria-controls="request"
    onClick={e=>begin(e.currentTarget,format)}>{children}</button>;
}
export function PlayerInfo() {
  const {draft:d,changed}=useClub();
  const name = formats.find(x=>x.id===d.format)?.title ?? copy.form.any;
  const stats:[[string,typeof units.people],[string,typeof units.tables],[string,typeof units.hours]]=[
    [d.players,units.people],[d.tables,units.tables],[d.hours,units.hours]
  ];
  return <div className="summary">
    <strong>{name}</strong><span>{changed?copy.people.user:copy.people.starter}</span>
    <dl>{stats.map(([value,words])=><div key={words[0]}><dt>{word(+value,words)}</dt><dd>{+value>=1&&+value<=99?+value:"?"}</dd></div>)}</dl>
    <p>{copy.people.note}</p>
  </div>;
}
export function Navigation() {
  const [open,setOpen]=useState(false);
  const control=useRef<HTMLButtonElement>(null);
  const wrapper=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(!open) return;
    function close(e:Event) {
      if(e instanceof KeyboardEvent && e.key==="Escape") { setOpen(false); control.current?.focus(); }
      if(e.type==="pointerdown" && e.target instanceof Node && !wrapper.current?.contains(e.target)) setOpen(false);
    }
    const wide=window.matchMedia("(min-width: 801px)");
    const reset=()=>setOpen(false);
    wide.addEventListener("change",reset);
    document.addEventListener("pointerdown",close); document.addEventListener("keydown",close);
    return ()=>{document.removeEventListener("pointerdown",close); document.removeEventListener("keydown",close);wide.removeEventListener("change",reset);};
  },[open]);
  return <div className="navSlot" data-open={open} ref={wrapper} onBlur={e=>{ if(!e.currentTarget.contains(e.relatedTarget))setOpen(false); }}>
    <button className="menu" id="menu" ref={control} aria-expanded={open} aria-controls="navigation" aria-label={open?"Закрыть меню":"Открыть меню"} onClick={()=>setOpen(!open)}>
      <svg viewBox="0 0 30 25" width="28" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6"><path d={open?"M5 3l20 19M25 3 5 22":"M1 7h28M1 17h28"}/></svg>
    </button>
    <nav id="navigation" aria-label="Разделы сайта">
      {copy.nav.map(item=><a href={item.href} key={item.href} onClick={()=>setOpen(false)}>{item.label}</a>)}
    </nav>
  </div>;
}
const ui=copy.form;
export function Club({children}:{children:ReactNode}) {
  const [draft,setDraft]=useState(()=>initialDraft(formats[0]));
  const [changed,setChanged]=useState(false);
  const [today,setToday]=useState("");
  const [custom,setCustom]=useState<string|null>(null);
  const [feedback,feedbackTo]=useState("");
  const [prior,setPrior]=useState("");
  const [issue,setIssue]=useState("");
  const modal=useRef<HTMLDialogElement>(null);
  const opener=useRef<HTMLButtonElement|null>(null);
  const textBox=useRef<HTMLTextAreaElement>(null);
  const op=useRef(0);
  useEffect(()=>{
    // Image failure must never replace a clear surface with a broken icon.
    const images = [...document.querySelectorAll<HTMLImageElement>(".shot img")];
    const hide = (e:Event) => { if(e.target instanceof HTMLImageElement) e.target.dataset.failed=""; };
    const restore = (e:Event) => { if(e.target instanceof HTMLImageElement) delete e.target.dataset.failed; };
    for(const image of images) {
      image.addEventListener("error",hide);
      image.addEventListener("load",restore);
      if(image.complete&&!image.naturalWidth) image.dataset.failed="";
    }
    return ()=>{ for(const image of images) {
      image.removeEventListener("error",hide);
      image.removeEventListener("load",restore);
    }};
  },[]);
  const text=custom??draftText(draft);
  function change(next:Draft) {
    if(custom!==null && custom.trim()) setPrior(custom);
    setCustom(null);setDraft(next);setChanged(true);
    setIssue(draftIssue(next,new Date())); feedbackTo("");op.current++;
  }
  function selectFormat(id:string) {
    const f=formats.find(x=>x.id===id);
    change({...draft,format:id,players:f?String(f.players):draft.players,tables:f?String(f.tables):draft.tables});
  }
  function update(key:keyof Draft,value:string) {
    const next={...draft,[key]:value};
    const kind=formats.find(f=>f.id===next.format)?.kind;
    if(key==="players"&&((kind==="duo"&&+value!==2)||(kind==="friends"&&+value<2)))next.format="";
    change(next);
  }
  function begin(source:HTMLButtonElement,format?:Format){
    if(format && format.id!==draft.format)selectFormat(format.id);
    opener.current=source;setToday(localDate(new Date()));feedbackTo("");
    modal.current?.showModal();modal.current?.scrollTo(0,0);
    modal.current?.querySelector<HTMLElement>("h2")?.focus({preventScroll:true});
  }
  function close() { modal.current?.close(); }
  async function handleCopy(){
    const warning=draftIssue(draft,new Date())||(!text.trim()?ui.empty:"");
    if(warning){
      setIssue(warning);
      const broken=modal.current?.querySelector<HTMLElement>("input:invalid,textarea:invalid");
      (broken || (warning===ui.empty?textBox.current:modal.current?.querySelector<HTMLElement>("#day")))?.focus();
      return;
    }
    const seq=++op.current;
    try {
      await navigator.clipboard.writeText(text);
      if(seq===op.current)feedbackTo(ui.success);
    } catch {
      if(seq!==op.current)return;
      textBox.current?.focus();textBox.current?.select();feedbackTo(ui.fallback);
    }
  }
  return <ClubContext.Provider value={{ draft,changed,begin }}>{children}
    <dialog ref={modal} id="request" aria-labelledby="modalHeading" aria-describedby="hint"
      onClick={e=>{if(e.target===e.currentTarget)close();}}
      onClose={()=>{op.current++;opener.current?.focus({preventScroll:true});}}>
      <div className="sheet">
        <button type="button" id="close" className="close" onClick={close} aria-label="Закрыть запрос">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><path d="M2 2l16 16M2 18 18 2"/></svg>
        </button>
        <span className="eyebrow">{copy.name} · {copy.type}</span>
        <h2 id="modalHeading" tabIndex={-1}>{ui.title}</h2><p id="hint">{ui.caption}</p>
        <div className="fields">
          <label className="wide">{ui.format}
            <select id="format" value={draft.format} onChange={e=>selectFormat(e.target.value)}>
              <option value="">{ui.any}</option>{formats.map(f=><option key={f.id} value={f.id}>{f.title}</option>)}
            </select>
          </label>
          <label className="half">{ui.day}<input id="day" type="date" min={today} value={draft.day} onChange={e=>update("day",e.target.value)}/></label>
          <label className="half">{ui.hour}<input id="hour" type="time" value={draft.time} onChange={e=>update("time",e.target.value)}/></label>
          {(["players","tables","hours"] as const).map((field,i)=><label key={field}>{[ui.count,ui.tables,ui.length][i]}
            <input id={"n-"+field} type="number" inputMode="numeric" min={1} max={99} step={1} required value={draft[field]} onChange={e=>update(field,e.target.value)}/>
          </label>)}
          <label className="wide">{ui.edit}
            <textarea required id="message" rows={5} value={text} ref={textBox} aria-describedby="editNote"
              onChange={e=>{setCustom(e.target.value);setIssue(draftIssue(draft,new Date()));feedbackTo("");op.current++;}}/>
          </label>
        </div>
        <p id="editNote" className="note">{ui.help}</p>
        {custom!==null && <button className="redo" onClick={()=>change(draft)}>{ui.revise}</button>}
        {prior && <details><summary>Предыдущая редакция текста</summary><p>{prior}</p></details>}
        {issue && <p className="error" role="alert">{issue}</p>}
        <div className="copyRow"><button type="button" className="pill" id="copy" onClick={handleCopy}>{ui.copy}</button>
          <p role="status">{feedback||ui.notSent}</p>
        </div>
      </div>
    </dialog>
  </ClubContext.Provider>;
}
