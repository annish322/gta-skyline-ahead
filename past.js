// Dated evidence: aerial photo years, old shorelines, milestones, and every recorded change around a point. No page code here.
// Nothing is listed without a record behind it. A difference between two photos is never turned into an event.
import {TOWERS,DONE_S,BUILD_S,TORONTO} from './data.js';
import {km,num} from './core.js';
import {INFRA} from './infra.js';
import {records,changes} from './records.js';
import {atlasOf} from './buildings.js';
import {transit,toLine} from './kit.js';
const J=f=>fetch(f).then(r=>{if(!r.ok)throw Error(f+' '+r.status);return r.json()}),got={},load=n=>got[n]??=J('data/past/'+n+'.json').catch(e=>{delete got[n];throw e});
export const index=()=>load('index'),shore=()=>load('shore');
/* Aerial photo years the City of Toronto serves, with its own service names */
const S={1931:'historic_aerial_1931',1939:'historic_aerial_1939',1954:'historic_aerial_1954',1965:'historic_aerial_1965',1978:'historic_aerial_1978',1999:'ortho_1999_greyscale_15cm',2003:'ortho_2003_greyscale_8cm',2005:'ortho_2005_color_20cm',2009:'ortho_2009_color_10cm',2012:'ortho_2012_color_5cm',2015:'ortho_2015_color_8cm',2018:'ortho_2018_color_8cm',2021:'ortho_2021_color_8cm',2023:'ortho_2023_color_10cm',2025:'ortho_2025_color_8cm'};
export const PHOTO_YEARS=Object.keys(S).map(Number),tiles=y=>`https://gis.toronto.ca/arcgis/rest/services/basemap/cot_${S[y]}/MapServer/tile/{z}/{y}/{x}`,BOUNDS=[-79.639,43.581,-79.116,43.856],covered=([a,b])=>b>BOUNDS[0]&&b<BOUNDS[2]&&a>BOUNDS[1]&&a<BOUNDS[3];
export const SHORE_YEARS=[1818,1827,1833,1842,1851,1858,1871,1878,1884,1893,1903,1910];
const TTC='https://www.ttc.ca/transparency-and-accountability/Operating-Statistics/Operating-Statistics---2025/Official-Opening-Dates',W='https://en.wikipedia.org/wiki/';
/* [year, date as published, title, what the source says, source name, link, [lat, lng] or null, kind] */
export const MILES=[
[1954,'January 1, 1954','Metropolitan Toronto begins','The City and its suburbs start sharing one regional government.','City of Toronto Archives','https://www.toronto.ca/city-government/accountability-operations-customer-service/access-city-information-or-records/city-of-toronto-archives/whats-in-the-archives/research-by-topic/resources-on-former-municipalities/',null,'plan'],
[1954,'March 30, 1954','Yonge subway opens','Eglinton to Union.','TTC',TTC,[43.6706,-79.3862],'infra'],
[1956,'1956','Toronto Bypass opens','Two lanes each way from Islington Avenue to Markham Road, now part of Highway 401.','blogTO','https://media.blogto.com/city/2014/10/a_brief_history_of_highway_401_in_toronto',[43.7625,-79.4107],'infra'],
[1958,'August 8, 1958','Gardiner Expressway, first section','The western section opens. It reaches York Street in 1962 and the Don River by 1964.','Wikipedia',W+'Gardiner_Expressway',[43.6335,-79.4255],'infra'],
[1961,'August 31, 1961','Don Valley Parkway, first section','The whole route to Sheppard Avenue is finished by the end of 1966.','Wikipedia',W+'Don_Valley_Parkway',[43.6964,-79.3496],'infra'],
[1963,'February 28, 1963','University subway opens','Union to St. George.','TTC',TTC,[43.6548,-79.3885],'infra'],
[1966,'February 25, 1966','Bloor–Danforth subway opens','Keele to Woodbine.','TTC',TTC,[43.6698,-79.3898],'infra'],
[1967,'May 23, 1967','GO Transit begins','The first GO train runs on the Lakeshore line.','Metrolinx','https://www.metrolinx.com/en/discover/go-transit-turns-58',[43.6453,-79.3806],'infra'],
[1978,'January 27, 1978','Spadina subway opens','St. George to Wilson.','TTC',TTC,[43.7337,-79.4501],'infra'],
[1998,'January 1, 1998','Six municipalities become one Toronto','Toronto, Etobicoke, Scarborough, North York, East York and York merge.','Wikipedia',W+'Amalgamation_of_Toronto',null,'plan'],
[2002,'November 22, 2002','Sheppard subway opens','Sheppard–Yonge to Don Mills.','TTC',TTC,[43.7669,-79.3868],'infra'],
[2006,'June 16, 2006','Growth Plan takes effect','The Province’s first Growth Plan for the Greater Golden Horseshoe names urban growth centres. It has since been replaced.','Government of Ontario','https://www.ontario.ca/document/growth-plan-greater-golden-horseshoe-2006',null,'plan'],
[2017,'December 2017','Subway reaches Vaughan','Line 1 opens from Sheppard West to Vaughan Metropolitan Centre.','Archives of Ontario','https://www.archives.gov.on.ca/en/explore/online/subway/expansion.aspx',[43.7942,-79.5273],'infra'],
[2026,'February 8, 2026','Line 5 Eglinton opens','Mount Dennis to Kennedy.','CP24','https://www.cp24.com/local/toronto/2026/02/08/cheering-crowds-mark-opening-of-torontos-long-delayed-eglinton-crosstown-lrt/',[43.7062,-79.3986],'infra']];
/* Public-domain maps on Wikimedia Commons: [date, title, maker, path, page] */
const C='https://upload.wikimedia.org/wikipedia/commons/';
export const OLD_MAPS=[['1788','Plan of the harbour, with the proposed town','John Collins','8/80/Plan_of_the_harbour_of_Toronto_with_the_proposed_town_and_settlement.jpg'],['Surveyed 1818, drawn 1823','Plan of York','George Phillpotts','3/3f/1818Phillpotts.mt-109x.jpg'],['About 1854 to 1856','City of Toronto','Thomas Fisher Rare Book Library','8/8a/Map_of_Toronto_%2850928651713%29.png'],['1868','Winter reconnaissance west of the city','Unknown','6/61/Sketch_sheet_of_a_Winter_reconnaisance_of_the_Country_W._of_Toronto%2C_to_the_Humber_River%2C_and_N._to_Davenport_Road.png'],['1886','Don River straightening plan','City of Toronto Archives','b/b3/Don_River_Straightening_Plan%2C_1886.jpg'],['1890','Swansea','Unknown','1/1c/Map_of_Swansea%2C_Ontario%2C_1890.jpg'],['1894','Electric railways in the west end','J. Ellis','d/de/Map_of_toronto_railways%2C_1894.jpg'],['1908','Plan of improvements to the City','City of Toronto','f/f4/Plan_of_improvements_to_the_City_of_Toronto_-_Maps-r-29.jpg']].map(([d,n,a,p])=>({d,n,a,img:`${C}thumb/${p}/960px-${p.split('/').pop()}`,u:'https://commons.wikimedia.org/wiki/File:'+p.split('/').pop()}));
/* kind: [title, colour, what counts] */
export const KINDS={built:['Newly built','#4ea3ff','A new building whose City permit closed, or a completion year published by a source'],gone:['Demolished','#ff7b72','A demolition permit that the City closed'],works:['Construction under way','#ffb81c','A building or demolition permit that is issued and still open, or a tracked tower whose source says it is rising'],shops:['Commercial space added','#e58bb5','A closed permit for a new building or addition with 100 m² or more of shops or offices'],use:['Change of use','#b78cff','A closed permit that changes what a building is used for'],infra:['Infrastructure','#2fd3a5','A dated milestone from the agency in charge'],plan:['Planning decisions','#9fb2cf','An approval date or a change of status in a municipal file']};
const iso=n=>{const s=String(n);return `${s.slice(0,4)}-${s.slice(4,6)}-${s.slice(6,8)}`},LAB={b:'New building, permit closed',h:'New house, permit closed',d:'Demolition permit closed',e:'House demolition permit closed',a:'Addition, permit closed',u:'Change of use, permit closed',c:'New building, permit issued and open',i:'New house, permit issued and open',x:'Demolition permit issued and open'},ON={b:'built',h:'built',d:'gone',e:'gone',a:'shops',u:'use',c:'works',i:'works',x:'works'},PERMITS='https://open.toronto.ca/dataset/building-permits-cleared-permits/',LIVE='https://open.toronto.ca/dataset/building-permits-active-permits/';
// One permit row as an event. small: a house, which lists fold together
export const permit=(r,T)=>{const [k,a,b,on,ad,t,d,u,m,no]=r,near=ad.endsWith('~');return {k:[ON[k],...(k==='b'&&m>=100?['shops']:[])],on:iso(on),at:[43+a/1e5,-80+b/1e5],n:near?ad.slice(0,-1):ad,near,what:LAB[k],small:'hei'.includes(k),d:d||T[t],u:u&&(k==='d'||k==='e'||k==='x'?`${num(u)} ${u===1?'home':'homes'} lost`:`${num(u)} ${u===1?'home':'homes'}`),m:m>=100?`${num(m)} m² of shops or offices`:'',src:'Permit '+no,url:'cixe'.includes(k)&&k!=='e'?LIVE:PERMITS}};
const cellsIn=(at,r,I)=>{const da=r/110.95,db=r/80,out=[];for(let i=Math.floor((at[0]-da)/.02);i<=Math.floor((at[0]+da)/.02);i++)for(let j=Math.floor((at[1]-db)/.025);j<=Math.floor((at[1]+db)/.025);j++){const k=i+'_'+j;if(I.cells.includes(k))out.push(k)}return out};
/* Everything dated within r km of a point, newest first */
export async function around(at,r){const [I,R,C,B,T]=await Promise.all([index(),records(),changes(),atlasOf(),transit()]),near=p=>p&&km(at,p)<=r,E=[];
 for(const c of await Promise.all(cellsIn(at,r,I).map(load)))for(const x of c){const e=permit(x,I.types);if(near(e.at))E.push(e)}
 for(const t of TOWERS)if(near(t.at)){if(t.s===DONE_S&&t.y)E.push({k:['built'],on:String(t.y),at:t.at,n:t.n,what:'Completed, by its source',src:'Tower page',url:'#/tower/'+t.id});if(t.s===BUILD_S)E.push({k:['works'],on:t.start?.match(/\d{4}/)?.[0]||'2026',at:t.at,n:t.n,what:'Under construction, by its source',src:'Tower page',url:'#/tower/'+t.id})}
 for(const b of B.L)if(b.built&&b.k!=='tower'&&b.y&&near(b.at))E.push({k:['built'],on:String(b.y),at:b.at,n:b.n,what:'Completed, as recorded in Wikidata',src:'Building page',url:'#/architecture/'+b.id});
 for(const p of R.L)if(p.approved?.v&&near(p.at))E.push({k:['plan'],on:p.approved.v,at:p.at,n:p.name,what:'Planning approval on file',u:p.homes.v?num(p.homes.v)+' homes':'',src:p.c+' file',url:p.href});
 const id=new Map(R.L.map(p=>[p.id,p]));for(const c of C.items){const p=id.get(c.id);if(near(p?.at))E.push({k:['plan'],on:c.on,at:p.at,n:p.name,what:`${c.label}: “${c.was??'none'}” became “${c.now??'removed'}”`,src:p.c+' file',url:p.href})}
 for(const i of INFRA){const L=i.line&&T.lines[i.line],d=L?toLine(at,L):i.at?km(i.at,at):9e9;if(d<=r)for(const [on,t] of i.ms)E.push({k:['infra'],on,at:i.at||null,n:i.n,what:t,src:'Project page',url:'#/transit/'+i.id})}
 for(const m of MILES)if(m[7]==='infra'&&near(m[6]))E.push({k:['infra'],on:String(m[0]),at:m[6],n:m[2],what:`${m[1]}. ${m[3]}`,src:m[4],url:m[5]});
 return E.sort((a,b)=>b.on.localeCompare(a.on))}
// Events whose year falls after the first photo and up to the second
export const during=(E,a,b)=>E.filter(e=>{const y=+e.on.slice(0,4);return y>=a&&y<=b});
