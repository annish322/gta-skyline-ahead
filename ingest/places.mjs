// Address points and district boundaries from the City of Toronto. Both change rarely, so this runs by hand.
// node ingest/places.mjs                 fetch and write data/addr/*.json and data/districts.json
// node ingest/places.mjs --cache=DIR     read address.csv, former.geojson and plans.geojson from a folder instead
import fs from 'node:fs';import path from 'node:path';import readline from 'node:readline';import {Readable} from 'node:stream';import {fileURLToPath} from 'node:url';
import {iso,title} from './lib.mjs';import {shard} from '../address.js';
const DATA=path.join(path.dirname(fileURLToPath(import.meta.url)),'../data'),dir=process.argv.find(a=>a.startsWith('--cache='))?.slice(8);
const SET={address:['address-points-municipal-toronto-one-address-repository',/address-points-4326\.csv$/,'csv'],former:['former-municipality-boundaries',/4326\.geojson$/,'geojson'],plans:['secondary-plans',/secondary-plans-data-4326\.geojson$/,'geojson']},published={},open={};
for(const [k,[id,re,ext]] of Object.entries(SET)){const p=await fetch('https://ckan0.cf.opendata.inter.prod-toronto.ca/api/3/action/package_show?id='+id).then(r=>r.json());published[k]=iso(p.result.last_refreshed);open[k]=async()=>{if(dir)return fs.createReadStream(path.join(dir,k+'.'+ext));const r=await fetch(p.result.resources.find(r=>re.test(r.url)).url);if(!r.ok)throw Error(k+' '+r.status);return Readable.fromWeb(r.body)}}

// Address points: one entry for each street in each former municipality, because some names repeat across the city
const S=new Map();let head,n=0;for await(const line of readline.createInterface({input:await open.address(),crlfDelay:Infinity})){
 const c=line.match(/("([^"]|"")*"|[^,]*)(,|$)/g).map(x=>x.replace(/,$/,'').replace(/^"|"$/g,''));if(!head){head=c;continue}
 const g=k=>c[head.indexOf(k)],at=line.match(/\[\[(-?[\d.]+), (-?[\d.]+)\]\]/),name=g('LINEAR_NAME_FULL'),num=g('ADDRESS_NUMBER');if(!at||!num||!name||name==='None')continue;
 const key=name+'|'+title(g('MUNICIPALITY_NAME')),e=S.get(key)||S.set(key,new Map()).get(key),v=/^\d+$/.test(num)?+num:num,main=g('ADDRESS_CLASS')==='L';if(!e.has(v)||main){if(!e.has(v))n++;e.set(v,[Math.round((+at[2]-43.5)*1e5),Math.round((+at[1]+79.7)*1e5)])}}
if(n<450000)throw Error('Only '+n+' addresses, so nothing was written');
const out={};for(const [k,m] of [...S].sort((a,b)=>a[0]<b[0]?-1:1)){const [name,mun]=k.split('|');(out[shard(name)]??=[]).push([name,mun,[...m].sort((a,b)=>parseInt(a[0])-parseInt(b[0])).flatMap(([v,p])=>[v,...p])])}
fs.rmSync(path.join(DATA,'addr'),{recursive:true,force:true});fs.mkdirSync(path.join(DATA,'addr'),{recursive:true});for(const [k,L] of Object.entries(out))fs.writeFileSync(path.join(DATA,'addr',k+'.json'),JSON.stringify(L));

// Districts: outer ring only, simplified to about 10 m, in the same packed form as density.json
const json=async k=>{const b=[];for await(const x of await open[k]())b.push(x);return JSON.parse(Buffer.concat(b)).features},outer=f=>(f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates).map(p=>p[0]).sort((a,b)=>b.length-a.length)[0];
const thin=(P,t)=>{const k=Math.cos(43.7*Math.PI/180),d=(p,a,b)=>{const x=(b[0]-a[0])*k,y=b[1]-a[1],q=x*x+y*y,u=q?Math.max(0,Math.min(1,((p[0]-a[0])*k*x+(p[1]-a[1])*y)/q)):0;return Math.hypot((p[0]-a[0])*k-u*x,p[1]-a[1]-u*y)},go=(i,j)=>{let m=0,at=0;for(let q=i+1;q<j;q++){const e=d(P[q],P[i],P[j]);if(e>m){m=e;at=q}}return m>t?[...go(i,at),...go(at,j)]:[P[i]]},h=P.length>>1;return [...go(0,h),...go(h,P.length-1),P.at(-1)]};
const pack=P=>{let x=0,y=0;return P.flatMap(([lo,la])=>{const a=Math.round((la-43)*1e5),b=Math.round((lo+80)*1e5),r=[a-x,b-y];x=a;y=b;return r})},area=P=>Math.abs(P.reduce((s,p,i)=>{const q=P[(i+1)%P.length];return s+(p[0]*q[1]-q[0]*p[1])},0))/2*110.95*111.32*Math.cos(43.7*Math.PI/180);
const D=[];for(const f of await json('former')){const P=outer(f),n=title(f.properties.AREA_NAME);D.push([n==='Toronto'?'Old Toronto':n,'Former municipality',+area(P).toFixed(1),pack(thin(P,1e-4))])}
// Official Plan areas that people mean by “downtown” and the four other centres
const PLAN={'Downtown Plan':'Downtown Toronto','North York Centre':'North York Centre Plan area','Scarborough Centre':'Scarborough Centre Plan area','Etobicoke Centre':'Etobicoke Centre Plan area','Yonge-Eglinton':'Yonge-Eglinton Plan area'};
for(const f of await json('plans')){const n=PLAN[f.properties.SECONDARY_PLAN_NAME];if(n){const P=outer(f);D.push([n,'Official Plan secondary plan area',+area(P).toFixed(1),pack(thin(P,1e-4))])}}
if(D.length!==11)throw Error('Expected 11 districts and found '+D.length);
fs.writeFileSync(path.join(DATA,'districts.json'),JSON.stringify({published:published.former,D:D.sort((a,b)=>a[0]<b[0]?-1:1)}));
fs.writeFileSync(path.join(DATA,'addr/_meta.json'),JSON.stringify({published:published.address,loaded:new Date().toISOString().slice(0,10),streets:S.size,addresses:n}));
console.log(n,'addresses on',S.size,'streets in',Object.keys(out).length,'files;',D.map(d=>`${d[0]} ${d[2]} km², ${d[3].length/2} points`).join('; '))
