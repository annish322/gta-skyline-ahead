// Regional Atlas. The map fills the screen; layers sit on the left, details on the right, figures and the timeline along the bottom.
import {$,$$,main,num} from './core.js';
import {STATIONS,KIND} from './data.js';
import {infraById} from './infra.js';
import {openMap,RAMP,USE,MODE} from './atlas/map.js';
import {load,shapes,SOURCES} from './atlas/data.js';
import {GROUPS,ITEM,SAME,START,STOPS_T,era} from './atlas/layers.js';
import {describe,fromLink} from './atlas/facts.js';
const KEEP='gsaAtlas',svg=(d,w=2)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const X='M6 6l12 12M18 6L6 18',DOWN='M6 9l6 6 6-6';
const prefs=()=>{try{return JSON.parse(localStorage.getItem(KEEP))||{}}catch{return {}}};
const swatch=([,,c,m])=>`<i class="asw ${m}" style="--c:${c}"></i>`;
const IDEAS=[['hood:to165','Harbourfront-CityPlace'],['muni:3521005','Mississauga'],['stop:u','Union station'],['line:ontario','Ontario Line'],['muni:3519028','Vaughan']];
const REGIONS=[['3520','Toronto'],['3521','Peel Region'],['3519','York Region'],['3518','Durham Region'],['3524','Halton Region']];

export function atlas(_,qs,ctx){
 const q=new URLSearchParams(qs),P={base:'sat',labels:true,calm:false,...prefs()},small=()=>innerWidth<=900;
 let T=STOPS_T.find(t=>t.y===+q.get('y'))||STOPS_T.find(t=>t.now),sel='',M=null,run=0,names={},band=null;
 const on={n:new Set(START.n),p:new Set(START.p),f:new Set(START.f)},E=()=>era(T.y),now=()=>on[E()];
 if(q.has('l'))on[E()]=new Set(q.get('l').split(',').filter(k=>ITEM[k]?.[5].includes(E())));
 const calm=()=>P.calm||matchMedia('(prefers-reduced-motion:reduce)').matches;
 let open={lay:!small(),info:innerWidth>1200,stats:innerWidth>1200&&innerHeight>640};
 const view=(q.get('v')||'').split(',').map(Number),good=view.length===3&&view.every(Number.isFinite)&&view[0]>-81.5&&view[0]<-77.3&&view[1]>42.7&&view[1]<45&&view[2]>=7&&view[2]<=18;

 main.innerHTML=`<div class="atl dark" id="atl"><h1 class="vh">Interactive regional atlas of the Greater Toronto Area</h1><div id="amap"></div><p id="aload" role="status">Loading the map…</p>
<section class="apan alay" id="alay" aria-label="Map layers"><header><h2>${svg('M12 3l9 5-9 5-9-5zM3 13l9 5 9-5',1.8)}Map layers</h2><button class="aic" data-shut="lay" aria-label="Hide the map layers">${svg(X)}</button></header><div class="ascroll" id="layers"></div></section>
<aside class="apan ainfo" id="ainfo" aria-label="Details"><button class="aic ashut" data-shut="info" aria-label="Close the details">${svg(X)}</button><div class="ascroll" id="info"></div></aside>
<div class="actl" role="group" aria-label="Map controls"><button data-do="in" aria-label="Zoom in" title="Zoom in">${svg('M12 5v14M5 12h14')}</button><button data-do="out" aria-label="Zoom out" title="Zoom out">${svg('M5 12h14')}</button><button data-do="home" aria-label="Show the whole GTA" title="Show the whole GTA">${svg('M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5')}</button><button data-do="north" aria-label="Turn north up" title="North. Click to turn the map upright"><span id="needle"><b>N</b>${svg('M12 4l5 14-5-3-5 3z',1.6)}</span></button></div>
<div class="aopen"><button data-open="lay">${svg('M12 3l9 5-9 5-9-5zM3 13l9 5 9-5',1.8)}<span>Layers</span></button><button data-open="info">${svg('M12 11v6M12 7.500v.1M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18z',1.8)}<span>Details</span></button><button data-open="stats">${svg('M4 20V10M10 20V4M16 20v-7M21 20H3',1.8)}<span>Figures</span></button></div>
<div class="abot"><section class="astrip" id="astats" aria-label="Regional figures"></section>
<section class="atime" aria-label="Timeline"><p id="ayear" aria-live="polite"></p><div class="arail" role="group" aria-label="Choose a year">${STOPS_T.map(t=>`<button data-y="${t.y}" class="${era(t.y)}">${t.y}</button>`).join('')}</div><p id="anote" aria-live="polite"></p><button class="aic" data-toggle="stats" id="astog" aria-expanded="true">${svg(DOWN)}</button></section></div>
<div id="atip" hidden></div><div id="aset" class="apan" role="dialog" aria-label="Map settings" hidden></div></div>`;
 const root=$('#atl'),tip=$('#atip');

 /* ---------- What is open. Phones show one panel at a time ---------- */
 const pad=()=>{if(small()){const h=root.clientHeight,low=(open.lay||open.info||open.stats)?Math.min(h*.5,h-160):120;return {top:24,bottom:low,left:22,right:58}}
  const b=$('.abot').offsetHeight+18,w=root.clientWidth;return {top:22,bottom:Math.min(b,Math.max(90,root.clientHeight-190)),left:open.lay?Math.min(300,w*.3):24,right:open.info?Math.min(400,w*.38):64}};
 function panes(k,v){if(k){if(small()&&v)open={lay:false,info:false,stats:false};open[k]=v}for(const p of ['lay','info','stats'])root.classList.toggle('o-'+p,open[p]);$$('[data-open]').forEach(b=>b.setAttribute('aria-expanded',open[b.dataset.open]));const t=$('#astog');t.setAttribute('aria-expanded',open.stats);t.setAttribute('aria-label',open.stats?'Hide the regional figures':'Show the regional figures')}

 /* ---------- Address bar: the place, layers, year and view can all be shared ---------- */
 const same=(a,b)=>a.size===b.length&&b.every(k=>a.has(k));
 const url=()=>{const p=[];if(sel)p.push('sel='+encodeURIComponent(sel).replace(/%3A/g,':').replace(/%2C/g,','));if(!T.now)p.push('y='+T.y);if(!same(now(),START[E()]))p.push('l='+[...now()].join());if(moved)p.push('v='+(M?M.view():view).map((n,i)=>n.toFixed(i<2?4:2)));ctx.sync('#/atlas'+(p.length?'?'+p.join('&'):''))};
 let moved=good;

 /* ---------- Layers ---------- */
 const LEG={pop:1,res:1,jobs:1,built:1,heights:1};
 const legend=k=>{if(k==='landuse')return `<ul class="alegend">${USE.map(u=>`<li><i style="--c:${u[1]}"></i>${u[2]}</li>`).join('')}</ul><p class="aq">OpenStreetMap land use. Blank land is not mapped as one of these.</p>`;if(!LEG[k])return '';const R=RAMP[k];
  return `<div class="alegend" role="group" aria-label="${ITEM[k][1]} legend">${R.b.map((b,i)=>k==='built'?`<span><i style="--c:${b[1]}"></i>${b[2]}</span>`:`<button data-band="${k}:${i}" aria-pressed="${band===k+':'+i}"><i style="--c:${b[1]}"></i>${b[2]}</button>`).join('')}</div><p class="aq">${{pop:'People per km², 2021 census. Pick a band to see only that.',res:'Homes per km², 2021 census.',jobs:'Jobs per km², 2025. Only 33 planning areas in Toronto have open figures.',built:`Share of the homes standing in 2021 that were built by ${T.to||T.y}. Homes since torn down are not counted.`,heights:'Outside Toronto, many buildings have no recorded height.'}[k]}</p>`};
 function layers(){const e=E(),S=now(),shut=new Set($$('#layers details:not([open])').map(d=>d.dataset.g)),first=!$('#layers').children.length;
  $('#layers').innerHTML=GROUPS.map(([g,ic,L],i)=>{const V=L.filter(x=>e==='p'||x[0]!=='built');return `<details data-g="${g}" ${(first?i<3:!shut.has(g))?'open':''}><summary>${svg(ic,1.7)}${g}<small>${V.filter(x=>S.has(x[0])).length||''}</small></summary>${V.map(x=>{const [k,n,,,note,W]=x,ok=W.includes(e)&&!(k==='built'&&!T.built),v=ok&&S.has(k);return `<label class="alr ${ok?'':'off'}">${swatch(x)}<span>${n}${ok?note?`<small>${note}</small>`:'':`<small>No data for ${T.y}</small>`}</span><input type="checkbox" role="switch" data-l="${k}" ${v?'checked':''} ${ok?'':'disabled'}></label>${v?legend(k):''}`}).join('')}</details>`}).join('')+'<button class="link asrc" data-do="sources">Where the data comes from</button>'}
 const paint=()=>{const S=new Set([...now()].filter(k=>ITEM[k][5].includes(E())&&!(k==='built'&&!T.built)));M?.sync(S,T);M?.era(E());for(const k of ['pop','res','jobs','heights']){const [a,i]=(band||'').split(':');M?.band(k,a===k?+i:null)}};
 function flip(k,v){const S=now();if(v){if(SAME.includes(k))SAME.forEach(x=>S.delete(x));S.add(k)}else S.delete(k);if(band?.startsWith(k+':'))band=null;layers();paint();url();figures()}

 /* ---------- Figures along the bottom ---------- */
 let POP,ST,REG,OPEN=null;
 const total=(o,y)=>REGIONS.reduce((s,[r])=>s+(o[r][y]||0),0);
 const spark=()=>{const Y=[...Array(51)].map((_,i)=>2001+i),v=Y.map(y=>total(y<2026?POP.est:POP.proj,y)),hi=Math.max(...v),lo=4.5e6,x=y=>(y-2001)/50*200,yy=n=>46-(n-lo)/(hi-lo)*42,pt=(a,b)=>Y.slice(a,b).map((y,i)=>`${x(y).toFixed(1)},${yy(v[a+i]).toFixed(1)}`).join(' ');const m=T.est||T.proj;
  return `<svg class="aspark" viewBox="0 0 200 50" preserveAspectRatio="none" role="img" aria-label="Population from ${num(v[0])} in 2001 to ${num(v[24])} in 2025, projected to reach ${num(v[50])} in 2051"><polyline points="${pt(0,25)}"/><polyline class="f" points="${pt(24,51)}"/>${m?`<path class="m" d="M${x(m)} 0V50"/>`:''}</svg><p class="aax"><span>2001</span><span>Estimate, then projection</span><span>2051</span></p>`};
 function figures(){const el=$('#astats');if(!ST||!el)return;const n=T.est?total(POP.est,T.est):T.proj?total(POP.proj,T.proj):T.pop?.[1],b25=total(POP.est,2025),b15=total(POP.est,2015),by=T.built?REG.reduce((s,r)=>s+r.b.slice(0,{1960:1,1980:2,2000:4,2012:6}[T.built]).reduce((a,x)=>a+x,0),0):0,all=REG.reduce((s,r)=>s+r.p,0),area=REG.reduce((s,r)=>s+r.a,0),max=Math.max(...ST.people),dug=E()==='p'?(OPEN||[]).filter(s=>s[1]<=T.y).reduce((t,[,,p])=>t+p.slice(1).reduce((s,b,i)=>s+Math.hypot((b[0]-p[i][0])*80.5,(b[1]-p[i][1])*110.95),0)/2,0):0,K=E()==='p'?[['subway',dug]]:Object.entries(ST.km),km=E()==='p'?72:Math.max(...K.map(k=>k[1])),nm={subway:'Subway',lrt:'Light rail',streetcar:'Streetcar',go:'GO trains',bus:'GO buses',brt:'Bus rapid transit'},live=E()==='n';
  el.innerHTML=`<article><h2>GTA overview</h2><div class="abig"><div><b class="num">${n?num(n):'–'}</b><small>${T.est?`people, July ${T.est} estimate`:T.proj?`people, projected for ${T.proj}`:T.pop?T.pop[0]:'No population figure on these borders'}</small></div>${live?`<div><b class="num">+${((b25/b15-1)*100).toFixed(1)}%</b><small>since 2015</small></div>`:T.proj?`<div><b class="num">+${((n/b25-1)*100).toFixed(0)}%</b><small>from 2025</small></div>`:by?`<div><b class="num">${(by/1e6).toFixed(2)}M</b><small>homes of today built by ${T.to||T.y}</small></div>`:''}${E()==='p'?'':`<div><b class="num">${num(area)}</b><small>km² of land</small></div>`}</div>${spark()}</article>
<article><h2>Population density</h2><p class="asub">${num(all/area)} people per km² on average, 2021 census</p><div class="adist" role="group" aria-label="People by how dense their part of the GTA is">${RAMP.pop.b.map((b,i)=>`<button data-band="pop:${i}" aria-pressed="${band==='pop:'+i}" ${live?'':'disabled'} aria-label="${b[2]} people per km²: ${num(ST.people[i])} people" title="${b[2]} per km²: ${num(ST.people[i])} people"><i style="height:${Math.max(4,ST.people[i]/max*100)}%;background:${b[1]}"></i><small>${(ST.people[i]/1e6).toFixed(1)}M</small></button>`).join('')}</div><p class="aax"><span>Low density</span><span>People living at each density</span><span>High</span></p></article>
<article><h2>Transit network</h2><div class="abars">${K.map(([k,v])=>`<div><span>${nm[k]}</span><i style="--c:${MODE[k]};--w:${Math.max(1.5,v/km*100)}%"></i><b>${num(v)} km</b></div>`).join('')}</div><p class="asub">${E()==='p'?`Only the subway has dated records here. By ${T.y}, ${dug?num(dug)+' km had opened':'none had opened'}.`:`${ST.near}% of residents live within 1 km of a subway, light rail or GO station, in a straight line.${live?'':' Today’s network, without planned lines.'}`}</p></article>
<article class="aqa"><h2>Quick actions</h2><a href="#/developments">${svg('M4 21V9l6-4v16M10 21h10V11l-10-3')}View development projects</a><button data-do="past">${svg('M12 7v5l3 2M4 12a8 8 0 1 0 3-6.200L4 8M4 4v4h4')}Explore historical imagery</button><a href="#/compare-areas?a=${encodeURIComponent('c:Toronto,c:Mississauga')}">${svg('M8 4v16M16 4v16M4 8h8M12 16h8')}Compare municipalities</a><button data-do="future">${svg('M4 18l6-6 4 4 6-8M20 8v5M20 8h-5')}View future scenarios</button></article>`}

 /* ---------- Details ---------- */
 const intro=()=>{const U=STATIONS.findIndex(s=>s[0]==='Union');return `<header><h2 tabindex="-1">Explore the region</h2><p>Click a neighbourhood, municipality, station or project on the map, or search for a place.</p></header><h3>Try one</h3><div class="achips">${IDEAS.map(([k,n])=>`<button data-sel="${k==='stop:u'?'stop:'+U:k}">${n}</button>`).join('')}</div><h3>The five regions</h3><ul class="alist areg">${REG?REGIONS.map(([id,n])=>{const r=REG.find(r=>r.id===id);return `<li><button data-sel="region:${id}"><span>${n}<small>${num(r.p)} people, ${num(r.p/r.a)} per km²</small></span></button></li>`}).join(''):''}</ul><p class="aq">Neighbourhood borders are official only in Toronto. Elsewhere you can select municipalities.</p>${links}`};
 const links='<h3>More views</h3><div class="achips"><a href="#/skyline">3D skyline</a><a href="#/map">Project map</a><a href="#/infrastructure">Infrastructure</a><a href="#/corridors">Growth corridors</a><a href="#/history">Historical Atlas</a><a href="#/changes">Change Detector</a><a href="#/simulator">Growth Simulator</a><a href="#/before-after">Before and after</a><a href="#/impact">Community impact</a><a href="#/reports">Reports</a><a href="#/data">Data explorer</a></div>';
 async function choose(s,{fly=true,focus=false,quiet=false}={}){const me=++run;if(s?.startsWith('city:'))s='muni:'+(await shapes('municipalities')).features.find(f=>f.properties.n===s.slice(5))?.properties.id;
  if(s?.startsWith('nb:'))s='hood:'+(await shapes('neighbourhoods')).features.find(f=>f.properties.n===s.slice(3))?.properties.id;
  if(!s){sel='';M?.mark([]);$('#info').innerHTML=intro();url();if(small()&&!quiet)panes('info',false);return}
  let d;try{d=await describe(s,T)}catch(e){console.warn(e);if(me===run){$('#info').innerHTML='<header><h2 tabindex="-1">This did not load</h2><p>Check your connection and choose the place again.</p></header>';panes('info',true)}return}
  if(me!==run||ctx.signal.aborted)return;if(!d){if(!quiet)return;return choose('',{quiet})}
  sel=s;const el=$('#info');el.innerHTML=`<button class="link aback" data-do="clear">${svg('M15 6l-6 6 6 6')}Whole region</button>`+d.html;el.scrollTop=0;d.after?.(el);if(!open.info)panes('info',true);if(focus)$('h2',el)?.focus({preventScroll:true});
  shown=d;if(M){M.mark(d.geo||[],d.pt);if(fly)go(d)}url()}
 let shown=null;const go=d=>d.box?M.fit(d.box,d.max||14.5):M.fly(d.pt,d.zoom||14);

 /* ---------- Time ---------- */
 function year(y,{fly=false}={}){T=STOPS_T.find(t=>t.y===y);band=null;time();layers();paint();figures();if(sel)choose(sel,{fly:false,quiet:true});else url();if(fly)toPhotos()}
 const inTO=()=>{const [x,y]=M.view();return x>-79.68&&x<-79.1&&y>43.56&&y<43.87},toPhotos=()=>M?.fit([[-79.62,43.58],[-79.13,43.84]],12);
 const time=()=>{$('#ayear').innerHTML=`<b class="num">${T.y}</b><span>${T.now?'Today':T.y>2026?'Future scenario':'Historical record'}</span>`;$('#anote').innerHTML=T.t+(T.photo&&!(M&&M.view()[2]>=10&&inTO())?' <button class="link" data-do="photos">Go to the photos</button>':'');$$('[data-y]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.y===T.y));root.dataset.era=E()};

 /* ---------- Sources and settings ---------- */
 const sources=()=>{run++;$('#info').innerHTML=`<button class="link aback" data-do="clear">${svg('M15 6l-6 6 6 6')}Whole region</button><header><h2 tabindex="-1">Where the data comes from</h2><p>Every layer, who published it, and what it leaves out.</p></header>${Object.values(SOURCES).map(([n,by,d,c,l,u])=>`<details class="asrcs"><summary>${n}<small>${by}</small></summary><dl>${[['Date',d],['Covers',c],['Units and limits',l]].map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl><a href="${u}">Open the source</a></details>`).join('')}`;panes('info',true);$('#info h2').focus({preventScroll:true})};
 const set=$('#aset'),gear=$('#sgear'),settings=v=>{set.hidden=!v;gear?.setAttribute('aria-expanded',v);if(!v)return;set.innerHTML=`<header><h2>Map settings</h2><button class="aic" data-do="noset" aria-label="Close the settings">${svg(X)}</button></header><fieldset><legend>Background</legend><label><input type="radio" name="base" value="sat" ${P.base==='sat'?'checked':''}>Satellite</label><label><input type="radio" name="base" value="dark" ${P.base!=='sat'?'checked':''}>Plain dark</label></fieldset><label class="alr"><span>Names on the map</span><input type="checkbox" role="switch" data-p="labels" ${P.labels?'checked':''}></label><label class="alr"><span>Reduce motion</span><input type="checkbox" role="switch" data-p="calm" ${P.calm?'checked':''}></label><button class="btn sm" data-do="reset">Reset the map</button>`;$('input',set).focus()};
 const save=()=>{try{localStorage.setItem(KEEP,JSON.stringify(P))}catch{}};

 /* ---------- One listener for every control ---------- */
 const O={signal:ctx.signal},act={in:()=>M?.zoom(1),out:()=>M?.zoom(-1),north:()=>M?.north(),home(){M?.home();moved=false},clear(){choose('')},sources,noset(){settings(false);gear?.focus()},past:()=>year(1960,{fly:true}),photos:()=>toPhotos(),future:()=>{year(2050);M?.home()},
  reset(){Object.assign(P,{base:'sat',labels:true,calm:false});save();for(const k in START)on[k]=new Set(START[k]);M?.base('sat');M?.labels(true);sel='';run++;$('#info').innerHTML=intro();M?.mark([]);year(2026);M?.home();moved=false;settings(false)}};
 root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.sel)choose(d.sel,{focus:true});else if(d.do)act[d.do]();else if(d.shut){panes(d.shut,false);if(d.shut==='info'&&sel)choose('',{quiet:true})}else if(d.open)panes(d.open,!open[d.open]);else if(d.toggle)panes(d.toggle,!open[d.toggle]);else if(d.y)year(+d.y);
  else if(d.band){band=band===d.band?null:d.band;const k=d.band.split(':')[0];if(band&&!now().has(k))flip(k,true),band=d.band;const at=d.band;layers();figures();paint();$(`[data-band="${at}"]`,b.isConnected?b.parentElement:root)?.focus({preventScroll:true})}},O);
 root.addEventListener('change',e=>{const i=e.target;if(i.dataset.l){const k=i.dataset.l;flip(k,i.checked);$(`[data-l="${k}"]`)?.focus({preventScroll:true})}else if(i.name==='base'){P.base=i.value;save();M?.base(P.base)}else if(i.dataset.p){P[i.dataset.p]=i.checked;save();if(i.dataset.p==='labels')M?.labels(P.labels)}},O);
 root.addEventListener('keydown',e=>{if(e.key==='Escape'){if(!set.hidden)act.noset();else if(sel){choose('');}}
  const y=e.target.dataset?.y,d={ArrowRight:1,ArrowLeft:-1}[e.key];if(y&&d){const n=STOPS_T[STOPS_T.findIndex(t=>t.y===+y)+d];if(n){e.preventDefault();year(n.y);$(`[data-y="${n.y}"]`).focus()}}},O);
 gear?.addEventListener('click',()=>settings(set.hidden),O);document.addEventListener('pointerdown',e=>{if(!set.hidden&&!e.target.closest('#aset,#sgear'))settings(false)},O);
 // The site search asks the atlas first; it flies to anything it can show
 addEventListener('goto',e=>{const s=fromLink(e.detail);if(s){e.preventDefault();choose(s,{focus:!small()})}},O);
 const ro=new ResizeObserver(()=>root.style.setProperty('--b',$('.abot').offsetHeight+(small()?0:12)+'px'));ro.observe($('.abot'));ctx.push({destroy:()=>ro.disconnect()});
 let rs;addEventListener('resize',()=>{clearTimeout(rs);rs=setTimeout(()=>{if(small()&&open.lay+open.info+open.stats>1)panes('info',!!sel),open.lay=open.stats=false;panes()},150)},O);

 /* ---------- Start ---------- */
 panes();time();layers();$('#info').innerHTML=intro();
 Promise.all([load('stats'),load('population'),load('regions')]).then(([a,b,c])=>{if(ctx.signal.aborted)return;ST=a;POP=b;REG=c;figures();if(!sel&&!$('#info .aback'))$('#info').innerHTML=intro()}).catch(()=>{$('#astats').innerHTML='<p class="aq">The regional figures did not load. Reload to try again.</p>'});
 const first=q.get('sel');if(first)choose(first,{fly:!good,quiet:true});
 load('names').then(n=>{names=Object.fromEntries([...n.hoods.map(h=>['hood:'+h[0],h[1]]),...n.munis.map(h=>['muni:'+h[0],h[1]])])}).catch(()=>{});
 let H,C;shapes('neighbourhoods').then(x=>H=x).catch(()=>{});shapes('municipalities').then(x=>C=x).catch(()=>{});
 load('transit').then(t=>{OPEN=t.subway;figures()}).catch(()=>{});
 const opened=s=>{if(s[0]==='North York Centre')return 1987;let y=9999;for(const [,yr,p] of OPEN||[])for(const [a,b] of p)if(yr<y&&Math.abs(b-s[2])<.0016&&Math.abs(a-s[3])<.0022)y=yr;return y};
 let oops=0;const say=t=>{const el=$('#aload');if(el){el.textContent=t;el.hidden=!t}};
 openMap($('#amap'),{view:good?view:null,pad,calm,opened,gone:()=>ctx.signal.aborted,
  pick(w){if(!set.hidden)settings(false);w?choose(w.k+':'+w.id,{fly:false}):sel&&choose('')},
  name:w=>w.k==='stop'?STATIONS[w.id][0]+' ('+KIND[STATIONS[w.id][1]]+')':w.k==='site'?infraById.get(w.id)?.n:names[w.k+':'+w.id]||'',
  outline:w=>w.k==='hood'?H?.features.find(f=>f.properties.id===w.id)?.geometry:w.k==='muni'?C?.features.find(f=>f.properties.id===w.id)?.geometry:null,
  tip(t,p){tip.hidden=!t||small();if(t&&!tip.hidden){tip.textContent=t;const w=tip.offsetWidth;tip.style.left=Math.min(p.x+16,root.clientWidth-w-10)+'px';tip.style.top=p.y+18+'px'}},
  moved(){if(!M)return;moved=true;url();if(T.photo)time()},turned:b=>{$('#needle').style.transform=`rotate(${-b}deg)`},
  trouble(k){if(k==='aerial')return;if(k==='omt'||k==='sat'){if(++oops===4)say('Some of the background map is not loading. The atlas layers still work.')}else say('One layer did not load. Switch it off and on to try again.')}
 }).then(m=>{if(!m)return;M=m;ctx.push(m);say('');m.base(P.base);m.labels(P.labels);time();paint();moved=good;if(shown){m.mark(shown.geo||[],shown.pt);if(!good)go(shown)}root.classList.add('ready');if(location.hostname==='localhost')window.__atlas=m.map}).catch(e=>{console.error(e);say('The map could not start. This browser may have 3D graphics turned off, or the map library did not load. Search, figures and place details still work.')});
 return {t:'',d:'An interactive atlas of the Greater Toronto Area: transit, development, population, buildings, land and history on one map, with a source for every layer.'}}
