import type { Format } from "./club";
export function Mark() {
  return <svg aria-hidden="true" viewBox="0 0 42 38" fill="none" className="mark">
    <path d="M17.9 4.1a3.6 3.6 0 0 1 6.2 0L40 31.7H25.8l1.9-3.5h6.1L21 6.2 8.3 28.1h8.4l-2 3.6H2.1Z" fill="currentColor"/>
    <circle cx="21" cy="19.7" r="4.3" fill="currentColor"/><path d="M15.5 35 27 15.1" stroke="currentColor" strokeWidth="1.7"/>
  </svg>;
}
export function Arrow({up=false}:{up?:boolean}) {
  return <svg aria-hidden="true" viewBox="0 0 28 20" fill="none" className={up ? "arrow up":"arrow"}>
    <path d="M1 10h24.5M17 1.5l8.5 8.5-8.5 8.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>;
}
export function Glyph({type}:{type:Format["kind"]}) {
  return <svg aria-hidden="true" viewBox="0 0 46 42" className="glyph" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    {type==="duo" && <><path d="M5 38 38 5M3 36 36 3M41 38 27 24m16 12L29 22M4 4l15 15M6 2l15 15"/><circle cx="23" cy="32" r="5"/><path d="m22 30.5 1-.7v4"/></>}
    {type==="friends" && <><circle cx="23" cy="11" r="6"/><circle cx="8.5" cy="16.5" r="4.7"/><circle cx="37.5" cy="16.5" r="4.7"/><path d="M12 37v-3a11 11 0 0 1 22 0v3M1 35v-2a8 8 0 0 1 11-7M45 35v-2a8 8 0 0 0-11-7"/></>}
    {type==="practice" && <><circle cx="23" cy="21" r="15"/><circle cx="23" cy="21" r="9"/><circle cx="23" cy="21" r="2"/><path d="M23 1v9m0 22v9M3 21h9m22 0h9"/></>}
    {type==="tournament" && <><path d="M12 4h22v8c0 11-6 15-11 15s-11-4-11-15zM12 8H4c0 8 4 12 10 12m20-12h8c0 8-4 12-10 12M23 27v8M14 39h18M18 35h10"/><path d="m23 9 1.7 3.4 3.8.6-2.7 2.7.6 3.8-3.4-1.8-3.4 1.8.6-3.8-2.7-2.7 3.8-.6Z" strokeWidth="1.3"/></>}
  </svg>;
}
