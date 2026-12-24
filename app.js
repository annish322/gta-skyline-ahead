import {TOWERS,HOODS,HOODCAP,PHOTOS,STATIONS,LANDMARKS,KIND,STAGES,byId,DONE_S,BUILD_S,OK_S,PLAN_S,TORONTO} from './data.js';

const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const main=$('#view'),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const KEY={[DONE_S]:'F',[BUILD_S]:'C',[OK_S]:'A',[PLAN_S]:'P'},ORDER=[BUILD_S,OK_S,PLAN_S,DONE_S];
const hood=id=>HOODS.find(h=>h.id===id),upcoming=d=>d.s!==DONE_S;
const metres=d=>d.h?Math.round(d.h)+' m':'',size=d=>(d.h?metres(d)+', ':'')+d.f+' storeys';
const stage=d=>d.top?'Topped out, finishing':d.s;
const status=d=>`<span class="st ${KEY[d.s]}">${stage(d)}</span>`;
const due=d=>!d.y?'No date published':d.s===DONE_S?'Finished '+d.y:'Expected '+d.y;
const place=d=>d.c===TORONTO?hood(d.hood).n:hood(d.hood).n.includes(d.c)?hood(d.hood).n:hood(d.hood).n+', '+d.c;
const tall=(a,b)=>(b.h||0)-(a.h||0)||b.f-a.f;
const LIC={'CC BY-SA 4.0':'by-sa/4.0','CC BY-SA 3.0':'by-sa/3.0','CC BY-SA 2.0':'by-sa/2.0','CC BY 4.0':'by/4.0','CC BY 2.0':'by/2.0'};
const licence=l=>l==='CC0'?'https://creativecommons.org/publicdomain/zero/1.0/':'https://creativecommons.org/licenses/'+LIC[l]+'/';
const commons=f=>'https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(PHOTOS[f][3].replace(/ /g,'_'));
const credit=f=>`<a href="${commons(f)}">${PHOTOS[f][1]}</a>, <a href="${licence(PHOTOS[f][2])}">${PHOTOS[f][2]}</a>`;
const when=f=>{const [y,m,d]=PHOTOS[f][0].split('-');return m?new Date(y,m-1,d||1).toLocaleDateString('en-CA',d?{year:'numeric',month:'long',day:'numeric'}:{year:'numeric',month:'long'}):y};
const img=(f,alt,eager)=>`<img src="img/${f}.jpg" width="${PHOTOS[f][4]}" height="${PHOTOS[f][5]}" alt="${esc(alt)}" ${eager?'':'loading="lazy" decoding="async"'}>`;
const blank=d=>`<span class="none"><span class="num">${d.h?Math.round(d.h):d.f}</span>${d.h?'metres':'storeys'}. ${d.s===OK_S||d.s===PLAN_S?'Not built yet, so there is no photo.':'No openly licensed photo yet.'}</span>`;
const shot=(d,eager)=>d.ph?`<span class="shot">${img(d.ph,d.phCap||d.n+', '+when(d.ph),eager)}${d.phCap?`<span class="cap">${d.phCap}</span>`:''}</span>`:`<span class="shot blank">${blank(d)}</span>`;
const card=d=>`<li><a class="card" href="#/tower/${d.id}">${shot(d)}<h3>${d.n}</h3><span class="place">${place(d)}</span><span class="meta">${status(d)}</span><span class="meta"><span>${size(d)}</span><span class="soft">${due(d)}</span></span></a></li>`;
const cards=(L,c='')=>`<ul class="grid ${c}">${L.map(card).join('')}</ul>`;
const km=(a,b)=>{const x=(a[1]-b[1])*Math.cos(a[0]*Math.PI/180)*111.32,y=(a[0]-b[0])*110.95;return Math.hypot(x,y)};
const far=k=>k<1?Math.max(50,Math.round(k*20)*50)+' m':k.toFixed(1)+' km';

/* ---------- Shared filters: the directory and the map always agree ---------- */
const PLANNED='Not started';
const BLANK={q:'',city:'',hood:'',status:'',height:'',year:''},F={...BLANK,sort:'h',as:'photos'};
const YEARS=[['2026','2026'],['2027','2027'],['2028','2028'],['2030','2030'],['none','No date published'],['20s','Finished 2020–2025'],['10s','Finished 2010–2019'],['old','Finished before 2010']];
const inYear=(d,k)=>k==='none'?!d.y:k==='old'?d.y<2010:k==='10s'?d.y>=2010&&d.y<2020:k==='20s'?d.y>=2020&&d.y<2026:d.y===+k;
export function filtered(f=F){const words=f.q.toLowerCase().split(/\s+/).filter(Boolean);
 return TOWERS.filter(d=>(!f.city||d.c===f.city)&&(!f.hood||d.hood===f.hood)&&(!f.status||d.s===f.status||f.status===PLANNED&&(d.s===OK_S||d.s===PLAN_S))&&(!f.height||d.h>+f.height)&&(!f.year||inYear(d,f.year))
  &&(!words.length||words.every(w=>(d.hay??=[d.n,d.a,d.c,d.d,d.r,d.t,d.w,d.type,d.s,hood(d.hood).n].join(' ').toLowerCase()).includes(w))))}
const opts=(all,L,v)=>`<option value="">${all}</option>`+L.map(o=>{const [k,t]=Array.isArray(o)?o:[o,o];return `<option value="${k}" ${k===v?'selected':''}>${t}</option>`}).join('');
const filterBar=()=>`<details class="filters" ${innerWidth>900?'open':''}><summary>Search and filter</summary><form class="tools" id="tools" onsubmit="return false">
<label>Search<input type="search" name="q" value="${esc(F.q)}" placeholder="Name, street, architect" autocomplete="off"></label>
<label>Municipality<select name="city">${opts('All',[...new Set(TOWERS.map(d=>d.c))],F.city)}</select></label>
<label>Neighbourhood<select name="hood">${opts('All',HOODS.map(h=>[h.id,h.n]),F.hood)}</select></label>
<label>Status<select name="status">${opts('All',[...ORDER,[PLANNED,'Approved or proposed']],F.status)}</select></label>
<label>Height<select name="height">${opts('Any',[['150','Over 150 m'],['200','Over 200 m'],['300','Over 300 m']],F.height)}</select></label>
<label>Completion<select name="year">${opts('Any',YEARS,F.year)}</select></label></form></details>`;
const query=()=>{const p=new URLSearchParams();for(const k in F)if(F[k]&&!(k==='sort'&&F[k]==='h')&&!(k==='as'&&F[k]==='photos'))p.set(k,F[k]);return p.toString()};
const saveUrl=page=>{const q=query();history.replaceState(null,'','#/'+page+(q?'?'+q:''));here=location.hash};
const readUrl=qs=>{Object.assign(F,BLANK,{sort:'h',as:F.as});for(const [k,v] of new URLSearchParams(qs))if(k in F)F[k]=v};
const clear=()=>Object.assign(F,BLANK);
function wireFilters(page,update){const t=$('#tools');t.addEventListener('input',e=>{F[e.target.name]=e.target.value;saveUrl(page);update()});
 main.addEventListener('click',e=>{if(!e.target.closest('[data-clear]'))return;clear();t.reset();$$('select,input',t).forEach(i=>i.value='');saveUrl(page);update()},{signal:gone.signal})}
const any=()=>Object.keys(BLANK).some(k=>F[k]);
const emptyMsg='<div class="empty"><h2>Nothing matches those filters</h2><p class="soft">Try a shorter search, or remove a filter.</p><button class="btn" data-clear>Clear filters</button></div>';

/* ---------- Home ---------- */
// Invisible hover areas on the daylight photo: tower id or landmark, then left, top, right, bottom (photo is 2576 × 1080 units)
const SPOTS=[['skytower',[2020,380,2090,730]],['CN Tower',[742,190,806,865],'553 m, finished in 1976','Still far taller than anything planned here.'],['fcp',[1408,515,1480,640]],['cibc-2',[1688,574,1803,740]],['td-terrace',[1073,595,1150,825]],['sugar-g',[2354,580,2503,800]],['Rogers Centre',[335,750,613,865],'Stadium','Home of the Blue Jays, for a sense of scale.']];
const FEATURED=['skytower','one-bloor','forma-east','concord-sky','8-elm','united','queen-church','ex4'];
function home(){
 const n=f=>TOWERS.filter(f).length,stats=[[TOWERS.length,'towers tracked',''],[n(d=>d.s===BUILD_S),'under construction','status='+BUILD_S],[n(d=>d.s===PLAN_S||d.s===OK_S),'proposed or approved, not started','status='+PLANNED],[n(d=>d.s===DONE_S),'completed','status='+DONE_S],[n(d=>d.h>150),'taller than 150 m','height=150'],[n(d=>d.h>300),'taller than 300 m','height=300']];
 main.innerHTML=`<section class="hero"><picture><source media="(max-width:700px)" srcset="img/hero-dusk-s.jpg"><img src="img/hero-dusk.jpg" width="1920" height="1220" alt="Toronto's skyline at sunset in October 2025, with One Bloor West under construction at right" fetchpriority="high"></picture>
<div class="in"><h1>Discover the Future of the GTA Skyline.</h1><p>What is being built, what is planned and what it will look like, across Toronto, Mississauga, Vaughan and beyond.</p><div class="btns"><a class="btn go" href="#/skyline">Explore the Skyline</a><a class="btn" href="#/developments">Explore Developments</a></div></div><span class="credit">Photo: ${credit('hero-dusk')}</span></section>
<section class="in"><div class="stats">${stats.map(([v,t,q])=>`<a href="#/developments${q?'?'+encodeURI(q):''}"><span class="num">${v}</span>${t}</a>`).join('')}</div></section>
<section class="sect in"><div class="head"><div><h2>Rising now</h2><p>Real site photos, with the date each was taken on its page.</p></div><a class="btn" href="#/developments?status=${encodeURIComponent(BUILD_S)}">All towers under construction</a></div>${cards(FEATURED.map(i=>byId.get(i)))}</section>
<section class="sect in tease"><a href="#/skyline"><img src="img/explorer.jpg" width="1280" height="720" loading="lazy" alt="3D model of downtown Toronto with upcoming towers in amber"></a><div><h2>Walk around the skyline before it exists</h2><p>A 3D model of downtown built from more than 9,000 mapped building shapes. Turn it, pick a tower, and move the timeline from 2026 to 2040.</p><a class="btn go" href="#/skyline">Open the 3D model</a></div></section>
<section class="sect"><div class="in head"><div><h2>Read the skyline</h2><p>Hover over or tap the towers in this June 2026 photo from Olympic Island.</p></div></div><div id="pan" tabindex="0" role="group" aria-label="Skyline photo, scrolls sideways on small screens"><div id="photo">${img('hero','Downtown Toronto from Olympic Island on a clear day, with the CN Tower at left and SkyTower at right')}${SPOTS.map(([k,b,s],i)=>{const d=byId.get(k);return `<button class="hs" style="left:${b[0]/25.76}%;top:${b[1]/10.797}%;width:${(b[2]-b[0])/25.76}%;height:${(b[3]-b[1])/10.797}%" ${d?`data-id="${k}"`:`data-lm="${i}"`} aria-label="${d?d.n+', '+size(d):k+', '+s}"></button>`}).join('')}</div></div><p class="in soft" style="margin-top:10px;font-size:15px;max-width:none">Photo: ${credit('hero')}</p></section>
<section class="sect in"><div class="head"><div><h2>Pick a neighbourhood</h2><p>Each one is growing in its own way.</p></div><a class="btn" href="#/neighbourhoods">All neighbourhoods</a></div>${hoodCards(['south','yonge','bloor','mcc'])}</section>`;
 $('#pan').scrollLeft=$('#photo').clientWidth*.8-$('#pan').clientWidth*.45;
 return {t:'',d:'Explore upcoming, rising and completed towers across the Greater Toronto Area with dated site photos, a street map and a 3D skyline.'}}

/* ---------- Developments ---------- */
const SORTS={h:tall,f:(a,b)=>b.f-a.f,y:(a,b)=>(upcoming(b)-upcoming(a))||(a.y||9999)-(b.y||9999)||tall(a,b),n:(a,b)=>a.n.localeCompare(b.n,'en',{numeric:true})};
function developments(_,qs){readUrl(qs);
 main.innerHTML=`<div class="in"><div class="pagehead"><h1>Developments</h1><p class="lede">Every tower in the guide, from finished landmarks to early proposals. Open one for its design, progress and sources.</p></div>${filterBar()}
<div class="bar"><p role="status" id="count"></p><div><label>Sort<select id="sort"><option value="h">Tallest first</option><option value="f">Most storeys</option><option value="y">Soonest to finish</option><option value="n">Name</option></select></label><div class="seg" role="group" aria-label="View"><button data-as="photos">Photos</button><button data-as="heights">Compare heights</button></div></div></div><div id="out"></div></div>`;
 $('#sort').value=SORTS[F.sort]?F.sort:'h';
 const top=Math.max(...TOWERS.map(d=>d.h||0));
 const draw=()=>{const L=filtered().sort(SORTS[$('#sort').value]);$$('[data-as]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.as===F.as));
  $('#count').innerHTML=`${L.length===TOWERS.length?`All ${L.length} towers`:`${L.length} of ${TOWERS.length} towers`}${any()?' <button class="link" data-clear>Clear filters</button>':''}`;
  $('#out').innerHTML=!L.length?emptyMsg:F.as==='heights'?`<div class="rows">${L.map(d=>`<a href="#/tower/${d.id}" data-id="${d.id}"><span><b>${d.n}</b><small>${place(d)}</small></span><small class="stc">${status(d)}</small><span class="b">${d.h?`<i class="${KEY[d.s]}" style="width:${d.h/top*100}%"></i>`:'<small>Height in metres not published</small>'}</span><span class="v"><span class="num">${metres(d)||'–'}</span><br><small>${d.f} storeys</small></span></a>`).join('')}</div>`:cards(L)};
 wireFilters('developments',draw);
 $('#sort').addEventListener('input',e=>{F.sort=e.target.value;saveUrl('developments');draw()});
 $$('[data-as]').forEach(b=>b.addEventListener('click',()=>{F.as=b.dataset.as;saveUrl('developments');draw()}));draw();
 return {t:'Developments',d:'Search and filter towers across the Greater Toronto Area by city, status, height and completion year.'}}

/* ---------- Tower profile ---------- */
const DOWNTOWN=[[43.6375,-79.4015],[43.676,-79.3645]];
export const inModel=d=>d.at[0]>DOWNTOWN[0][0]&&d.at[0]<DOWNTOWN[1][0]&&d.at[1]>DOWNTOWN[0][1]&&d.at[1]<DOWNTOWN[1][1];
function related(d){const names=s=>(s||'').split(/[;,] /).filter(Boolean),mine=[...names(d.r),...names(d.d)];
 const score=e=>(e.hood===d.hood?3:0)+([...names(e.r),...names(e.d)].some(x=>mine.includes(x))?3:0)+(e.s===d.s?1:0)+(e.ph&&!e.phCap?1:0)-Math.abs((e.h||150)-(d.h||150))/150;
 return TOWERS.filter(e=>e!==d).sort((a,b)=>score(b)-score(a)).slice(0,3)}
function tower(id){const d=byId.get(id);if(!d)return missing('We could not find that tower.');
 const h=hood(d.hood),major=d.pics.length>1,brief=d.s===DONE_S,soft=d.s===OK_S||d.s===PLAN_S;
 const facts=[['Address',d.a],['Municipality',d.c],['Neighbourhood',`<a href="#/neighbourhood/${h.id}">${h.n}</a>`],['Building type',d.type],['Homes',d.m],['Developer',d.d],['Architect',d.r],['Construction started',upcoming(d)&&!soft?d.start||'No verified date found':''],[brief?'Finished':'Expected completion',d.y||'No date published']].filter(f=>f[1]);
 const T=STATIONS.map(s=>({n:s[0],k:s[1],km:km(d.at,[s[2],s[3]])})).sort((a,b)=>a.km-b.km),close=T.filter(t=>t.km<1.5).slice(0,4),transit=close.length?close:T.slice(0,1);
 const marks=LANDMARKS.map(l=>({n:l[0],km:km(d.at,[l[1],l[2]])})).filter(l=>l.km<1.8).sort((a,b)=>a.km-b.km).slice(0,4);
 const around=TOWERS.filter(e=>e!==d).map(e=>({e,km:km(d.at,e.at)})).filter(x=>x.km<1.2).sort((a,b)=>a.km-b.km).slice(0,4);
 const srcs=[[d.u,brief?'Height, storeys and year finished':'Height, storeys and progress'],[d.i&&d.i!==d.u&&d.i,'Design, with images or renderings where published'],[d.whyUrl&&d.whyUrl!==d.u&&d.whyUrl,'Approval status']].filter(s=>s[0]);
 const note=d.why?`<div class="block why"><h2>Approved, not started</h2><p>${d.why}</p></div>`:d.s===PLAN_S?'<div class="block why P"><h2>Still a proposal</h2><p>This project is in planning. Its height, design and timing may change, and it may never be built.</p></div>':'';
 main.innerHTML=`<div class="in"><nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="#/">Home</a></li><li><a href="#/developments">Developments</a></li><li><a href="#/neighbourhood/${h.id}">${h.n}</a></li><li aria-current="page">${d.n}</li></ol></nav>
<article class="prof ${brief?'brief':''}"><figure>${shot(d,1)}${d.ph?`<figcaption>${when(d.ph)}. ${credit(d.ph)}</figcaption>`:''}</figure><div>
${status(d)}<h1 style="margin-top:12px">${d.n}</h1><p class="lede" style="margin-top:16px">${d.t}</p>
<div class="keys">${d.h?`<div><span class="num">${metres(d)}</span><span>${Math.round(d.h*3.28084).toLocaleString('en-CA')} feet</span></div>`:''}<div><span class="num">${d.f}</span><span>storeys</span></div><div><span class="num">${d.y||'–'}</span><span>${brief?'finished':d.y?'expected completion':'no date published'}</span></div></div>
<div class="btns">${inModel(d)?`<a class="btn go" href="#/skyline?tower=${d.id}">See it in 3D</a>`:''}<a class="btn" href="#/map?tower=${d.id}">Show on the map</a></div>
${d.h?'':'<p class="soft" style="margin-top:20px">The height in metres has not been published.</p>'}${note}
<div class="block"><h2>Key facts</h2><dl>${facts.map(f=>`<div><dt>${f[0]}</dt><dd>${f[1]}</dd></div>`).join('')}</dl></div>
${d.k?`<div class="block"><h2>${soft?'How it is planned to look':'How it will look'}</h2><p>${d.k}</p>${d.i?`<p><a href="${d.i}">See the design at its source</a></p>`:''}</div>`:''}${d.b?`<div class="block"><h2>At street level</h2><p>${d.b}</p></div>`:''}
<div class="block"><h2>The neighbourhood</h2><p>${d.w||h.t}</p></div></div></article></div>
${major?tracker(d):''}
<section class="sect in"><div class="head"><h2>Getting there and what’s nearby</h2></div><div class="near" style="margin-bottom:30px"><div><h3>${close.length?'Transit stations':'Closest station'}</h3><ul>${transit.map(t=>`<li><span>${t.n} <span class="soft">${KIND[t.k]}</span></span><span>${far(t.km)}</span></li>`).join('')}</ul></div>${marks.length?`<div><h3>Landmarks</h3><ul>${marks.map(t=>`<li><span>${t.n}</span><span>${far(t.km)}</span></li>`).join('')}</ul></div>`:''}${around.length?`<div><h3>Other towers</h3><ul>${around.map(x=>`<li><a href="#/tower/${x.e.id}">${x.e.n}</a><span>${far(x.km)}</span></li>`).join('')}</ul></div>`:''}</div>
<div class="mini" id="mini" role="region" aria-label="Map around ${d.n}"></div><p class="soft" style="margin-top:12px;font-size:15px">Distances are straight lines, so walks are longer.${d.at[2]?' The pin for this tower is approximate.':''}</p></section>
<section class="sect in"><h2>Check the facts</h2><ul class="srcs" style="margin-top:16px">${srcs.map(s=>`<li>${s[1]}: <a href="${s[0]}">${new URL(s[0]).hostname.replace('www.','')}</a></li>`).join('')}</ul><p class="soft" style="margin-top:8px">Checked December 24, 2026. Developers’ renderings are copyrighted, so we link to them instead of copying them.</p></section>
<section class="sect in"><div class="head"><h2>Related towers</h2></div>${cards(related(d),'three')}</section>`;
 if(major)wireTracker(d);
 lazyMap($('#mini'),{list:()=>[d,...around.map(x=>x.e)],sel:d.id,center:d.at,zoom:15});
 return {t:d.n,d:`${d.n}, ${d.c}: ${size(d)}. ${stage(d)}. ${d.t}`,img:d.ph}}

/* Construction tracker */
const stageOf=(d,i)=>i===d.pics.length-1?4:d.pics[i][1];
function tracker(d){return `<section class="track"><div class="sect in"><h2>Watch it rise</h2><p class="soft" style="margin-top:10px">${d.pics.length} dated photos, oldest to newest. Grey stages have no openly licensed photo.</p>
<div class="stages">${STAGES.map((s,k)=>{const i=d.pics.findIndex((_,i)=>stageOf(d,i)===k);return i<0?`<div>${s}<small>${k===5?'Not finished yet':'No photo'}</small></div>`:`<button data-pic="${i}" data-stage="${k}">${s}<small>${when(d.pics[i][0])}</small></button>`}).join('')}</div>
<div class="view"><div id="big"></div><div><div id="cap" aria-live="polite"></div><div class="btns"><button class="btn" id="prev">Earlier</button><button class="btn" id="next">Later</button></div></div></div>
<div class="strip">${d.pics.map((p,i)=>`<button data-pic="${i}" aria-label="Photo from ${when(p[0])}">${img(p[0],'')}${PHOTOS[p[0]][0].slice(0,7).replace('-',' / ')}</button>`).join('')}</div></div></section>`}
function wireTracker(d){let i=d.pics.length-1;const show=n=>{i=n;const [f,,c]=d.pics[i];$('#big').innerHTML=img(f,`${d.n}, ${when(f)}`,1);$('#big img').classList.add('fade');
  $('#cap').innerHTML=`<time class="num" datetime="${PHOTOS[f][0]}">${when(f)}</time><p>${c}</p><p class="soft" style="font-size:15px">${credit(f)}</p>`;$('#prev').disabled=!i;$('#next').disabled=i===d.pics.length-1;
  $$('.strip [data-pic]').forEach(b=>b.toggleAttribute('aria-current',+b.dataset.pic===i));$$('[data-stage]').forEach(b=>b.toggleAttribute('aria-current',+b.dataset.stage===stageOf(d,i)))};
 $$('.track [data-pic]').forEach(b=>b.addEventListener('click',()=>show(+b.dataset.pic)));$('#prev').addEventListener('click',()=>show(i-1));$('#next').addEventListener('click',()=>show(i+1));show(i);
 const s=$('.strip');s.scrollLeft=s.scrollWidth}

/* ---------- Map ---------- */
const lazyMap=(el,o)=>{const start=()=>import('./map.js').then(m=>{if(el.isConnected)return cleanup.push(m.makeMap(el,o)),0}).catch(()=>{if(el.isConnected)el.innerHTML='<p style="padding:24px">The map could not load. Check your connection and reload the page.</p>'});
 if(o.now)return start();const io=new IntersectionObserver(e=>{if(e[0].isIntersecting){io.disconnect();start()}},{rootMargin:'400px'});io.observe(el);cleanup.push({destroy:()=>io.disconnect()})};
function mapPage(_,qs){const p=new URLSearchParams(qs),sel=p.get('tower');readUrl(qs);
 main.innerHTML=`<div class="in"><div class="pagehead low"><h1>Interactive map</h1><p class="lede">Where every tower stands or would stand. Choose a marker for a preview.</p></div>${filterBar()}
<div class="bar"><p role="status" id="count"></p><div><a class="btn" href="#/skyline">Switch to 3D downtown</a></div></div><div class="jump" id="jump" role="group" aria-label="Jump to an area"></div>
<div id="map" role="region" aria-label="Map of towers in the Greater Toronto Area"></div><div id="none" hidden>${emptyMsg}</div>
<div class="legend">${ORDER.map(s=>`<span class="st ${KEY[s]}">${s}</span>`).join('')}<span>Numbered circles hold several towers</span><span id="mapstate" role="status">Loading streets…</span></div><p class="soft" style="margin:12px 0 60px;font-size:15px">Pins sit at the street address or named corner. A few are approximate, and those towers say so.</p></div>`;
 let api;const update=()=>{const n=filtered().length;$('#count').innerHTML=`${n} of ${TOWERS.length} towers shown${any()?' <button class="link" data-clear>Clear filters</button>':''}`;$('#none').hidden=!!n;api?.sync()};
 wireFilters('map',()=>{update();if(filtered().length&&any())api?.fitAll()});update();
 lazyMap($('#map'),{now:1,list:filtered,sel,jump:$('#jump'),state:$('#mapstate'),ready:a=>{api=a;if(any())a.fitAll();if(byId.has(sel)){a.open(sel);$('#map').scrollIntoView({block:'center'})}}});
 return {t:'Interactive map',d:'Map of upcoming and completed towers in the Greater Toronto Area with streets, status markers and filters.'}}

/* ---------- 3D explorer ---------- */
function skyline(_,qs){const p=new URLSearchParams(qs);
 main.innerHTML=`<div class="sky" id="sky"><div class="wait" role="status"><h1>Building the city model</h1><p class="soft">Loading 9,000 building shapes…</p></div></div>`;
 import('./explorer.js').then(m=>{if($('#sky'))cleanup.push(m.openExplorer($('#sky'),{tower:p.get('tower'),year:+p.get('year'),inModel,shot,status,size,due}))}).catch(e=>{console.error(e);if($('#sky'))$('#sky').innerHTML='<div class="wait"><h1>The 3D model could not start</h1><p>Your browser may have 3D graphics turned off, or the connection dropped. The map shows the same towers.</p><a class="btn go" href="#/map">Open the map</a></div>'});
 return {t:'Explore the skyline in 3D',d:'Interactive 3D model of downtown Toronto with completed, rising, approved and proposed towers from 2026 to 2040.'}}

/* ---------- Neighbourhoods ---------- */
const inHood=id=>TOWERS.filter(d=>d.hood===id).sort(tall);
const hoodCards=ids=>`<ul class="hoods">${ids.map(hood).map(h=>{const L=inHood(h.id),u=L.filter(upcoming).length;return `<li><a class="card" href="#/neighbourhood/${h.id}"><span class="shot">${img(h.p,HOODCAP[h.id]||h.n)}</span><h3>${h.n}</h3><span class="place">${u?u+' upcoming':'Nothing new tracked'}, ${L.length-u} completed</span></a></li>`}).join('')}</ul>`;
const BEYOND=[['mcc','Mississauga',81,'M3 at M City tops the skyline at about 260 m. The Exchange District’s tallest tower follows at 72 storeys, and M4 adds another 67 nearby.'],['vmc','Vaughan',59,'CG Tower is the tallest today. 7Central put up its first crane in June 2026 near the subway, with a tallest tower of 55 storeys.'],['hh','Brampton',44,'Thirteen buildings and 5,146 homes are proposed on Heritage Road, by a future GO station.'],['mk','Markham',42,'Two tall projects sit near Mount Joy GO. One has switched from condos to rentals.'],['pk','Pickering',37,'Universal City is rising by the GO station, with later phases planned at 46 and 54 storeys.']];
function neighbourhoods(){main.innerHTML=`<div class="in"><div class="pagehead"><h1>Neighbourhoods</h1><p class="lede">Tall buildings gather around transit and jobs. These 14 areas hold every tower in the guide.</p></div>
<section style="padding-block:20px 70px"><h2 style="margin-bottom:24px">Toronto</h2>${hoodCards(HOODS.filter(h=>h.c===TORONTO).map(h=>h.id))}</section>
<section class="sect"><h2 style="margin-bottom:24px">Beyond Toronto</h2>${hoodCards(HOODS.filter(h=>h.c!==TORONTO).map(h=>h.id))}<div class="beyond" style="margin-top:60px">${BEYOND.map(b=>`<div><h3><a href="#/neighbourhood/${b[0]}">${b[1]}</a></h3><div class="num">${b[2]}</div><p>storeys in its tallest tracked tower. ${b[3]}</p></div>`).join('')}</div></section></div>`;
 return {t:'Neighbourhoods',d:'Explore tower development by neighbourhood, from the Financial District to Vaughan Metropolitan Centre and Mississauga City Centre.'}}
function neighbourhood(id){const h=hood(id);if(!h)return missing('We could not find that neighbourhood.');
 const L=inHood(id),up=L.filter(upcoming),done=L.filter(d=>!upcoming(d)),mid=[(h.b[0][0]+h.b[1][0])/2,(h.b[0][1]+h.b[1][1])/2];
 const T=STATIONS.map(s=>({n:s[0],k:s[1],km:Math.min(...(L.length?L.map(d=>km(d.at,[s[2],s[3]])):[km(mid,[s[2],s[3]])]))})).sort((a,b)=>a.km-b.km),near=T.filter(t=>t.km<1).slice(0,6),st=near.length?near:T.slice(0,2);
 const stats=[[up.filter(d=>d.s===BUILD_S).length,'under construction'],[up.filter(d=>d.s!==BUILD_S).length,'proposed or approved'],[done.length,'completed'],[metres(L[0])||L[0].f,metres(L[0])?'tallest: '+L[0].n:'storeys, tallest: '+L[0].n]];
 main.innerHTML=`<div class="in"><nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="#/">Home</a></li><li><a href="#/neighbourhoods">Neighbourhoods</a></li><li aria-current="page">${h.n}</li></ol></nav>
<div class="pagehead"><h1>${h.n}</h1><p class="lede">${h.t}</p><p>${h.x}</p></div></div>
<figure class="in"><img src="img/${h.p}.jpg" width="${PHOTOS[h.p][4]}" height="${PHOTOS[h.p][5]}" alt="${HOODCAP[id]||h.n}" style="width:100%;max-height:70svh;object-fit:cover;object-position:50% 50%"><figcaption>${HOODCAP[id]||h.n}, ${when(h.p)}. ${credit(h.p)}</figcaption></figure>
<div class="in"><div class="stats" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr));margin-top:20px">${stats.map(s=>`<div style="padding:24px 16px 24px 0;line-height:1.35" class="soft"><span class="num" style="display:block;margin-bottom:8px">${s[0]}</span>${s[1]}</div>`).join('')}</div>
${up.length?`<section class="sect"><div class="head"><h2>Upcoming</h2></div>${cards(up)}</section>`:''}
<section class="sect"><div class="head"><h2>On the map</h2><a class="btn" href="#/map?hood=${id}">Open in the full map</a></div><div class="mini" id="mini" style="height:460px" role="region" aria-label="Map of ${h.n}"></div>
<div class="block" style="max-width:560px"><h3 style="margin-bottom:8px">${near.length?'Stations within 1 km of a tower here':'Closest stations'}</h3><div class="near" style="display:block"><ul>${st.map(t=>`<li><span>${t.n} <span class="soft">${KIND[t.k]}</span></span><span>${far(t.km)}</span></li>`).join('')}</ul></div></div></section>
${done.length?`<section class="sect"><div class="head"><h2>Already standing</h2></div>${cards(done)}</section>`:''}</div>`;
 lazyMap($('#mini'),{list:()=>L,bounds:h.b});
 return {t:h.n,d:h.t,img:h.p}}

/* ---------- Timeline ---------- */
const mini=d=>`<a href="#/tower/${d.id}"><span class="th num">${d.ph&&!d.phCap?`<img src="img/${d.ph}.jpg" alt="" loading="lazy">`:d.f}</span><span><b>${d.n}</b><small>${size(d)}${d.c===TORONTO?'':', '+d.c}</small></span></a>`;
function timeline(){const years=[...new Set(TOWERS.filter(d=>upcoming(d)&&d.y).map(d=>d.y))].sort(),row=(h,s,L)=>`<section class="yr"><h2 class="num">${h}<small>${s}</small></h2><div class="tl">${L.sort(tall).map(mini).join('')}</div></section>`;
 const done=(a,b)=>TOWERS.filter(d=>!upcoming(d)&&d.y>=a&&d.y<=b),open=TOWERS.filter(d=>upcoming(d)&&!d.y),seq=TOWERS.filter(d=>d.pics.length>1&&d.id!=='ex1');
 main.innerHTML=`<div class="in"><div class="pagehead"><h1>Timeline</h1><p class="lede">When towers are due, when the ones around them were finished, and photo histories of the biggest sites.</p></div>
<section style="padding-bottom:56px"><div class="head"><div><h2>Follow a site in photos</h2><p>Dated photos of each site, oldest to newest.</p></div></div><div class="tl">${seq.map(d=>`<a href="#/tower/${d.id}"><span class="th"><img src="img/${d.ph}.jpg" alt="" loading="lazy"></span><span><b>${d.n}</b><small>${d.pics.length} photos, ${[...new Set([d.pics[0],d.pics[d.pics.length-1]].map(p=>PHOTOS[p[0]][0].slice(0,4)))].join(' to ')}</small></span></a>`).join('')}</div></section>
<h2 style="padding-bottom:22px">Expected completion</h2>${years.map(y=>row(y,'Published estimate',TOWERS.filter(d=>upcoming(d)&&d.y===y))).join('')}${row('Open','No completion date published',open)}
<p class="soft" style="padding:10px 0 60px">Completion estimates come from developers and news reports, and they often slip.</p>
<h2 style="padding-bottom:22px">Already finished</h2>${row('2020s','Completed',done(2020,2029))}${row('2010s','Completed',done(2010,2019))}${row('Older','Finished before 2010',done(0,2009))}</div>`;
 return {t:'Timeline',d:'Expected completion years for upcoming GTA towers, and construction photo histories.'}}

/* ---------- About ---------- */
function about(){const used=new Set([...TOWERS.flatMap(d=>[d.ph,...d.pics.map(p=>p[0])]),...HOODS.map(h=>h.p),'hero','hero-dusk'].filter(Boolean));
 main.innerHTML=`<div class="in"><div class="pagehead"><h1>About this guide</h1><p class="lede">An independent, sourced look at where the Greater Toronto Area’s skyline has come from and where it is going. It is not affiliated with any developer or city.</p></div>
<div class="two" style="padding-block:20px 70px"><section><h2>What’s included</h2><p>Major towers above about 150 m that are proposed, approved or under construction, plus the leading projects in smaller cities.</p><p>Completed towers are those over 200 m in downtown Toronto on Wikipedia’s list, and the tallest finished ones in Mississauga, Vaughan and midtown.</p><p>It is a curated selection, not a full register. Checked December 24, 2026.</p></section>
<section><h2>What each status means</h2><ul><li><span class="st C">Under construction</span><br><span class="soft">Work on site, from foundations up. “Topped out” means full height is reached but the building is not finished.</span></li><li><span class="st A">Approved</span><br><span class="soft">A source reports a planning approval or an accepted settlement, but building has not started. Each tower explains the basis.</span></li><li><span class="st P">Proposed</span><br><span class="soft">Still in planning, or no approval we could confirm.</span></li><li><span class="st F">Completed</span><br><span class="soft">Listed as finished.</span></li></ul></section>
<section><h2>Where sources disagree</h2><p>Heights can differ by a few metres between reports. Figures come from the source linked on each tower, usually UrbanToronto. Its overview of the 300 m group dates from August 2025, so proposed designs may have moved since.</p><p>Map pins sit at the street address or named corner. Where only the site is known, the tower’s page says the pin is approximate.</p></section>
<section><h2>About the 3D model</h2><p>Existing buildings are drawn from OpenStreetMap shapes and heights. About three in ten shapes have no recorded height and are drawn at 8 m.</p><p>Upcoming towers are plain blocks at their published height, because exact shapes are not openly available. Lit windows are decoration.</p></section>
<section><h2>Main sources</h2><ul><li><a href="https://urbantoronto.ca/news/2025/08/torontos-tallest-supertalls-shaping-skyline.59170">UrbanToronto: the nine supertalls</a></li><li><a href="https://www.ctvnews.ca/toronto/photos/2026/01/28/these-are-torontos-supertall-skyscrapers-set-to-remake-the-skyline/">CTV News: supertalls, January 2026</a></li>${['Toronto','Mississauga','Vaughan'].map(c=>`<li><a href="https://en.wikipedia.org/wiki/List_of_tallest_buildings_in_${c}">Wikipedia: tallest buildings in ${c}</a></li>`).join('')}<li><a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>: streets, shoreline, stations and building shapes</li></ul></section>
<section><h2>Before you rely on a figure</h2><p>Check with the municipality or the developer. Plans change, and completion dates often slip.</p></section></div>
<section class="sect"><h2>Photo credits</h2><p class="soft" style="margin:12px 0 22px">All from Wikimedia Commons, resized and in places cropped by the layout. Each can be reused under its own licence.</p><ul class="cols">${[...used].map(f=>`<li>${PHOTOS[f][3].replace(/\.jpe?g$/i,'')}, by ${credit(f)}</li>`).join('')}</ul></section></div>`;
 return {t:'About',d:'Sources, status definitions, method and photo credits for GTA Skyline Ahead.'}}
function missing(m){main.innerHTML=`<div class="in pagehead"><h1>Page not found</h1><p class="lede">${m}</p><div class="btns" style="margin-top:24px"><a class="btn go" href="#/developments">Browse all towers</a><a class="btn" href="#/">Go home</a></div></div>`;return {t:'Page not found'}}

/* ---------- Hover and focus details ---------- */
const tip=$('#tip'),HOT='[data-id],[data-lm],[data-g]';
const info=e=>{if(e.dataset.lm){const s=SPOTS[e.dataset.lm];return `<b>${s[0]}</b><em>${s[2]}</em>${s[3]}`}
 if(e.dataset.g){const g=e.dataset.g.split('|').map(i=>byId.get(i).n);return `<b>${g.length} towers here</b>${g.slice(0,8).join(', ')}${g.length>8?` and ${g.length-8} more`:''}`}
 const d=byId.get(e.dataset.id);return `<b>${d.n}</b><em>${size(d)}<br>${stage(d)}. ${due(d)}</em>${d.t}`};
function show(e,x,y){const h=info(e);if(tip.innerHTML!==h)tip.innerHTML=h;tip.hidden=false;const w=tip.offsetWidth,t=tip.offsetHeight;
 let l=x+18,a=y+18;if(l+w>innerWidth-12)l=Math.max(12,x-w-18);if(a+t>innerHeight-12)a=Math.max(12,y-t-18);tip.style.left=l+'px';tip.style.top=a+'px'}
const hide=()=>{tip.hidden=true};
addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;const o=e.target.closest?.(HOT);o?show(o,e.clientX,e.clientY):hide()});
document.addEventListener('pointerleave',hide);
addEventListener('focusin',e=>{const o=e.target.closest(HOT)||e.target.querySelector?.(':scope > '+HOT);if(o&&e.target.matches(':focus-visible')){const b=o.getBoundingClientRect();show(o,b.left+b.width/2,b.top+b.height/2)}else hide()});
addEventListener('keydown',e=>{if(e.key==='Escape')hide()});addEventListener('scroll',hide,{passive:true});
main.addEventListener('click',e=>{const s=e.target.closest('.hs');if(!s)return;if(s.dataset.id)location.hash='#/tower/'+s.dataset.id;else{const b=s.getBoundingClientRect();show(s,e.clientX||b.left+20,e.clientY||b.top+20)}});
// A photo that fails to load leaves a readable card instead of a broken icon
addEventListener('error',e=>{if(e.target.tagName==='IMG'&&e.target.closest('.shot'))e.target.replaceWith(Object.assign(document.createElement('span'),{className:'none',textContent:'This photo did not load.'}))},true);

/* ---------- Pages ---------- */
const PAGES={'':home,skyline,developments,tower,map:mapPage,neighbourhoods,neighbourhood,timeline,about};
const OLD={photos:'timeline',where:'map',directory:'developments',dates:'timeline',cities:'neighbourhoods',sources:'about'};
let cleanup=[],gone=new AbortController(),here=null,linked=false;const seen={};
history.scrollRestoration='manual';
addEventListener('scroll',()=>{if(here!==null&&here===location.hash)seen[here]=scrollY},{passive:true});
document.addEventListener('click',e=>{if(e.target.closest('a[href^="#/"]')){linked=true;$('.top').classList.remove('open');$('#menu').setAttribute('aria-expanded','false')}});
function render(){const raw=location.hash.replace(/^#\/?/,''),old=OLD[raw];if(old){location.replace('#/'+old);return}
 const back=here!==null&&!linked,first=here===null;linked=false;cleanup.forEach(c=>c?.destroy?.());cleanup=[];gone.abort();gone=new AbortController();hide();here=location.hash;
 const [path,qs='']=raw.split('?'),[page,id]=path.split('/'),fn=Object.hasOwn(PAGES,page)?PAGES[page]:()=>missing('That address does not lead anywhere.');
 const m=fn(decodeURIComponent(id||''),qs)||{};document.title=(m.t?m.t+' | ':'')+'GTA Skyline Ahead';if(m.d)$('meta[name=description]').content=m.d;
 const cur={tower:'developments',neighbourhood:'neighbourhoods'}[page]||page;$$('#nav a').forEach(a=>{const on=a.getAttribute('href')==='#/'+cur;on?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')});
 document.body.classList.toggle('full',page==='skyline');
 scrollTo({top:back?seen[here]||0:0,behavior:'instant'});if(!first&&!back)main.focus({preventScroll:true})}
addEventListener('hashchange',render);
$('#menu').addEventListener('click',()=>{const o=$('.top').classList.toggle('open');$('#menu').setAttribute('aria-expanded',o)});
$('.find').addEventListener('submit',e=>{e.preventDefault();const q=e.target.q.value.trim();linked=true;$('.top').classList.remove('open');const to='#/developments'+(q?'?q='+encodeURIComponent(q):'');if(location.hash===to)render();else location.hash=to;e.target.reset()});
render();
