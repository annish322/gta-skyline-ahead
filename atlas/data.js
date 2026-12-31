// Atlas data: loads each file once, only when something needs it. Where every file came from is in SOURCES below.
const got={};
export const load=name=>got[name]??=fetch(new URL(name+'.json',import.meta.url)).then(r=>{if(!r.ok)throw Error(name+' '+r.status);return r.json()}).catch(e=>{delete got[name];throw e});

// TopoJSON to GeoJSON. Neighbours share an edge, so the same file also gives clean border lines and "what is next door"
export function unpack(t){const {scale:[sx,sy],translate:[tx,ty]}=t.transform,arcs=t.arcs.map(a=>{let x=0,y=0;return a.map(([dx,dy])=>[(x+=dx)*sx+tx,(y+=dy)*sy+ty])});
 const ring=r=>{const o=[];r.forEach((i,k)=>{const a=i<0?[...arcs[~i]].reverse():arcs[i];o.push(...(k?a.slice(1):a))});return o},own=new Map();
 const features=Object.values(t.objects)[0].geometries.filter(g=>g.arcs).map((g,n)=>{for(const i of g.arcs.flat(3)){const k=i<0?~i:i;(own.get(k)||own.set(k,[]).get(k)).push(n)}
  return {type:'Feature',id:n+1,properties:g.properties||{},geometry:{type:g.type,coordinates:g.type==='Polygon'?g.arcs.map(ring):g.arcs.map(p=>p.map(ring))}}});
 return {type:'FeatureCollection',features,lines:keep=>({type:'Feature',properties:{},geometry:{type:'MultiLineString',coordinates:[...own].filter(([,L])=>!keep||keep(L.map(n=>features[n]))).map(([k])=>arcs[k])}}),
  beside:f=>{const n=features.indexOf(f),S=new Set();for(const L of own.values())if(L.includes(n))for(const m of L)if(m!==n)S.add(m);return [...S].map(m=>features[m])}}}
const topo={};export const shapes=name=>topo[name]??=load(name).then(unpack).catch(e=>{delete topo[name];throw e});

export const polys=g=>g.type==='Polygon'?[g.coordinates]:g.coordinates;
const inRing=(r,x,y)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++)if((r[i][1]>y)!==(r[j][1]>y)&&x<(r[j][0]-r[i][0])*(y-r[i][1])/(r[j][1]-r[i][1])+r[i][0])c=!c;return c};
export const box=g=>{let a=180,b=90,c=-180,d=-90;const see=q=>{if(typeof q[0]==='number'){if(q[0]<a)a=q[0];if(q[0]>c)c=q[0];if(q[1]<b)b=q[1];if(q[1]>d)d=q[1]}else q.forEach(see)};see(g.coordinates);return [[a,b],[c,d]]};
export const holds=(g,[x,y])=>polys(g).some(p=>inRing(p[0],x,y)&&!p.slice(1).some(h=>inRing(h,x,y)));
// A quick test for many points against one area
export const inside=g=>{const [[a,b],[c,d]]=box(g);return ([la,lo])=>lo>=a&&lo<=c&&la>=b&&la<=d&&holds(g,[lo,la])};
// Open planning files with a known location, from the shared project records
const OPEN=new Set(['PR','SU','RV','RC','AP','CO']);let fl;export const files=()=>fl??=import('../records.js').then(m=>m.records()).then(R=>R.M.filter(m=>m.at&&OPEN.has(m.std))).catch(e=>{fl=null;throw e});
// Some files list a dozen addresses; the map shows the first two
export const short=a=>{const L=a.split(', ');return L.length>3?L.slice(0,2).join(', ')+' and '+(L.length-2)+' more':a};
export const point=(at,properties={})=>({type:'Feature',properties,geometry:{type:'Point',coordinates:[at[1],at[0]]}});
export const line=(L,properties={})=>({type:'Feature',properties,geometry:{type:'MultiLineString',coordinates:L}});
export const set=features=>({type:'FeatureCollection',features});

/* Every dataset on the atlas: [name, publisher, date, covers, units and limits, link] */
export const SOURCES={
 census:['2021 Census of Population','Statistics Canada','Published 2022','All five regions. Scugog and Brock have no census tracts, so they show one figure each','People and private dwellings, counted in May 2021. Income, commuting and building age come from a 25% sample, and commuting was measured during the pandemic','https://www12.statcan.gc.ca/census-recensement/2021/dp-pd/prof/index.cfm?Lang=E'],
 bounds:['2021 Cartographic boundary files','Statistics Canada','Published 2022','Regions, municipalities and census tracts','Simplified by up to 45 m for the web. Not for legal use','https://www12.statcan.gc.ca/census-recensement/2021/geo/sip-pis/boundary-limites/index2021-eng.cfm?year=21'],
 hoods:['Neighbourhoods (158)','City of Toronto','Refreshed December 2026','Toronto only. No matching official set is loaded for other municipalities','Population is added up from the census tracts in each one','https://open.toronto.ca/dataset/neighbourhoods/'],
 profiles:['Neighbourhood Profiles, 2021','City of Toronto','Refreshed November 2026','Toronto only','Income, commuting and building age, from the 25% census sample','https://open.toronto.ca/dataset/neighbourhood-profiles/'],
 estimates:['Population estimates, table 17-10-0152','Statistics Canada','January 2026','All five regions, each July 1 from 2001 to 2025','Estimates, adjusted for people the census missed, so they run higher than census counts','https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1710015201'],
 projections:['Population projections, 2025 to 2051','Ontario Ministry of Finance','Summer 2026','All five regions','Official projection. Not a plan or a promise','https://data.ontario.ca/dataset/population-projections'],
 ttc:['TTC Routes and Schedules','City of Toronto and TTC','December 2026','Streetcar routes in Toronto','Regular routes 501 to 512','https://open.toronto.ca/dataset/ttc-routes-and-schedules/'],
 go:['GO Transit schedule data','Metrolinx','December 21, 2026','GO train and bus routes','Route lines, simplified','https://www.metrolinx.com/en/about-us/open-data'],
 osm:['OpenStreetMap','OpenStreetMap contributors','December 2026','Streets, water, land use, subway and light rail tracks, busways and named conservation lands','Made by volunteers, so some places are mapped in more detail than others','https://www.openstreetmap.org/copyright'],
 ravines:['Ravine and Natural Feature Protection Area','City of Toronto','2019','Toronto only','Land under the ravine bylaw. Pieces under 0.3 hectares are left out','https://open.toronto.ca/dataset/ravine-natural-feature-protection-area/'],
 jobs:['Toronto Employment Survey, 2025','City of Toronto','December 2025','33 of Toronto’s secondary plan areas. We found no open job counts by area for the rest of the GTA','Jobs per square kilometre. Boundaries are from 2017. Areas whose name changed since are left out','https://open.toronto.ca/dataset/toronto-employment-survey-summary-tables/'],
 heights:['Building shapes and heights','City of Toronto 3D Massing and Overture Maps','2026','Buildings of 16 m and up across the GTA','Outside Toronto many buildings have no recorded height and are missing here','https://open.toronto.ca/dataset/3d-massing/'],
 aerial:['Historic and recent aerial photos','City of Toronto','Photos from 1931 to 2012','Toronto only. The oldest sets cover part of the city','Photos stitched together by the City and shown straight from its map service','https://open.toronto.ca/dataset/web-map-services/'],
 satellite:['Sentinel-2 cloudless 2016','EOX IT Services, from modified Copernicus Sentinel data','2016','Whole region','10 m satellite picture, darkened here. Newer suburbs are not in it','https://s2maps.eu'],
 projects:['Tracked projects','GTA Skyline Ahead','Checked December 24, 2026','298 towers and larger sites','Each project links to its own source','#/about'],
 files:['Development applications','City of Toronto, York Region, City of Brampton and Town of Oakville','Loaded December 30, 2026','Toronto, Brampton, Oakville and the nine York municipalities','Files that are under review, approved or being built. Files with no location are left out','#/methodology']};
