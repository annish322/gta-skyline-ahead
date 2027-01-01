// Refresh the development database from the municipal open data feeds.
//   node ingest/run.mjs              fetch, build, compare with the last snapshot, write data/
//   node ingest/run.mjs --dry        the same, but write nothing
//   node ingest/run.mjs --cache=DIR  reuse downloads kept in DIR
// It stops without writing when a feed fails or returns far fewer files than last time, so a bad day upstream cannot empty the site.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {get,csv,mtm10,km,centre,inside,clean,cut,iso,number,addrKey,title,storeysIn,unitsIn,useOf} from './lib.mjs';
import {classify,furthest} from '../status.js';
import {diff} from './diff.mjs';
import {SRCS} from '../sources.js';import {build,summary} from '../records.js';
const ROOT=path.dirname(path.dirname(fileURLToPath(import.meta.url))),DATA=path.join(ROOT,'data'),SNAP=path.join(DATA,'snapshots'),arg=k=>process.argv.find(a=>a.startsWith('--'+k))?.split('=')[1]??(process.argv.includes('--'+k)?'1':'');
const DRY=!!arg('dry'),CACHE=arg('cache'),SINCE='2015-01-01',log=(...a)=>console.log(...a);
const cached=async(name,f)=>{const p=CACHE&&path.join(CACHE,name+'.json');if(p&&fs.existsSync(p))return JSON.parse(fs.readFileSync(p));const v=await f();if(p){fs.mkdirSync(CACHE,{recursive:true});fs.writeFileSync(p,JSON.stringify(v))}return v};
const CKAN='https://ckan0.cf.opendata.inter.prod-toronto.ca/api/3/action/',meta={};

/* ---------- Fetch ---------- */
const pkg=async id=>(await get(CKAN+'package_show?id='+id)).result;
const torontoCsv=async(id,key)=>{const p=await pkg(id),r=p.resources.find(r=>/csv/i.test(r.format)&&r.url.endsWith('.csv'));meta[key]={published:iso(p.last_refreshed)};return csv(await get(r.url,{type:'text'}))};
async function arcgis(url,fields,key,where='1=1'){const all=[],info=await get(url+'?f=json'),max=Math.min(info.maxRecordCount||1000,1000),oid=info.fields.some(f=>f.name==='OBJECTID')?'OBJECTID':info.objectIdField||info.fields.find(f=>f.type==='esriFieldTypeOID')?.name;meta[key]??={};const e=info.editingInfo?.lastEditDate;if(e)meta[key].published=iso(e);
 for(let o=0;;o+=max){const j=await get(url+'/query?'+new URLSearchParams({where,outFields:fields,returnGeometry:'true',geometryPrecision:'5',outSR:'4326',resultOffset:o,resultRecordCount:max,...(oid?{orderByFields:oid}:{}),f:'json'}));all.push(...j.features.map(f=>({...f.attributes,at:centre(f.geometry)})));if(j.features.length<max&&!j.exceededTransferLimit)return all}}
const raw=await cached('raw',async()=>{
 const [pipeline,torontoApps,york,b9,b11,oakville]=await Promise.all([torontoCsv('development-pipeline','pipeline'),torontoCsv('development-applications','torontoApps'),
  arcgis('https://ww8.yorkmaps.ca/arcgis/rest/services/OpenData/DevelopmentApplicationStatusAndTeams/MapServer/0','REG_FILE_NUM,EXT_REF_NUM,APPL_TYPE,DATE_RECVD,APPL_STAGE,APPL_STEP,APPL_STATUS,APPL_DESC,MUN_NAME,ADDRESS,LOCATION','york'),
  ...[9,11].map(n=>arcgis('https://services3.arcgis.com/rl7ACuZkiFsmDA2g/arcgis/rest/services/Planning_Land_Use_Development/FeatureServer/'+n,'FILE_NUMBER,LOCATION,DATE_RECEIVED,APPLICATION_TYPE,APPLICATION_TITLE,DESCRIPTION,STATUS,PROPOSAL_DESCRIPTION,APPLICANT_COMPANY,WARD','brampton')),
  arcgis('https://services5.arcgis.com/QJebCdoMf4PF8fJP/arcgis/rest/services/Planning_and_Development_Applications/FeatureServer/0','*','oakville')]);
 const pp=await pkg('building-permits-active-permits');meta.torontoPermits={published:iso(pp.last_refreshed)};
 const permits=[];for(let o=0;;o+=10000){const j=await get(CKAN+'datastore_search?'+new URLSearchParams({resource_id:pp.resources.find(r=>r.datastore_active).id,filters:JSON.stringify({PERMIT_TYPE:['New Building','Partial Permit']}),fields:'PERMIT_NUM,PERMIT_TYPE,WORK,STREET_NUM,STREET_NAME,STREET_TYPE,STREET_DIRECTION,APPLICATION_DATE,ISSUED_DATE,STATUS,DWELLING_UNITS_CREATED',limit:10000,offset:o,sort:'_id'}));permits.push(...j.result.records);if(j.result.records.length<10000)break}
 const np=await pkg('neighbourhoods'),areas=await get(np.resources.find(r=>/geojson/i.test(r.format)&&/4326\.geojson$/.test(r.url)).url);meta.torontoAreas={published:iso(np.last_refreshed)};
 // Contact names, phones and emails in the City file are dropped here and never stored
 return {pipeline,torontoApps:torontoApps.map(a=>({no:clean(a['APPLICATION#']),type:a.APPLICATION_TYPE,num:clean(a.STREET_NUM),st:clean([a.STREET_NAME,a.STREET_TYPE,a.STREET_DIRECTION].join(' ')),date:a.DATE_SUBMITTED,status:clean(a.STATUS),x:+a.X,y:+a.Y,d:clean(a.DESCRIPTION),url:a.APPLICATION_URL,ward:a.WARD_NUMBER})),york,brampton:[...b9,...b11],oakville,permits,areas:areas.features.map(f=>({n:f.properties.AREA_NAME,r:(f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates).flat()})),meta}});
Object.assign(meta,raw.meta);const TODAY=arg('date')||new Date(Date.now()-5*36e5).toISOString().slice(0,10);

/* ---------- One shape for every application: {src,no,type,date,raw,std,url,ok (approval date),d,a,at,...} ---------- */
const TT={OZ:'Official Plan and rezoning',SA:'Site plan',SB:'Subdivision',CD:'Condominium',PL:'Part lot control'},tilde=u=>{const m=(u||'').match(/folderRsn=(.+)$/);return m?'~'+m[1]:''};
const slug=s=>s.toUpperCase().replace(/[^A-Z0-9]+/g,'-').replace(/^-|-$/g,'');
const recs=[],issues={noPosition:0,mergedApplications:0,duplicates:0,contradictions:[]};
// Toronto: the pipeline file is already one row per project. The daily applications file adds position, history and newer files.
const TA=new Map(),byAddr=new Map();for(const a of raw.torontoApps){const e=TA.get(a.no);if(e)e.L.push(a);else TA.set(a.no,{...a,L:[a]})}
for(const e of TA.values()){e.keys=new Set(e.L.map(a=>addrKey(a.num+' '+a.st)).filter(Boolean));for(const k of e.keys)byAddr.set(k,[...(byAddr.get(k)||[]),e])}
const at=e=>{const a=e?.L.find(a=>a.x>280000&&a.y>4.8e6);return a?mtm10(a.x,a.y):null};
const app=e=>({no:e.no,type:TT[e.type]||e.type,date:iso(e.date),raw:e.status,std:classify('torontoApps',e.status),url:tilde(e.url)});
const permitsAt=new Map();for(const p of raw.permits){const k=addrKey([p.STREET_NUM,p.STREET_NAME,p.STREET_TYPE,p.STREET_DIRECTION].join(' '));if(k)permitsAt.set(k,[...(permitsAt.get(k)||[]),p])}
const PR={Inspection:5,'Revision Issued':5,'Permit Issued':4,'Ready for Issuance':3,'Issuance Pending':3};
// Best evidence first: an issued permit, then one being reviewed. Permits older than the application belong to an earlier building.
const permit=(keys,from)=>{const L=[...new Map([...keys].flatMap(k=>permitsAt.get(k)||[]).map(p=>[p.PERMIT_NUM,p])).values()].filter(p=>!from||p.APPLICATION_DATE>=from);if(!L.length)return null;const b=L.sort((a,b)=>(PR[clean(b.STATUS)]||1)-(PR[clean(a.STATUS)]||1)||(b.ISSUED_DATE||'').localeCompare(a.ISSUED_DATE||''))[0];return [clean(b.STATUS),b.ISSUED_DATE||null,clean(b.PERMIT_NUM),L.length]};
const seen=new Set();
for(const p of raw.pipeline){const no=clean(p['Application Number']);if(seen.has(no)){issues.duplicates++;continue}seen.add(no);const e=TA.get(no),k=addrKey(p.Address),keys=new Set([...(e?.keys||[]),...(k?[k]:[])]),date=iso(p['Date Received']);
 let pos=at(e),approx=0;if(!pos&&k){const o=(byAddr.get(k)||[]).map(at).find(Boolean);if(o){pos=o;approx=1}}
 const rel=[...new Set([...keys].flatMap(k=>byAddr.get(k)||[]))].filter(x=>x!==e&&!seen.has('x'+x.no)),u=number(p['Proposed Residential Units']),res=number(p['Proposed Residential Gross Floor Area']),nr=number(p['Proposed Non-Residential Gross Floor Area']),st=clean(p['Pipeline Status']);
 const apps=[{no,type:TT[no.slice(-2)]||'Application',date,raw:e?e.status:'Not in the daily file',std:e?classify('torontoApps',e.status):'UN',url:tilde(p['Application Information Centre Link'])},...rel.map(app)].sort((a,b)=>(a.date||'').localeCompare(b.date||''));
 recs.push({src:'T',no,a:title(p.Address),at:pos,approx,date,k:useOf(p.Description,{u,nr,res}),std:classify('pipeline',st),raw:st,u:u||null,res:res||null,nr:nr||null,d:clean(p.Description),url:tilde(p['Application Information Centre Link']),apps,keys,ward:p.Ward,permit:st==='Built'?null:permit(keys,date),key:'T~'+no})}
// Open Toronto files that are newer than, or absent from, the quarterly pipeline. No homes or floor area exist for them as fields.
// A rezoning and a site plan for one address are one project, so files that share an address within 300 m are joined, or its homes would count twice.
const pipeKeys=new Set(recs.flatMap(r=>[...r.keys])),fresh=[];for(const e of TA.values()){const std=classify('torontoApps',e.status),date=iso(e.date);if(seen.has(e.no)||!/^(OZ|SA|SB)$/.test(e.type)||date<'2022-01-01'||/^(Closed|Inactive)/.test(e.status)||[...e.keys].some(k=>pipeKeys.has(k)))continue;
 const p=at(e),hit=fresh.filter(g=>[...e.keys].some(k=>g.keys.has(k))&&g.L.some(x=>!at(x)||!p||km(at(x),p)<.3)),g=hit[0]||{L:[],keys:new Set()};if(!hit.length)fresh.push(g);for(const o of hit.slice(1)){g.L.push(...o.L);for(const k of o.keys)g.keys.add(k);fresh.splice(fresh.indexOf(o),1)}g.L.push(e);for(const k of e.keys)g.keys.add(k)}
for(const {L,keys} of fresh){L.sort((a,b)=>iso(a.date).localeCompare(iso(b.date))||a.no.localeCompare(b.no));issues.mergedApplications+=L.length-1;const apps=L.map(app),std=furthest(apps.map(a=>a.std)),i=apps.findLastIndex(a=>a.std===std),e=L[i],d=[...L].sort((a,b)=>b.d.length-a.d.length)[0].d,date=apps[0].date;
 recs.push({src:'Ta',no:L.map(x=>x.no).join(', '),a:title(e.num+' '+e.st),at:L.map(at).find(Boolean)||null,date,k:useOf(d),std,raw:e.status,d,url:tilde(e.url),apps,keys,ward:e.ward,permit:permit(keys,date),key:'Ta~'+L[0].no})}
// Elsewhere the files list applications, so those that share a street address within 300 m are joined into one site.
const flat=[],YC=Object.fromEntries(Object.entries(SRCS).filter(([,v])=>v[0]==='york').map(([k,v])=>[v[1],k]));
for(const y of raw.york){const date=iso(y.DATE_RECVD),src=YC[y.MUN_NAME],w=/Withdrawn/.test(y.APPL_STATUS||'')?y.APPL_STATUS:clean(y.APPL_STAGE)+': '+clean(y.APPL_STEP);if(!src||date<SINCE||!/^(Site Plan|Zoning By-law Amendment|Local Official Plan Amendment|Draft Plan of Subdivision|Block Plan)$/.test(y.APPL_TYPE))continue;
 flat.push({src,no:clean(y.EXT_REF_NUM)||clean(y.REG_FILE_NUM),alt:clean(y.REG_FILE_NUM),type:y.APPL_TYPE.replace('Local ',''),date,raw:w,std:classify('york',w),d:clean(y.APPL_DESC),a:clean(y.ADDRESS)||clean(y.LOCATION),at:y.at})}
for(const b of raw.brampton){const date=iso(b.DATE_RECEIVED),w=clean(b.STATUS);if(!date||date<SINCE||!w||/^(Transferred|Invalid|PRE - Closed|Initial Submission Rejected)$/.test(w)||/Limited|Basic/i.test(b.DESCRIPTION||''))continue;
 const loc=/UNASSIGNED|^0 |^\W*$/i.test(clean(b.LOCATION))?clean(b.APPLICATION_TITLE):clean(b.LOCATION);flat.push({src:'B',no:clean(b.FILE_NUMBER),type:/^SPA|^SP/i.test(b.FILE_NUMBER)||/Site Plan/i.test(b.APPLICATION_TYPE)?'Site plan':'Rezoning, plan amendment or subdivision',date,raw:w,std:classify('brampton',w),d:clean(b.PROPOSAL_DESCRIPTION).length>12?clean(b.PROPOSAL_DESCRIPTION):clean(b.DESCRIPTION),a:title(loc),at:b.at,co:clean(b.APPLICANT_COMPANY),ward:clean(b.WARD).replace(/ward /i,'')})}
for(const o of raw.oakville){const date=iso(o.IntakeDate)||iso(o.Application_Complete),ok=iso(o.Approval_Date)||iso(o.Council_Decision)||iso(o.Draft_Plan_Approved_Date),w=clean(o.Status),w2=w==='Closed'&&ok?'Closed (approval date on file)':w;if(!date||date<SINCE)continue;const a=clean(o.FolderName);
 flat.push({src:'O',no:String(o.FolderNumber||o.FolderRSN),type:o.FolderType,date,raw:w,std:classify('oakville',w2),ok,d:clean(o.Description),a:a.match(/\d+[A-Za-z]? [^-()]*$/)?.[0]?.trim()||a,name:a,at:o.at,u:o.Proposed_Total___of_Units||null,ua:o.Approved_Total___of_Units||null,g:o.Total_GFA__m2_||null,com:(o.Commercial_GFA__m2_||0)+(o.Employment_GFA__m2_||0)+(o.Institution_GFA__m2_||0)||null,ha:(o.Total_Hectares___Residential||0)+(o.Total_Hectares___Non_Residentia||0)||null})}
// Figures under 10 m² are typing errors in the source, not buildings
const area=v=>v>=10?Math.round(v):null;for(const f of flat){f.g=area(f.g);f.com=area(f.com);if(/^(PAC|PRE)\b/i.test(f.no))f.type='Pre-application meeting ('+f.type.toLowerCase()+')'}
// Files belong to one site when they share any street address and sit within 300 m. Lists of addresses are compared as sets, because the same site is often typed in a different order.
const sites=[],index=new Map();for(const f of flat){const ks=f.a.split(/,|;/).map(addrKey).filter(Boolean),K=(ks.length?ks:[f.a.length>12?f.a.toUpperCase():f.no]).map(k=>f.src+'|'+k),hit=[...new Set(K.flatMap(k=>[...(index.get(k)||[])]))].filter(s=>s.L.length&&s.L.some(x=>x.at&&f.at?km(x.at,f.at)<.3:true)),site=hit[0]||{L:[]};if(!hit.length)sites.push(site);
 for(const o of hit.slice(1)){site.L.push(...o.L);for(const x of o.K)index.get(x).add(site);o.L=[]}site.L.push(f);site.K=new Set([...(site.K||[]),...K,...hit.flatMap(o=>[...o.K])]);for(const k of K)index.set(k,(index.get(k)||new Set()).add(site))}
for(const {L} of sites.filter(s=>s.L.length)){L.sort((a,b)=>a.date.localeCompare(b.date)||a.no.localeCompare(b.no));issues.mergedApplications+=L.length-1;const std=furthest(L.map(x=>x.std)),lead=[...L].reverse().find(x=>x.std===std),last=v=>[...L].reverse().find(x=>x[v])?.[v]??null,d=[...L].sort((a,b)=>b.d.length-a.d.length)[0].d;
 if(L.some(x=>x.std==='WD')&&std!=='WD')issues.contradictions.push([L[0].src,L.map(x=>x.no+' '+x.raw)]);
 recs.push({src:L[0].src,no:[...new Set(L.map(x=>x.no))].join(', '),a:lead.a||'Address not listed',at:last('at'),date:L[0].date,k:useOf(d,{u:last('u'),nr:last('com')}),std,raw:lead.raw,u:last('u'),ua:last('ua'),gfa:last('g'),nr:last('com'),ha:last('ha'),ok:last('ok'),co:last('co'),ward:last('ward'),d,url:'',apps:L.map(x=>({no:x.no,type:x.type,date:x.date,raw:x.raw,std:x.std,ok:x.ok||undefined,url:''})),keys:new Set(L.flatMap(x=>x.a.split(/,|;/).map(addrKey)).filter(Boolean)),key:L[0].src+'~'+L[0].no})}

/* ---------- Checks, areas, ids and links to tracked towers ---------- */
const {TOWERS}=await import('../data.js'),LINKS=JSON.parse(fs.readFileSync(path.join(ROOT,'ingest/links.json'))),CODE={Toronto:'TOR',Vaughan:'VAU',Markham:'MAR','Richmond Hill':'RIC',Aurora:'AUR',Newmarket:'NEW','Whitchurch-Stouffville':'WST','East Gwillimbury':'EGW',King:'KNG',Georgina:'GEO',Brampton:'BRA',Oakville:'OAK'},ids=new Set();
for(const r of recs){r.c=SRCS[r.src][1];if(r.at&&!(r.at[0]>43.2&&r.at[0]<44.5&&r.at[1]>-80.2&&r.at[1]<-78.7))r.at=null;if(!r.at)issues.noPosition++;
 r.area=r.c==='Toronto'&&r.at?raw.areas.find(z=>inside(r.at,z.r))?.n||'':'';r.fs=storeysIn(r.d);r.du=r.u||'CI'.includes(r.k)?null:unitsIn(r.d);
 let id=CODE[r.c]+'-'+slug(r.apps.length&&r.src!=='T'?r.apps[0].no:r.no);for(let n=2;ids.has(id);n++)id=id.replace(/_\d+$/,'')+'_'+n;ids.add(r.id=id);r.tw=[]}
const byNo=new Map();for(const r of recs)for(const n of [r.no,...r.apps.map(a=>a.no)])if(!byNo.has(r.src[0]+n))byNo.set(r.src[0]+n,r);
const how={hand:0,address:0};for(const t of TOWERS){const l=LINKS[t.id],S={Toronto:'T',Vaughan:'Y',Markham:'Y','Richmond Hill':'Y',Brampton:'B',Oakville:'O'}[t.c];let r=l&&byNo.get(S+l.main),by='hand';if(!r&&l)r=l.refs.map(n=>byNo.get(S+n)).find(Boolean);
 if(!r&&t.a&&t.s!=='Completed'){const k=addrKey(t.a);if(k){r=recs.filter(r=>r.c===t.c&&r.keys.has(k)&&r.at&&km(r.at,t.at)<.35).sort((a,b)=>(b.date||'').localeCompare(a.date||''))[0];by='address'}}
 if(r){r.tw.push(t.id);how[by]++}}

/* ---------- Write ---------- */
recs.sort((a,b)=>a.id.localeCompare(b.id));
const FIELDS=['id','src','no','a','lat','lng','approx','date','latest','k','std','raw','u','ua','res','nr','gfa','ha','fs','du','ok','permit','area','ward','co','tw','n','d','url'];
const row=r=>FIELDS.map(f=>{const v=f==='lat'?r.at?.[0]:f==='lng'?r.at?.[1]:f==='latest'?r.apps.at(-1)?.date:f==='n'?r.apps.length:f==='d'?cut(r.d,340):f==='tw'?r.tw.length?r.tw:0:r[f];return v==null||v===''||v===false?0:v});
const snap={asOf:TODAY,a:{},p:{}};for(const r of recs){for(const a of r.apps)if(r.src!=='T')snap.a[r.src+'~'+a.no]=[a.raw,null,null];if(/^T/.test(r.src)){if(r.src==='T')snap.a[r.key]=[r.raw,r.u,r.nr];if(r.permit)snap.p[r.key]=[r.permit[0],r.permit[1]]}else if(r.apps.length===1)snap.a[r.key]=[r.raw,r.u,r.nr]}
const refs=new Map(recs.flatMap(r=>[[r.key,r],...r.apps.map(a=>[r.src+'~'+a.no,r])])),olds=fs.existsSync(SNAP)?fs.readdirSync(SNAP).filter(f=>f.slice(0,10)<TODAY).sort():[],prev=olds.length?JSON.parse(fs.readFileSync(path.join(SNAP,olds.at(-1)))):null;
const everything=new Set([...raw.pipeline.map(p=>'T~'+clean(p['Application Number'])),...raw.york.map(y=>YC[y.MUN_NAME]+'~'+(clean(y.EXT_REF_NUM)||clean(y.REG_FILE_NUM))),...raw.brampton.map(b=>'B~'+clean(b.FILE_NUMBER)),...raw.oakville.map(o=>'O~'+String(o.FolderNumber||o.FolderRSN))]);
const changes=prev?diff(prev,snap,{refs,everything}):[];
const counts={};for(const r of recs)counts[r.src]=(counts[r.src]||0)+1;
const M=path.join(DATA,'meta.json'),before=fs.existsSync(M)?JSON.parse(fs.readFileSync(M)):null;for(const [k,n] of Object.entries(before?.counts||{}))if((counts[k]||0)<n*.8)throw Error(`${k} fell from ${n} to ${counts[k]||0} records. Nothing was written. Check the feed.`);
const newest={};for(const r of recs){const k=SRCS[r.src][0],d=(r.src==='T'?r.date:r.apps.at(-1)?.date)||'';if(d<=TODAY&&d>(newest[k]||''))newest[k]=d}
// Homes on file by Toronto neighbourhood, for the density maps: finished, approved, undecided
const D=JSON.parse(fs.readFileSync(path.join(ROOT,'density.json')));for(const z of D){const U=s=>recs.filter(r=>r.src==='T'&&r.area===z[0]&&s.includes(r.std)).reduce((n,r)=>n+(r.u||0),0);[z[3],z[4],z[5]]=[U('FI'),U('AP'),U('RV')]}
const out={asOf:TODAY,run:new Date().toISOString(),since:SINCE,counts,applications:recs.reduce((n,r)=>n+r.apps.length,0),sources:Object.fromEntries(Object.entries(meta).map(([k,v])=>[k,{...v,fetched:TODAY,newest:newest[k]||null}])),links:how,issues:{...issues,contradictions:issues.contradictions.length},previous:prev?.asOf||null,home:summary(build({fields:FIELDS,rows:recs.map(row)}).L)};
log(out);log('changes since',prev?.asOf,changes.length,changes.slice(0,8));log('contradictions',issues.contradictions.slice(0,3));
if(!DRY){fs.mkdirSync(SNAP,{recursive:true});const w=(f,o)=>{fs.writeFileSync(path.join(DATA,f),o);log(f,(o.length/1e6).toFixed(2)+' MB')};
 w('records.json','{"asOf":"'+TODAY+'","fields":'+JSON.stringify(FIELDS)+',"rows":[\n'+recs.map(r=>JSON.stringify(row(r))).join(',\n')+'\n]}');
 w('applications.json','{\n'+recs.map(r=>JSON.stringify(r.id)+':'+JSON.stringify(r.apps.map(a=>[a.no,a.type,a.date,a.raw,a.std,a.ok||0,a.url]))).join(',\n')+'\n}');
 fs.writeFileSync(path.join(ROOT,'density.json'),'[\n'+D.map(z=>JSON.stringify(z)).join(',\n')+'\n]');fs.writeFileSync(path.join(DATA,'asof.js'),`// Written by ingest/run.mjs: when the municipal files were last loaded\nexport const ASOF='${TODAY}',LOADED='${new Date(TODAY+'T12:00Z').toLocaleDateString('en-CA',{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'})}';\n`);
 w('meta.json',JSON.stringify(out,null,1));w('snapshots/'+TODAY+'.json',JSON.stringify(snap));
 // The log keeps every earlier entry. Running twice in one day replaces that day only.
 const C=path.join(DATA,'changes.json'),old=fs.existsSync(C)?JSON.parse(fs.readFileSync(C)).items.filter(c=>c.on!==TODAY):[];w('changes.json','{"from":"2026-12-24","items":[\n'+[...changes,...old].map(c=>JSON.stringify(c)).join(',\n')+'\n]}')}
