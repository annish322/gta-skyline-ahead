// Neighbourhoods: a visual index with search, a municipality filter and sorting
import {TOWERS,HOODS} from './data.js';
import {$,$$,main,esc,upcoming,sum,num,plural,CITIES,hoodCard} from './core.js';
const S={up:['Most on the way',(a,b)=>b.up-a.up||b.n-a.n],homes:['Most homes coming',(a,b)=>b.homes-a.homes||b.up-a.up],tall:['Tallest project',(a,b)=>b.h-a.h],name:['Name',(a,b)=>a.x.n.localeCompare(b.x.n)]};
export function neighbourhoods(_,qs,ctx){const q=new URLSearchParams(qs),A=HOODS.map(x=>{const L=TOWERS.filter(d=>d.hood===x.id),U=L.filter(upcoming);return {x,n:L.length,up:U.length,homes:sum(U,d=>d.homes),h:Math.max(0,...L.map(d=>d.h||0)),k:(x.n+' '+x.c+' '+L.map(d=>d.n).join(' ')).toLowerCase()}}),C=CITIES.filter(c=>HOODS.some(h=>h.c===c));
 let city=C.includes(q.get('city'))?q.get('city'):'',sort=S[q.get('sort')]?q.get('sort'):'up',w=q.get('q')||'';
 main.innerHTML=`<div class="in"><div class="pagehead phs"><div><h1>Neighbourhoods</h1><p class="lede">${HOODS.length} places where the GTA is building tall. Pick one to see what stands there, what is coming, and the transit around it.</p></div><a class="btn go" href="#/compare-areas">Compare two neighbourhoods</a></div>
<div class="fbar"><div class="fb1"><label class="fq"><span class="vh">Search neighbourhoods</span><input type="search" id="hq" value="${esc(w)}" placeholder="Neighbourhood, municipality or project" autocomplete="off"></label><label class="inl">Sort by<select id="hs">${Object.entries(S).map(([k,[n]])=>`<option value="${k}" ${k===sort?'selected':''}>${n}</option>`).join('')}</select></label></div>
<div class="tg" id="hc" role="group" aria-label="Municipality"><button data-c="">All of the GTA</button>${C.map(c=>`<button data-c="${c}">${c} <small>${HOODS.filter(h=>h.c===c).length}</small></button>`).join('')}</div></div><p id="hn" role="status" class="hn"></p><div id="hl"></div></div>`;
 const draw=()=>{const W=w.toLowerCase().trim().split(/\s+/).filter(Boolean),L=A.filter(a=>(!city||a.x.c===city)&&W.every(t=>a.k.includes(t))).sort(S[sort][1]);
  $$('#hc button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.c===city));$('#hn').innerHTML=`<b>${plural(L.length,'neighbourhood')}</b>${L.length?`, with ${plural(sum(L,a=>a.up),'project')} on the way`:''}`;
  $('#hl').innerHTML=L.length?`<ul class="hoods big">${L.map(a=>hoodCard(a.x)).join('')}</ul>`:'<div class="empty"><h2>No neighbourhood matches</h2><p class="soft">Try a municipality, or clear the search.</p><button class="btn" id="hx">Clear</button></div>';
  const p=new URLSearchParams();if(w)p.set('q',w);if(city)p.set('city',city);if(sort!=='up')p.set('sort',sort);const t=p.toString();ctx.sync('#/neighbourhoods'+(t?'?'+t:''))};
 $('#hq').addEventListener('input',e=>{w=e.target.value;draw()});$('#hs').addEventListener('change',e=>{sort=e.target.value;draw()});
 main.firstElementChild.addEventListener('click',e=>{const b=e.target.closest('#hc button');if(b){city=b.dataset.c;draw()}if(e.target.id==='hx'){w=city='';$('#hq').value='';draw();$('#hq').focus()}});draw();
 return {t:'Neighbourhoods',d:'Explore '+HOODS.length+' GTA neighbourhoods by photo, with the most important developments in each one.'}}
