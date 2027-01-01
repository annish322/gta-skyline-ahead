// Pieces shared by the research pages: status and evidence labels, place names, metric tiles, charts and definitions.
import {esc,num,CITIES} from './core.js';
import {HOODS} from './data.js';
import {STATUS,BASIS,METRICS,USES,REGISTRY,SRCS,LOADED,ASOF,complete,label,colour,datasets,byStage} from './records.js';
// One set of line icons for sections and figures
const ICON={web:'M12 9a3 3 0 1 0 0 6a3 3 0 0 0 0-6M5 4l4.700 5.700M19 4l-4.700 5.700M5 20l4.700-5.700M19 20l-4.700-5.700',clock:'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18M12 7v5l3.500 2',dial:'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',cube:'M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9',crane:'M6 21V4h12M6 8h9M10 4v4M18 4v6M16 13h4v3h-4zM3 21h9',train:'M7 4h10a2 2 0 0 1 2 2v8a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V6a2 2 0 0 1 2-2zM5 11h14M8.500 14h.1M15.500 14h.1M9 17l-2 4M15 17l2 4',layers:'M12 3l9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5',homes:'M3 21V11l5-4 5 4v10zM13 21V6l4-3 4 3v15zM7 21v-5h2v5M17 9h.1M17 13h.1',page:'M6 3h8l5 5v13H6zM14 3v5h5M9 13h7M9 17h7',scale:'M12 4v16M8 20h8M5 7h14M5 7l-3 7h6zM19 7l-3 7h6z',save:'M6 3h12v18l-6-4-6 4z',build:'M5 21V5h8v16M13 10h6v11M3 21h18M8 9h2M8 13h2M8 17h2M16 14h.1M16 17h.1'};
export const icon=k=>`<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICON[k]}"/></svg>`;
export const NA='<span class="na">Not available</span>';
export const day=s=>s?new Date(s+'T12:00').toLocaleDateString('en-CA',{year:'numeric',month:'short',day:'numeric'}):'';
export const chip=p=>`<span class="st ${colour(p.std)} s-${p.std}" title="${esc(STATUS[p.std][1])}">${label(p.std)}</span>`;
export const basis=(b,t)=>`<span class="bs b-${b}" title="${esc(BASIS[b][1])}">${t||BASIS[b][0]}</span>`;
// A figure with its basis. Official figures stay plain; anything weaker is marked
export const val=(f,u='')=>f.v==null?NA:`${typeof f.v==='number'?num(f.v):esc(f.v)}${u}${f.b==='src'?'':' '+basis(f.b,{rep:'reported',calc:'derived'}[f.b])}`;
export const link=(p,t)=>`<a href="${p.href}">${esc(t||p.name)}</a>`;
export const facts=p=>{const c=complete(p);return `<span class="cm" title="${c.miss.length?'Missing: '+esc(c.miss.join(', ').toLowerCase()):'Nothing missing'}"><i style="--w:${c.have/c.of*100}%"></i>${c.have} of ${c.of}</span>`};
export const tile=(k,L,o={})=>{const m=METRICS[k],v=m.f(L),of=m.of?.(L);return `<div class="mt1"><b class="num">${o.na?'–':num(v)}${of!=null?`<small> of ${num(of)}</small>`:''}</b><span>${m.n}</span>${o.na?`<small>${o.na}</small>`:''}</div>`};
// Every number on a page can be looked up under it
export const defs=(K,L)=>`<details class="defs"><summary>What these figures mean and miss</summary><dl>${K.map(k=>{const m=METRICS[k];return `<div><dt>${m.n}</dt><dd>${m.def} <span class="soft">${m.how} ${m.lim}</span></dd></div>`}).join('')}</dl></details>`;
export const cite=(L,x='')=>`<p class="srcline">Source: ${datasets(L).map(k=>`<a href="${REGISTRY[k].page}">${REGISTRY[k].name}</a>, ${REGISTRY[k].provider}`).join('; ')}. Municipal files loaded ${LOADED}.${x?' '+x:''} <a href="#/methodology">Method</a></p>`;
export const bar=(rows,{unit='',max}={})=>{max||=Math.max(1,...rows.map(r=>r[1]));return `<div class="hb">${rows.map(([n,v,h,k='N',note])=>`<div class="r"><span class="l">${h?`<a href="${h}">${esc(n)}</a>`:esc(n)}</span><span class="t"><i class="${k}" style="flex:0 0 calc(${v/max*100}% - 2px)" tabindex="0" data-tip="${esc(n)}|${num(v)}${unit}${note?', '+esc(note):''}"></i><b>${num(v)}${unit}</b></span></div>`).join('')}</div>`};
export const cols=(rows,{unit='',every=1,k='N'}={})=>{const m=Math.max(1,...rows.map(r=>r[1])),p=10**Math.floor(Math.log10(m)),r=m/p,top=(r<=1?1:r<=2?2:r<=5?5:10)*p;return `<div class="vb"><div class="ax">${[1,.5,0].map(f=>`<span style="bottom:${f*100}%">${num(top*f)}</span>`).join('')}</div><div class="cs">${rows.map(([n,v],i)=>`<div class="c"><span class="s">${v?`<i class="${k}" style="height:${v/top*100}%" tabindex="0" data-tip="${esc(n)}|${num(v)} ${unit}"></i>`:''}</span><small>${i%every?'':n}</small></div>`).join('')}</div></div>`};
export const tbl=(head,rows,c='')=>`<div class="tw"><table class="${c}"><thead><tr>${head.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map((v,i)=>i?`<td>${v??NA}</td>`:`<th scope="row">${v}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
export const asTable=(h,r)=>`<details class="asT"><summary>View as a table</summary>${tbl(h,r)}</details>`;
export const stages=(L,to)=>bar(byStage(L).map(([s,l])=>[label(s),l.length,to?.(s),colour(s)]),{unit:''});
export const crumbs=L=>`<nav class="crumbs" aria-label="Breadcrumb"><ol>${L.map(([t,u])=>`<li ${u?'':'aria-current="page"'}>${u?`<a href="${u}">${esc(t)}</a>`:esc(t)}</li>`).join('')}</ol></nav>`;
// Place menu. value = scope string
export const YORK=['Aurora','Newmarket','King','East Gwillimbury','Whitchurch-Stouffville','Georgina'];
export const DISTS=['Downtown Toronto','Old Toronto','North York','Scarborough','Etobicoke','York','East York','North York Centre Plan area','Scarborough Centre Plan area','Etobicoke Centre Plan area','Yonge-Eglinton Plan area'];
export const places=(sel,nb,{any='Whole GTA',extra=[]}={})=>{const o=(v,t)=>`<option value="${esc(v)}" ${v===sel?'selected':''}>${esc(t)}</option>`;return `${any!=null?o('gta',any):''}${extra.map(([v,t])=>o(v,t)).join('')}<optgroup label="Municipalities">${[...CITIES,...YORK].map(c=>o('city:'+c,c)).join('')}</optgroup><optgroup label="Toronto districts">${DISTS.map(n=>o('dist:'+n,n)).join('')}</optgroup><optgroup label="Growth areas">${[...HOODS].sort((a,b)=>a.n.localeCompare(b.n)).map(h=>o('hood:'+h.id,h.n+(h.n.includes(h.c)?'':', '+h.c))).join('')}</optgroup><optgroup label="Toronto neighbourhoods">${nb.map(n=>o('nb:'+n,n)).join('')}</optgroup>`};
export const placeName=v=>{const i=v.indexOf(':'),k=v.slice(0,i),x=v.slice(i+1);return k==='hood'?HOODS.find(h=>h.id===x)?.n:k==='near'?x.split(',').slice(3).join(',')||'Selected site':k==='cor'?x.split('-').map(w=>w[0].toUpperCase()+w.slice(1)).join(' ')+' corridor':x||'Whole GTA'};
export const wait=t=>`<div class="in pagehead" role="status"><p class="soft">${t}</p></div>`;
export const failed=(e,main)=>{console.error(e);main.innerHTML='<div class="in pagehead"><h1>The records did not load</h1><p class="lede">Check your connection and reload the page.</p></div>'};
export {ASOF,LOADED};
