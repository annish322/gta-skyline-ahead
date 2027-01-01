// How places and projects relate: every node, and the rule that links two of them. No page code here.
// A link is only ever a distance, a shared boundary or a name both records carry. Nothing is guessed.
import {TOWERS,HOODS,STATIONS,KIND,TORONTO,DONE_S} from './data.js';
import {km,far,num,FIRMS,plural,CITIES,slug} from './core.js';
import {INFRA,LINES} from './infra.js';
import {records,OPEN,label} from './records.js';
import {transit,toLine} from './kit.js';
import {shapes,holds,load} from './atlas/data.js';
import {gather} from './atlas/measures.js';
import {atlasOf} from './buildings.js';
import {net,CATS} from './net.js';
const J=f=>fetch(f).then(r=>{if(!r.ok)throw Error(f+' '+r.status);return r.json()}),once=f=>{let p;return ()=>p??=f().catch(e=>{p=null;throw e})};
export const planning=once(()=>J('data/planning.json'));
export const tracts=once(async()=>{const [t,m,R]=await Promise.all([shapes('tracts'),load('more'),records()]);return gather(t.features,m,STATIONS,R.L.filter(p=>p.at&&OPEN.includes(p.std)),holds)});
// Buildings standing today with their height, from the 3D model's own files and the finished tracked towers. Parts of one tower count once
export const standing=once(async()=>{const P=[];for(const t of TOWERS)if(t.s===DONE_S&&t.h)P.push({at:t.at,h:t.h});for(const T of await Promise.all([J('3d/core.json').then(j=>j.tall),J('3d/far.json')]))for(const k in T){const [i,j]=k.split(',').map(Number);for(const r of T[k]){if(r[0]<50)continue;let x=0,z=0,a=0,b=0,n=0;for(let q=3;q<r.length;q+=2){x+=r[q];z+=r[q+1];a+=x;b+=z;n++}P.push({at:[43.6532-(j*4000+b/n/2)/110950,-79.3832+(i*4000+a/n/2)/80546],h:r[0]})}}
 P.sort((a,b)=>b.h-a.h);const g=new Map(),out=[],cell=p=>[Math.round(p.at[0]*2500),Math.round(p.at[1]*1800)];for(const p of P){const [u,v]=cell(p);let hit=0;for(let i=-1;i<2&&!hit;i++)for(let j=-1;j<2&&!hit;j++)hit=(g.get((u+i)+','+(v+j))||[]).some(o=>km(o.at,p.at)<.03);if(hit)continue;const c=u+','+v;g.set(c,[...(g.get(c)||[]),p]);out.push(p)}return out});
// What a reader must know about those counts, shown on the page and in every download
export const GROUND_NOTES=['People, jobs and green space (Statistics Canada, 2021 Census, and OpenStreetMap land use) add up the census tracts whose middle falls inside each place, so small areas are rough. Jobs were counted in May 2021, when many people worked from home. Green space misses small parks.','Building heights come from our 3D model: OpenStreetMap, Overture Maps, City of Toronto files and finished tracked towers. Some buildings have no recorded height and are missing. The CN Tower is a structure, not a building, so it is not counted.'];
/* What stands on the ground of one place: census tracts whose middle is inside it, and its tall buildings */
export async function ground(o){const [T,B,N]=await Promise.all([tracts(),standing(),load('names')]),id=o.k==='city'&&N.munis.find(m=>m[1]===o.city)?.[0],inn=o.test?o.test:o.poly?p=>inP([o.poly],p):o.r?p=>km(p,o.at)<=o.r:o.h?p=>p[0]>=o.b[0][0]&&p[0]<=o.b[1][0]&&p[1]>=o.b[0][1]&&p[1]<=o.b[1][1]:null,F=id?(await shapes('municipalities')).features.find(f=>f.properties.id===id):null,at=inn||(F?p=>holds(F.geometry,[p[1],p[0]]):o.k==='gta'?()=>true:null);if(!at)return null;
 const C=T.filter(t=>id?t.m===id:at(t.at)),add=k=>C.reduce((s,t)=>s+(t[k]||0),0),H=B.filter(b=>at(b.at)),km2=add('a'),old=C.filter(t=>t.q),was=old.reduce((s,t)=>s+t.q,0);return {n:C.length,area:km2,homes:add('h'),pop:C.length?add('p'):null,dens:km2?add('p')/km2:null,grow:was?(old.reduce((s,t)=>s+t.p,0)/was-1)*100:null,jobs:C.length?add('j'):null,jobD:km2?add('j')/km2:null,green:km2?C.reduce((s,t)=>s+(t.g||0)*t.a,0)/km2:null,tall:H.filter(b=>b.h>=100).length,mid:H.length,top:H[0]?.h||null}}
/* kind: [title, colour, how far a link may reach in km, how many to show first] */
export const KINDS={project:['Developments','#ff9f2e',1,6],infra:['Transit and public works','#4da3ff',1,5],net:['Highways, rail, airports and freight','#22d3ee',1,4],corridor:['Growth corridors','#ffd27a',.8,3],stop:['Stations open today','#ffb81c',1,4],jobs:['Employment centres','#e58bb5',1.5,3],plan:['Planning areas','#b78cff',0,5],nb:['City neighbourhoods','#dfe8f7',0,4],hood:['Growth area profiles','#5cc8f5',0,3],city:['Municipality','#ffffff',0,2],building:['Documented buildings','#8fb7e6',.4,5],firm:['Same developer','#2fd3a5',9e9,5]};
const ring=(r,lo)=>lo?r.map(([a,b])=>[b,a]):r,inP=(R,[a,b])=>R.some(r=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++)if((r[i][0]>a)!==(r[j][0]>a)&&b<(r[j][1]-r[i][1])*(a-r[i][0])/(r[j][0]-r[i][0])+r[i][1])c=!c;return c});
// Distance from a point to a node: zero inside an area, else to its nearest edge, route or position
export const reach=(n,p)=>n.R?inP(n.R,p)?0:toLine(p,n.R.map(r=>[...r,r[0]])):n.L?toLine(p,n.L):n.at?km(n.at,p):9e9;
const pts=n=>n.at&&!n.R&&!n.L?[n.at]:n.R?[n.at,...n.R.flatMap(r=>r.filter((_,i)=>i%Math.ceil(r.length/40)===0))]:n.L?n.L.flatMap(r=>r.flatMap((p,i)=>{if(!i)return [p];const q=r[i-1],k=Math.ceil(km(q,p)/.1)||1;return Array.from({length:k},(_,j)=>[q[0]+(p[0]-q[0])*(j+1)/k,q[1]+(p[1]-q[1])*(j+1)/k])})):[];
const ext=n=>n.ext??=(()=>{const P=pts(n);let a=99,b=-99,c=99,d=-199;for(const [x,y] of P){a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,y);d=Math.max(d,y)}return [a,b,c,d]})();
export function between(a,b,max=9e9){if(max<9e8){const A=ext(a),B=ext(b),s=max+.05;if(A[0]>B[1]+s/110||B[0]>A[1]+s/110||A[2]>B[3]+s/80||B[2]>A[3]+s/80)return 9e9}let m=9e9;for(const p of pts(b))m=Math.min(m,reach(a,p));if(m)for(const p of pts(a))m=Math.min(m,reach(b,p));return m<.03?0:m}
// Two areas overlap when one has a point at least 60 m inside the other. Less than that is a shared edge
const deep=(a,b)=>pts(a).some(p=>inP(b.R,p)&&toLine(p,b.R.map(r=>[...r,r[0]]))>.06);const overlap=(a,b)=>deep(a,b)||deep(b,a);
const mid=R=>{const r=R.reduce((a,b)=>b.length>a.length?b:a),s=r.reduce((a,p)=>[a[0]+p[0],a[1]+p[1]],[0,0]);return [s[0]/r.length,s[1]/r.length]};
/* Every node on the site, keyed "kind:id" */
export const web=once(async()=>{const [R,T,H,M,P,JB,B,NT]=await Promise.all([records(),transit(),shapes('neighbourhoods'),shapes('municipalities'),planning(),load('jobs'),atlasOf(),net()]),N=new Map(),add=(k,id,o)=>N.set(k+':'+id,{key:k+':'+id,k,...o}),area=g=>(g.type==='Polygon'?[g.coordinates]:g.coordinates).map(p=>ring(p[0],1));
 for(const p of R.L)if(p.at)add('project',p.id,{n:p.name,at:p.at,s:`${label(p.std)}${p.storeys.v?', '+p.storeys.v+' storeys':''}`,u:p.href,p,open:OPEN.includes(p.std)});
 for(const i of INFRA){const L=i.line&&T.lines[i.line];add('infra',i.id,{n:i.n,L,at:i.at||L?.flat()[L.flat().length>>1],s:`${i.mode}. ${i.s}`,u:'#/transit/'+i.id,i,far:L?1:2.5})}
 STATIONS.forEach((s,i)=>add('stop',i,{n:s[0]+' station',at:[s[2],s[3]],s:KIND[s[1]]+', open',u:'#/atlas?sel=stop:'+i}));
 for(const f of H.features){const R0=area(f.geometry),x=f.properties;add('nb',x.n,{n:x.n,R:R0,at:[x.c[1],x.c[0]],s:`City of Toronto neighbourhood, ${num(x.p)} people in 2021`,u:'#/neighbourhood/'+encodeURIComponent('nb:'+x.n),city:TORONTO})}
 for(const h of HOODS){const b=h.b;add('hood',h.id,{n:h.n,R:[[b[0],[b[0][0],b[1][1]],b[1],[b[1][0],b[0][1]]]],at:[(b[0][0]+b[1][0])/2,(b[0][1]+b[1][1])/2],s:'Growth area, '+h.c+'. Our own outline',u:'#/neighbourhood/'+h.id,city:h.c})}
 for(const f of M.features){const x=f.properties;if(x.k!=='muni')continue;const g=CITIES.includes(x.n);add('city',x.n,{n:x.n,R:area(f.geometry),at:[x.c[1],x.c[0]],s:`Municipality, ${num(x.p)} people in 2021`,u:g?'#/municipality/'+slug(x.n):'#/analytics?place='+encodeURIComponent('city:'+x.n),city:x.n})}
 for(const f of JB.features){const x=f.properties,R0=area(f.geometry);add('jobs',x.n,{n:x.n,R:R0,at:mid(R0),s:`${num(x.j)} jobs in 2025, Toronto Employment Survey`,u:'#/observatory?a=jobs&b=',city:TORONTO})}
 const pl=(t,L,s)=>L.forEach(x=>{if(!x.p.length)return;const R0=x.p.map(r=>ring(r,1));add('plan',t+'-'+x.n,{n:x.n,R:R0,at:mid(R0),s:s(x),t,u:t==='bia'?'https://open.toronto.ca/dataset/business-improvement-areas/':t==='sp'?'https://open.toronto.ca/dataset/secondary-plans/':'https://open.toronto.ca/dataset/minister-approved-major-transit-station-areas/',city:TORONTO})});
 pl('sp',P.plans,x=>'Secondary plan'+(x.s?`. ${x.s}`:''));pl('mt',P.mtsa,x=>(x.k?'Protected major':'Major')+' transit station area, approved August 15, 2025');pl('bia',P.bia,()=>'Business improvement area');
 for(const x of NT.A)if(!x.own&&x.at)add('net',x.id,{n:x.n,L:x.L,R:x.R,at:x.at,s:CATS[x.cat][2]+(x.km?`, about ${Math.round(x.km)} km mapped`:''),u:x.u,x,far:x.cat==='air'?2.5:0});
 for(const x of NT.C)add('corridor',x.id,{n:x.n,L:x.L,at:x.at,s:`Growth corridor, about ${Math.round(x.km)} km`,u:x.u,x});
 for(const b of B.L)if(b.built&&b.k!=='tower')add('building',b.id,{n:b.n,at:b.at,s:[b.y,b.s?.[0]].filter(Boolean).join(', ')||b.u,u:'#/architecture/'+b.id,b});
 return {N,R}});
// What a site address or an older link points at, as a node key
export async function keyOf(u){const W=await web(),m=u.match(/^#\/(record|tower|neighbourhood|municipality|transit|architecture|infrastructure|corridors)\/([^?]+)/),x=m&&decodeURIComponent(m[2]),q=new URLSearchParams(u.split('?')[1]||'');let k='';
 if(m?.[1]==='record')k='project:'+x;if(m?.[1]==='tower')k='project:'+W.R.tower.get(x)?.id;if(m?.[1]==='neighbourhood')k=x.startsWith('nb:')?x:'hood:'+x;if(m?.[1]==='municipality')k='city:'+CITIES.find(c=>slug(c)===x);if(m?.[1]==='transit')k='infra:'+x;if(m?.[1]==='architecture')k='building:'+x;if(m?.[1]==='infrastructure')k='net:'+x;if(m?.[1]==='corridors')k='corridor:'+x;if(W.N.has(k))return k;
 if(q.get('sel')&&W.N.has(q.get('sel')))return q.get('sel');if(q.get('line'))return W.N.has('infra:'+q.get('line'))?'infra:'+q.get('line'):'';
 const at=(q.get('at')||'').split(',').map(Number);if(at.length===2&&at.every(Number.isFinite)){const s=[...W.N.values()].filter(n=>n.k==='stop').map(n=>[km(n.at,at),n.key]).sort((a,b)=>a[0]-b[0])[0];if(s[0]<.25)return s[1]}return ''}
const firms=p=>p.T.flatMap(t=>FIRMS.d(t));
/* Everything linked to one node, grouped by kind, closest first */
export async function related(key){const {N}=await web(),c=N.get(key);if(!c)return null;const out=[],area=!!c.R,line=!!c.L;
 for(const k in KINDS){let L=[];const [,,lim]=KINDS[k];
  if(k==='firm'){if(c.k==='project'){const F=new Set(firms(c.p));if(F.size)L=[...N.values()].filter(n=>n.k==='project'&&n!==c&&n.p.T.length&&firms(n.p).some(f=>F.has(f))).map(n=>({n,d:km(n.at,c.at),why:firms(n.p).find(f=>F.has(f))}))}}
  else if(k==='city'){if(c.k!=='city')L=[...N.values()].filter(n=>n.k==='city'&&(c.i?c.i.c.includes(n.n):(c.p?.c||c.b?.c||c.city)?(c.p?.c||c.b?.c||c.city)===n.n:(c.L?c.L.some(r=>r.some(p=>reach(n,p)===0)):reach(n,c.at)===0))).map(n=>({n,d:0,why:c.i?'Runs through or serves it':'Inside it'}))}
  else{const r0=area&&k==='project'?0:line&&k==='project'?.8:lim,skip=k===c.k&&area&&k!=='nb';if(!skip)for(const n of N.values()){if(n.k!==k||n===c||k==='project'&&!n.open)continue;const r=n.far&&!line?area?Math.max(r0,n.L?.5:1):n.far:c.k==='net'&&c.far?Math.max(r0,c.far):r0,d=between(c,n,r||.001);if(d>r)continue;const edge=area&&n.R&&d===0&&!overlap(c,n);if(edge&&(k!=='nb'||c.k!=='nb'))continue;L.push({n,d,why:edge?'Shares a boundary':''})}
   for(const x of L)x.why||=x.d>0?far(x.d)+' away':area&&!x.n.R?'Inside it':x.n.R&&!area&&!line?'It is inside this area':line?'Beside the route':'Overlaps'}
  if(!L.length)continue;const size=n=>n.p?(n.p.homes.b==='src'?n.p.homes.v:0)||n.p.storeys.v||0:0;L.sort((a,b)=>k==='project'&&(area||line)?size(b.n)-size(a.n):k==='building'?(!!b.n.b.p)-(!!a.n.b.p)||a.d-b.d:a.d-b.d||size(b.n)-size(a.n));out.push({k,t:KINDS[k][0],c:KINDS[k][1],L})}
 return {c,G:out}}
