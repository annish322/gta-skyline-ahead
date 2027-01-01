// The project record. Every page, map, chart, export and report reads the same objects from here.
// A project is one municipal site record, with any tracked towers that stand on it, or a tracked tower that has no municipal file.
import {TOWERS,HOODS,STATIONS,KIND,byId} from './data.js';
import {STATUS,RULES,OPEN,UNDECIDED,label,colour} from './status.js';
import {REGISTRY,SRCS} from './sources.js';
import {ASOF,LOADED} from './data/asof.js';
export {STATUS,OPEN,UNDECIDED,label,colour,REGISTRY,SRCS,ASOF,LOADED};
export const USES={R:'Residential',M:'Mixed-use',C:'Commercial or industrial',I:'Institutional',X:'Not classified'};
// How firm a figure is. Shown beside every important value.
export const BASIS={src:['Official source','Copied from a field in the municipal dataset'],rep:['Source reported','From the news report, reference list or official page linked on the record'],calc:['Derived','Worked out by us from the source text or position. The method is on the methodology page'],none:['Not available','No source we hold gives it']};
const km=(a,b)=>Math.hypot((a[1]-b[1])*Math.cos(a[0]*Math.PI/180)*111.32,(a[0]-b[0])*110.95);
const TS={Completed:'FI','Under construction':'CO',Approved:'AP',Proposed:'PR'},GK={Residential:'R','Mixed-use':'M',Office:'C',Hotel:'C'},AIC='https://app.toronto.ca/AIC/index.do?folderRsn=';
const fact=(v,b)=>v==null||v===0||v===''?{v:null,b:'none'}:{v,b},max=(L,f)=>{const a=L.map(f).filter(Boolean);return a.length?Math.max(...a):null},join=(L,f)=>[...new Set(L.map(f).filter(Boolean))].join('; ');

function project(m,T){const p={m,T,id:m?.id||'GSA-'+T[0].id.toUpperCase(),src:m?.src||'G',c:m?.c||T[0].c,at:m?.at||T[0]?.at.slice(0,2)||null,approx:!!(m?.at?m.approx:T[0]?.at[2]||m)};
 p.name=T.length?T.map(t=>t.n).join(', '):m.a==='Address not listed'?'File '+m.no.split(', ')[0]:m.a;p.a=m?.a&&m.a!=='Address not listed'?m.a:T[0]?.a||'';p.area=m?.area||'';p.hood=T[0]?.hood||'';
 p.std=m?m.std:TS[T[0].s];p.raw=m?m.raw:T[0].s;p.k=m&&m.k!=='X'?m.k:GK[T[0]?.group]||'X';if(p.k==='C'&&T.some(t=>t.homes))p.k='M';p.date=m?.date||null;p.latest=m?.latest||null;p.no=m?.no||'';p.apps=m?.n||0;
 p.homes=m?.u?fact(m.u,'src'):T.some(t=>t.homes)?fact(T.reduce((n,t)=>n+(t.homes||0),0),'rep'):fact(m?.du,'calc');p.homesOk=fact(m?.ua,'src');
 p.storeys=T.length?fact(max(T,t=>t.f),'rep'):fact(m?.fs,'calc');p.height=fact(max(T,t=>t.h),'rep');
 p.space=fact(m?.nr,'src');p.resArea=fact(m?.res,'src');p.gfa=fact(m?.gfa||(m?.res||0)+(m?.nr||0),'src');p.site=fact(m?.ha,'src');
 p.dev=fact(join(T,t=>t.d),'rep');p.arch=fact(join(T,t=>t.r),'rep');p.applicant=fact(m?.co,'src');p.year=fact(max(T,t=>t.y),'rep');p.approved=fact(m?.ok,'src');
 p.permit=m?.permit?{status:m.permit[0],issued:m.permit[1],no:m.permit[2],n:m.permit[3]}:null;p.d=m?.d||T[0]?.t||'';
 p.url=m?.url?(m.url[0]==='~'?AIC+m.url.slice(1):m.url):'';p.href=m?'#/record/'+m.id:'#/tower/'+T[0].id;
 return p}
// Where the municipal file and our tracked record say different things. Shown, never settled silently.
export function conflicts(p){const o=[];if(!p.m||!p.T.length)return o;const th=p.T.reduce((n,t)=>n+(t.homes||0),0),ts=[...new Set(p.T.map(t=>t.s))];
 if(p.m.u&&th&&Math.abs(p.m.u-th)/p.m.u>.05)o.push(['Homes',`${p.m.u.toLocaleString('en-CA')} in the municipal file`,`${th.toLocaleString('en-CA')} in the source for ${p.T.length>1?'the tracked towers':'the tracked tower'}`,'They may describe different versions or phases of the plan.']);
 for(const s of ts){const t=TS[s];if(t!==p.m.std&&!(t==='CO'&&p.m.std==='AP'&&p.src==='T')&&!(t==='PR'&&['SU','RV'].includes(p.m.std)))o.push(['Status',`“${p.m.raw}” in the municipal file`,`${s} in the source for ${p.T.filter(x=>x.s===s).map(t=>t.n).join(', ')}`,'The municipal file can lag, or cover more than one building.'])}
 if(p.m.fs&&p.storeys.v&&Math.abs(p.m.fs-p.storeys.v)>1)o.push(['Storeys',`${p.m.fs}, the largest figure in the file’s description`,`${p.storeys.v} in the source for the tracked tower`,'Descriptions are often not updated when a design changes.']);
 return o}
export const why=p=>p.m?RULES[SRCS[p.src][0]]?.find(([t])=>t.test(p.raw))?.[2]||'The wording matches none of our rules':'Status given by the source linked on the tower’s page';

/* ---------- Loading ---------- */
let db,ap,ch,mt;const J=f=>fetch(f,{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error(f+' '+r.status);return r.json()});
export function build(F){const M=F.rows.map(r=>{const o={};F.fields.forEach((f,i)=>{o[f]=r[i]||null});o.at=o.lat?[o.lat,o.lng]:null;for(const k of ['d','a','raw','area','no'])o[k]||='';o.c=SRCS[o.src][1];return o}),used=new Set(M.flatMap(m=>m.tw||[]));
 const L=[...M.map(m=>project(m,(m.tw||[]).map(i=>byId.get(i)).filter(Boolean))),...TOWERS.filter(t=>!used.has(t.id)).map(t=>project(null,[t]))],id=new Map(L.map(p=>[p.id,p])),tower=new Map(L.flatMap(p=>p.T.map(t=>[t.id,p])));
 return {asOf:F.asOf,L,id,tower,M}}
export const records=()=>db??=J('data/records.json').then(build).catch(e=>{db=null;throw e});
export const applications=()=>ap??=J('data/applications.json').catch(e=>{ap=null;throw e});
export const changes=()=>ch??=J('data/changes.json').catch(e=>{ch=null;throw e});
export const meta=()=>mt??=J('data/meta.json').catch(e=>{mt=null;throw e});
// Find a project by its id, by an older link ("T~file number"), or by any of its file numbers
export function find(R,key){if(R.id.has(key))return R.id.get(key);const i=key.indexOf('~');if(i<0)return null;const s=key.slice(0,i),n=key.slice(i+1).split(', ').map(x=>x.replace(/^(Site Plan|Zoning Bylaw Amendment|Official Plan Amendment|Subdivision) /,''));
 return R.L.find(p=>p.src===s&&(p.no===n[0]||p.no.split(', ').some(x=>n.includes(x))))||R.L.find(p=>p.src===s&&p.m.a===key.slice(i+1))||null}

/* ---------- Completeness: which facts a record holds. A count, not a score of accuracy ---------- */
const NEED=[['Address',p=>p.a],['Exact position',p=>p.at&&!p.approx],['Municipal file number',p=>p.no],['Date received',p=>p.date],['Municipal status',p=>p.m&&p.std!=='UN'],['Use',p=>p.k!=='X'],['Homes',p=>p.homes.b==='src'||p.homes.b==='rep',p=>'CI'.includes(p.k)],['Floor area',p=>p.gfa.v],['Storeys',p=>p.storeys.v],['Height in metres',p=>p.height.v],['Developer',p=>p.dev.v],['Architect',p=>p.arch.v]];
export const complete=p=>{const L=NEED.filter(n=>!n[2]?.(p)),miss=L.filter(n=>!n[1](p)).map(n=>n[0]);return {have:L.length-miss.length,of:L.length,miss}};

/* ---------- Geography: one way to name a place, used by filters, analytics, comparisons, reports and saved areas ---------- */
// gta | city:Name | nb:Toronto neighbourhood | dist:Toronto district | hood:id | near:lat,lng,km,Label | line:id | cor:growth corridor | ids:a,b
export const inside=(p,at)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>at[1])!==(p[j][1]>at[1])&&at[0]<(p[j][0]-p[i][0])*(at[1]-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;return c};
// Former municipalities and Official Plan centres, as the City of Toronto draws them: [name, kind, km², outline]
let ds;export const districts=()=>ds??=J('data/districts.json').then(d=>d.D).catch(e=>{ds=null;throw e});
const box=(b,a)=>a[0]>=b[0][0]&&a[0]<=b[1][0]&&a[1]>=b[0][1]&&a[1]<=b[1][1],around=(at,r)=>[[at[0]-r/110.95,at[1]-r/80.4],[at[0]+r/110.95,at[1]+r/80.4]];
const fit=L=>{const A=L.filter(p=>p.at).map(p=>p.at);if(!A.length)return [[43.47,-79.83],[43.9,-79]];const q=(k,f)=>{const s=A.map(a=>a[k]).sort((x,y)=>x-y);return s[Math.min(s.length-1,Math.floor(s.length*f))]},pad=.006;return [[q(0,.005)-pad,q(1,.005)-pad*1.4],[q(0,.995)+pad,q(1,.995)+pad*1.4]]};
export async function scope(v,R){v=v||'gta';const i=v.indexOf(':'),k=i<0?v:v.slice(0,i),x=v.slice(i+1),L=R.L,on=(n,l,o={})=>({v,k,n,L:l,b:o.b||fit(l),kind:'',note:'',...o});
 if(k==='city'){const l=L.filter(p=>p.c===x);if(l.length)return on(x,l,{city:x,kind:'Municipality',note:'Every record the municipality’s files or our tracked list places here.'})}
 if(k==='nb'){const D=await (await import('./kit.js')).density(),z=D.find(d=>d[0]===x);if(z){const {dec}=await import('./kit.js'),poly=dec(z[6]),l=L.filter(p=>p.at&&p.c==='Toronto'&&(p.area?p.area===x:inside(poly,p.at))),la=poly.map(q=>q[0]),lo=poly.map(q=>q[1]);return on(x,l,{city:'Toronto',poly,km2:z[2],homes21:z[1],kind:'City of Toronto neighbourhood',b:[[Math.min(...la)-.003,Math.min(...lo)-.004],[Math.max(...la)+.003,Math.max(...lo)+.004]],note:'Official City of Toronto neighbourhood boundary.'})}}
 if(k==='dist'){const z=(await districts()).find(d=>d[0]===x);if(z){const {dec}=await import('./kit.js'),poly=dec(z[3]),l=L.filter(p=>p.at&&p.c==='Toronto'&&inside(poly,p.at)),la=poly.map(q=>q[0]),lo=poly.map(q=>q[1]);return on(x,l,{city:'Toronto',poly,km2:z[2],kind:z[1],b:[[Math.min(...la)-.003,Math.min(...lo)-.004],[Math.max(...la)+.003,Math.max(...lo)+.004]],note:'City of Toronto Open Data boundary. Records with no position are left out.'})}}
 if(k==='hood'){const h=HOODS.find(h=>h.id===x);if(h)return on(h.n,L.filter(p=>p.at&&box(h.b,p.at)),{city:h.c,h,b:h.b,kind:'Growth area',km2:(h.b[1][0]-h.b[0][0])*110.95*(h.b[1][1]-h.b[0][1])*80.4,note:'A rectangle we drew around a cluster of projects. It is not an official boundary.'})}
 if(k==='near'){const [a,b,r,...n]=x.split(','),at=[+a,+b],rad=Math.min(10,Math.max(.25,+r||1));if(at.every(Number.isFinite))return on(n.join(',')||'Selected site',L.filter(p=>p.at&&km(p.at,at)<=rad),{at,r:rad,b:around(at,rad*1.12),kind:'Custom area',km2:Math.PI*rad*rad,note:`Everything within ${rad} km of ${at.map(z=>z.toFixed(4)).join(', ')}, measured in a straight line.`})}
 if(k==='cor'){const {net,onto}=await import('./net.js'),c=(await net()).C.find(c=>c.id===x);if(c){const P=c.L.flat(),la=P.map(p=>p[0]),lo=P.map(p=>p[1]),m=.0074,b=[[Math.min(...la)-m,Math.min(...lo)-m*1.4],[Math.max(...la)+m,Math.max(...lo)+m*1.4]],test=p=>p[0]>=b[0][0]&&p[0]<=b[1][0]&&p[1]>=b[0][1]&&p[1]<=b[1][1]&&onto(c.L,p).off<=.8;return on(c.n+(/corridor/i.test(c.n)?'':' corridor'),L.filter(p=>p.at&&test(p.at)),{cor:x,test,b,kind:'Growth corridor',note:`Everything within 800 m of the route, ${Math.round(c.km)} km from end to end. We chose the route and the distance. They are not an official boundary.`})}}
 if(k==='line'){const {transit,toLine}=await import('./kit.js'),{LINES,byLine}=await import('./infra.js'),T=await transit(),z=LINES.find(l=>l[0]===x);if(z&&T.lines[x])return on(z[1]+' corridor',L.filter(p=>p.at&&toLine(p.at,T.lines[x])<=.8),{line:x,i:byLine(x),kind:'Infrastructure corridor',note:'Everything within 800 m of the route, in a straight line. Being close does not mean one caused the other.'})}
 if(k==='ids'){const l=x.split(',').map(i=>find(R,i)||R.tower.get(i)).filter(Boolean);if(l.length)return on(l.length===1?l[0].name:`${l.length} selected projects`,l,{kind:'Selected projects',note:'Chosen by hand.'})}
 return on('Greater Toronto Area',L,{v:'gta',k:'gta',kind:'Region',note:'The 12 municipalities with open application files, plus tracked towers in Mississauga, Pickering, Ajax, Whitby and Burlington. Coverage differs a lot between them.'})}

/* ---------- Metrics: one definition each, used wherever the number appears ---------- */
const sum=(L,f)=>L.reduce((n,p)=>n+(f(p)||0),0),is=(...s)=>p=>s.includes(p.std),off=p=>p.homes.b==='src'?p.homes.v:0;
const HOMES='Homes are a field only in the Toronto pipeline file and the Oakville file, so other municipalities read as unknown, not zero.';
export const METRICS={
 projects:{n:'Projects on record',def:'Distinct sites in the database, open or finished.',how:'Counts records, not applications. Applications at one address are joined first.',lim:'Toronto’s file has one row per City-defined project, so a large site built in phases can hold several.',f:L=>L.length},
 open:{n:'Open projects',def:'Projects that are proposed, submitted, under review, approved or under construction.',how:'Counts records in those stages.',lim:'Some approved files are years old and may never be built.',f:L=>L.filter(p=>OPEN.includes(p.std)).length},
 review:{n:'Not yet approved',def:'Open projects with no approval on record.',how:'Counts Proposed, Submitted, Under review and Recommended.',lim:'York Region files show the Region’s step, which can trail a local approval.',f:L=>L.filter(is(...UNDECIDED)).length},
 approved:{n:'Approved',def:'Projects with at least one planning approval that the source does not list as built.',how:'Counts the Approved stage.',lim:'In Toronto this includes projects already being built, because the City’s “Active” status does not separate them.',f:L=>L.filter(is('AP')).length},
 building:{n:'Recorded as under construction',def:'Projects whose own source says construction is under way.',how:'Counts the stage, plus approved Toronto projects with a tracked tower reported as rising.',lim:'An undercount in Toronto, Brampton and Oakville, whose files have no construction stage.',f:L=>L.filter(rising).length},
 permits:{n:'With an issued building permit',def:'Open Toronto projects with an issued new-building or partial permit at the same address, applied for after the planning file.',how:'Matched by street address to the City’s active permits.',lim:'Toronto only. An issued permit is not proof that work has started, and a permit under another address is missed.',f:L=>L.filter(p=>p.permit?.issued).length},
 homesReview:{n:'Homes not yet approved',def:'Homes in open files that have no approval.',how:'Adds the municipal homes field for undecided projects.',lim:HOMES,f:L=>sum(L.filter(is(...UNDECIDED)),off),homes:1},
 homesApproved:{n:'Homes approved',def:'Homes in approved files not listed as built.',how:'Adds the municipal homes field for Approved and Under construction projects.',lim:HOMES+' Toronto’s file gives the number proposed, which can differ from the number approved.',f:L=>sum(L.filter(is('AP','CO')),off),homes:1},
 homesBuilt:{n:'Homes built, in current files',def:'Homes in files the source lists as built.',how:'Adds the municipal homes field for Completed projects.',lim:HOMES+' The Toronto file covers roughly the last five years of completions.',f:L=>sum(L.filter(is('FI')),off),homes:1},
 space:{n:'Non-residential space, open files (m²)',def:'Shops, offices, industry and institutions in open files.',how:'Adds the municipal non-residential floor area.',lim:'Only Toronto and Oakville publish it. The types of space are not separated.',f:L=>sum(L.filter(p=>OPEN.includes(p.std)),p=>p.space.v)},
 coverage:{n:'Open files with a homes figure',def:'How many open residential or mixed-use projects carry an official homes figure.',how:'Count with a figure, out of all open residential and mixed-use projects.',lim:'Read every homes total next to this.',f:L=>L.filter(p=>OPEN.includes(p.std)&&'RM'.includes(p.k)&&p.homes.b==='src').length,of:L=>L.filter(p=>OPEN.includes(p.std)&&'RM'.includes(p.k)).length}};
export const rising=p=>p.std==='CO'||p.T.some(t=>t.s==='Under construction');
// The four figures on the home page. ingest/run.mjs stores them in meta.json so the page opens without the full record file
export const summary=L=>({records:METRICS.projects.f(L),building:METRICS.building.f(L),homesReview:METRICS.homesReview.f(L)});
export const metric=(k,L)=>METRICS[k].f(L);
// Is a homes total worth showing here? Only where the municipality publishes homes
export const counted=L=>L.some(p=>p.homes.b==='src');
export const datasets=L=>[...new Set(L.map(p=>SRCS[p.src][0]).concat(L.some(p=>p.T.length)?['tracked']:[],L.some(p=>p.permit)?['torontoPermits']:[],L.some(p=>/^T/.test(p.src))?['torontoApps']:[]))];
export const byStage=L=>Object.keys(STATUS).map(s=>[s,L.filter(p=>p.std===s)]).filter(x=>x[1].length);
export const byYear=(L,from=2015)=>{const o=new Map();for(const p of L)if(p.date&&+p.date.slice(0,4)>=from){const y=p.date.slice(0,4),e=o.get(y)||{y,n:0,u:0};e.n++;e.u+=off(p);o.set(y,e)}const Y=[...o.keys()].map(Number);if(!Y.length)return [];return Array.from({length:Math.max(...Y)-Math.min(...Y)+1},(_,i)=>String(Math.min(...Y)+i)).map(y=>o.get(y)||{y,n:0,u:0})};
// Densest square kilometres. A fixed grid, so two runs of the same data give the same answer
export const grid=(L,f=()=>1)=>{const g=new Map(),dy=1/110.95,dx=1/80.4;for(const p of L)if(p.at){const i=Math.floor(p.at[0]/dy),j=Math.floor(p.at[1]/dx),k=i+','+j,e=g.get(k)||{at:[(i+.5)*dy,(j+.5)*dx],b:[[i*dy,j*dx],[(i+1)*dy,(j+1)*dx]],L:[],v:0};e.L.push(p);e.v+=f(p)||0;g.set(k,e)}return [...g.values()].sort((a,b)=>b.v-a.v||b.L.length-a.L.length)};
export const nearest=(at,n=3)=>STATIONS.map(s=>({n:s[0],k:KIND[s[1]],at:[s[2],s[3]],km:km(at,[s[2],s[3]])})).sort((a,b)=>a.km-b.km).filter((s,i,A)=>A.findIndex(t=>t.n===s.n)===i).slice(0,n);
// Share of open projects by straight-line distance to a rapid transit or GO station open today
export const BANDS=[[.5,'Within 500 m'],[1,'500 m to 1 km'],[2,'1 to 2 km'],[1e9,'Over 2 km']];
export const transitBands=L=>{const o=BANDS.map(([,n])=>({n,L:[],u:0}));for(const p of L)if(p.at){const d=nearest(p.at,1)[0].km,i=BANDS.findIndex(b=>d<=b[0]);o[i].L.push(p);o[i].u+=off(p)}return o};
export {km,sum,fit};

// Homes by stage, never added together across stages. Official counts and counts read from text or news stay apart
export const SUPPLY=[['Not yet approved',['PR','SU','RV','RC'],'P'],['Approved, not reported as started',['AP'],'A'],['Under construction',['CO'],'C'],['Completed, in current files',['FI'],'F']];
// An approved file whose tracked tower is reported as under construction counts as under construction
export const stageOf=p=>p.std==='AP'&&rising(p)?'CO':p.std;
export const supply=L=>SUPPLY.map(([n,S,k])=>{const l=L.filter(p=>S.includes(stageOf(p))&&(p.k==='R'||p.k==='M'||p.homes.v)),o=l.filter(p=>p.homes.b==='src'),w=l.filter(p=>p.homes.v&&p.homes.b!=='src');return {n,S,k,L:l,with:o.length,homes:sum(o,p=>p.homes.v),other:w.length,otherHomes:sum(w,p=>p.homes.v),none:l.length-o.length-w.length}});
// Everything the change log holds for a set of records after a date. Workspace alerts read this, and an email job on a server would too
export const changesFor=(C,L,on='')=>{const I=new Set(L.map(p=>p.id));return C.items.filter(x=>I.has(x.id)&&x.on>on)};

/* ---------- Export columns, shared by CSV, Excel and GeoJSON ---------- */
const B=(n,k)=>[[n,p=>p[k].v],[n+' basis',p=>BASIS[p[k].b][0]]];
export const COLUMNS=[['Project ID',p=>p.id],['Name',p=>p.name],['Address',p=>p.a],['Municipality',p=>p.c],['Neighbourhood',p=>p.area||HOODS.find(h=>h.id===p.hood)?.n||''],['Status',p=>label(p.std)],['Municipal status wording',p=>p.m?p.raw:''],['Use (our reading)',p=>USES[p.k]],['Municipal file numbers',p=>p.no],['Applications',p=>p.apps],['First application received',p=>p.date],['Latest application received',p=>p.latest],['Approval date',p=>p.approved.v],...B('Homes','homes'),['Homes approved',p=>p.homesOk.v],...B('Storeys','storeys'),['Height (m)',p=>p.height.v],['Residential floor area (m²)',p=>p.resArea.v],['Non-residential floor area (m²)',p=>p.space.v],['Site area (ha)',p=>p.site.v],['Developer',p=>p.dev.v],['Architect',p=>p.arch.v],['Applicant',p=>p.applicant.v],['Building permit',p=>p.permit?.status],['Permit issued',p=>p.permit?.issued],['Expected or actual completion',p=>p.year.v],['Latitude',p=>p.at?.[0]],['Longitude',p=>p.at?.[1]],['Position approximate',p=>p.approx?'yes':'no'],['Facts held',p=>{const c=complete(p);return `${c.have} of ${c.of}`}],['Description',p=>p.d],['Source dataset',p=>REGISTRY[SRCS[p.src][0]].name],['Source link',p=>p.url||p.T[0]?.u||REGISTRY[SRCS[p.src][0]].page],['Loaded',p=>p.m?ASOF:'']];
