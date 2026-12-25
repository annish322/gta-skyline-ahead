// Search box: one list grouped by kind. Places, projects, transit, stations, reports and municipal planning files.
import {TOWERS,HOODS,STATIONS} from './data.js';
import {$,esc,hood,size,CITIES,STOPS} from './core.js';
import {INFRA} from './infra.js';
import {official,OS} from './kit.js';
let base,addr;
const G=['Municipalities','Neighbourhoods','Projects','Transit and infrastructure','Reports','Stations','Planning files'];
const REPORTS=[['gta','GTA Development Overview'],['highrise','Toronto High-Rise Report'],['muni','Municipal Development Comparison'],['tod','Transit-Oriented Development Report'],['outlook','Construction and Infrastructure Outlook']];
const index=()=>base??=[...CITIES.map(c=>({n:c,g:0,s:'All tracked projects',u:'#/developments?city='+encodeURIComponent(c)})),...HOODS.map(h=>({n:h.n,g:1,s:h.c,u:'#/neighbourhood/'+h.id})),...TOWERS.map(d=>({n:d.n,g:2,s:`${size(d)}, ${hood(d.hood).n}`,u:'#/tower/'+d.id,x:[d.c,d.a,d.d,d.r].join(' ')})),...INFRA.map(i=>({n:i.n,g:3,s:`${i.mode}, ${i.s.toLowerCase()}`,u:'#/transit/'+i.id,x:i.c.join(' ')})),
 ...REPORTS.map(([k,n])=>({n,g:4,s:'Report with PDF',u:'#/reports?kind='+k,x:k==='muni'||k==='gta'?CITIES.join(' '):k==='outlook'?'':'Toronto'})),...CITIES.map(c=>({n:c+' development report',g:4,s:'Built from current data',u:'#/reports?scope='+encodeURIComponent('city:'+c)})),...HOODS.map(h=>({n:h.n+' report',g:4,s:h.c,u:'#/reports?scope=hood:'+h.id,low:1})),
 ...STOPS.map(([i,n])=>({n:n+' station',g:5,s:'See what is planned nearby',u:`#/map?at=${STATIONS[i][2]},${STATIONS[i][3]}&label=${encodeURIComponent(n+' station')}`}))].map(e=>({...e,l:e.n.toLowerCase(),h:(e.n+' '+e.s+' '+(e.x||'')).toLowerCase()}));
const addresses=()=>addr?Promise.resolve(addr):official().then(O=>addr=O.rows.map(r=>({n:r.a,g:6,s:r.c+', '+OS[r.s].toLowerCase(),u:'#/record/'+encodeURIComponent(r.id),l:r.a.toLowerCase(),h:r.a.toLowerCase()}))).catch(()=>[]);
const rank=(L,q)=>{const W=q.toLowerCase().split(/\s+/).filter(Boolean);return L.filter(e=>W.every(w=>e.h.includes(w))).map(e=>({...e,v:(e.l===q.toLowerCase()?9:0)+(e.l.startsWith(W[0])?6:e.l.includes(W[0])?3:0)-(e.low?2:0)})).sort((a,b)=>b.v-a.v||a.n.length-b.n.length)};
// Best group first; three rows each, or more when only one or two kinds match
const grouped=R=>{const M=G.map((t,g)=>({t,g,L:R.filter(e=>e.g===g)})).filter(x=>x.L.length).sort((a,b)=>b.L[0].v-a.L[0].v||a.g-b.g),k=M.length>3?3:M.length>1?4:7;return M.map(x=>({...x,all:x.L.length,L:x.L.slice(0,x.g===0?2:k)}))};
let uid=0;
export function finder(form,go,signal){const inp=$('input',form),box=document.createElement('ul'),id='sug'+uid++;box.id=id;box.className='sug';box.hidden=true;box.setAttribute('role','listbox');box.setAttribute('aria-label','Search results');form.append(box);
 for(const [k,v] of [['role','combobox'],['aria-autocomplete','list'],['aria-controls',id],['aria-expanded','false']])inp.setAttribute(k,v);inp.autocomplete='off';let L=[],M=[],at=-1,turn=0,q='';
 const close=()=>{box.hidden=true;at=-1;inp.setAttribute('aria-expanded','false');inp.removeAttribute('aria-activedescendant')};
 const paint=()=>{let i=0;L=[];const rows=M.map(m=>`<li class="sgh" role="presentation">${m.t}${m.all>m.L.length?`<small>${m.all}</small>`:''}</li>`+m.L.map(e=>{L.push(e);const k=i++;return `<li role="option" id="${id}-${k}" aria-selected="${k===at}" data-i="${k}"><b>${esc(e.n)}</b><small>${esc(e.s||'')}</small></li>`}).join('')+(m.g===2&&m.all>m.L.length?(()=>{L.push({u:'#/developments?q='+encodeURIComponent(q)});const k=i++;return `<li role="option" class="sga" id="${id}-${k}" aria-selected="${k===at}" data-i="${k}"><b>See all ${m.all} projects</b></li>`})():'')).join('');
  box.innerHTML=rows||`<li class="sgn" role="presentation">Nothing matches “${esc(q)}”. Try a street, a building, a municipality or a transit line.</li>`;box.hidden=false;inp.setAttribute('aria-expanded','true');at>=0?(inp.setAttribute('aria-activedescendant',id+'-'+at),$('#'+id+'-'+at)?.scrollIntoView({block:'nearest'})):inp.removeAttribute('aria-activedescendant')};
 const look=()=>{q=inp.value.trim();const me=++turn;at=-1;if(q.length<2){L=[];M=[];return close()}const R=rank(index(),q);M=grouped(R);if(R.length||q.length<4)paint();if(q.length>3&&R.length<40)addresses().then(A=>{if(me!==turn||document.activeElement!==inp)return;M=grouped([...R,...rank(A,q)]);paint()})};
 const pick=e=>{close();inp.value='';turn++;go(e.u)},o={signal};
 inp.addEventListener('input',look,o);inp.addEventListener('focus',look,o);inp.addEventListener('blur',()=>setTimeout(close,150),o);
 inp.addEventListener('keydown',e=>{if(e.key==='Escape')return close();const d={ArrowDown:1,ArrowUp:-1}[e.key];if(d&&L.length){e.preventDefault();at=(at+d+L.length+(at<0&&d<0?1:0))%L.length;paint()}},o);
 box.addEventListener('pointerdown',e=>{e.preventDefault();const li=e.target.closest('[data-i]');if(li)pick(L[li.dataset.i])},o);
 form.addEventListener('submit',e=>{e.preventDefault();q=inp.value.trim();if(at>=0)return pick(L[at]);if(L.length&&L[0].l?.startsWith(q.toLowerCase()))return pick(L[0]);if(!q)return go('#/developments');if(!M.length&&!rank(index(),q).length){M=[];paint();return}close();inp.value='';go('#/developments?q='+encodeURIComponent(q))},o)}
