// Explore: a full-screen map. Selecting anything opens a panel that also shows what surrounds it.
import {TOWERS,STATIONS,KIND,byId,DONE_S,BUILD_S,OK_S,PLAN_S} from './data.js';
import {$,$$,main,esc,KEY,hood,upcoming,metres,size,status,place,km,far,num,sum,plural,tall,glyph,CATS,catOf,source,yearBasis,NV,VERIFIED,cmpBtn,shot,CITIES,slug} from './core.js';
import {INFRA,IK,infraById,LINES,byLine} from './infra.js';
import {official,transit,nearLines,toLine,OS,USE,SRC} from './kit.js';
import {finder} from './find.js';
import * as X from './filters.js';
const {F}=X,LAYS=[['transit','Transit lines and stations'],['sites','Hospitals, parks and major sites'],['files','Municipal planning files'],['parks','Green space'],['heat','Heatmap of homes planned']],RAD=[.5,1,2,5];
const day=s=>s?new Date(s+'T12:00').toLocaleDateString('en-CA',{year:'numeric',month:'short',day:'numeric'}):'';
const row=(a,b)=>`<div><dt>${a}</dt><dd>${b||NV}</dd></div>`;
// Homes planned in each square kilometre. One source per municipality, because a tracked project usually has a municipal file too.
const HEAT=[[1,'#fbd9c0','Under 250'],[250,'#f5a582','250 to 1,000'],[1000,'#e0654f','1,000 to 3,000'],[3000,'#b8324f','3,000 to 6,000'],[6000,'#741a4f','Over 6,000']],COUNTED=['Toronto','Oakville'];
export function heatCells(O){const g=new Map(),dy=1/110.95,dx=1/80.4,add=(at,u)=>{const k=Math.floor(at[0]/dy)+','+Math.floor(at[1]/dx);g.set(k,(g.get(k)||0)+u)};
 for(const r of O.rows)if(r.s!=='F'&&r.u&&COUNTED.includes(r.c))add(r.at,r.u);for(const d of TOWERS)if(upcoming(d)&&d.homes&&!COUNTED.includes(d.c))add(d.at,d.homes);
 return [...g].map(([k,u])=>{const [i,j]=k.split(',').map(Number);return {b:[[i*dy,j*dx],[(i+1)*dy,(j+1)*dx]],u,c:HEAT.findLast(h=>u>=h[0])[1]}})}
/* Everything around a point, from the lists already on the page */
export function around(at,r,self,T){const L=TOWERS.filter(d=>d!==self).map(d=>[km(at,d.at),d]).filter(x=>x[0]<=r).sort((a,b)=>a[0]-b[0]);
 const S=STATIONS.map(s=>({n:s[0],k:KIND[s[1]],at:[s[2],s[3]],km:km(at,[s[2],s[3]])})).sort((a,b)=>a.km-b.km).filter((s,i,A)=>A.findIndex(t=>t.n===s.n)===i),open=S.filter(s=>s.km<=r).slice(0,4);
 const fut=T?T.st.map(s=>({n:s.n,k:byLine(s.l)?.n||'Planned',at:s.at,km:km(at,s.at),fu:1})).filter(s=>s.km<=r).sort((a,b)=>a.km-b.km).slice(0,3):[];
 return {L,S:open.length?open:S.slice(0,1),none:!open.length,fut,lines:T?nearLines(at,T,r).map(x=>({...x,i:byLine(x.k)})).filter(x=>x.i):[],sites:INFRA.filter(i=>i.at&&i!==self&&km(i.at,at)<=r)}}

export function explore(_,qs,ctx){const p=X.readUrl(qs),wide=innerWidth>900;
 const lay=new Set(p.has('lay')?p.get('lay').split(','):['transit','sites','parks']);
 let api,O=null,T=null,cur=null,rad=RAD.includes(+p.get('r'))?+p.get('r'):1,all=false,open=wide;
 main.innerHTML=`<div class="xp ${open?'':'shut'}"><h1 class="vh">Explore development across the GTA</h1><div id="map" role="region" aria-label="Map of development in the Greater Toronto Area"></div>
<form class="xs seek" id="mfind" role="search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500"/></svg><input type="search" aria-label="Search projects, neighbourhoods and addresses" placeholder="Project, neighbourhood or address"></form>
<button class="xt" aria-expanded="${open}" aria-controls="xf"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg><span></span></button>
<aside class="xf" id="xf" aria-label="Filters"><div class="xfb"><h2>Status</h2>${X.statusChips()}<h2>Type</h2>${X.typeChips()}
<div class="xg">${X.place()}</div>${X.height()}${X.homes()}${X.year()}
<h2>Also on the map</h2><div class="lays">${LAYS.map(([k,n])=>`<label class="ck"><input type="checkbox" data-lay="${k}" ${lay.has(k)?'checked':''}>${n}</label>`).join('')}</div>
<details class="xn"><summary>What the map covers</summary><p>Tracked projects are ${TOWERS.length} towers and larger sites that we follow one by one. Planning files are the municipal records behind smaller proposals too. They cover Toronto, Vaughan, Markham, Richmond Hill, Brampton and Oakville, as loaded on ${VERIFIED}. The other municipalities publish no open list we could load.</p></details></div>
<div class="xc"><p id="count" role="status"></p><button class="btn go sm" id="done">Show the map</button></div></aside>
<div class="xv"><button data-go="gta">Whole GTA</button><button data-go="dt">Downtown</button><button id="me">My location</button><a id="to3d" href="#/skyline">3D view</a></div>
<div class="xk"><span class="st C">Under construction</span><span class="st A">Approved</span><span class="st P">Proposed</span><span class="st F">Completed</span><span id="mapstate" role="status">Loading streets…</span></div>
<div class="xh" id="heatkey" hidden></div>
<div class="xnone" id="none" hidden><b>No project fits these filters</b><button class="btn sm" data-clear>Clear filters</button></div>
<aside class="xd" id="card" aria-live="polite" aria-label="Selected place" hidden></aside></div>`;
 const xp=$('.xp'),el=$('#card'),sig={signal:ctx.signal},list=()=>X.filtered();
 const statOK=k=>!F.status||F.status.includes(k),site=i=>lay.has('sites')&&statOK(IK[i.s])&&(!F.city||i.c.includes(F.city));
 const files=()=>O&&lay.has('files')?O.rows.filter(r=>(!F.city||r.c===F.city)&&!F.hood&&!F.height&&!F.year&&(!F.homes||r.u>=+F.homes)&&(!F.type||F.type.includes(r.k))&&(!F.status||F.status.includes(r.s)||r.s==='A'&&F.status.includes('C'))&&(!F.q||X.words(F.q).every(w=>(r.a+' '+r.d).toLowerCase().includes(w)))):[];
 const url=()=>{const q=X.query();q.delete('sort');q.delete('as');const l=[...lay].join(',');if(l!=='transit,sites,parks')q.set('lay',l);if(cur){if(cur.k==='tower')q.set('tower',cur.x.id);else if(cur.k==='site')q.set('site',cur.x.id);else if(cur.k==='street')q.set('street',cur.x.n);else{q.set('at',cur.at.map(x=>x.toFixed(5)));if(cur.n)q.set('label',cur.n)}if(rad!==1&&cur.k!=='street')q.set('r',rad)}const s=q.toString().replace(/%2C/g,',');ctx.sync('#/map'+(s?'?'+s:''))};
 const pad=()=>wide?{paddingTopLeft:[open?350:20,20],paddingBottomRight:[el.hidden?20:430,60]}:{paddingTopLeft:[14,70],paddingBottomRight:[14,el.hidden?60:innerHeight*.5]};

 /* The panel */
 const relation=()=>{const {at,k,x}=cur,A=around(at,rad,x,T),on=[BUILD_S,OK_S,PLAN_S].map(s=>[A.L.filter(l=>l[1].s===s).length,s.toLowerCase()]).filter(n=>n[0]),up=A.L.filter(l=>upcoming(l[1])),h=sum(up,l=>l[1].homes);
  const N=O?O.rows.filter(r=>r!==x&&r.s!=='F'&&Math.abs(r.at[0]-at[0])<rad/110&&km(at,r.at)<=rad):[],nh=sum(N,r=>r.u),V=(all?A.L:A.L.slice(0,5));
  api?.focus(at,rad,{near:new Set(A.L.map(l=>l[1].id)),stops:[...(A.none?[]:A.S.slice(0,2)),...A.fut.slice(0,1)]});
  const D=(k,d)=>`<span class="km">${far(k)}</span>`;
  return `<section class="rel" aria-label="Surroundings"><div class="relh"><h3>${k==='spot'?'Around here':'What surrounds it'}</h3><div class="seg" role="group" aria-label="Distance">${RAD.map(r=>`<button data-r="${r}" aria-pressed="${r===rad}">${r<1?'500 m':r+' km'}</button>`).join('')}</div></div>
<p>${A.L.length?`<b>${plural(A.L.length,'tracked project')}</b> within ${far(rad)}${on.length?`: ${on.map(n=>n.join(' ')).join(', ')}${A.L.length>up.length?`, ${A.L.length-up.length} completed`:''}`:', all completed'}.${h?` The upcoming ones add ${num(h)} homes where a count is published.`:''}`:`No other tracked project within ${far(rad)}.`}</p>
<h4>Transit</h4><ul>${A.S.map(s=>`<li><button class="lk0" data-at="${s.at}" data-n="${esc(s.n)} station">${esc(s.n)}</button>${D(s.km)}<small>${s.k}${A.none?', the closest station, outside this circle':''}</small></li>`).join('')}${A.fut.map(s=>`<li><button class="lk0" data-at="${s.at}" data-n="${esc(s.n)} station">${esc(s.n)}</button>${D(s.km)}<small>${s.k}, not open yet</small></li>`).join('')}${A.lines.filter(l=>l.i.s!=='Open'&&!A.fut.some(f=>f.k===l.i.n)).map(l=>`<li><button class="lk0" data-site="${l.i.id}">${l.i.n}</button>${D(Math.max(.05,l.km))}<small>Route, ${l.i.s.toLowerCase()}</small></li>`).join('')}</ul>
${A.L.length?`<h4>Nearby developments</h4><ul>${V.map(([k,d])=>`<li><button class="lk0" data-open="${d.id}">${d.n}</button>${D(k)}<small>${status(d)} ${d.f} storeys</small></li>`).join('')}</ul>${A.L.length>5?`<button class="link" data-all>${all?'Show fewer':`Show all ${A.L.length}`}</button>`:''}`:''}
${A.sites.length?`<h4>Major sites</h4><ul>${A.sites.map(i=>`<li><button class="lk0" data-site="${i.id}">${i.n}</button>${D(km(i.at,at))}<small>${i.mode}, ${i.s.toLowerCase()}</small></li>`).join('')}</ul>`:''}
${N.length?`<h4>Planning files</h4><p>${plural(N.length,'open municipal file')}${nh?`, with ${num(nh)} homes where counted`:''}. ${lay.has('files')?'':'<button class="link" data-files>Show them on the map</button>'}</p>`:''}
<a class="btn sm" href="#/reports?scope=${encodeURIComponent(`near:${at.map(v=>v.toFixed(5))},${Math.min(5,rad)},${(cur.n||x?.n||'Selected site').replace(/,/g,' ')}`)}">Report on this area</a> <a class="btn sm" href="#/impact?area=${encodeURIComponent(`near:${at.map(v=>v.toFixed(5))},${rad},${cur.n||x?.n||'Selected spot'}`)}">Combined impact</a></section>`};
 // Along a street: a tracked project counts within 200 m, because its pin sits on the building and not the road. A municipal file counts within 100 m
 const along=x=>{const L=x.L??=TOWERS.filter(d=>toLine(d.at,x.P)<=.2).sort(tall),up=L.filter(upcoming),h=sum(up,d=>d.homes),V=[...up,...L.filter(d=>!upcoming(d))],N=O?x.N??=O.rows.filter(r=>r.s!=='F'&&toLine(r.at,x.P)<=.1):[],nh=sum(N,r=>r.u);
  return `<section class="rel"><p>${L.length?`<b>${plural(L.length,'tracked project')}</b> within 200 m: ${up.length} on the way, ${L.length-up.length} completed.${h?` The upcoming ones add ${num(h)} homes where a count is published.`:''}`:'No tracked project within 200 m.'}</p>${V.length?`<h4>Developments</h4><ul>${(all?V:V.slice(0,8)).map(d=>`<li><button class="lk0" data-open="${d.id}">${d.n}</button><small>${status(d)} ${d.f} storeys</small></li>`).join('')}</ul>${V.length>8?`<button class="link" data-all>${all?'Show fewer':`Show all ${V.length}`}</button>`:''}`:''}
${N.length?`<h4>Planning files</h4><p>${plural(N.length,'open municipal file')} within 100 m${nh?`, with ${num(nh)} homes where counted`:''}. ${lay.has('files')?'':'<button class="link" data-files>Show them on the map</button>'}</p>`:''}</section><p class="srcline">Streets: OpenStreetMap. Separate streets with the same name are shown together. Some projects are in both lists, so do not add them up.</p>`};
 const paint=()=>{const {k,x}=cur,pic=(h)=>`<div class="xp1">${h}</div>`;let o='<button class="x" data-shut aria-label="Close">×</button>';
  if(k==='tower'){const s=source(x),[yk,yt]=yearBasis(x);o+=`${pic(shot(x,1))}<div class="xb">${status(x)}<h2>${x.n}</h2><p class="soft">${x.a?esc(x.a)+', ':''}${place(x)}</p><div class="k4"><div><b class="num">${x.f}</b>storeys</div><div><b class="num">${x.h?Math.round(x.h):'–'}</b>${x.h?'metres':'height not verified'}</div>${/Office|Hotel/.test(x.type||'')?'':`<div><b class="num">${num(x.homes)||'–'}</b>${x.homes?'homes':'homes not verified'}</div>`}</div>
<dl class="info">${row('Developer',x.d&&esc(x.d))}${row('Type',x.type||'')}${row(upcoming(x)?'Completion':'Finished',x.y&&`${x.y} <span class="yb ${yk}">${yt}</span>`)}</dl><div class="btns"><a class="btn go sm" href="#/tower/${x.id}">Full profile</a><a class="btn sm" href="#/skyline?tower=${x.id}">See in 3D</a>${cmpBtn(x.id)}</div>${relation()}<p class="srcline">${s.k}: <a href="${s.u}">${s.n}</a>${s.on?', '+s.on:''}. Last verified ${VERIFIED}.${x.at[2]?' The pin is approximate.':''}</p></div>`}
  else if(k==='file')o+=`<div class="xb"><span class="st ${x.s}">${OS[x.s]}</span><h2>${esc(x.a)}</h2><p class="soft">Municipal planning file, ${x.c}. ${USE[x.k]}</p>${x.d?`<p>${esc(x.d.length>260?x.d.slice(0,260)+'…':x.d)}</p>`:''}<dl class="info">${row('File',esc(x.no))}${row('Received',day(x.date))}${row('Homes',num(x.u)||'<span class="nv">None listed</span>')}${row('Record says',esc(x.raw||OS[x.s]))}</dl><div class="btns"><a class="btn go sm" href="#/record/${encodeURIComponent(x.id)}">Open planning file</a></div>${relation()}<p class="srcline">Official record: <a href="${SRC[x.src][3]}">${SRC[x.src][0]}</a>, loaded ${VERIFIED}.</p></div>`;
  else if(k==='site')o+=`${x.ph?pic(`<img src="img/${x.ph}.jpg" alt="${esc(x.phNote||x.n)}">`):''}<div class="xb"><span class="st ${IK[x.s]}">${x.s}</span><h2>${x.n}</h2><p class="soft">${x.mode}. ${x.c.join(', ')}</p><p>${x.t}</p><dl class="info">${x.km?row('Length',x.km+' km'):''}${x.stops?row('Stops',x.stops):''}${row('Opening',x.open)}</dl><div class="btns"><a class="btn go sm" href="#/transit/${x.id}">Full project page</a></div>${x.at?relation():''}<p class="srcline">Official page: <a href="${x.u}">${new URL(x.u).hostname.replace('www.','')}</a>. Last verified ${VERIFIED}.</p></div>`;
  else if(k==='street')o+=`<div class="xb"><h2>${esc(x.n)}</h2>${along(x)}</div>`;
  else o+=`<div class="xb"><h2>${esc(cur.n)||'Selected spot'}</h2>${relation()}</div>`;
  const sc=el.scrollTop,same=el.dataset.k===(x?.id||cur.n);el.dataset.k=x?.id||cur.n;el.innerHTML=o;el.scrollTop=same?sc:0;url()};
 const show=(k,x,at=x?.at,n='')=>{all=false;cur={k,x,at:at?.slice(0,2),n};el.hidden=false;xp.classList.add('has');if(!wide)panel(false);paint();if(k==='site'&&!x.at||k==='street')api?.focus(null);api?.street(k==='street'?x.P:null)};
 const road=n=>import('./map.js').then(m=>m.streets()).then(M=>{if(xp.isConnected&&M.has(n)){api?.pick(null);show('street',{id:'street:'+n,n,P:M.get(n)})}}).catch(()=>{});
 const shut=()=>{el.hidden=true;cur=null;xp.classList.remove('has');api?.focus(null);api?.street(null);api?.pick(null);url()};
 const spot=(at,n='',move)=>{show('spot',null,at,n);api?.pick(null);if(move)api?.see(at,rad)};
 el.addEventListener('click',e=>{const b=e.target.closest('[data-r],[data-open],[data-site],[data-at],[data-all],[data-files],[data-shut]');if(!b)return;const x=b.dataset;
  if(x.r){rad=+x.r;paint();api?.see(cur.at,rad);$(`[data-r="${x.r}"]`,el).focus()}else if(x.open)api?.open(x.open);else if(x.site){const i=infraById.get(x.site);show('site',i);if(i.at)api?.see(i.at,rad)}else if(x.at)spot(x.at.split(',').map(Number),x.n,true);else if('all' in x){all=!all;paint();$('[data-all]',el).focus()}else if('files' in x){lay.add('files');$('[data-lay=files]').checked=true;update();paint()}else shut()});
 addEventListener('keydown',e=>{if(e.key==='Escape'&&!el.hidden&&!$('#find').open)shut()},sig);

 /* Filters */
 const btn=$('.xt'),panel=v=>{open=v;xp.classList.toggle('shut',!v);btn.setAttribute('aria-expanded',v);label()},label=()=>{const n=X.active();$('span',btn).textContent=(open&&wide?'Hide filters':'Filters')+(n?` (${n})`:'')};
 btn.addEventListener('click',()=>panel(!open));$('#done').addEventListener('click',()=>panel(false));
 const count=()=>{const L=list(),h=sum(L,d=>d.homes),t=[...L].sort(tall)[0];$('#count').innerHTML=`<b>${L.length===TOWERS.length?L.length:`${L.length} of ${TOWERS.length}`} projects</b>${lay.has('files')?O?`, ${num(files().length)} planning files`:', loading files…':''}<br><small>${L.length?`${h?num(h)+' homes where published. ':''}Tallest: ${t.n}`:'Loosen a filter to see more'}</small>${X.active()?' <button class="link" data-clear>Clear</button>':''}`;$('#none').hidden=!!(L.length||files().length)||lay.has('files')&&!O;label()};
 const hk=()=>{$('#heatkey').hidden=!lay.has('heat')};
 const update=k=>{hk();count();url();api?.sync();api?.dots();api?.layers();if(k&&list().length&&/city|hood|q|year/.test(k))api?.fitAll()};
 X.wire($('#xf'),update,ctx.signal);
 $('#xf').addEventListener('change',e=>{const k=e.target.dataset.lay;if(k){e.target.checked?lay.add(k):lay.delete(k);update()}});
 xp.addEventListener('click',e=>{if(e.target.closest('[data-clear]')){X.clear();X.show($('#xf'));update();api?.home()}const g=e.target.closest('[data-go]');if(g)api?.home(g.dataset.go)});
 $('#to3d').addEventListener('click',()=>{const c=api?.centre();if(c)$('#to3d').href=cur?.k==='tower'?'#/skyline?tower='+cur.x.id:`#/skyline?at=${c.at.map(x=>x.toFixed(5))},${c.r},0,55,0`});
 finder($('#mfind'),u=>{const q=new URLSearchParams(u.split('?')[1]||''),m=u.match(/#\/(tower|record|neighbourhood|transit|municipality)\/([^?]+)/),k=m&&decodeURIComponent(m[2]);
  if(q.get('street'))return road(q.get('street'));
  if(q.get('at'))return spot(q.get('at').split(',').map(Number),q.get('label')||'',true);
  if(m?.[1]==='tower')return api?.open(k);
  if(m?.[1]==='record'&&O?.byKey.get(k)){const r=O.byKey.get(k);show('file',r);return api?.see(r.at,rad)}
  if(m?.[1]==='transit'){const i=infraById.get(k);show('site',i);if(i.at)api?.see(i.at,rad);else if(i.line)api?.line(i.line);return}
  if(m?.[1]==='municipality'){X.clear();F.city=CITIES.find(c=>slug(c)===k)||'';X.show($('#xf'));update();if(!el.hidden)shut();if(list().length)api?.fitAll();return}
  if(m?.[1]==='neighbourhood'||u.startsWith('#/developments')){X.clear();if(m){F.hood=k;F.city=hood(k).c}else for(const [a,b] of q)if(a in F)F[a]=b;X.show($('#xf'));update();if(!el.hidden)shut();if(list().length)api?.fitAll();return}
  ctx.go(u)},ctx.signal);
 $('#me').addEventListener('click',()=>{const b=$('#me');b.textContent='Finding you…';navigator.geolocation?.getCurrentPosition(g=>{if(!b.isConnected)return;b.textContent='My location';const q=[g.coords.latitude,g.coords.longitude];if(q[0]<43.2||q[0]>44.2||q[1]<-80.3||q[1]>-78.7){b.textContent='You are outside the GTA';return}spot(q,'Your location',true)},()=>{b.textContent='Location not available'},{timeout:9000})});
 count();$('#heatkey').innerHTML=`<b>Homes planned per km²</b><ul>${HEAT.map(([,c,t])=>`<li><i style="background:${c}"></i>${t}</li>`).join('')}</ul><small>Toronto and Oakville from municipal files. Elsewhere only tracked projects with a published count, so those areas show less than the real total.</small>`;hk();
 official().then(o=>{if(!xp.isConnected)return;O=o;count();if(lay.has('files')){api?.dots()}if(cur)paint()}).catch(()=>{});
 transit().then(t=>{if(!xp.isConnected)return;T=t;if(cur&&cur.at)paint()}).catch(()=>{});
 ctx.lazyMap($('#map'),{now:1,full:1,pad,list,files,site,detail:show,stations:STATIONS,show:k=>lay.has(k),heat:()=>official().then(heatCells),state:$('#mapstate'),spot,ready:a=>{api=a;const at=(p.get('at')||'').split(',').map(Number),t=byId.get(p.get('tower')),s=infraById.get(p.get('site'));if(X.active()&&list().length)a.fitAll();if(t)a.open(t.id);else if(s){show('site',s);if(s.at)a.see(s.at,rad);else if(s.line)a.line(s.line)}else if(p.get('street'))road(p.get('street'));else if(at.length===2&&at.every(Number.isFinite))spot(at,p.get('label')||'',true)}});
 return {t:'Explore',d:'Explore development across the Greater Toronto Area on one map: projects, transit, planning files and how they relate to each other.'}}
