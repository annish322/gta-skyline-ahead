// Street map. Roads and shoreline come from geo.json (OpenStreetMap, simplified); Leaflet loads only when a map is shown.
import {HOODS,byId,DONE_S,BUILD_S,OK_S} from './data.js';
const LEAF='https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min';
let leaf;const leaflet=()=>leaf??=new Promise((ok,no)=>{document.head.append(Object.assign(document.createElement('link'),{rel:'stylesheet',href:LEAF+'.css'}),Object.assign(document.createElement('script'),{src:LEAF+'.js',onload:()=>ok(window.L),onerror:()=>{leaf=null;no(Error('Leaflet'))}}))});
let geo;export const geoData=()=>geo??=fetch('geo.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).then(J=>J.map(([k,n,a])=>{const p=[];let x=0,y=0;for(let i=0;i<a.length;i+=2){x+=a[i];y+=a[i+1];p.push([43+x/1e5,y/1e5-80])}return {k,n,p}})).catch(e=>{geo=null;throw e});
// Beyond the detailed area the shoreline continues through a few coarse points
export const FARSHORE=[[43.85,-78.93],[43.86,-78.82],[43.88,-78.66],[43.9,-78.2],[43,-78.2],[43.26,-79.07],[43.2,-79.25],[43.2,-79.56],[43.23,-79.68],[43.29,-79.79],[43.33,-79.79]];
const INK='#f4f2ed',SOFT='#9ba0a4',LAND='#1b1d1f',WATER='#0c1216';
const ALL=[[43.36,-79.86],[43.92,-78.98]],DOWN=[[43.638,-79.395],[43.674,-79.370]];
const STY={m:['#8d6a3f',z=>z<11?2:z<14?3.5:6],p:['#5b5f63',z=>z<11?1.1:z<14?2.2:5],s:['#4d5154',z=>z<11?.6:z<14?1.4:4],t:['#383b3e',z=>z<15?1.6:4],r:['#34373a',z=>z<15?1:3]};
const TOWNS=[['Toronto',43.715,-79.40],['Mississauga',43.605,-79.68],['Brampton',43.725,-79.76],['Vaughan',43.835,-79.55],['Markham',43.865,-79.32],['Pickering',43.86,-79.11],['Oakville',43.475,-79.72],['Burlington',43.355,-79.81],['Ajax',43.85,-79.025],['Whitby',43.89,-78.945],['Richmond Hill',43.885,-79.44],['Scarborough',43.773,-79.25],['Etobicoke',43.66,-79.55],['Lake Ontario',43.56,-79.38]];
const KEY=d=>d.s===DONE_S?'F':d.s===BUILD_S?'C':d.s===OK_S?'A':'P';

export function makeMap(el,o){let map,dead=false;const ctl={destroy(){dead=true;map?.remove()}};
 leaflet().then(L=>{if(!dead)map=build(L,el,o)}).catch(()=>{if(!dead)el.innerHTML='<p style="padding:24px">The map could not load. Check your connection and reload the page.</p>';if(o.state)o.state.textContent=''});return ctl}

function build(L,el,o){
 const still=matchMedia('(prefers-reduced-motion:reduce)').matches,full=!!o.jump;let sel=o.sel;
 const map=L.map(el,{preferCanvas:true,minZoom:9,maxZoom:17,maxBounds:[[43.2,-80.25],[44.15,-78.7]],scrollWheelZoom:false,zoomSnap:.5,zoomAnimation:!still,fadeAnimation:!still});
 o.center?map.setView(o.center,o.zoom):map.fitBounds(o.bounds||ALL);
 map.attributionControl.addAttribution('Map data © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>');
 map.on('focus click',()=>map.scrollWheelZoom.enable());map.on('blur',()=>map.scrollWheelZoom.disable());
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
   g.save();g.translate(q[0],q[1]);g.rotate(a);g.strokeText(n,0,0);g.fillStyle='#c6c8c9';g.fillText(n,0,0);g.restore()}}
 const pop=d=>`<div class="pop">${d.ph?`<img src="img/${d.ph}.jpg" alt="${d.phCap||d.n}">`:''}<div>${d.phCap?`<small class="soft">${d.phCap}</small>`:''}<b>${d.n}</b>${d.h?Math.round(d.h)+' m, ':''}${d.f} storeys${d.y?', '+(d.s===DONE_S?'finished ':'expected ')+d.y:''}<br><span class="st ${KEY(d)}">${d.top?'Topped out, finishing':d.s}</span><a class="btn go" href="#/tower/${d.id}">Open full profile</a></div></div>`;
 function openPop(d){popFor=d.id;L.popup({offset:[0,-8],autoPanPadding:[20,20],minWidth:270}).setLatLng(d.at).setContent(pop(d)).openOn(map)}
 function sync(){pins.clearLayers();const z=map.getZoom(),G=[],list=o.list();
  for(const d of list){const p=map.project(d.at,z),near=z<17&&G.find(g=>g.p.distanceTo(p)<34);near?near.d.push(d):G.push({p,d:[d]})}
  const taken=G.map(g=>[g.p.x-14,g.p.y-12,g.p.x+14,g.p.y+12]);
  for(const g of G){const on=g.d.some(d=>d.id===sel);
   if(g.d.length>1){const b=L.latLngBounds(g.d.map(d=>d.at)),up=g.d.some(d=>d.s!==DONE_S);
    L.marker(b.getCenter(),{icon:L.divIcon({iconSize:[46,46],html:`<span class="grp ${up?'':'F'}" data-g="${g.d.map(d=>d.id).join('|')}">${g.d.length}</span>`}),alt:g.d.length+' towers: '+g.d.map(d=>d.n).join(', ')}).on('click',()=>{const n=Math.max(map.getBoundsZoom(b.pad(.25)),z+1);map.setView(b.getCenter(),Math.min(n,17))}).addTo(pins)}
   else{const d=g.d[0],w=d.n.length*8+8;let lab='';
    if(z>=11)for(const l of [0,1]){const x=l?g.p.x-19-w:g.p.x+19,b=[x,g.p.y-10,x+w,g.p.y+10];if(!taken.some(t=>b[0]<t[2]&&b[2]>t[0]&&b[1]<t[3]&&b[3]>t[1])){taken.push(b);lab=`<span class="pl ${l?'l':''}">${d.n}</span>`;break}}
    L.marker(d.at,{icon:L.divIcon({iconSize:[44,44],html:`<span class="pin ${KEY(d)} ${on?'on':''}" data-id="${d.id}"></span>${lab}`}),alt:`${d.n}, ${d.c}, ${d.s}`,zIndexOffset:on?500:d.s===DONE_S?0:200}).on('click',()=>{sel=d.id;openPop(d);sync()}).addTo(pins)}}
  if(popFor&&!list.some(d=>d.id===popFor)){map.closePopup();popFor=null}names()}
 const api={sync,fitAll(){const L2=o.list();map.closePopup();map.fitBounds(L.latLngBounds(L2.map(d=>d.at)).pad(.15),{maxZoom:15.5})},ring(p,r,move){ring?.remove();ring=L.circle(p,{radius:r*1000,color:'#f4f2ed',weight:1.5,dashArray:'5 5',fillOpacity:.05,interactive:false}).addTo(map);if(move)map.fitBounds(L.latLng(p).toBounds(r*2100))},open(id){const d=byId.get(id);sel=id;map.setView(d.at,16,{animate:false});openPop(d)}};
 if(full){const areas=[['Whole region',ALL],['Downtown Toronto',DOWN],...[...new Set(HOODS.map(h=>h.c))].map(c=>{const b=HOODS.filter(h=>h.c===c).map(h=>h.b);return [c,[[Math.min(...b.map(x=>x[0][0])),Math.min(...b.map(x=>x[0][1]))],[Math.max(...b.map(x=>x[1][0])),Math.max(...b.map(x=>x[1][1]))]]]})];o.jump.innerHTML=areas.map((a,i)=>`<button data-i="${i}">${a[0]}</button>`).join('');
  o.jump.addEventListener('click',e=>{const b=e.target.closest('button');if(b){map.closePopup();map.fitBounds(areas[b.dataset.i][1])}})}
 if(o.spot)map.on('click',e=>o.spot([e.latlng.lat,e.latlng.lng]));
 map.on('zoomstart',()=>cv.style.visibility='hidden');map.on('zoomend',style);map.on('moveend',sync);
 const ro=new ResizeObserver(()=>{if(el.clientWidth&&el.isConnected)map.invalidateSize()});ro.observe(el);map.on('unload',()=>ro.disconnect());
 document.fonts?.ready.then(()=>{if(el.isConnected)names()});sync();o.ready?.(api);
 geoData().then(J=>{if(!el.isConnected)return;const cls={},isles=[];let shore;
  for(const {k,n,p} of J){if(k==='w')shore=p;else if(k==='i')isles.push(p);else{(cls[k]=cls[k]||[]).push(p);lines.push({k,n:n.replace(/^Macdonald[-–]Cartier Freeway/,'Highway 401').replace(/ (Express|Collectors?)$/,''),p,bb:L.latLngBounds(p)})}}
  const rank='mpstr';lines.sort((a,b)=>rank.indexOf(a.k)-rank.indexOf(b.k));
  if(shore)L.polygon([[...shore,...FARSHORE],...isles],{stroke:false,fillOpacity:1,fillColor:WATER,interactive:false,smoothFactor:1}).addTo(map);
  for(const k in cls)roads[k]=L.polyline(cls[k],{interactive:false,smoothFactor:1.2});
  style();names();if(o.state)o.state.textContent=''}).catch(()=>{if(o.state)o.state.textContent='Streets could not load, so only the pins are shown.'});
 return map}
