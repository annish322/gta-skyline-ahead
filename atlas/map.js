// The atlas map (MapLibre). Every layer is declared once, in drawing order, and hidden until it is switched on; its data is fetched the first time.
import {TOWERS,STATIONS} from '../data.js';
import {KEY,num} from '../core.js';
import {LINES,INFRA} from '../infra.js';
import {transit,parks} from '../kit.js';
import {load,short,files as records,shapes,set,line,point} from './data.js';
const LIB='https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.2/dist/maplibre-gl';
let lib;export const library=()=>lib??=new Promise((ok,no)=>{document.head.append(Object.assign(document.createElement('link'),{rel:'stylesheet',href:LIB+'.css'}),Object.assign(document.createElement('script'),{src:LIB+'.js',onload:()=>ok(window.maplibregl),onerror:()=>{lib=null;no(Error('Map library'))}}))});

export const GTA=[[-80.15,43.28],[-78.43,44.4]];
export const MODE={subway:'#ffb81c',lrt:'#4da3ff',streetcar:'#ff7ec3',go:'#2fbf71',bus:'#8fe388',brt:'#22d3ee'};
export const DEV={F:'#6f9fe8',C:'#ff9f2e',A:'#2fd3a5',P:'#e08bff',files:'#c9d4e6'};
const RED='#ff3b52';
/* Colour steps. Each band starts at its first number */
export const RAMP={
 pop:{u:'people per km²',b:[[0,'#2c1c55','Under 1,000'],[1000,'#41288a','1,000 to 2,500'],[2500,'#5e38bf','2,500 to 5,000'],[5000,'#8556ea','5,000 to 10,000'],[10000,'#b78cff','10,000 to 20,000'],[20000,'#eadcff','Over 20,000']]},
 res:{u:'homes per km²',b:[[0,'#0b3140','Under 500'],[500,'#0d5063','500 to 1,000'],[1000,'#10778b','1,000 to 2,500'],[2500,'#1ba3b5','2,500 to 5,000'],[5000,'#5fd3dc','5,000 to 10,000'],[10000,'#d2f8f8','Over 10,000']]},
 jobs:{u:'jobs per km²',b:[[0,'#4a2410','Under 1,000'],[1000,'#7d3912','1,000 to 5,000'],[5000,'#b85a14','5,000 to 15,000'],[15000,'#ec8a2c','15,000 to 40,000'],[40000,'#ffd9a0','Over 40,000']]},
 built:{u:'of today’s homes already built',b:[[0,'#3a2a12','Under 10%'],[10,'#6b4716','10 to 30%'],[30,'#a36a1c','30 to 60%'],[60,'#dc9a35','60 to 90%'],[90,'#ffe0a3','Over 90%']]},
 heights:{u:'building height',b:[[16,'#28507f','16 to 30 m'],[30,'#3478c4','30 to 60 m'],[60,'#4fa8f5','60 to 100 m'],[100,'#9ad2ff','100 to 150 m'],[150,'#ffffff','Over 150 m']]}};
export const USE=[['residential','#8a7a4a','Homes'],['commercial','#c2543f','Offices and services'],['retail','#e08a5a','Shops'],['industrial','#7c6fb0','Industry'],['school','#4f8fb8','Schools and campuses'],['hospital','#d46a8f','Hospitals']];
const step=(v,k)=>['step',v,RAMP[k].b[0][1],...RAMP[k].b.slice(1).flatMap(([n,c])=>[n,c])];
const per=a=>['case',['>',['coalesce',['get','a'],0],0],['/',['coalesce',['get',a],0],['coalesce',['get','a'],1]],0];
const zoom=(...s)=>['interpolate',['linear'],['zoom'],...s];
const OMT={source:'omt'},font=k=>['Noto Sans '+k],halo='#070d18',none={visibility:'none'};
const GEO=['tracts','jobs','parks','ravines','cons','tall','bRegion','bMuni','bHood','bTract','hood','muni','subway','lrt','streetcar','go','bus','brt','plan','stations','dev','files','spots','hover','sel','selpt','hoodpt','munipt','regionpt'];
const road=(id,cls,w,o,min)=>({id,type:'line',...OMT,'source-layer':'transportation',minzoom:min,filter:['match',['get','class'],cls,true,false],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#cfdcf2','line-width':w,'line-opacity':o}});
const track=(id,w)=>[{id:id+'-c',type:'line',source:id,layout:{...none,'line-cap':'round','line-join':'round'},paint:{'line-color':'#060b14','line-width':zoom(8,w+1.4,12,w*1.7+2,16,w*2.4+3),'line-opacity':.75}},{id:id+'-l',type:'line',source:id,layout:{...none,'line-cap':'round','line-join':'round'},paint:{'line-color':MODE[id],'line-width':zoom(8,w,12,w*1.7,16,w*2.4)}}];
const dots=(id,color,r)=>[{id:id+'-k',type:'circle',source:id,filter:['has','point_count'],layout:none,paint:{'circle-color':'#070e1b','circle-opacity':.88,'circle-radius':['step',['get','point_count'],11,10,14,50,18,200,23],'circle-stroke-width':2,'circle-stroke-color':color}},
 {id:id+'-n',type:'symbol',source:id,filter:['has','point_count'],layout:{...none,'text-field':['get','point_count_abbreviated'],'text-font':font('Bold'),'text-size':11.5,'text-allow-overlap':true},paint:{'text-color':'#fff'}},
 {id:id+'-p',type:'circle',source:id,filter:['!',['has','point_count']],layout:none,paint:{'circle-color':id==='dev'?['match',['get','k'],'F',DEV.F,'C',DEV.C,'A',DEV.A,'P',DEV.P,'#fff']:color,'circle-radius':zoom(8,r,13,r*1.7),'circle-stroke-width':1.3,'circle-stroke-color':'#070d18'}}];
const photo=y=>'https://gis.toronto.ca/arcgis/rest/services/basemap/'+(y<1990?'cot_historic_aerial_'+y:y===1999?'cot_ortho_1999_greyscale_15cm':'cot_ortho_2012_color_5cm')+'/MapServer/tile/{z}/{y}/{x}';

function style(){return {version:8,glyphs:'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
 sources:{sat:{type:'raster',tiles:['https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg'],tileSize:256,maxzoom:14,attribution:'<a href="https://s2maps.eu">Sentinel-2 cloudless</a> by <a href="https://eox.at">EOX</a> (modified Copernicus Sentinel data 2016)'},
  omt:{type:'vector',url:'https://tiles.openfreemap.org/planet'},
  aerial:{type:'raster',tiles:[photo(1954)],tileSize:256,minzoom:10,maxzoom:18,bounds:[-79.639,43.581,-79.116,43.856],attribution:'Aerial photos: City of Toronto'},
  lakes:{type:'geojson',data:set([point([43.47,-79.17],{n:'Lake Ontario'}),point([44.36,-79.4],{n:'Lake Simcoe'})])},
  ...Object.fromEntries(GEO.map(k=>[k,{type:'geojson',data:set([]),...(k==='dev'||k==='files'?{cluster:true,clusterRadius:k==='dev'?34:46,clusterMaxZoom:k==='dev'?12:14}:{})}]))},
 layers:[{id:'bg',type:'background',paint:{'background-color':'#0a111e'}},
  {id:'sat',type:'raster',source:'sat',paint:{'raster-brightness-max':.5,'raster-saturation':-.28,'raster-contrast':.12,'raster-opacity':zoom(11.5,1,15,.45),'raster-fade-duration':150}},
  {id:'wood',type:'fill',...OMT,'source-layer':'landcover',filter:['==',['get','class'],'wood'],layout:none,paint:{'fill-color':'#0f211d'}},
  {id:'town',type:'fill',...OMT,'source-layer':'landuse',filter:['==',['get','class'],'residential'],layout:none,paint:{'fill-color':'#111b2e'}},
  {id:'water',type:'fill',...OMT,'source-layer':'water',filter:['!=',['coalesce',['get','brunnel'],''],'tunnel'],paint:{'fill-color':'#071427','fill-opacity':.86}},
  {id:'aerial',type:'raster',source:'aerial',layout:none,paint:{'raster-brightness-max':.86,'raster-fade-duration':200}},
  {id:'landuse',type:'fill',...OMT,'source-layer':'landuse',filter:['match',['get','class'],['residential','commercial','retail','industrial','school','university','college','hospital'],true,false],layout:none,paint:{'fill-color':['match',['get','class'],['school','university','college'],USE[4][1],...USE.filter(u=>u[0]!=='school').flatMap(u=>[u[0],u[1]]),'#666'],'fill-opacity':.55}},
  {id:'pop',type:'fill',source:'tracts',layout:none,paint:{'fill-color':step(per('p'),'pop'),'fill-opacity':zoom(8,.62,13,.5,16,.32)}},
  {id:'res',type:'fill',source:'tracts',layout:none,paint:{'fill-color':step(per('h'),'res'),'fill-opacity':zoom(8,.62,13,.5,16,.32)}},
  {id:'built',type:'fill',source:'tracts',filter:['has','y1960'],layout:none,paint:{'fill-color':step(['coalesce',['get','y1960'],0],'built'),'fill-opacity':['case',['==',['slice',['to-string',['get','m']],0,4],'3520'],.2,.6]}},
  {id:'jobs',type:'fill',source:'jobs',layout:none,paint:{'fill-color':step(['get','d'],'jobs'),'fill-opacity':.6,'fill-outline-color':'#ffd9a0'}},
  {id:'parks',type:'fill',source:'parks',layout:none,paint:{'fill-color':'#3f9c4b','fill-opacity':.55}},
  {id:'parks-omt',type:'fill',...OMT,'source-layer':'landcover',minzoom:12,filter:['match',['coalesce',['get','subclass'],''],['park','garden','recreation_ground'],true,false],layout:none,paint:{'fill-color':'#3f9c4b','fill-opacity':.4}},
  {id:'cons',type:'fill',source:'cons',layout:none,paint:{'fill-color':'#a3c94a','fill-opacity':.42,'fill-outline-color':'#d5ef8d'}},
  {id:'ravines',type:'fill',source:'ravines',layout:none,paint:{'fill-color':'#1f8a6b','fill-opacity':.55}},
  {id:'waterway',type:'line',...OMT,'source-layer':'waterway',filter:['!=',['coalesce',['get','brunnel'],''],'tunnel'],layout:{...none,'line-cap':'round'},paint:{'line-color':'#3fa9d6','line-width':zoom(8,.7,12,1.6,16,4),'line-opacity':.9}},
  road('r-minor',['minor','service'],zoom(13,.4,17,5),.16,13),road('r-mid',['secondary','tertiary'],zoom(9.5,.3,13,1.2,17,8),zoom(9.5,.14,13,.26),9.5),road('r-main',['primary','trunk'],zoom(7,.4,12,1.4,17,10),.3,7),road('r-hwy',['motorway'],zoom(7,.7,12,2.4,17,14),.42,6),
  {id:'tall-omt',type:'fill',...OMT,'source-layer':'building',minzoom:14,filter:['>=',['coalesce',['get','render_height'],0],16],layout:none,paint:{'fill-color':step(['coalesce',['get','render_height'],0],'heights'),'fill-opacity':.35}},
  {id:'tall-p',type:'circle',source:'tall',maxzoom:12,layout:none,paint:{'circle-color':step(['get','h'],'heights'),'circle-radius':zoom(8,['interpolate',['linear'],['get','h'],16,.7,150,2],12,['interpolate',['linear'],['get','h'],16,1.8,150,5]),'circle-opacity':.85}},
  {id:'tall-f',type:'fill',source:'tall',minzoom:12,layout:none,paint:{'fill-color':step(['get','h'],'heights'),'fill-opacity':.85}},
  {id:'hood-hit',type:'fill',source:'hood',paint:{'fill-color':'#fff','fill-opacity':0}},{id:'muni-hit',type:'fill',source:'muni',paint:{'fill-color':'#fff','fill-opacity':0}},
  {id:'bTract',type:'line',source:'bTract',minzoom:9.5,layout:none,paint:{'line-color':'#b9a6e8','line-width':.6,'line-opacity':zoom(9.5,.25,13,.7)}},
  {id:'bHood',type:'line',source:'bHood',layout:none,paint:{'line-color':'#dfe8f7','line-width':zoom(9,.35,13,1.2),'line-opacity':zoom(9,.35,12,.7)}},
  {id:'bMuni',type:'line',source:'bMuni',layout:none,paint:{'line-color':'#fff','line-width':zoom(8,.8,13,1.5),'line-opacity':zoom(8,.6,11,.6,14,.25),'line-dasharray':[4,2.4]}},
  {id:'bRegion',type:'line',source:'bRegion',layout:none,paint:{'line-color':'#fff','line-width':zoom(8,1.3,13,2),'line-opacity':zoom(8,.85,11,.75,14,.25)}},
  {id:'sel-f',type:'fill',source:'sel',filter:['match',['geometry-type'],['Polygon','MultiPolygon'],true,false],paint:{'fill-color':RED,'fill-opacity':.24}},
  {id:'sel-g',type:'line',source:'sel',layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':RED,'line-width':12,'line-blur':10,'line-opacity':.55}},
  {id:'sel-l',type:'line',source:'sel',layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':RED,'line-width':zoom(8,2,13,3.2)}},
  {id:'hover',type:'line',source:'hover',layout:{'line-join':'round'},paint:{'line-color':'#fff','line-width':1.8,'line-opacity':.9}},
  {id:'bus-l',type:'line',source:'bus',layout:{...none,'line-join':'round'},paint:{'line-color':MODE.bus,'line-width':zoom(8,.9,13,2.2),'line-dasharray':[3,2],'line-opacity':.75}},
  ...track('brt',1.5),...track('go',1.7),...track('streetcar',1.1),
  {id:'plan-l',type:'line',source:'plan',layout:{...none,'line-join':'round'},paint:{'line-color':['get','c'],'line-width':zoom(8,1.8,13,4),'line-dasharray':[1.6,1.2]}},
  ...track('lrt',1.8),...track('subway',2.1),
  {id:'sel-o',type:'line',source:'sel',filter:['match',['geometry-type'],['Polygon','MultiPolygon'],false,true],layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':RED,'line-width':zoom(8,3.2,12,6,16,9)}},
  {id:'stations',type:'circle',source:'stations',minzoom:8.6,layout:none,paint:{'circle-color':'#fff','circle-radius':zoom(8.6,1.6,11,2.8,14,5.5),'circle-stroke-color':'#070e1b','circle-stroke-width':zoom(8.6,.8,13,2)}},
  ...dots('files',DEV.files,2.6),...dots('dev','#ffb35c',4.4),
  {id:'spots',type:'circle',source:'spots',layout:none,paint:{'circle-color':'#ffd166','circle-radius':5.5,'circle-stroke-width':2,'circle-stroke-color':'#070d18'}},
  {id:'selpt',type:'circle',source:'selpt',paint:{'circle-color':'#ff3b52','circle-opacity':.18,'circle-radius':14,'circle-stroke-color':RED,'circle-stroke-width':3}},
  {id:'l-road',type:'symbol',...OMT,'source-layer':'transportation_name',minzoom:12.5,filter:['match',['get','class'],['primary','secondary','trunk','tertiary'],true,false],layout:{'symbol-placement':'line','text-field':['get','name'],'text-font':font('Regular'),'text-size':11},paint:{'text-color':'#c4d0e4','text-halo-color':halo,'text-halo-width':1.4}},
  {id:'l-water',type:'symbol',source:'lakes',layout:{'text-field':['get','n'],'text-font':font('Italic'),'text-size':zoom(7.5,12,11,19),'text-letter-spacing':.06},paint:{'text-color':'#7fa3d6','text-halo-color':halo,'text-halo-width':1}},
  {id:'l-hood',type:'symbol',source:'hoodpt',minzoom:10.8,layout:{'text-field':['get','n'],'text-font':font('Regular'),'text-size':zoom(10.8,10.5,14,13.5),'text-max-width':8,'text-padding':6},paint:{'text-color':'#e6ecf7','text-halo-color':halo,'text-halo-width':1.5}},
  {id:'l-stop',type:'symbol',source:'stations',minzoom:12.6,layout:{...none,'text-field':['get','n'],'text-font':font('Regular'),'text-size':11,'text-offset':[0,1],'text-anchor':'top','text-optional':true},paint:{'text-color':'#ffe3a3','text-halo-color':halo,'text-halo-width':1.5}},
  {id:'l-muni',type:'symbol',source:'munipt',minzoom:8.7,maxzoom:13,layout:{'text-field':['get','n'],'text-font':font('Regular'),'text-size':zoom(8.7,11,12,16),'text-max-width':8,'symbol-sort-key':['-',0,['get','p']],'text-padding':5},paint:{'text-color':'#eaf0fa','text-halo-color':halo,'text-halo-width':1.7}},
  {id:'l-region',type:'symbol',source:'regionpt',maxzoom:10.6,layout:{'text-field':['get','n'],'text-font':font('Bold'),'text-size':zoom(7.5,12,10,17),'text-max-width':6,'text-allow-overlap':true},paint:{'text-color':'#fff','text-halo-color':halo,'text-halo-width':2}}]}}

// The map layers behind each switch, and the data each one needs
const DRAW={subway:['subway-c','subway-l'],lrt:['lrt-c','lrt-l'],streetcar:['streetcar-c','streetcar-l'],go:['go-c','go-l'],bus:['bus-l'],brt:['brt-c','brt-l'],plan:['plan-l'],pop:['pop'],res:['res'],built:['built'],jobs:['jobs'],heights:['tall-p','tall-f','tall-omt'],landuse:['landuse'],parks:['parks','parks-omt'],ravines:['ravines'],cons:['cons'],waterway:['waterway'],region:['bRegion'],muni:['bMuni'],hood:['bHood'],tract:['bTract'],spots:['spots']};
const NEED={pop:['tracts'],res:['tracts'],built:['tracts'],heights:['tall'],region:['bRegion'],muni:['bMuni'],hood:['bHood'],tract:['bTract'],landuse:[],waterway:[]};
const BANDS={pop:['pop',per('p')],res:['res',per('h')],jobs:['jobs',['get','d']],heights:['tall-p',['get','h'],'tall-f']};
const flip=L=>L.map(p=>p.map(q=>[q[1],q[0]])),json=f=>fetch(f).then(r=>{if(!r.ok)throw Error(f);return r.json()});
// Tall buildings come from the 3D model's own files: an outline in half metres from the corner of a 4 km square, see skyline/world.js
async function tall(){const out=[],LA=43.6532,LO=-79.3832,KX=111320*Math.cos(LA*Math.PI/180),KY=110950;for(const T of await Promise.all([json('3d/core.json').then(j=>j.tall),json('3d/far.json')]))for(const k in T){const [i,j]=k.split(',').map(Number);for(const r of T[k]){if(r[1]>0||r[0]<16)continue;let x=0,z=0;const p=[];for(let n=3;n<r.length;n+=2){x+=r[n];z+=r[n+1];p.push([LO+(i*4000+x/2)/KX,LA-(j*4000+z/2)/KY])}if(p.length<3)continue;p.push(p[0]);out.push({type:'Feature',properties:{h:r[0]},geometry:{type:'Polygon',coordinates:[p]}})}}return set(out)}
const lineName=k=>LINES.find(l=>l[0]===k)[1];
const FEED={
 // Tracts, plus whole municipalities where there are none. y1960 and so on: the share of today's homes built by then
 tracts:async()=>{const [T,M]=await Promise.all([shapes('tracts'),shapes('municipalities')]),have=new Set(T.features.map(f=>f.properties.m)),cut={1960:0,1980:1,2000:3,2012:5};
  return set([...T.features,...M.features.filter(f=>!have.has(f.properties.id))].map(f=>{const {b,...p}=f.properties,t=b?.reduce((s,n)=>s+n,0);if(t)for(const y in cut)p['y'+y]=Math.round(b.slice(0,cut[y]+1).reduce((s,n)=>s+n,0)/t*100);return {type:'Feature',properties:p,geometry:f.geometry}}))},
 jobs:()=>load('jobs'),ravines:()=>shapes('ravines'),cons:()=>load('conservation'),tall,
 parks:()=>parks().then(P=>set(P.map(p=>({type:'Feature',properties:{n:p.n},geometry:{type:'Polygon',coordinates:[p.p.map(q=>[q[1],q[0]])]}})))),
 bTract:()=>shapes('tracts').then(t=>set([t.lines()])),bHood:()=>shapes('neighbourhoods').then(t=>set([t.lines()])),bMuni:()=>shapes('municipalities').then(t=>set([t.lines(F=>F.length>1&&F[0].properties.r===F[1].properties.r)])),bRegion:()=>shapes('municipalities').then(t=>set([t.lines(F=>new Set(F.map(f=>f.properties.r)).size>1||F.length===1)])),
 hood:()=>shapes('neighbourhoods'),muni:()=>shapes('municipalities'),
 streetcar:()=>load('transit').then(t=>set(t.streetcar.map(r=>line(r.L,{k:'streetcar',n:r.s+' '+r.n})))),go:()=>load('transit').then(t=>set(t.go.map(r=>line(r.L,{k:'go',n:r.n+' line'})))),bus:()=>load('transit').then(t=>set(t.bus.map(r=>line(r.L,{k:'bus',n:'GO bus '+r.s+', '+r.n})))),brt:()=>load('transit').then(t=>set(t.brt.map(r=>line(r.L,{k:'brt',n:r.n})))),
 subway:()=>load('transit').then(t=>set(t.subway.map(([k,y,p])=>line([p],{k:'subway',l:k,y,n:lineName(k)})))),
 lrt:()=>transit().then(T=>set(['l5','l6'].map(k=>line(flip(T.lines[k]),{k:'lrt',l:k,n:lineName(k)})))),
 plan:()=>transit().then(T=>set(LINES.filter(l=>l[3]&&T.lines[l[0]]).map(([k,n])=>line(flip(T.lines[k]),{k:'plan',l:k,n,c:INFRA.find(x=>x.line===k)?.mode==='Subway'?MODE.subway:MODE.lrt})))),
 spots:async()=>set(INFRA.filter(i=>i.at).map(i=>point(i.at,{id:i.id,n:i.n})))};
// The outline of one route, for the red highlight
export const route=async id=>{const [a,n]=id.split(/:(.*)/s);for(const k of n?[a]:['subway','lrt','plan']){const L=(await FEED[k]()).features.filter(f=>n?f.properties.n===n:f.properties.l===a);if(L.length)return {k,n:L[0].properties.n,l:L[0].properties.l,geometry:{type:'MultiLineString',coordinates:L.flatMap(f=>f.geometry.coordinates)}}}return null};

export async function openMap(el,o){const L=await library();if(o.gone())return null;
 const map=new L.Map({container:el,style:style(),...(o.view?{center:o.view.slice(0,2),zoom:o.view[2]}:{bounds:GTA,fitBoundsOptions:{padding:o.pad()}}),minZoom:6.6,maxZoom:18,maxBounds:[[-81.6,42.6],[-77.2,45.1]],attributionControl:false,maxPitch:0,fadeDuration:o.calm()?0:200});
 map.addControl(new L.AttributionControl({compact:true}),'bottom-right');map.addControl(new L.ScaleControl({maxWidth:110,unit:'metric'}),'bottom-right');
 map.getCanvas().setAttribute('aria-label','Interactive map of the Greater Toronto Area. Arrow keys move it, plus and minus zoom. Use the search box to select a place.');
 let dead=false;const fed={},alive=()=>!dead&&!o.gone();
 map.on('error',e=>{if(e.sourceId)o.trouble?.(e.sourceId)});
 const src=k=>map.getSource(k),feed=k=>fed[k]??=FEED[k]().then(d=>{if(alive())src(k).setData({type:'FeatureCollection',features:d.features})}).catch(e=>{delete fed[k];throw e});
 await new Promise(ok=>map.once('style.load',ok));if(!alive()){map.remove();return null}
 const show=(id,v)=>map.setLayoutProperty(id,'visibility',v?'visible':'none');
 // Areas to click on, and their names, are always there, whatever is switched on
 Promise.all([shapes('neighbourhoods'),shapes('municipalities'),feed('hood'),feed('muni')]).then(([H,M])=>{if(!alive())return;const pt=f=>point([f.properties.c[1],f.properties.c[0]],{n:f.properties.n,p:f.properties.p||0});
  src('hoodpt').setData(set(H.features.map(pt)));src('munipt').setData(set(M.features.filter(f=>f.properties.k==='muni'&&f.properties.n!=='Toronto').map(pt)));
  src('regionpt').setData(set([['Toronto',43.715,-79.415],['York Region',44.0,-79.5],['Peel Region',43.77,-79.83],['Durham Region',44.0,-78.98],['Halton Region',43.53,-79.86]].map(([n,a,b])=>point([a,b],{n}))))}).catch(()=>o.trouble?.('shapes'));

 /* Which layers show. Each call changes only what differs, so nothing else reloads */
 const now={};
 async function layer(k,v){if(!!now[k]===v)return;now[k]=v;try{if(v)await Promise.all((NEED[k]||[k]).map(feed))}catch{now[k]=false;o.trouble?.(k);return}if(alive()&&now[k]===v)DRAW[k].forEach(id=>show(id,v))}
 let devKey='',stopKey='',photoKey=0,filed=false;
 function sync(on,y){for(const k in DRAW)layer(k,on.has(k));
  const f=y.y<2026?['<=',['get','y'],y.y]:null;map.setFilter('subway-l',f);map.setFilter('subway-c',f);
  if(y.photo&&y.photo!==photoKey){photoKey=y.photo;src('aerial').setTiles([photo(y.photo)])}show('aerial',!!y.photo);
  if(y.built){map.setPaintProperty('built','fill-color',step(['coalesce',['get','y'+y.built],0],'built'))}
  // Tracked projects in the statuses that are on. In a past year, only those finished by then
  const S=['F','C','A','P'].filter(k=>on.has(k)),dk=S.join()+y.y;if(dk!==devKey){devKey=dk;src('dev').setData(set(TOWERS.filter(d=>S.includes(KEY[d.s])&&(y.y>=2026||KEY[d.s]==='F'&&d.y&&d.y<=y.y)).map(d=>point(d.at,{id:d.id,k:KEY[d.s],n:d.n}))))}
  for(const id of ['dev-k','dev-n','dev-p'])show(id,S.length>0);
  const ks=[on.has('subway')&&'s',on.has('lrt')&&'l',on.has('go')&&'g'].filter(Boolean),sk=ks.join()+y.y;
  if(sk!==stopKey){stopKey=sk;src('stations').setData(set(STATIONS.map((s,i)=>({s,i})).filter(({s})=>ks.includes(s[1])&&(y.y>=2026||s[1]==='s'&&o.opened(s)<=y.y)).map(({s,i})=>point([s[2],s[3]],{i,n:s[0]}))))}
  show('stations',ks.length>0);show('l-stop',ks.length>0);
  const files=on.has('files');if(files&&!filed){filed=true;records().then(L=>{if(alive())src('files').setData(set(L.map(r=>point(r.at,{id:r.id,n:short(r.a)}))))}).catch(()=>{filed=false;o.trouble?.('files')})}for(const id of ['files-k','files-n','files-p'])show(id,files)}
 // Pick one band in a legend to see only that band
 function band(k,i){const [a,v,b]=BANDS[k]||[];if(!a)return;const B=RAMP[k].b,f=i==null?null:['all',['>=',v,i?B[i][0]:0],['<',v,B[i+1]?.[0]??1e12]];map.setFilter(a,f);if(b)map.setFilter(b,f)}

 /* Pointing and clicking. Small things win over the area beneath them */
 const HIT=['spots','dev-p','dev-k','files-p','files-k','stations'],LIN=['subway-l','lrt-l','plan-l','brt-l','streetcar-l','go-l','bus-l'],LOW=['cons','parks'];
 const at=(p,r,ids)=>map.queryRenderedFeatures(r?[[p.x-r,p.y-r],[p.x+r,p.y+r]]:p,{layers:ids.filter(id=>map.getLayoutProperty(id,'visibility')!=='none')})[0];
 const find=(p,touch)=>{const z=map.getZoom();return at(p,touch?12:5,HIT)||(z>9.4?at(p,touch?10:4,LIN):null)||(z>10.8?at(p,0,LOW):null)||at(p,0,['hood-hit'])||at(p,0,['muni-hit'])};
 const what=f=>{const p=f.properties,id=f.layer.id;return id.endsWith('-k')?{k:'cluster'}:id==='spots'?{k:'site',id:p.id}:id==='dev-p'?{k:'tower',id:p.id}:id==='files-p'?{k:'file',id:p.id}:id==='stations'?{k:'stop',id:String(p.i)}:LIN.includes(id)?{k:'line',id:p.l||p.k+':'+p.n}:LOW.includes(id)?{k:'green',id:p.n}:id==='hood-hit'?{k:'hood',id:p.id}:{k:'muni',id:p.id}};
 map.on('click',e=>{const f=find(e.point,matchMedia('(pointer:coarse)').matches);if(!f)return o.pick(null);const w=what(f);if(w.k!=='cluster')return o.pick(w,[e.lngLat.lat,e.lngLat.lng]);
  src(f.source).getClusterExpansionZoom(f.properties.cluster_id).then(z=>{if(alive())map.easeTo({center:f.geometry.coordinates,zoom:Math.min(17,z+.3)})}).catch(()=>{})});
 let queued=null,over='';const clear=()=>{over='';o.tip('');if(alive())src('hover').setData(set([]))};
 const hover=()=>{const e=queued;queued=null;if(!e||!alive()||map.isMoving())return;const f=find(e.point),w=f&&what(f),key=w?w.k+(w.id||''):'';map.getCanvas().style.cursor=f?'pointer':'';
  if(key!==over){over=key;const g=w&&o.outline(w);src('hover').setData(set(g?[{type:'Feature',properties:{},geometry:g}]:[]))}
  o.tip(w?w.k==='cluster'?num(f.properties.point_count)+(f.source==='dev'?' projects':' planning files')+'. Click to zoom in':f.properties.n||o.name(w):'',e.point)};
 map.on('mousemove',e=>{if(!queued)requestAnimationFrame(hover);queued=e});map.on('mouseout',()=>{queued=null;clear()});map.on('movestart',clear);
 map.on('moveend',()=>{if(alive())o.moved()});map.on('rotate',()=>o.turned(map.getBearing()));

 const look={sat:true,names:true,past:false},dress=()=>{const {sat,names,past}=look;show('sat',sat&&!past);show('wood',!sat&&!past);show('town',!sat&&!past);for(const id of ['r-minor','r-mid','r-main','r-hwy'])show(id,!past);show('l-road',names&&!past);for(const id of ['l-water','l-hood','l-muni','l-region'])show(id,names)};
 const ease=()=>o.calm()?{duration:0}:{duration:900};
 return {map,sync,band,
  base(b){look.sat=b==='sat';dress()},labels(v){look.names=v;dress()},
  // Today's satellite picture and roads would be wrong under a past year, so they go
  era(e){look.past=e==='p';dress()},
  // The chosen place turns red: an outline and a light wash for an area, a line for a route, a ring for a point
  mark(G,pt){src('sel').setData(set(G.map(geometry=>({type:'Feature',properties:{},geometry}))));src('selpt').setData(set(pt?[point(pt)]:[]))},
  fit(b,max=14.5){map.fitBounds(b,{padding:o.pad(),maxZoom:max,...ease()})},fly(p,z){map.fitBounds([[p[1],p[0]],[p[1],p[0]]],{padding:o.pad(),maxZoom:Math.max(map.getZoom(),z),...ease()})},
  home(){map.fitBounds(GTA,{padding:o.pad(),bearing:0,...ease()})},zoom(d){d>0?map.zoomIn():map.zoomOut()},north(){map.easeTo({bearing:0,...ease()})},
  view:()=>{const c=map.getCenter();return [c.lng,c.lat,map.getZoom()]},resize:()=>map.resize(),destroy(){if(!dead){dead=true;map.remove()}}}}
