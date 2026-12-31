// Street map. Shoreline and main streets come from geo.json, small streets from lanes.json (OpenStreetMap, simplified); Leaflet loads only when a map is shown.
import {byId,DONE_S,BUILD_S,OK_S} from './data.js';
import {glyph,catOf,far} from './core.js';
import {INFRA,IK} from './infra.js';
const LEAF='https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min';
let leaf;const leaflet=()=>leaf??=new Promise((ok,no)=>{document.head.append(Object.assign(document.createElement('link'),{rel:'stylesheet',href:LEAF+'.css'}),Object.assign(document.createElement('script'),{src:LEAF+'.js',onload:()=>ok(window.L),onerror:()=>{leaf=null;no(Error('Leaflet'))}}))});
const ways=f=>fetch(f).then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).then(J=>J.map(([k,n,a])=>{const p=[];let x=0,y=0;for(let i=0;i<a.length;i+=2){x+=a[i];y+=a[i+1];p.push([43+x/1e5,y/1e5-80])}return {k,n,p}}));
let geo,lanes;export const geoMain=()=>geo??=ways('geo.json').catch(e=>{geo=null;throw e}),geoLanes=()=>lanes??=ways('lanes.json').catch(e=>{lanes=null;throw e}),geoData=()=>Promise.all([geoMain(),geoLanes()]).then(a=>a.flat());
// Every named street once, with all its pieces. Collector and express lanes count as one highway.
const plain=n=>n.replace(/^Macdonald[-–]Cartier Freeway/,'Highway 401').replace(/ (Express|Collectors?)$/,'');
let named;export const streets=()=>named??=geoData().then(J=>{const M=new Map();for(const {k,n,p} of J)if(n&&!/Ramp$/.test(n)&&k!=='w'&&k!=='i'){const q=plain(n).replace(/^St /,'St. ');(M.get(q)||M.set(q,[]).get(q)).push(p)}return M}).catch(e=>{named=null;throw e});
// Beyond the detailed area the shoreline continues through a few coarse points
export const FARSHORE=[[43.85,-78.93],[43.86,-78.82],[43.88,-78.66],[43.9,-78.2],[43,-78.2],[43.26,-79.07],[43.2,-79.25],[43.2,-79.56],[43.23,-79.68],[43.29,-79.79],[43.33,-79.79]];
const INK='#f3f6fb',SOFT='#8fb0dc',LAND='#141e30',WATER='#081426';
const ALL=[[43.36,-79.86],[43.92,-78.98]],HOME=[[43.5,-79.8],[43.9,-79.05]],DOWN=[[43.638,-79.395],[43.674,-79.370]];
const STY={m:['#9a7a45',z=>z<11?2:z<14?3.5:6],p:['#4d5f7e',z=>z<11?1.1:z<14?2.2:5],s:['#364560',z=>z<11?.6:z<14?1.4:4],t:['#2a3851',z=>z<15?1.6:4],r:['#24304a',z=>z<15?1:3]};
const TOWNS=[['Toronto',43.715,-79.40],['Mississauga',43.605,-79.68],['Brampton',43.725,-79.76],['Vaughan',43.835,-79.55],['Markham',43.865,-79.32],['Pickering',43.86,-79.11],['Oakville',43.475,-79.72],['Burlington',43.355,-79.81],['Ajax',43.85,-79.025],['Whitby',43.89,-78.945],['Richmond Hill',43.885,-79.44],['Scarborough',43.773,-79.25],['Etobicoke',43.66,-79.55],['Lake Ontario',43.56,-79.38]];
const KEY=d=>d.s===DONE_S?'F':d.s===BUILD_S?'C':d.s===OK_S?'A':'P';

export function makeMap(el,o){let map,dead=false;const ctl={destroy(){dead=true;if(!map)return;
 // Leaflet can still have a redraw or the end of a zoom waiting when the visitor leaves, and does not always keep track of them. Both are made harmless
 const C=[];map.eachLayer(l=>{if(l._redraw&&l._ctx)C.push(l)});map.stop();map._animatingZoom=false;for(const c of C)c._clear=c._draw=c._update=()=>{};map.remove()}};
 leaflet().then(L=>{if(!dead)map=build(L,el,o)}).catch(()=>{if(!dead)el.innerHTML='<p style="padding:24px">The map could not load. Check your connection and reload the page.</p>';if(o.state)o.state.textContent=''});return ctl}

const DOT={A:'#2fb594',P:'#c07bf0',F:'#6f9fe8',C:'#f09a30'};
// Below this zoom the regional map gathers everything into clusters
const CLUST=12.5,sites=o=>INFRA.filter(i=>i.at&&(o.site?o.site(i):o.show?.('infra'))),SC=i=>i.k==='health'?'I':i.k==='transit'?'T':'M';
function build(L,el,o){
 const still=matchMedia('(prefers-reduced-motion:reduce)').matches,full=!!o.full;let sel=o.sel,near=null;const pad=()=>o.pad?.()||{};
 const map=L.map(el,{preferCanvas:true,minZoom:9,maxZoom:17,maxBounds:[[43.2,-80.25],[44.15,-78.7]],scrollWheelZoom:full&&!o.page,zoomControl:!full,zoomSnap:.5,zoomAnimation:!still,fadeAnimation:!still});
 if(full)L.control.zoom({position:'bottomright'}).addTo(map);o.center?map.setView(o.center,o.zoom):map.fitBounds(o.bounds||(full&&innerWidth>900?HOME:ALL),pad());
 map.attributionControl.addAttribution('Map data © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>');
 map.on('focus click',()=>map.scrollWheelZoom.enable());if(!full||o.page)map.on('blur',()=>map.scrollWheelZoom.disable());
 for(const [n,z] of [['parks',250],['heat',410],['lines',420]]){map.createPane(n).style.zIndex=z}
 const R={},rend=n=>R[n]??=L.canvas({pane:n,padding:.3}),extra={};let files=null;
 // Municipal planning files: small canvas dots, coloured by stage, larger when more homes are listed
 function dots(){files?.remove();files=null;const F=o.files?.()||[];if(!F.length)return;const z=map.getZoom();files=L.layerGroup(F.map(r=>L.circleMarker(r.at,{renderer:rend('lines'),radius:(z<12?2.2:z<14?3.6:5.5)+Math.min(z<12?3:9,Math.sqrt(r.u||0)/(z<12?14:6)),weight:1,color:'#0b1424',fillColor:DOT[r.s],fillOpacity:.82}).on('click',e=>{L.DomEvent.stopPropagation(e);o.detail?o.detail('file',r):L.popup({minWidth:260}).setLatLng(r.at).setContent(o.fileCard(r)).openOn(map)}).on('mouseover',()=>{el.style.cursor='pointer'}).on('mouseout',()=>{el.style.cursor=''}))).addTo(map)}
 function lay(k,make){if(extra[k]==='wait')return;if(!o.show?.(k)){extra[k]?.remove?.();return}if(extra[k]){if(!map.hasLayer(extra[k])){extra[k].addTo(map);if(k==='transit')dots()}return}extra[k]='wait';make().then(g=>{extra[k]=g;if(el.isConnected&&o.show(k)){g.addTo(map);if(k==='transit')dots()}}).catch(()=>{extra[k]=null})}
 const layers=()=>{if(!o.show)return;lay('parks',()=>import('./kit.js').then(k=>k.parks()).then(P=>L.polygon(P.map(p=>p.p),{renderer:rend('parks'),stroke:false,fillColor:'#1c3a29',fillOpacity:.95,interactive:false})));
  if(o.heat)lay('heat',()=>o.heat().then(C=>L.layerGroup(C.map(c=>L.rectangle(c.b,{renderer:rend('heat'),stroke:false,fillColor:c.c,fillOpacity:.62,interactive:false})))));
  lay('transit',()=>Promise.all([import('./kit.js').then(k=>k.transit()),import('./infra.js')]).then(([T,I])=>{const g=L.layerGroup();for(const [k,n,c,f] of I.LINES){const P=T.lines[k];if(!P)continue;const i=I.byLine(k),u=i?'#/transit/'+i.id:'';const un=L.polyline(P,{renderer:rend('lines'),color:'#0b1424',weight:7,interactive:false}).addTo(g),ov=L.polyline(P,{renderer:rend('lines'),color:c,weight:3.6,dashArray:f?(i?.s==='Planned'?'1 7':'9 7'):null});LN[k]={un,ov,P};ov.on('click',e=>{if(o.onLine){L.DomEvent.stopPropagation(e);e.target.closePopup();o.onLine(k)}else if(o.detail&&i){L.DomEvent.stopPropagation(e);e.target.closePopup();o.detail('site',i)}}).bindPopup(`<div class="pop"><div><b>${n}</b>${i?i.s+'. '+i.open:'Open'}${u?`<a class="btn go" href="${u}">Open project page</a>`:''}</div></div>`).addTo(g)}
   const S=(at,n,f,l)=>SN.push(L.circleMarker(at,{renderer:rend('lines'),radius:3.6,color:f?'#fff':'#0b1424',weight:f?2:1,fillColor:f?'#0b1424':'#fff',fillOpacity:1}).on('click',e=>{L.DomEvent.stopPropagation(e);o.spot?.(at,n+(f?' (planned station)':' station'))}).bindTooltip(n+(f?', planned':' station')).addTo(g).on('add',()=>0)&&{at,l,m:last(g)});o.stations?.forEach(s=>S([s[2],s[3]],s[0],0));T.st.forEach(s=>S(s.at,s.n,1,s.l));if(glow!==undefined)setTimeout(()=>api.glow(glow));return g}));
  sync(true)};
 const pins=L.layerGroup().addTo(map),roads={};let lines=[],popFor=null,ring;
 function style(){const z=map.getZoom();for(const k in STY){const y=roads[k];if(!y)continue;
   if(z>=(k==='r'?14:k==='t'?12.5:0)){y.setStyle({color:STY[k][0],weight:STY[k][1](z)});if(!map.hasLayer(y))y.addTo(map)}else y.remove()}
  for(const k of ['r','t','s','p','m'])if(roads[k]&&map.hasLayer(roads[k]))roads[k].bringToFront()}
 // Street and city names on their own canvas, below the pins
 const cv=map.createPane('names').appendChild(document.createElement('canvas'));map.getPane('names').style.cssText='z-index:450;pointer-events:none';
 function names(){if(!el.clientWidth)return;const s=map.getSize(),z=map.getZoom(),r=devicePixelRatio||1,g=cv.getContext('2d'),boxes=[];
  cv.width=s.x*r;cv.height=s.y*r;cv.style.cssText=`width:${s.x}px;height:${s.y}px`;L.DomUtil.setPosition(cv,map.containerPointToLayerPoint([0,0]));
  g.scale(r,r);g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.strokeStyle=LAND;g.lineWidth=4;
  const free=(x,y,w,h)=>{const b=[x-w/2,y-h/2,x+w/2,y+h/2];if(b[0]<2||b[1]<2||b[2]>s.x-2||b[3]>s.y-2||boxes.some(q=>b[0]<q[2]&&b[2]>q[0]&&b[1]<q[3]&&b[3]>q[1]))return false;boxes.push(b);return true};
  o.list().forEach(d=>{const p=map.latLngToContainerPoint(d.at);boxes.push([p.x-20,p.y-20,p.x+20,p.y+20])});
  if(z<12){g.font='600 17px Archivo,sans-serif';for(const [n,a,b] of TOWNS){const p=map.latLngToContainerPoint([a,b]);if(free(p.x,p.y,g.measureText(n).width+8,22)){const lake=n==='Lake Ontario';g.fillStyle=lake?SOFT:INK;if(!lake)g.strokeText(n,p.x,p.y);g.fillText(n,p.x,p.y)}}}
  const done={};
  for(const {k,n,p:ll,bb} of lines){if(!n||(k==='m'?z<10.5:k==='p'?z<12:k==='s'?z<13:z<15)||!map.getBounds().intersects(bb))continue;
   g.font='500 14px "Instrument Sans",sans-serif';const w=g.measureText(n).width+10;let q=null,best=w;const P=ll.map(a=>map.latLngToContainerPoint(a));
   for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],len=Math.hypot(b.x-a.x,b.y-a.y);if(len<=w)continue;
    for(const t of [.5,.25,.75,.1,.9]){const x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;if(x>0&&y>0&&x<s.x&&y<s.y&&len>best){best=len;q=[x,y,Math.atan2(b.y-a.y,b.x-a.x)];break}}}
   if(!q||(done[n]||[]).some(e=>Math.hypot(e[0]-q[0],e[1]-q[1])<420))continue;
   let a=q[2];if(a>Math.PI/2)a-=Math.PI;if(a<=-Math.PI/2)a+=Math.PI;const c=Math.abs(Math.cos(a)),e=Math.abs(Math.sin(a));
   if(!free(q[0],q[1],w*c+16*e,w*e+16*c))continue;(done[n]=done[n]||[]).push(q);
   g.save();g.translate(q[0],q[1]);g.rotate(a);g.strokeText(n,0,0);g.fillStyle='#4a5a70';g.fillText(n,0,0);g.restore()}}
 const pop=d=>`<div class="pop">${d.ph?`<img src="img/${d.ph}.jpg" alt="${d.phCap||d.n}">`:''}<div>${d.phCap?`<small class="soft">${d.phCap}</small>`:''}<b>${d.n}</b>${d.h?Math.round(d.h)+' m, ':''}${d.f} storeys${d.y?', '+(d.s===DONE_S?'finished ':'expected ')+d.y:''}<br><span class="st ${KEY(d)}">${d.top?'Topped out, finishing':d.s}</span><a class="btn go" href="#/tower/${d.id}">Open full profile</a></div></div>`;
 function openPop(d){popFor=d.id;L.popup({offset:[0,-8],autoPanPadding:[20,20],minWidth:270}).setLatLng(d.at).setContent(pop(d)).openOn(map)}
 const icon=(k,c,on,tip)=>`<span class="mk ${k} ${on?'on':''}" ${tip}>${glyph(c)}</span>`,open=d=>{sel=d.id;o.detail?o.detail('tower',d):openPop(d);sync(true)};
 let drawn='';
 // Redrawn only when the zoom or the filters change, so dragging the map stays smooth
 function sync(force){const z=map.getZoom();if(force!==true&&drawn===z+sel)return names();drawn=z+sel;pins.clearLayers();const list=o.list(),I=sites(o),wide=full&&z<CLUST;
  if(wide){const G=new Map(),R=z<11?74:62,put=(at,s,d,k)=>{const p=map.project(at,z),q=Math.floor(p.x/R)+'|'+Math.floor(p.y/R),g=G.get(q)||{n:{F:0,C:0,A:0,P:0},x:0,y:0,c:0,e:[]};g.n[s]++;g.x+=at[0];g.y+=at[1];g.c++;g.e.push([k,d,at]);G.set(q,g)};
   for(const d of list)put(d.at,KEY(d),d,'tower');for(const s of I)put(s.at,IK[s.s],s,'site');
   for(const g of G.values()){if(g.c===1){const [k,d,at]=g.e[0];k==='tower'?pin(d):site(d);continue}
    let a=0;const C={F:DOT.F,C:DOT.C,A:DOT.A,P:DOT.P},st=Object.entries(g.n).filter(e=>e[1]).map(([s,n])=>{const f=a;a+=n/g.c*360;return `${C[s]} ${f}deg ${a}deg`}).join(','),w=Math.round(34+Math.min(28,Math.sqrt(g.c)*1.9)),b=L.latLngBounds(g.e.map(e=>e[2]));
    L.marker([g.x/g.c,g.y/g.c],{icon:L.divIcon({iconSize:[w,w],html:`<span class="cl" style="background:conic-gradient(${st})" data-tip="${g.c.toLocaleString('en-CA')} developments|${g.n.C} under construction, ${g.n.A} approved, ${g.n.P} proposed, ${g.n.F} completed. Select to zoom in."><b>${g.c}</b></span>`}),alt:g.c+' developments, zoom in',zIndexOffset:g.c}).on('click',()=>map.fitBounds(b.pad(.12),{...pad(),maxZoom:Math.max(z+2,14),animate:!still})).addTo(pins)}
   return names()}
  const G=[];for(const d of list){const p=map.project(d.at,z),near=z<17&&G.find(g=>g.p.distanceTo(p)<30);near?near.d.push(d):G.push({p,d:[d]})}
  const taken=G.map(g=>[g.p.x-15,g.p.y-13,g.p.x+15,g.p.y+13]);
  for(const g of G){if(g.d.length>1){const b=L.latLngBounds(g.d.map(d=>d.at)),up=g.d.some(d=>d.s!==DONE_S);
    L.marker(b.getCenter(),{icon:L.divIcon({iconSize:[40,40],className:near&&!g.d.some(d=>near.has(d.id)||d.id===sel)?'dim':'',html:`<span class="grp ${up?'':'F'}" data-g="${g.d.map(d=>d.id).join('|')}">${g.d.length}</span>`}),alt:g.d.length+' towers: '+g.d.map(d=>d.n).join(', ')}).on('click',()=>{const n=Math.max(map.getBoundsZoom(b.pad(.25)),z+1);map.setView(b.getCenter(),Math.min(n,17))}).addTo(pins)}
   else{const d=g.d[0],w=d.n.length*8+8;let lab='';for(const l of [0,1]){const x=l?g.p.x-19-w:g.p.x+19,b=[x,g.p.y-10,x+w,g.p.y+10];if(!taken.some(t=>b[0]<t[2]&&b[2]>t[0]&&b[1]<t[3]&&b[3]>t[1])){taken.push(b);lab=`<span class="pl ${l?'l':''}">${d.n}</span>`;break}}pin(d,lab)}}
  I.forEach(site);if(popFor&&!list.some(d=>d.id===popFor)){map.closePopup();popFor=null}names()}
 function pin(d,lab=''){const on=d.id===sel;L.marker(d.at,{icon:L.divIcon({iconSize:[44,44],className:near&&!on&&!near.has(d.id)?'dim':'',html:icon(KEY(d),catOf(d),on,`data-id="${d.id}"`)+lab}),alt:`${d.n}, ${d.c}, ${d.s}`,zIndexOffset:on?900:d.s===DONE_S?0:200}).on('click',()=>open(d)).addTo(pins)}
 function site(i){L.marker(i.at,{icon:L.divIcon({iconSize:[44,44],html:icon(IK[i.s]+' big',SC(i),sel===i.id,`data-tip="${i.n}|${i.mode}. ${i.s}"`)}),alt:i.n,zIndexOffset:300}).on('click',()=>{sel=i.id;o.detail?(o.detail('site',i),sync(true)):location.hash='#/transit/'+i.id}).addTo(pins)}
 let street;const api={street(P){street?.remove();street=P?L.polyline(P,{renderer:rend('lines'),color:'#1a5fd6',weight:7,opacity:.5,interactive:false}).addTo(map):null;if(P)map.fitBounds(L.latLngBounds(P.flat()).pad(.06),{...pad(),maxZoom:15.5,animate:!still})},sync:()=>sync(true),pick:id=>{sel=id;sync(true)},dots,layers,fitAll(){const L2=o.list();map.closePopup();map.fitBounds(L.latLngBounds(L2.map(d=>d.at)).pad(.08),{...pad(),maxZoom:15.5})},ring(p,r,move){ring?.remove();ring=L.circle(p,{radius:r*1000,color:'#1a5fd6',weight:2,dashArray:'5 5',fillOpacity:.05,interactive:false}).addTo(map);if(move)map.fitBounds(L.latLng(p).toBounds(r*2100))},unring(){ring?.remove();ring=null},open(id){const d=byId.get(id);open(d);see(d.at,.8)},
  // What is selected and how it relates to its surroundings: a circle, lines to the closest stations, and everything outside it dimmed
  focus(at,r,x){rel?.remove();rel=null;near=x?.near||null;if(at){rel=L.layerGroup([L.circle(at,{radius:r*1000,color:'#1a5fd6',weight:1.5,dashArray:'5 5',fillColor:'#1a5fd6',fillOpacity:.05,interactive:false})]);for(const s of x.stops||[]){L.polyline([at,s.at],{color:s.fu?'#506078':'#101a2b',weight:2,dashArray:s.fu?'2 6':'1 5',interactive:false}).addTo(rel);L.circleMarker(s.at,{radius:6,color:'#101a2b',weight:3,fillColor:'#fff',fillOpacity:1,interactive:false}).bindTooltip(`<b>${s.n}</b> ${far(s.km)}`,{permanent:true,direction:s.at[1]>at[1]?'right':'left',className:'stag',offset:[s.at[1]>at[1]?8:-8,0]}).addTo(rel)}rel.addTo(map)}sync(true)},
  // One line stands out and the rest fade. on(at) says which stations belong to it.
  glow(k,on=()=>true){glow=k;const h=k!=null;for(const q in LN){const y=q===k;LN[q].ov.setStyle({opacity:h&&!y?.2:1,weight:y?6.5:3.6});LN[q].un.setStyle({opacity:h&&!y?0:1,weight:y?11:7})}if(LN[k]){LN[k].un.bringToFront();LN[k].ov.bringToFront()}for(const s of SN){const y=!h||(s.l?s.l===k:on(s.at));s.m.setStyle({opacity:y?1:.15,fillOpacity:y?1:.15,radius:h&&y?5.5:3.6});if(h&&y)s.m.bringToFront()}},
  see:(at,r)=>see(at,r),line(k){import('./kit.js').then(m=>m.transit()).then(T=>{const P=T.lines[k];if(P&&el.isConnected)map.fitBounds(L.latLngBounds(P.flat()).pad(.1),pad())})},
  home(k){map.fitBounds(k==='dt'?DOWN:innerWidth>900?HOME:ALL,pad())},centre(){const p=pad(),s=map.getSize(),a=p.paddingTopLeft||[0,0],b=p.paddingBottomRight||[0,0],c=map.containerPointToLatLng([(a[0]+s.x-b[0])/2,(a[1]+s.y-b[1])/2]);return {at:[c.lat,c.lng],r:Math.round(Math.min(60000,Math.max(900,map.distance(map.getBounds().getNorthWest(),map.getBounds().getSouthWest())*1.1)))}},map};
 let rel=null,glow;const LN={},SN=[],last=g=>g.getLayers().at(-1);const see=(at,r)=>map.fitBounds(L.latLng(at).toBounds(r*2150),{...pad(),maxZoom:16,animate:!still});
 if(o.spot)map.on('click',e=>o.spot([e.latlng.lat,e.latlng.lng]));
 map.on('zoomstart',()=>cv.style.visibility='hidden');map.on('zoomend',()=>{style();dots()});map.on('moveend',()=>sync());
 const ro=new ResizeObserver(()=>{if(el.clientWidth&&el.isConnected)map.invalidateSize()});ro.observe(el);map.on('unload',()=>ro.disconnect());
 for(const b of o.boxes||[])L.rectangle(b,{color:'#1a5fd6',weight:2,dashArray:'6 5',fillColor:'#1a5fd6',fillOpacity:.05,interactive:false}).addTo(map);
  document.fonts?.ready.then(()=>{if(el.isConnected)names()});sync();layers();dots();o.ready?.(api);
 geoData().then(J=>{if(!el.isConnected)return;const cls={},isles=[];let shore;
  for(const {k,n,p} of J){if(k==='w')shore=p;else if(k==='i')isles.push(p);else{(cls[k]=cls[k]||[]).push(p);lines.push({k,n:plain(n),p,bb:L.latLngBounds(p)})}}
  const rank='mpstr';lines.sort((a,b)=>rank.indexOf(a.k)-rank.indexOf(b.k));
  if(shore)L.polygon([[...shore,...FARSHORE],...isles],{stroke:false,fillOpacity:1,fillColor:WATER,interactive:false,smoothFactor:1}).addTo(map);
  for(const k in cls)roads[k]=L.polyline(cls[k],{interactive:false,smoothFactor:1.2});
  style();names();if(o.state)o.state.textContent=''}).catch(()=>{if(o.state)o.state.textContent='Streets could not load, so only the pins are shown.'});
 return map}
