// Urban Observatory: colour the region by one measure, or by two at once, lay transit and projects on top, and read what the pair shows.
import {$,$$,main,esc,num,slug} from './core.js';
import {STATIONS} from './data.js';
import {openMap} from './atlas/map.js';
import {load,shapes,SOURCES,holds} from './atlas/data.js';
import {STOPS_T} from './atlas/layers.js';
import {MEASURES,value,band,thirds,overlap,gather} from './atlas/measures.js';
import {records,OPEN} from './records.js';
import {tbl} from './ui.js';
const ONE=['#16294a','#1f4b86','#2f75c7','#62a8f2','#cfe6ff'],GREY='#3a4356';
// Two colours at once: across is the first measure, up is the second. Both high is pale
const TWO=[['#1b2940','#25619f','#3fa0f5'],['#5d3c36','#6e7088','#8fbfec'],['#c0622f','#d9a684','#fdf4e3']];
const WORK=['Place of work status, table 98-10-0500','Statistics Canada','2021 Census, published November 2022','Census tracts of work in all five regions','People 15 and older with a usual workplace, from the 25% sample','https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=9810050001'];
const SRC=k=>k==='work'?WORK:SOURCES[k];
const OVER=[['transit','Rail and rapid transit',['subway','lrt','go','brt'],'#ffb81c'],['plan','Lines being built or planned',['plan'],'#4da3ff'],['dev','Tracked projects, not built yet',['C','A','P'],'#e08bff'],['files','Open planning files',['files'],'#c9d4e6'],['parks','Parks',['parks','cons'],'#3f9c4b'],['industrial','Industrial land',['landuse'],'#7c6fb0'],['commercial','Shops and offices',['landuse'],'#c2543f']];
const IDEAS=[['Growth beside transit','growth','near',['transit','plan','dev']],['Planned homes and jobs','plan','jobs',['transit']],['Industrial land close to stations','ind','near',['transit','plan','industrial']],['Expanding edge and transit use','newer','ride',['transit']],['Density and parkland','pop','green',['parks']],['Employment districts','jobs','com',['transit','commercial']]];
const show=(k,v)=>{if(v==null)return 'No data';const u=MEASURES[k].u,n=Math.abs(v)<10&&v%1?v.toFixed(1):num(v);return (k==='growth'&&v>0?'+':'')+n+u},edge=(k,v)=>Math.abs(v)<10&&v%1?v.toFixed(1):num(v);
const opts=(sel,none)=>(none?`<option value="" ${sel?'':'selected'}>${none}</option>`:'')+[['People and homes',['growth','pop','homes','newer']],['Work and travel',['jobs','near','ride']],['Land',['green','ind','com']],['Development',['files','plan']]].map(([g,K])=>`<optgroup label="${g}">${K.map(k=>`<option value="${k}" ${k===sel?'selected':''}>${MEASURES[k].n}</option>`).join('')}</optgroup>`).join('');

export function observatory(_,qs,ctx){
 const q=new URLSearchParams(qs),has=k=>Object.hasOwn(MEASURES,k||'');let a=has(q.get('a'))?q.get('a'):'growth',b=q.has('b')?(has(q.get('b'))&&q.get('b')!==a?q.get('b'):''):a==='near'?'':'near',T=null,M=null,munis=[],names={},hoods=null,picked=null,R=null;
 const on=new Set(q.has('o')?q.get('o').split(',').filter(k=>OVER.some(o=>o[0]===k)):['transit']),small=()=>innerWidth<=900;
 main.innerHTML=`<div class="obs dark"><div class="in"><header class="obh"><h1>Urban Observatory</h1><p>Put two facts about the GTA on one map and see where they meet. Every figure is worked out for 1,339 census tracts.</p></header>
<div class="obl" role="group" aria-label="Questions to start from">${IDEAS.map((x,i)=>`<button class="tagb" data-idea="${i}">${x[0]}</button>`).join('')}</div>
<div class="obg"><section class="obc" aria-label="Measures and layers"><label>Colour the map by<select id="oa">${opts(a)}</select></label><label>And compare it with<select id="ob">${opts(b,'Nothing, one measure only')}</select></label><div id="oleg"></div>
<fieldset><legend>Show on top</legend>${OVER.map(([k,n,,c])=>`<label class="alr"><i class="asw dot" style="--c:${c}"></i><span>${n}</span><input type="checkbox" role="switch" data-o="${k}" ${on.has(k)?'checked':''}></label>`).join('')}</fieldset></section>
<div class="obm"><div id="omap"></div><p id="oload" role="status">Loading the map and 1,339 census tracts…</p><div id="otip" hidden></div><aside id="opick" aria-live="polite" hidden></aside><div class="obz" role="group" aria-label="Map controls"><button data-z="in" aria-label="Zoom in">+</button><button data-z="out" aria-label="Zoom out">−</button><button data-z="home" aria-label="Show the whole GTA">GTA</button></div></div></div>
<div id="ores"><p class="soft">Working out the figures…</p></div></div></div>`;
 const A=()=>MEASURES[a],B=()=>MEASURES[b],url=()=>ctx.sync(`#/observatory?a=${a}&b=${b}&o=${[...on].join()}`);
 const where=f=>{const h=f.m==='3520005'&&hoods?.find(h=>holds(h.geometry,[f.at[1],f.at[0]]));return h?h.properties.n+', Toronto':names[f.m]||''};

 /* ---------- Legend ---------- */
 const explain=k=>{const m=MEASURES[k];return `<details class="obx"><summary>${m.n}: meaning, source and limits</summary><p>${m.t}</p><p>${m.lim}</p>${m.src.map(s=>{const x=SRC(s);return `<p class="srcline"><a href="${x[5]}">${x[0]}</a>, ${x[1]}. ${x[2]}.</p>`}).join('')}</details>`};
 function legend(){if(!T)return;let h='';if(!b){const m=A();h=`<ul class="obk">${m.cut.map((c,i)=>{const n=m.cut[i+1];return `<li><i style="--c:${ONE[m.low?4-i:i]}"></i>${i===0?n==null?'':`Under ${edge(a,n)}`:n==null?`${edge(a,c)} or more`:`${edge(a,c)} to ${edge(a,n)}`}</li>`}).join('')}<li><i style="--c:${GREY}"></i>No data</li></ul><p class="aq">${m.u.trim()==='%'?'Per cent':m.u.trim()}</p>`}
  else{const r=k=>{const t=thirds(k,T);return `${show(k,t.lo)} and ${show(k,t.hi)}`};h=`<div class="ob2"><span class="y">${B().n}${B().low?' (close at top)':''} →</span><div>${[2,1,0].map(y=>[0,1,2].map(x=>`<i style="--c:${TWO[y][x]}" title="${A().n}: ${['lowest','middle','highest'][x]} third. ${B().n}: ${['lowest','middle','highest'][y]} third"></i>`).join('')).join('')}</div><span class="x">${A().n}${A().low?' (close at right)':''} →</span></div><p class="aq">Each measure is cut into three equal groups of tracts. ${A().n} is cut at ${r(a)}. ${B().n} is cut at ${r(b)}. The palest colour is high in both. Grey has no data.</p>`}
  $('#oleg').innerHTML=h+explain(a)+(b?explain(b):'')}

 /* ---------- Map colours ---------- */
 const colours=()=>{if(!b)return f=>{const i=band(a,value(a,f));return i<0?GREY:ONE[A().low?4-i:i]};const x=thirds(a,T),y=thirds(b,T);return f=>{const i=x.of(value(a,f)),j=y.of(value(b,f));return i<0||j<0?GREY:TWO[j][i]}};
 function paint(){if(!M||!T)return;const c=colours();M.map.getSource('obs')?.setData({type:'FeatureCollection',features:T.map(f=>({type:'Feature',properties:{c:c(f)},geometry:f.geo}))});
  const S=new Set(OVER.filter(o=>on.has(o[0])).flatMap(o=>o[2]));S.add('region');S.add('muni');M.sync(S,STOPS_T.find(t=>t.now));const use=[on.has('industrial')&&'industrial',on.has('commercial')&&'commercial',on.has('commercial')&&'retail'].filter(Boolean);M.map.setFilter('landuse',['match',['get','class'],use.length?use:['-'],true,false]);M.map.setPaintProperty('landuse','fill-opacity',.8)}

 /* ---------- What the pair shows ---------- */
 function results(){if(!T)return;const el=$('#ores'),K=b?[a,b]:[a],lead=(k,f)=>MEASURES[k].low?-value(k,f):value(k,f);let top,say;
  if(b){R=overlap(a,b,T);const p=n=>Math.round(n*100)+'%',d=R.share-R.base;
   say=`<p class="lede2">Of the ${num(R.top)} tracts that ${A().up}, <b>${num(R.both.length)}</b> (${p(R.share)}) are also among those that ${B().up}. If the two had nothing to do with each other, it would be about ${p(R.base)}.</p><p>${Math.abs(d)<.04?'So knowing one tells you very little about the other.':d>0?'So the two tend to be found together.':'So where one is high, the other is usually not.'} This shows where two things meet. It does not show that one causes the other.</p>`;
   const rk=k=>{const o=[...T].filter(f=>value(k,f)!=null).sort((x,y)=>lead(k,y)-lead(k,x));return new Map(o.map((f,i)=>[f.id,i]))},x=rk(a),y=rk(b);top=[...R.both].sort((f,g)=>x.get(f.id)+y.get(f.id)-x.get(g.id)-y.get(g.id))}
  else{top=T.filter(f=>value(a,f)!=null&&f.p>200).sort((f,g)=>lead(a,g)-lead(a,f));say=`<p class="lede2">${A().t} Across every tract with data the figure is <b>${show(a,value(a,T))}</b>.</p><p>Choose a second measure above to see where the two meet.</p>`}
  const miss=K.flatMap(k=>MEASURES[k].has?[k]:[]);
  const mt=munis.map(([id,n])=>({id,n,L:T.filter(f=>f.m===id)})).filter(m=>m.L.length).map(m=>({...m,v:K.map(k=>value(k,m.L))})).sort((x,y)=>(y.v[0]??-1e9)*(A().low?-1:1)-(x.v[0]??-1e9)*(A().low?-1:1));
  el.innerHTML=`<div class="fr2"><section><h2>${b?`${A().n} and ${B().n.toLowerCase()}`:A().n}</h2>${say}${miss.length?`<p class="warn">${miss.map(k=>MEASURES[k].lim).join(' ')}</p>`:''}</section>
<section class="read"><h2>${b?'Strongest in both':'Highest tracts'}</h2>${top.length?`<ol class="obt">${top.slice(0,8).map(f=>`<li><button data-t="${f.id}"><b>${esc(where(f))}</b><small>Tract ${f.id.slice(3)}. ${K.map(k=>show(k,value(k,f))).join(', ')}</small></button></li>`).join('')}</ol>`:'<p>No tract is high in both.</p>'}</section></div>
<h2 class="gh">By municipality</h2>${tbl(['Municipality','People, 2021',...K.map(k=>MEASURES[k].n)],mt.map(m=>[`<a href="#/municipality/${slug(m.n)}">${esc(m.n)}</a>`,num(m.L.reduce((s,f)=>s+f.p,0)),...m.v.map((v,i)=>v==null?null:show(K[i],v))]),'dense')}
<p class="srcline">Worked out by us from the tracts in each municipality. Scugog and Brock have no census tracts, so they are left out. Distance and transit use are averages weighted by people or homes. <button class="link" id="ocsv">Download the figures for every tract (CSV)</button></p>`}
 function csv(){const K=Object.keys(MEASURES),L=[['Census tract','Municipality','People 2021',...K.map(k=>MEASURES[k].n+' ('+MEASURES[k].u.trim()+')')],...T.map(f=>[f.id,names[f.m]||f.m,f.p,...K.map(k=>{const v=value(k,f);return v==null?'':+v.toFixed(2)})])];
  const u=URL.createObjectURL(new Blob(['\ufeff'+L.map(r=>r.map(v=>/[",]/.test(v)?`"${String(v).replace(/"/g,'""')}"`:v).join(',')).join('\r\n')],{type:'text/csv'})),x=Object.assign(document.createElement('a'),{href:u,download:'gta-observatory-tracts.csv'});x.click();setTimeout(()=>URL.revokeObjectURL(u),4e3)}

 /* ---------- One tract ---------- */
 function pick(f,fly){picked=f;const el=$('#opick');el.hidden=!f;M?.mark(f?[f.geo]:[]);if(!f)return;const at=f.at.map(n=>n.toFixed(5)).join(),w=where(f);
  el.innerHTML=`<button class="x" data-shut aria-label="Close">×</button><h3>${esc(w)}</h3><p class="soft">Census tract ${f.id.slice(3)}, ${num(f.p)} people</p><dl>${Object.keys(MEASURES).map(k=>`<div ${k===a||k===b?'class="hot"':''}><dt>${MEASURES[k].n}</dt><dd>${show(k,value(k,f))}</dd></div>`).join('')}</dl><div class="btns"><a class="btn sm go" href="#/site?at=${at}&r=1&n=${encodeURIComponent('Middle of tract '+f.id.slice(3)+', '+w)}">Site Intelligence here</a><a class="btn sm" href="#/skyline?site=${at},1,${encodeURIComponent(w)}">In 3D</a></div>`;
  if(fly&&M)M.fit(f.box,14)}
 const all=()=>{legend();paint();results();url();if(picked)pick(picked)};

 const root=$('.obs'),O={signal:ctx.signal};
 root.addEventListener('change',e=>{const t=e.target;if(t.id==='oa'){a=t.value;if(a===b)b='';$('#ob').innerHTML=opts(b,'Nothing, one measure only');all()}else if(t.id==='ob'){b=t.value===a?'':t.value;if(!b)t.value='';all()}else if(t.dataset.o){t.checked?on.add(t.dataset.o):on.delete(t.dataset.o);paint();url()}},O);
 root.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;const d=t.dataset;
  if(d.idea){const [,x,y,L]=IDEAS[+d.idea];a=x;b=y;on.clear();L.forEach(k=>on.add(k));$('#oa').innerHTML=opts(a);$('#ob').innerHTML=opts(b,'Nothing, one measure only');$$('[data-o]').forEach(i=>i.checked=on.has(i.dataset.o));pick(null);all();M?.home()}
  else if(d.t){const f=T.find(f=>f.id===d.t);pick(f,true);$('.obm').scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}
  else if('shut' in d)pick(null);else if(d.z)d.z==='home'?M?.home():M?.zoom(d.z==='in'?1:-1);else if(t.id==='ocsv')csv()},O);
 root.addEventListener('keydown',e=>{if(e.key==='Escape'&&picked)pick(null)},O);
 const say=t=>{const e=$('#oload');if(e){e.hidden=!t;e.textContent=t}},tip=$('#otip');

 Promise.all([shapes('tracts'),load('more'),records(),load('names'),shapes('neighbourhoods')]).then(([t,m,r,n,h])=>{if(ctx.signal.aborted)return;names=Object.fromEntries(n.munis.map(x=>[x[0],x[1]]));munis=n.munis;hoods=h.features;
  T=gather(t.features,m,STATIONS,r.L.filter(p=>p.at&&OPEN.includes(p.std)),holds);legend();results();paint()}).catch(e=>{console.error(e);if(ctx.signal.aborted)return;$('#ores').innerHTML='<p>The figures did not load. Check your connection and reload the page.</p>';say('The figures did not load.')});
 const hit=ll=>T?.find(f=>ll[1]>=f.box[0][0]&&ll[1]<=f.box[1][0]&&ll[0]>=f.box[0][1]&&ll[0]<=f.box[1][1]&&holds(f.geo,[ll[1],ll[0]]));
 openMap($('#omap'),{view:small()?[-79.45,43.72,8.9]:[-79.42,43.78,9.6],pad:()=>({top:20,bottom:20,left:20,right:small()?20:picked?330:20}),calm:()=>matchMedia('(prefers-reduced-motion:reduce)').matches,opened:()=>0,gone:()=>ctx.signal.aborted,outline:()=>null,name:()=>'',tip(){},moved(){},turned(){},trouble(){},
  pick(w,ll){if(w?.k==='tower')return ctx.go('#/tower/'+w.id);if(w?.k==='file')return ctx.go('#/record/'+encodeURIComponent(w.id));pick(ll&&hit(ll)||null)}}).then(m=>{if(!m)return;M=m;ctx.push(m);m.base('dark');m.map.addSource('obs',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
  m.map.addLayer({id:'obs',type:'fill',source:'obs',paint:{'fill-color':['get','c'],'fill-opacity':['interpolate',['linear'],['zoom'],8,.86,13,.62],'fill-outline-color':'#0a111e'}},'parks');m.map.moveLayer('landuse','parks');
  m.map.on('mousemove',e=>{const f=!small()&&hit([e.lngLat.lat,e.lngLat.lng]);tip.hidden=!f;if(f){tip.innerHTML=`<b>${esc(names[f.m])}</b>${[a,b].filter(Boolean).map(k=>`<span>${MEASURES[k].n}: ${show(k,value(k,f))}</span>`).join('')}`;const w=$('.obm').clientWidth;tip.style.left=Math.min(e.point.x+14,w-tip.offsetWidth-8)+'px';tip.style.top=e.point.y+16+'px'}});m.map.on('mouseout',()=>{tip.hidden=true});say('');paint();if(location.hostname==='localhost')window.__obs=m.map}).catch(e=>{console.error(e);say('The map could not start. The figures below still work.')});
 return {t:'Urban Observatory',d:'Combine population growth, density, jobs, transit, parkland, land use and development on one map of the Greater Toronto Area, with a source for every measure.'}}
