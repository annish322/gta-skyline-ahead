// Saved items: tracked towers (p), growth areas (h), municipalities (c), project records (r), any area by scope (a), searches (q), area comparisons (m), networks and corridors (n), bookmarked pages (b) and simulator scenarios (s). Kept in this browser only, with a copy of the
// record as it stood when saved, so a later visit can show what changed. Nothing is sent anywhere.
import {TOWERS,HOODS,byId} from './data.js';
import {ASOF} from './data/asof.js';
import {esc,KEY,hood,status,size,due,place,plural,num,sum,upcoming,CITIES,slug,VERIFIED} from './core.js';

export const REC='raqmnbs';const KEYN='gsaWatch';let mem=null;
const blank=()=>({p:{},h:{},c:{},r:{},a:{},q:{},m:{},n:{},b:{},s:{}});export const ok={m:i=>i.split('|').length>1&&i.split('|').length<5&&i.split('|').every(x=>x==='gta'||ok.a(x)),p:i=>byId.has(i),h:i=>!!hood(i),c:i=>CITIES.includes(i),r:i=>/^[A-Z][\w.-]{3,60}$/.test(i),a:i=>/^(city|nb|dist|hood|near|line|cor|ids):.{1,400}$/.test(i),q:i=>i.length<600,n:i=>/^(transit|infrastructure|corridors)\/[\w.-]{1,60}$/.test(i),b:i=>/^#\/[^\s<>"]{1,600}$/.test(i),s:i=>/^at=[^\s<>"]{5,400}$/.test(i)};
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{};
function read(){if(mem)return mem;const o=blank();try{const j=obj(JSON.parse(localStorage.getItem(KEYN)));for(const k in o)for(const [i,v] of Object.entries(obj(j[k])))if(ok[k](i)&&v&&typeof v==='object')o[k][i]=v}catch{}return mem=o}
function write(){try{localStorage.setItem(KEYN,JSON.stringify(mem))}catch{}dispatchEvent(new Event('watch'))}
addEventListener('storage',e=>{if(e.key===KEYN){mem=null;dispatchEvent(new Event('watch'))}});

const FIELDS=[['s','Status',v=>v],['h','Height',v=>v?Math.round(v)+' m':'not published'],['f','Storeys',v=>v||'not published'],['homes','Homes',v=>v?num(v):'not published'],['y','Completion year',v=>v||'not published']];
const snapP=d=>Object.fromEntries(FIELDS.map(([k])=>[k,d[k]||0])),listOf=(k,i)=>TOWERS.filter(d=>k==='h'?d.hood===i:d.c===i),snapL=(k,i)=>Object.fromEntries(listOf(k,i).map(d=>[d.id,KEY[d.s]]));
// Records, areas and searches remember only the date of the data they were saved from. What changed since then is read from the change log.
export const take=(k,i,x={})=>REC.includes(k)?{on:ASOF,...x}:{on:VERIFIED,v:k==='p'?snapP(byId.get(i)):snapL(k,i)};
export const all=()=>read();
export function put(k,i,x){if(!ok[k]?.(i))return;const f=read()[k][i]?.f;read()[k][i]={...take(k,i,x),...(f&&{f})};write()}
// Folders are a name on each saved item, so removing the last item removes the folder
export const FOLD=40;export function file(k,i,name){const v=read()[k][i],f=String(name||'').trim().slice(0,FOLD);if(!v)return;if(f)v.f=f;else delete v.f;write()}
export const folders=()=>[...new Set(Object.values(read()).flatMap(o=>Object.values(o)).map(v=>v.f).filter(x=>typeof x==='string'&&x))].sort((a,b)=>a.localeCompare(b));
export const saveSearch=(name,q,L)=>put('q',q,{name,n:L.length});
export function drop(k,i){delete read()[k][i];write()}
export function mark(){const w=read();for(const k in w)for(const i in w[k])w[k][i]={...w[k][i],...take(k,i)};write()}
export const has=(k,i)=>!!read()[k][i],count=()=>Object.values(read()).reduce((n,o)=>n+Object.keys(o).length,0);
export function toggle(k,i){const w=read();if(w[k][i])delete w[k][i];else if(ok[k](i))w[k][i]=take(k,i);write();return has(k,i)}
const LABEL=on=>on?'Saved':'Save';
export const saveBtn=(k,i,c='btn')=>`<button class="${c} wsv" data-save="${k}:${esc(i)}" aria-pressed="${has(k,i)}" title="Keep this in your workspace">${LABEL(has(k,i))}</button>`;
export const refresh=(root=document)=>root.querySelectorAll('[data-save]').forEach(b=>{const [k,...i]=b.dataset.save.split(':'),on=has(k,i.join(':'));b.setAttribute('aria-pressed',on);b.textContent=LABEL(on)});
document.addEventListener('click',e=>{const b=e.target.closest('[data-save]');if(b){const [k,...i]=b.dataset.save.split(':');toggle(k,i.join(':'))}});
addEventListener('watch',()=>refresh());
// A bookmark keeps the address of the page as it stands, filters included, and its title
const page=()=>location.hash||'#/',marks=()=>document.querySelectorAll('[data-bm]').forEach(b=>{const on=has('b',page());b.setAttribute('aria-pressed',on);b.textContent=on?'Bookmarked':'Bookmark'});
document.addEventListener('click',e=>{if(e.target.closest('[data-bm]')){const i=page();has('b',i)?drop('b',i):put('b',i,{name:document.title.split(' | ')[0].split(' · ')[0]})}});for(const t of ['watch','hashchange','page'])addEventListener(t,marks);

// What differs between the saved copy and today's records
export function changed(k,i,was){if(k==='p'){const d=snapP(byId.get(i));return FIELDS.filter(([f])=>(was[f]||0)!==d[f]).map(([f,n,t])=>`${n}: ${t(was[f])}, now ${t(d[f])}`)}
 const now=snapL(k,i),o=[];for(const [id,s] of Object.entries(now)){const d=byId.get(id);if(!was[id])o.push(`New on our list: <a href="#/tower/${id}">${esc(d.n)}</a>`);else if(was[id]!==s)o.push(`<a href="#/tower/${id}">${esc(d.n)}</a> is now ${d.s.toLowerCase()}`)}
 const gone=Object.keys(was).filter(id=>!now[id]).length;if(gone)o.push(`${plural(gone,'project')} no longer listed`);return o}

export const TITLES={p:'Projects',h:'Neighbourhoods',c:'Municipalities'};
export const row=(k,i,ex)=>{let n,u,sub;if(k==='p'){const d=byId.get(i);n=d.n;u='#/tower/'+i;sub=`${status(d)} ${size(d)}. ${place(d)}. ${due(d)}`}else{const L=listOf(k,i),U=L.filter(upcoming),h=sum(U,d=>d.homes);n=k==='h'?hood(i).n:i;u=k==='h'?'#/neighbourhood/'+i:'#/municipality/'+slug(i);sub=`${plural(U.length,'project')} on the way${h?`, ${num(h)} homes where published`:''}`}
 return `<li><div><h3><a href="${u}">${esc(n)}</a></h3><p>${sub}</p>${ex?ex.length?`<ul class="wch">${ex.map(t=>`<li>${t}</li>`).join('')}</ul>`:'':''}</div>${saveBtn(k,i,'btn sm')}</li>`};
