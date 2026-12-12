"use client";
import { useEffect } from "react";

const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const smooth=(n:number)=>{const t=clamp(n);return t*t*(3-2*t);};

/** A camera on the back wall and a short travelling reflection.
 *  Native scrolling owns the page. No content starts hidden. */
export function Motion() {
  useEffect(()=>{
    const hero=document.getElementById("hero");
    const wall=document.querySelector<HTMLElement>(".hall");
    const ball=document.querySelector<HTMLElement>(".orb");
    const detail=document.getElementById("formats");
    const request=document.querySelector<HTMLDialogElement>("#request");
    if(!hero||!wall||!ball||!detail||!request)return;

    const reduced=matchMedia("(prefers-reduced-motion: reduce)");
    const fine=matchMedia("(min-width: 801px) and (pointer: fine) and (hover: hover)");
    let intro=scrollY<1 && !location.hash;
    let dispose=()=>{};

    function mount() {
      dispose();
      if(reduced.matches){intro=false;return;}
      if(!hero||!wall||!ball||!detail||!request)return;
      const scene=hero, hall=wall, sphere=ball, formats=detail, modal=request;
      const controller=new AbortController();
      const {signal}=controller;
      const options={passive:true,signal};
      const ready=new WeakMap<HTMLImageElement,string>();
      const plate=hall.querySelector("img");
      const portrait=scene.querySelector<HTMLImageElement>(".player img");
      const lacquer=sphere.querySelector("img");
      const marks=new Map<string,SVGElement>();
      for(const button of formats.querySelectorAll<HTMLButtonElement>(".option")){
        const shape=button.querySelector<SVGElement>(".glyph");
        if(shape)marks.set(button.id,shape);
      }
      let raf=0, previous=0, updateScene=true;
      let aimX=0,aimY=0,x=0,y=0;
      const quiet=()=>document.hidden||modal.open;
      const usable=(img:HTMLImageElement|null)=>!!img && img.naturalWidth>0 && ready.get(img)===img.currentSrc;
      function schedule() {
        if(!raf&&!signal.aborted&&!quiet())raf=requestAnimationFrame(draw);
      }
      function refresh() {updateScene=true;schedule();}
      function resetCamera() {aimX=aimY=0;schedule();}
      function pause(){
        cancelAnimationFrame(raf);
        raf=previous=x=y=aimX=aimY=0;intro=false;
        hall.style.removeProperty("transform");
      }
      function sync(){
        if(quiet())pause();else refresh();
      }
      function pointer(event:PointerEvent){
        if(event.pointerType!=="mouse"||quiet()||event.buttons)return;
        const bounds=scene.getBoundingClientRect();
        // Keep the 3.2% bleed even at the smallest desktop viewport.
        aimX=(.5-(event.clientX-bounds.left)/bounds.width)*Math.min(28,bounds.width*.03);
        aimY=(.5-(event.clientY-bounds.top)/bounds.height)*Math.min(16,bounds.height*.03);
        intro=false;schedule();
      }
      function draw(now:number){
        raf=0;
        if(quiet()||signal.aborted)return;
        const dt=previous?Math.min(now-previous,64):16;
        previous=now;
        const view=innerHeight;
        const bounds=scene.getBoundingClientRect();
        const inHero=bounds.bottom>0&&bounds.top<view;
        const canPan=fine.matches&&inHero&&usable(plate)&&usable(portrait);
        if(!inHero||scrollY>0)intro=false;
        if(canPan&&intro){
          intro=false;
          x=-Math.min(7,bounds.width*.008);
          y=3;
        }
        if(!canPan) x=y=aimX=aimY=0;
        const blend=1-Math.exp(-dt/110);
        x+=(aimX-x)*blend;y+=(aimY-y)*blend;
        if(Math.abs(x-aimX)<.04)x=aimX;
        if(Math.abs(y-aimY)<.04)y=aimY;
        // Read layout before writing styles. The glint follows the actual sphere,
        // not an assumed page height; a changed list can move the shot.
        if(updateScene){
          updateScene=false;
          const orb=sphere.getBoundingClientRect();
          const progress=clamp((view*.93-orb.top-orb.height*.5)/(view*.64));
          const light=usable(lacquer)?Math.sin(Math.PI*progress)**2:0;
          const poses=[...marks.values()].map(icon=>{
            const b=icon.parentElement!.getBoundingClientRect();
            const p=(view-b.top)/Math.min(235,view*.34)-.26*(b.left/innerWidth);
            const emphasis=smooth(p)*smooth((b.bottom+24)/100);
            return {icon,emphasis};
          });
          sphere.style.setProperty("--shine",String(Math.round(light*720)/1000));
          sphere.style.setProperty("--sweep",(smooth(progress)*104-50).toFixed(2)+"%");
          for(const {icon,emphasis} of poses){
            icon.style.opacity=(.78+.22*emphasis).toFixed(3);
            icon.style.translate="0 "+((1-emphasis)*5).toFixed(2)+"px";
          }
        }
        if(x||y)hall.style.transform="translate3d("+x.toFixed(2)+"px,"+y.toFixed(2)+"px,0)";
        else hall.style.removeProperty("transform");
        if(x!==aimX||y!==aimY)schedule();
        else previous=0;
      }

      for(const img of [plate,portrait,lacquer]){
        if(!img)continue;
        const decode=()=>{
          const key=img.currentSrc;
          if(!key||!img.complete||!img.naturalWidth)return;
          img.decode().then(()=>{
            if(!signal.aborted&&key===img.currentSrc){ready.set(img,key);refresh();}
          }).catch(()=>{if(!signal.aborted&&key===img.currentSrc){ready.delete(img);refresh();}});
        };
        img.addEventListener("load",decode,options);
        img.addEventListener("error",()=>{ready.delete(img);refresh();},options);
        decode();
      }
      if(fine.matches) {
        scene.addEventListener("pointermove",pointer,options);
        scene.addEventListener("pointerleave",resetCamera,options);
        scene.addEventListener("pointercancel",resetCamera,options);
        window.addEventListener("blur",resetCamera,options);
      }
      window.addEventListener("scroll",refresh,options);
      window.addEventListener("resize",()=>{resetCamera();refresh();},options);
      window.addEventListener("pagehide",pause,options);
      window.addEventListener("pageshow",sync,options);
      document.addEventListener("visibilitychange",sync,options);
      const observe=new MutationObserver(sync);
      observe.observe(modal,{attributes:true,attributeFilter:["open"]});
      const size=new ResizeObserver(refresh);
      size.observe(formats);size.observe(scene);
      void document.fonts.ready.then(()=>{if(!signal.aborted)refresh();});
      refresh();
      dispose=()=>{
        controller.abort();
        observe.disconnect();size.disconnect();pause();
        sphere.style.removeProperty("--shine");sphere.style.removeProperty("--sweep");
        for(const icon of marks.values()){
          icon.style.removeProperty("opacity");icon.style.removeProperty("translate");
        }
      };
    }
    reduced.addEventListener("change",mount);fine.addEventListener("change",mount);
    mount();
    return ()=>{reduced.removeEventListener("change",mount);fine.removeEventListener("change",mount);dispose();};
  },[]);
  return null;
}
