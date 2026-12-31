// Turns the downloaded sources into the small files in atlas/. Run from the download folder: node <repo>/tools/atlas/build.mjs <repo>
// README.md beside this file lists every download. Needs mapshaper in the download folder (npm i mapshaper).
import fs from 'node:fs';import {execFileSync} from 'node:child_process';import {book} from './xlsx.mjs';import {simp,r5,len,kx,ky} from './transit.mjs';
const OUT=process.argv[2]+'/',J=f=>JSON.parse(fs.readFileSync(f,'utf8')),W=(f,o)=>{const s=JSON.stringify(o);fs.writeFileSync(OUT+'atlas/'+f,s);console.log(f,Math.round(s.length/1024)+' KB')};
const FC=features=>({type:'FeatureCollection',features}),C=J('census.json'),rings=g=>g.type==='Polygon'?g.coordinates:g.coordinates.flat();
const inRing=(r,x,y)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++)if((r[i][1]>y)!==(r[j][1]>y)&&x<(r[j][0]-r[i][0])*(y-r[i][1])/(r[j][1]-r[i][1])+r[i][0])c=!c;return c};
const within=(g,x,y)=>rings(g).reduce((s,r)=>s^inRing(r,x,y),0);
const area=r=>{let s=0;for(let i=0,j=r.length-1;i<r.length;j=i++)s+=r[j][0]*r[i][1]-r[i][0]*r[j][1];return s/2};
export const km2=g=>(g.type==='Polygon'?[g.coordinates]:g.coordinates).reduce((s,p)=>s+Math.abs(area(p[0]))-p.slice(1).reduce((t,h)=>t+Math.abs(area(h)),0),0)*kx*ky;
// A point well inside a shape: the middle of its widest crossing, tried on several levels
const inner=g=>{const P=(g.type==='Polygon'?[g.coordinates]:g.coordinates).sort((a,b)=>Math.abs(area(b[0]))-Math.abs(area(a[0])))[0],Y=P[0].map(q=>q[1]),lo=Math.min(...Y),hi=Math.max(...Y);let best=[0];for(let k=3;k<8;k++){const y=lo+(hi-lo)*k/10,X=[];for(const r of P)for(let i=0,j=r.length-1;i<r.length;j=i++)if((r[i][1]>y)!==(r[j][1]>y))X.push(r[i][0]+(y-r[i][1])/(r[j][1]-r[i][1])*(r[j][0]-r[i][0]));X.sort((a,b)=>a-b);for(let i=0;i+1<X.length;i+=2)if(X[i+1]-X[i]>best[0])best=[X[i+1]-X[i],(X[i]+X[i+1])/2,y]}return [+best[1].toFixed(5),+best[2].toFixed(5)]};
// Census figures: population 2021 and 2016, homes, occupied homes, land area, homes by period built, commuting share, income
const PER=[1427,1428,1429,1430,1431,1432,1433,1434],stat=c=>({p:c[1]??null,q:c[2]??null,h:c[4]??null,a:c[7]??null,b:c[1426]?PER.map(k=>c[k]??0):null,t:c[2603]?Math.round(c[2607]/c[2603]*1000)/10:null,i:c[229]??null});
const REG={3518:'Durham Region',3519:'York Region',3520:'Toronto',3521:'Peel Region',3524:'Halton Region'},RES=/First Nation|Mississaugas/;

/* Municipalities and regions */
const M=J('csdf.json').features.map(f=>{const id=f.properties.CSDUID,n=f.properties.CSDNAME;return {type:'Feature',properties:{id,n,r:id.slice(0,4),k:RES.test(n)?'reserve':'muni',c:inner(f.geometry),...stat(C[f.properties.DGUID]||{})},geometry:f.geometry}});
fs.writeFileSync('m.json',JSON.stringify(FC(M)));
execFileSync(process.execPath,['node_modules/mapshaper/bin/mapshaper','m.json','-simplify','interval=45','keep-shapes','-clean','-o','m2.json','force','format=topojson','quantization=30000'],{stdio:'pipe'});
const mt=J('m2.json');W('municipalities.json',mt);
W('regions.json',Object.entries(REG).map(([id,n])=>({id,n,...stat(C['2021A0003'+id])})));

/* Census tracts, with the municipality each one sits in */
const T=[0,400,800,1200].flatMap(o=>J(`ctf${o}.json`).features).map(f=>{const c=inner(f.geometry),m=M.find(x=>within(x.geometry,...c));return m&&{type:'Feature',properties:{id:f.properties.CTUID,m:m.properties.id,c,...stat(C[f.properties.DGUID.replace('.','_')]||{})},geometry:f.geometry}}).filter(Boolean);
fs.writeFileSync('t.json',JSON.stringify(FC(T.map(f=>({...f,properties:{...f.properties,c:undefined}})))));
execFileSync(process.execPath,['node_modules/mapshaper/bin/mapshaper','t.json','-simplify','interval=25','keep-shapes','-clean','-o','t2.json','force','format=topojson','quantization=30000'],{stdio:'pipe'});W('tracts.json',J('t2.json'));
const covered=new Set(T.map(t=>t.properties.m));console.log('tracts',T.length,'municipalities with no tracts:',M.filter(m=>!covered.has(m.properties.id)).map(m=>m.properties.n).join(', '));

/* Toronto's 158 official neighbourhoods. Counts are added up from the tracts inside each one, because the City's own profile file has no 2016 figure on these boundaries */
const prof=book('x_nbprof')[0].rows(),col=Object.fromEntries(prof[1].slice(1).map((n,i)=>[+n,i+1])),num=(r,n)=>prof[r][col[n]];
let worst=0;const H=J('nb.geojson').features.map(f=>{const n=+f.properties.AREA_LONG_CODE,I=T.filter(t=>within(f.geometry,...t.properties.c)).map(t=>t.properties),S=k=>I.reduce((s,t)=>s+(t[k]||0),0),p=S('p'),chk=num(3,n),off=Math.abs(p-chk)/chk;if(off>.08)console.log('  check',f.properties.AREA_NAME,'tracts',p,'profile',chk);worst=Math.max(worst,off);
 const per=Array.from({length:8},(_,i)=>num(326+i,n));return {type:'Feature',properties:{id:'to'+n,n:f.properties.AREA_NAME,no:n,c:inner(f.geometry),p,q:S('q'),h:S('h'),a:+km2(f.geometry).toFixed(2),b:per,t:Math.round(num(2579,n)/num(2575,n)*1000)/10,i:num(244,n),x:chk},geometry:f.geometry}});console.log('neighbourhoods',H.length,'largest gap against the City profile',(worst*100).toFixed(1)+'%','sum',H.reduce((s,f)=>s+f.properties.p,0));
fs.writeFileSync('h.json',JSON.stringify(FC(H)));execFileSync(process.execPath,['node_modules/mapshaper/bin/mapshaper','h.json','-simplify','interval=18','keep-shapes','-clean','-o','h2.json','force','format=topojson','quantization=30000'],{stdio:'pipe'});W('neighbourhoods.json',J('h2.json'));

/* Transit: surface routes from the agencies' own timetables, busways from OpenStreetMap, and the year each piece of the older subway opened */
const N=J('net.json'),B=J('busway.json').elements.filter(e=>/rapidway|transitway|^scarborough busway|york university busway/i.test(e.tags.name||'')).map(e=>({n:e.tags.name,p:simp(e.geometry.map(q=>[q.lon,q.lat]),.006)})),brt={};for(const b of B){const k=/mississauga/i.test(b.n)?'Mississauga Transitway':/york univ/i.test(b.n)?'York University Busway':/scarborough/i.test(b.n)?'Scarborough Busway':'Viva Rapidways';(brt[k]??=[]).push(r5(b.p))}
const G=J('gostops.json'),old=J(OUT+'transit.json'),undo=a=>{const p=[];let x=0,y=0;for(let i=0;i<a.length;i+=2){x+=a[i];y+=a[i+1];p.push([43+x/1e5,y/1e5-80])}return p};for(const k in old.lines)old.lines[k]=old.lines[k].map(undo);
const opened={l1:([x,y])=>y<43.6685?(x>-79.383-(y-43.65)*.34?1954:1963):y<43.6705&&x<-79.3925?1963:x>-79.397-Math.min(y-43.67,.03)*.9?y<43.706?1954:y<43.7445?1973:1974:y<43.735?1978:y<43.75?1996:2017,l2:([x])=>x<-79.5245?1980:x<-79.4597?1968:x<-79.3126?1966:x<-79.2798?1968:1980,l4:()=>2002},sub=[];
for(const k in opened)for(const L of old.lines[k]){let run=[],y=0;for(let i=1;i<L.length;i++){const a=L[i-1],b=L[i],v=opened[k]([(a[1]+b[1])/2,(a[0]+b[0])/2]);if(v!==y){if(run.length>1)sub.push([k,y,run]);run=[[a[1],a[0]]];y=v}run.push([b[1],b[0]])}if(run.length>1)sub.push([k,y,run])}
const kmBy={};for(const [k,y,p] of sub)kmBy[k+' '+y]=(kmBy[k+' '+y]||0)+len(p);console.log('subway km by opening',Object.fromEntries(Object.entries(kmBy).map(([k,v])=>[k,+v.toFixed(1)])));
W('transit.json',{streetcar:N.sc,go:N.rail,bus:N.bus,brt:Object.entries(brt).map(([n,L])=>({n,L})),subway:sub.map(([k,y,p])=>[k,y,r5(p)]),gostops:Object.entries(G).filter(([i,s])=>/^[A-Z]{2}$/.test(i)&&/ GO$|Station GO/.test(s[0])).map(([,s])=>[s[0].replace(/ GO$/,''),s[2],s[1]])});

/* Ravines (a shapefile) and conservation lands */
const shp=fs.readFileSync('rnfp/RAVINE_BYLAW_WGS84.shp'),rav=[];for(let o=100;o<shp.length;){const l=shp.readInt32BE(o+4)*2,b=o+8;if(shp.readInt32LE(b)%10===5){const np=shp.readInt32LE(b+36),nn=shp.readInt32LE(b+40),P=Array.from({length:np},(_,i)=>shp.readInt32LE(b+44+i*4));P.push(nn);const at=b+44+np*4;for(let i=0;i<np;i++){const r=[];for(let k=P[i];k<P[i+1];k++)r.push([shp.readDoubleLE(at+k*16),shp.readDoubleLE(at+k*16+8)]);rav.push(r)}}o+=8+l}
const holes=rav.filter(r=>area(r)>0),outer=rav.filter(r=>area(r)<=0),RF=outer.map(r=>({type:'Feature',properties:{},geometry:{type:'Polygon',coordinates:[r]}}));for(const h of holes){const o=RF.find(f=>inRing(f.geometry.coordinates[0],...h[0]));o?.geometry.coordinates.push(h)}
fs.writeFileSync('r.json',JSON.stringify(FC(RF)));execFileSync(process.execPath,['node_modules/mapshaper/bin/mapshaper','r.json','-simplify','interval=12','-filter-slivers','min-area=3000m2','-o','r2.json','force','format=topojson','quantization=30000'],{stdio:'pipe'});W('ravines.json',J('r2.json'));
const join=ways=>{const L=ways.map(w=>w.map(q=>[q.lon,q.lat])),O=[];while(L.length){let r=L.shift();for(let i=0;i<L.length&&(r[0][0]!==r.at(-1)[0]||r[0][1]!==r.at(-1)[1]);i++){const e=r.at(-1),w=L[i],s=w[0],t=w.at(-1);if(s[0]===e[0]&&s[1]===e[1]){r=r.concat(w.slice(1));L.splice(i,1);i=-1}else if(t[0]===e[0]&&t[1]===e[1]){r=r.concat([...w].reverse().slice(1));L.splice(i,1);i=-1}}if(r.length>3)O.push(r)}return O};
const KEEP=/conservation|provincial park|regional forest|resource management|nature reserve|badlands|marsh|\bTract\b|Rouge|Farm|Preserve/i,CON=J('cons.json').elements.filter(e=>e.type!=="node"&&KEEP.test(e.tags.name)&&!/State Park|RESTRICTED/i.test(e.tags.name)).map(e=>{const R=e.type==='way'?join([e.geometry]):join(e.members.filter(m=>m.role!=='inner'&&m.geometry).map(m=>m.geometry)),h=e.type==='way'?[]:join(e.members.filter(m=>m.role==='inner'&&m.geometry).map(m=>m.geometry));return {type:'Feature',properties:{n:e.tags.name,o:e.tags.operator||''},geometry:{type:'MultiPolygon',coordinates:R.map(r=>[r,...h.filter(q=>inRing(r,...q[0]))].map(q=>r5(simp(q,.012))))}}}).filter(f=>f.geometry.coordinates.length&&f.geometry.coordinates[0][0].length>3&&M.some(m=>within(m.geometry,...inner(f.geometry))));
W('conservation.json',FC(CON));console.log(CON.map(f=>f.properties.n).join('; '));

/* Jobs in Toronto's planning areas. Only areas whose number and name match between the 2017 map and the 2025 survey */
const S7=book('x_tes').find(s=>s.n==='Table 7').rows().filter(r=>typeof r[0]==='number'),P=new Map(),nm=s=>s.toLowerCase().replace(/[^a-z]|proposed/g,'');for(const f of J('secp.geojson').features){const k=+f.properties.SECONDARY_PLAN_NUMBER,r=S7.find(r=>r[0]===k);if(!r||nm(r[1])!==nm(f.properties.SECONDARY_PLAN_NAME)){console.log('  no job match',k,f.properties.SECONDARY_PLAN_NAME);continue}const o=P.get(k)||P.set(k,{type:'Feature',properties:{n:r[1],j:r[8],o:r[5]},geometry:{type:'MultiPolygon',coordinates:[]}}).get(k);for(const p of f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates)o.geometry.coordinates.push(p.map(q=>r5(simp(q,.006))))}
const E=[...P.values()];for(const f of E){f.properties.a=+km2(f.geometry).toFixed(3);f.properties.d=Math.round(f.properties.j/f.properties.a)}W('jobs.json',FC(E));console.log(E.map(f=>f.properties.n+' '+f.properties.d).join('; '));

/* Region totals by year */
const pj=J('proj.json'),est=J('est.json'),key={3518:'DURHAM ',3519:'YORK ',3520:'TORONTO',3521:'PEEL ',3524:'HALTON '};
W('population.json',{est,proj:Object.fromEntries(Object.entries(key).map(([k,n])=>[k,Object.fromEntries(Object.entries(pj[n]).filter(([y])=>+y>2025))]))});

/* Route length by mode inside the five regions, counting a shared street or track once, and the share of residents near a station */
const inGTA=(x,y)=>M.some(m=>within(m.geometry,x,y)),once=(lines,tol)=>{const g=new Set();let s=0;for(const l of lines){const mine=[];for(let i=1;i<l.length;i++){const a=l[i-1],b=l[i],d=len([a,b]),n=Math.max(1,Math.ceil(d/.03));for(let j=0;j<n;j++){const x=a[0]+(b[0]-a[0])*(j+.5)/n,y=a[1]+(b[1]-a[1])*(j+.5)/n,u=Math.round(x*kx/tol),v=Math.round(y*ky/tol);let seen=false;for(let p=-1;p<2&&!seen;p++)for(let q=-1;q<2;q++)if(g.has((u+p)+','+(v+q))){seen=true;break}if(!seen&&inGTA(x,y))s+=d/n;mine.push(u+','+v)}}for(const k of mine)g.add(k)}return Math.round(s)};
const flat=L=>L.flatMap(r=>r.L),swap=L=>L.map(p=>p.map(q=>[q[1],q[0]])),{STATIONS}=await import('file:///'+OUT+'data.js'),{INFRA}=await import('file:///'+OUT+'infra.js');
const kms={subway:Math.round(sub.reduce((s,x)=>s+len(x[2]),0)/2),lrt:Math.round(INFRA.filter(i=>['l5','l6'].includes(i.line)).reduce((s,i)=>s+i.km,0)),streetcar:once(flat(N.sc),.04),go:once(flat(N.rail),.09),bus:once(flat(N.bus),.08),brt:once(Object.values(brt).flat(),.04)};
let near=0,all=0;const by={};for(const t of T){const X=rings(t.geometry).flat(),x0=Math.min(...X.map(q=>q[0])),x1=Math.max(...X.map(q=>q[0])),y0=Math.min(...X.map(q=>q[1])),y1=Math.max(...X.map(q=>q[1])),step=Math.max(.15,Math.sqrt((x1-x0)*kx*(y1-y0)*ky)/14),S=STATIONS.filter(s=>s[3]>x0-.02&&s[3]<x1+.02&&s[2]>y0-.015&&s[2]<y1+.015);let n=0,k=0;for(let y=y0;y<=y1;y+=step/ky)for(let x=x0;x<=x1;x+=step/kx)if(within(t.geometry,x,y)){n++;if(S.some(s=>Math.hypot((s[3]-x)*kx,(s[2]-y)*ky)<=1))k++}const p=t.properties.p||0,v=n?k/n*p:0;near+=v;all+=p;const r=t.properties.m.slice(0,4);(by[r]??=[0,0])[0]+=v;by[r][1]+=p}
for(const m of M)if(!covered.has(m.properties.id)){all+=m.properties.p||0;(by[m.properties.r]??=[0,0])[1]+=m.properties.p||0}
// People by how densely their census tract is built up
const DB=[1000,2500,5000,10000,20000,1e9],people=DB.map(()=>0);for(const t of T){const d=t.properties.p/t.properties.a;people[DB.findIndex(b=>d<b)]+=t.properties.p||0}for(const m of M)if(!covered.has(m.properties.id))people[0]+=m.properties.p||0;
W('stats.json',{km:kms,near:+(near/all*100).toFixed(1),nearBy:Object.fromEntries(Object.entries(by).map(([k,[a,b]])=>[k,+(a/b*100).toFixed(1)])),people});console.log(kms,near/all,all,by,people);
W('names.json',{hoods:H.map(f=>[f.properties.id,f.properties.n]),munis:M.map(f=>[f.properties.id,f.properties.n,REG[f.properties.r]])});
