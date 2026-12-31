// Watchlist: projects, neighbourhoods and municipalities a visitor saves. Kept in this browser only, with a copy of the
// record as it stood when saved, so a later visit can show what changed. Nothing is sent anywhere.
import {TOWERS,HOODS,byId} from './data.js';
import {$,main,esc,KEY,hood,status,size,due,place,plural,num,sum,upcoming,CITIES,slug,save,csv,VERIFIED} from './core.js';

const KEYN='gsaWatch';let mem=null;
const blank=()=>({p:{},h:{},c:{}}),ok={p:i=>byId.has(i),h:i=>!!hood(i),c:i=>CITIES.includes(i)};
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{};
function read(){if(mem)return mem;const o=blank();try{const j=obj(JSON.parse(localStorage.getItem(KEYN)));for(const k in o)for(const [i,v] of Object.entries(obj(j[k])))if(ok[k](i)&&v&&typeof v==='object')o[k][i]=v}catch{}return mem=o}
function write(){try{localStorage.setItem(KEYN,JSON.stringify(mem))}catch{}dispatchEvent(new Event('watch'))}
addEventListener('storage',e=>{if(e.key===KEYN){mem=null;dispatchEvent(new Event('watch'))}});

const FIELDS=[['s','Status',v=>v],['h','Height',v=>v?Math.round(v)+' m':'not published'],['f','Storeys',v=>v||'not published'],['homes','Homes',v=>v?num(v):'not published'],['y','Completion year',v=>v||'not published']];
const snapP=d=>Object.fromEntries(FIELDS.map(([k])=>[k,d[k]||0])),listOf=(k,i)=>TOWERS.filter(d=>k==='h'?d.hood===i:d.c===i),snapL=(k,i)=>Object.fromEntries(listOf(k,i).map(d=>[d.id,KEY[d.s]]));
const take=(k,i)=>({on:VERIFIED,v:k==='p'?snapP(byId.get(i)):snapL(k,i)});
export const has=(k,i)=>!!read()[k][i],count=()=>Object.values(read()).reduce((n,o)=>n+Object.keys(o).length,0);
export function toggle(k,i){const w=read();if(w[k][i])delete w[k][i];else if(ok[k](i))w[k][i]=take(k,i);write();return has(k,i)}
const LABEL=on=>on?'Saved':'Save';
export const saveBtn=(k,i,c='btn')=>`<button class="${c} wsv" data-save="${k}:${esc(i)}" aria-pressed="${has(k,i)}" title="Keep this on your watchlist">${LABEL(has(k,i))}</button>`;
export const refresh=(root=document)=>root.querySelectorAll('[data-save]').forEach(b=>{const [k,...i]=b.dataset.save.split(':'),on=has(k,i.join(':'));b.setAttribute('aria-pressed',on);b.textContent=LABEL(on)});
document.addEventListener('click',e=>{const b=e.target.closest('[data-save]');if(b){const [k,...i]=b.dataset.save.split(':');toggle(k,i.join(':'))}});
addEventListener('watch',()=>refresh());

// What differs between the saved copy and today's records
export function changed(k,i,was){if(k==='p'){const d=snapP(byId.get(i));return FIELDS.filter(([f])=>(was[f]||0)!==d[f]).map(([f,n,t])=>`${n}: ${t(was[f])}, now ${t(d[f])}`)}
 const now=snapL(k,i),o=[];for(const [id,s] of Object.entries(now)){const d=byId.get(id);if(!was[id])o.push(`New on our list: <a href="#/tower/${id}">${esc(d.n)}</a>`);else if(was[id]!==s)o.push(`<a href="#/tower/${id}">${esc(d.n)}</a> is now ${d.s.toLowerCase()}`)}
 const gone=Object.keys(was).filter(id=>!now[id]).length;if(gone)o.push(`${plural(gone,'project')} no longer listed`);return o}

const TITLES={p:'Projects',h:'Neighbourhoods',c:'Municipalities'};
const row=(k,i,ex)=>{let n,u,sub;if(k==='p'){const d=byId.get(i);n=d.n;u='#/tower/'+i;sub=`${status(d)} ${size(d)}. ${place(d)}. ${due(d)}`}else{const L=listOf(k,i),U=L.filter(upcoming),h=sum(U,d=>d.homes);n=k==='h'?hood(i).n:i;u=k==='h'?'#/neighbourhood/'+i:'#/municipality/'+slug(i);sub=`${plural(U.length,'project')} on the way${h?`, ${num(h)} homes where published`:''}`}
 return `<li><div><h3><a href="${u}">${esc(n)}</a></h3><p>${sub}</p>${ex?ex.length?`<ul class="wch">${ex.map(t=>`<li>${t}</li>`).join('')}</ul>`:'':''}</div>${saveBtn(k,i,'btn sm')}</li>`};

export function watchlist(_,qs,ctx){const q=new URLSearchParams(qs),sh=Object.fromEntries(['p','h','c'].map(k=>[k,(q.get(k)||'').split(',').filter(i=>i&&ok[k](i))])),shared=['p','h','c'].some(k=>sh[k].length);
 const link=()=>{const w=read(),p=new URLSearchParams();for(const k in w){const L=Object.keys(w[k]);if(L.length)p.set(k,L.join(','))}return location.href.split('#')[0]+'#/watchlist?'+p.toString().replace(/%2C/g,',')};
 const draw=()=>{const w=read(),n=count(),X=Object.fromEntries(Object.entries(w).map(([k,o])=>[k,Object.entries(o).map(([i,v])=>[i,changed(k,i,obj(v.v)),v.on])])),news=Object.values(X).flat().filter(x=>x[1].length).length;
  if(shared){main.innerHTML=`<div class="in"><div class="pagehead"><h1>A shared list</h1><p class="lede">Someone shared these places and projects with you. Saving them adds to your own watchlist in this browser.</p><div class="btns"><button class="btn go" id="wall">Save all of them</button><a class="btn" href="#/watchlist">Open my watchlist</a></div></div>${['p','h','c'].filter(k=>sh[k].length).map(k=>`<section class="fig"><h2>${TITLES[k]}</h2><ul class="wl">${sh[k].map(i=>row(k,i)).join('')}</ul></section>`).join('')}</div>`;
   $('#wall').addEventListener('click',()=>{const w=read();for(const k in sh)for(const i of sh[k])w[k][i]??=take(k,i);write();ctx.go('#/watchlist')});return}
  main.innerHTML=`<div class="in"><div class="pagehead"><h1>Watchlist</h1><p class="lede">${n?`${plural(n,'saved item')}. ${news?`${plural(news,'has','have')} changed since you saved ${news===1?'it':'them'}.`:'Nothing has changed in our records since you saved them.'}`:'Save projects and places to come back to. When our records change, this page shows what is different.'}</p>
<div class="btns">${n?`<button class="btn go" id="wcp">Copy a link to this list</button>${Object.keys(w.p).length?'<button class="btn" id="wdl">Download projects (CSV)</button>':''}${news?'<button class="btn" id="wrd">Mark changes as read</button>':''}`:'<a class="btn go" href="#/developments">Browse projects</a><a class="btn" href="#/neighbourhoods">Browse neighbourhoods</a>'}</div>
<p class="note">Your list stays in this browser. It does not follow you to another device, and we cannot send alerts. Records were last checked ${VERIFIED}.</p></div>
${n?['p','h','c'].filter(k=>X[k].length).map(k=>`<section class="fig"><h2>${TITLES[k]}</h2><ul class="wl">${X[k].sort((a,b)=>b[1].length-a[1].length).map(([i,c])=>row(k,i,c)).join('')}</ul></section>`).join(''):`<section class="fig"><h2>How to add something</h2><p class="soft">Use the Save button on any project, neighbourhood or municipality page.</p></section>`}</div>`;
  $('#wcp')?.addEventListener('click',async e=>{const b=e.target;try{await navigator.clipboard.writeText(link());b.textContent='Link copied'}catch{prompt('Copy this link',link())}});
  $('#wdl')?.addEventListener('click',()=>save('watchlist.csv',csv(Object.keys(read().p).map(i=>byId.get(i)))));
  $('#wrd')?.addEventListener('click',()=>{const w=read();for(const k in w)for(const i in w[k])w[k][i]=take(k,i);write()})};
 draw();if(!shared)addEventListener('watch',draw,{signal:ctx.signal});
 return {t:shared?'A shared list':'Watchlist',d:'Projects, neighbourhoods and municipalities you are following across the GTA, and what changed since you saved them.'}}
