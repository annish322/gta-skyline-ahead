// Search box with suggestions: projects, neighbourhoods, stations, infrastructure, municipalities and addresses in the municipal files.
import {TOWERS,HOODS,STATIONS} from './data.js';
import {$,esc,hood,size,CITIES,STOPS} from './core.js';
import {INFRA} from './infra.js';
import {official,OS} from './kit.js';
let base,addr;
const index=()=>base??=[...HOODS.map(h=>({n:h.n,k:'Neighbourhood',s:h.c,u:'#/neighbourhood/'+h.id,w:3})),...CITIES.map(c=>({n:c,k:'Municipality',s:'All projects',u:'#/developments?city='+encodeURIComponent(c),w:4})),...TOWERS.map(d=>({n:d.n,k:'Project',s:size(d)+', '+hood(d.hood).n,u:'#/tower/'+d.id,x:[d.a,d.d,d.r].join(' '),w:2})),...INFRA.map(i=>({n:i.n,k:'Infrastructure',s:i.s,u:'#/transit/'+i.id,w:3})),...STOPS.map(([i,n])=>({n:n+' station',k:'Station',s:'What is planned nearby',u:`#/map?at=${STATIONS[i][2]},${STATIONS[i][3]}&label=${encodeURIComponent(n+' station')}`,w:1}))].map(e=>({...e,l:e.n.toLowerCase(),h:(e.n+' '+e.s+' '+(e.x||'')).toLowerCase()}));
const addresses=()=>addr?Promise.resolve(addr):official().then(O=>addr=O.rows.map(r=>({n:r.a,k:'Planning file',s:r.c+', '+OS[r.s].toLowerCase(),u:'#/record/'+encodeURIComponent(r.id),l:r.a.toLowerCase(),h:r.a.toLowerCase(),w:0}))).catch(()=>[]);
const rank=(L,q)=>{const W=q.toLowerCase().split(/\s+/).filter(Boolean);return L.filter(e=>W.every(w=>e.h.includes(w))).map(e=>({e,s:(e.l.startsWith(W[0])?6:e.l.includes(W[0])?3:0)+(e.l===q.toLowerCase()?9:0)+e.w})).sort((a,b)=>b.s-a.s||a.e.n.length-b.e.n.length).map(x=>x.e)};
let uid=0;
export function finder(form,go,signal){const inp=$('input',form),box=document.createElement('ul'),id='sug'+uid++;box.id=id;box.className='sug';box.hidden=true;box.setAttribute('role','listbox');form.append(box);
 for(const [k,v] of [['role','combobox'],['aria-autocomplete','list'],['aria-controls',id],['aria-expanded','false']])inp.setAttribute(k,v);inp.autocomplete='off';let L=[],at=-1,turn=0;
 const close=()=>{box.hidden=true;at=-1;inp.setAttribute('aria-expanded','false');inp.removeAttribute('aria-activedescendant')};
 const paint=()=>{box.innerHTML=L.map((e,i)=>`<li role="option" id="${id}-${i}" aria-selected="${i===at}" data-i="${i}"><span class="kd">${e.k}</span><b>${esc(e.n)}</b><small>${esc(e.s||'')}</small></li>`).join('');box.hidden=!L.length;inp.setAttribute('aria-expanded',!!L.length);at>=0?inp.setAttribute('aria-activedescendant',id+'-'+at):inp.removeAttribute('aria-activedescendant')};
 const look=()=>{const q=inp.value.trim(),me=++turn;at=-1;if(q.length<2){L=[];return close()}L=rank(index(),q).slice(0,7);paint();if(q.length>3&&L.length<7)addresses().then(A=>{if(me!==turn||document.activeElement!==inp)return;L=[...L,...rank(A,q)].slice(0,8);paint()})};
 const pick=e=>{close();inp.value='';turn++;go(e.u)},o={signal};
 inp.addEventListener('input',look,o);inp.addEventListener('focus',look,o);inp.addEventListener('blur',()=>setTimeout(close,150),o);
 inp.addEventListener('keydown',e=>{if(e.key==='Escape')return close();const d={ArrowDown:1,ArrowUp:-1}[e.key];if(d&&L.length){e.preventDefault();at=(at+d+L.length+(at<0&&d<0?1:0))%L.length;paint()}},o);
 box.addEventListener('pointerdown',e=>{const li=e.target.closest('[data-i]');if(li){e.preventDefault();pick(L[li.dataset.i])}},o);
 form.addEventListener('submit',e=>{e.preventDefault();const q=inp.value.trim();if(at>=0)return pick(L[at]);if(L.length&&(L[0].l===q.toLowerCase()||L[0].l.startsWith(q.toLowerCase())))return pick(L[0]);close();inp.value='';go('#/developments'+(q?'?q='+encodeURIComponent(q):''))},o)}