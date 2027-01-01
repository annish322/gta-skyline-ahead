// One set of filters for Explore and Projects, kept in the address so any view can be shared.
import {TOWERS,HOODS,DONE_S,BUILD_S,OK_S,PLAN_S} from './data.js';
import {$,$$,esc,KEY,hood,CITIES,catOf,num,plural} from './core.js';
export const BLANK={q:'',city:'',hood:'',status:'',type:'',height:'',homes:'',year:''},F={...BLANK,sort:'h',as:'photos'};
export const STAT=[['C','Under construction',BUILD_S],['A','Approved',OK_S],['P','Proposed',PLAN_S],['F','Completed',DONE_S]],TYPES=[['R','Residential'],['M','Mixed-use'],['C','Commercial']];
export const HMAX=300,UMAX=3000;
const YEARS=[...[...new Set(TOWERS.filter(d=>d.s!==DONE_S&&d.y).map(d=>d.y))].sort().map(y=>[String(y),'Expected '+y]),['none','No year published'],['20s','Finished 2020 to 2025'],['10s','Finished 2010 to 2019'],['old','Finished before 2010']];
const inYear=(d,k)=>k==='none'?!d.y:k==='old'?d.y<2010:k==='10s'?d.y>=2010&&d.y<2020:k==='20s'?d.y>=2020&&d.y<2026:d.y===+k;
export const words=q=>q.toLowerCase().split(/\s+/).filter(Boolean);
export function filtered(f=F){const w=words(f.q);
 return TOWERS.filter(d=>(!f.city||d.c===f.city)&&(!f.hood||d.hood===f.hood)&&(!f.status||f.status.includes(KEY[d.s]))&&(!f.type||f.type.includes(catOf(d)))&&(!f.height||d.h>=+f.height)&&(!f.homes||d.homes>=+f.homes)&&(!f.year||inYear(d,f.year))
  &&(!w.length||w.every(x=>(d.hay??=[d.n,d.a,d.c,d.d,d.r,d.t,d.w,d.type,d.ten,d.s,hood(d.hood).n].join(' ').toLowerCase()).includes(x))))}
// Older links carry a whole status or type name, or the map's own st= and use= lists
const ST={[DONE_S]:'F',[BUILD_S]:'C',[OK_S]:'A',[PLAN_S]:'P','Not started':'AP'},TY={Residential:'R','Mixed-use':'M',Office:'C',Hotel:'C',Commercial:'C'};
const only=(v,all)=>{const s=[...all].filter(k=>v.includes(k)).join('');return s.length===all.length?'':s};
export function readUrl(qs){const p=new URLSearchParams(qs);Object.assign(F,BLANK,{sort:'h',as:F.as});for(const [k,v] of p)if(k in F)F[k]=v;if(p.has('st'))F.status=p.get('st');if(p.has('use'))F.type=p.get('use');
 F.status=only(ST[F.status]??F.status,'CAPF');F.type=only(TY[F.type]??F.type,'RMC');for(const k of ['height','homes'])F[k]=+F[k]>0?String(Math.min(+F[k],k==='height'?HMAX:UMAX)):'';if(!CITIES.includes(F.city))F.city='';if(!hood(F.hood))F.hood='';if(!YEARS.some(y=>y[0]===F.year))F.year='';return p}
export const query=()=>{const p=new URLSearchParams();for(const k in F)if(F[k]&&!(k==='sort'&&F[k]==='h')&&!(k==='as'&&F[k]==='photos'))p.set(k,F[k]);return p};
export const clear=()=>Object.assign(F,BLANK),active=()=>Object.keys(BLANK).filter(k=>F[k]).length;
const opts=(all,L,v)=>`<option value="">${all}</option>`+L.map(([k,t])=>`<option value="${k}" ${k===v?'selected':''}>${t}</option>`).join('');
const hoodOpts=()=>opts('All',HOODS.filter(h=>!F.city||h.c===F.city).map(h=>[h.id,h.n]).sort((a,b)=>a[1].localeCompare(b[1])),F.hood);
const range=(k,t,max,step)=>`<label class="rg">${t}<output data-o="${k}"></output><input type="range" aria-label="${t}" name="${k}" min="0" max="${max}" step="${step}" value="${F[k]||0}"></label>`;
export const statusChips=()=>`<div class="tg" role="group" aria-label="Status">${STAT.map(([k,n])=>`<button type="button" data-tog="status" data-v="${k}"><span class="st ${k}">${n}</span></button>`).join('')}</div>`;
export const typeChips=()=>`<div class="tg" role="group" aria-label="Type">${TYPES.map(([k,n])=>`<button type="button" data-tog="type" data-v="${k}">${n}</button>`).join('')}</div>`;
export const place=()=>`<label>Municipality<select name="city">${opts('All of the GTA',CITIES.map(c=>[c,c]),F.city)}</select></label><label>Neighbourhood<select name="hood">${hoodOpts()}</select></label>`;
export const height=()=>range('height','Height',HMAX,10),homes=()=>range('homes','Homes',UMAX,50),year=()=>`<label>Completion<select name="year">${opts('Any year',YEARS,F.year)}</select></label>`;
const say={height:v=>+v?`${v} m and up`:'Any',homes:v=>+v?`${num(+v)} and up`:'Any'};
// Bring every control in line with F
export function show(root){for(const i of $$('[name]',root))if(i.name in F){if(i.name==='hood')i.innerHTML=hoodOpts();const v=i.type==='range'?F[i.name]||0:F[i.name];if(i.value!=v)i.value=v;if(i.type==='range'){i.style.setProperty('--v',v/i.max*100+'%');i.setAttribute('aria-valuetext',say[i.name](v))}}
 for(const o of $$('[data-o]',root))o.textContent=say[o.dataset.o](F[o.dataset.o]);for(const b of $$('[data-tog]',root))b.setAttribute('aria-pressed',F[b.dataset.tog].includes(b.dataset.v))}
export function wire(root,update,signal){root.addEventListener('input',e=>{const k=e.target.name;if(!(k in F))return;F[k]=e.target.type==='range'&&!+e.target.value?'':e.target.value;if(k==='city'&&F.hood&&F.city&&hood(F.hood).c!==F.city)F.hood='';if(k==='hood'&&F.hood)F.city=hood(F.hood).c;show(root);update(k)},{signal});
 root.addEventListener('click',e=>{const b=e.target.closest('[data-tog]');if(b){const k=b.dataset.tog,all=k==='status'?'CAPF':'RMC',s=F[k].includes(b.dataset.v)?F[k].replace(b.dataset.v,''):F[k]+b.dataset.v;F[k]=s.length===all.length?'':[...all].filter(x=>s.includes(x)).join('');show(root);update(k)}},{signal});show(root)}
// What is switched on, each one removable
export const tags=()=>Object.keys(BLANK).filter(k=>F[k]).map(k=>{const t={q:()=>`“${esc(F.q)}”`,city:()=>F.city,hood:()=>hood(F.hood).n,status:()=>STAT.filter(s=>F.status.includes(s[0])).map(s=>s[1]).join(', '),type:()=>TYPES.filter(s=>F.type.includes(s[0])).map(s=>s[1]).join(', '),height:()=>say.height(F.height),homes:()=>say.homes(F.homes)+' homes',year:()=>YEARS.find(y=>y[0]===F.year)[1]}[k]();return `<button type="button" class="ftag" data-off="${k}" aria-label="Remove filter: ${t.replace(/"/g,'')}">${t}<i aria-hidden="true">×</i></button>`}).join('');
