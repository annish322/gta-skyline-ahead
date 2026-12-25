// Motion: page entrances, scroll reveals, sliding pills, counters. Decoration only.
// Nothing is hidden in CSS and waiting for this file, so a page without it, or with reduced motion on, simply shows everything.
import {$,$$,main} from './core.js';
const EASE='cubic-bezier(.16,1,.3,1)',calm=matchMedia('(prefers-reduced-motion:reduce)');
const play=(el,frames,o)=>calm.matches?null:el.animate(frames,{duration:700,easing:EASE,fill:'backwards',...o});
const rise=(el,i=0,y=16)=>play(el,{opacity:[0,1],transform:[`translateY(${y}px)`,'none']},{delay:Math.min(i,5)*60});

/* What moves when a page opens, what rises on scroll, and which bars draw themselves */
const HEAD='.pagehead>*,.ihero>*,.phero .in>div>*,.phero figure';
const RISE='.sect .head,.sect>h2,.now>*,.dgrid>li,.grid>li,.hoods>li,.split2>*,.mapteaser,.tools-g,.band .in>*,.fig,.rk>*,.doors>*,.rdr>*,.pairs>*,.firms>*,.impr>*,.yq>*';
const DRAW={'.hb .t':['inset(0 100% 0 0)','inset(0 -90px 0 0)'],'.vb .cs':['inset(100% 0 0 0)','inset(-20px 0 0 0)'],'.strip2 .bars':['inset(100% 0 0 0)','inset(-20px 0 0 0)']};
let io,counted=false;
function onScroll(){
 const draws=new Map();for(const k in DRAW)$$(k).forEach(el=>{if(!el.closest('.report'))draws.set(el,DRAW[k])});
 const rises=$$(RISE).filter(el=>!el.closest('.report')&&!el.parentElement.closest(RISE));
 let first=true;const o=io=new IntersectionObserver(E=>{let i=0;
  for(const e of E){if(!e.isIntersecting)continue;const el=e.target,clip=draws.get(el);o.unobserve(el);
   // The first report lists what is already on screen. That arrives with the page itself.
   if(clip)play(el,{clipPath:clip},{duration:900});else if(!first)rise(el,i++)}
  first=false},{rootMargin:'0px 0px 24px'});
 [...rises,...draws.keys()].forEach(el=>o.observe(el))}

/* Home figures count up once per visit, from half way so the digit count, and so the width, stays the same. The exact text goes back at the end. */
function count(el){const text=el.textContent,to=+text.replace(/\D/g,''),t0=performance.now();if(!to)return;
 const step=t=>{const p=Math.min(1,Math.max(0,t-t0)/1100);if(p===1||!el.isConnected){el.textContent=text;return}
  el.textContent=Math.round(to*(1-(1-p)**4/2)).toLocaleString('en-CA');requestAnimationFrame(step)};
 requestAnimationFrame(step)}

/* Called by the router once a page's content is in place. Going back shows the page as it was left, with only a short fade. */
export function enter(back){io?.disconnect();if(calm.matches||document.body.classList.contains('full'))return; // building the 3D model would stall a fade
 const home=$('.home');
 if(!home||back)play(main,{opacity:[0,1]},{duration:260,easing:'ease-out'});
 if(back)return;
 if(home){play($('.home h1'),{transform:['translateY(20px)','none']}); // never invisible: it can be the page's largest paint
  $$('.home .say p,.home .seek,.big3 a').forEach((el,i)=>rise(el,i,20));
  if(!counted){counted=true;play($('.still img'),{transform:['scale(1.05)','none']},{duration:1800});$$('.big3 .num').forEach(count)}}
 else $$(HEAD).forEach((el,i)=>rise(el,i,12));
 onScroll()}

/* The highlight of a segmented control slides to the option you pick */
const on=seg=>$('button[aria-pressed=true]',seg);let from=null;
document.addEventListener('click',e=>{const seg=e.target.closest?.('.seg'),b=seg&&on(seg);from=b?{seg,b,r:b.getBoundingClientRect()}:null},true);
document.addEventListener('click',()=>{const f=from;from=null;if(!f||!f.seg.isConnected)return;const b=on(f.seg);if(!b||b===f.b)return;
 const r=b.getBoundingClientRect();if(!r.width)return;
 play(b,{transform:[`translate(${f.r.left-r.left}px,${f.r.top-r.top}px) scaleX(${f.r.width/r.width})`,'none']},{pseudoElement:'::before',duration:380})});

/* Photos fade in the first time they load, not when a filter redraws a card */
const seen=new Set();
document.addEventListener('load',e=>{const i=e.target;if(i.tagName!=='IMG'||!i.closest('.shot,.lead,.gal1,.th')||seen.has(i.src))return;seen.add(i.src);play(i,{opacity:[0,1]},{duration:450,easing:'ease-out'})},true);
