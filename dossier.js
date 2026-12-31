// Everything we can say about one place, worked out once. Analytics, neighbourhood pages, comparisons and reports all read this.
import {records,applications,changes,scope,METRICS,OPEN,UNDECIDED,USES,byStage,byYear,transitBands,nearest,grid,rising,counted,datasets,label,km,sum,inside,REGISTRY,LOADED,ASOF} from './records.js';
import {places,transit,density,parks,toLine} from './kit.js';
import {INFRA,LINES,byLine} from './infra.js';
import {TOWERS,HOODS} from './data.js';
import {num,plural,far,CITIES} from './core.js';
let ar;export const areaFacts=()=>ar??=fetch('data/areas.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('areas.json '+r.status);return r.json()}).catch(e=>{ar=null;throw e});
export const pc=(a,b)=>b?Math.round(a/b*100)+'%':null,med=a=>{const s=a.filter(x=>x!=null).sort((x,y)=>x-y);return s.length?s.length%2?s[s.length>>1]:(s[s.length/2-1]+s[s.length/2])/2:null};
const off=p=>p.homes.b==='src'?p.homes.v:0,cache=new Map();
export const CENSUS=[['pop','People',c=>num(c.pop)],['homes','Households',c=>num(c.homes)],['size','Average household size',c=>c.size],['kids','Children under 15',c=>c.kids==null?null:num(c.kids)+(c.pop?` (${pc(c.kids,c.pop)})`:'')],['old','People 65 and older',c=>c.old==null?null:num(c.old)+(c.pop?` (${pc(c.old,c.pop)})`:'')],['tall','Homes in buildings of five or more storeys',c=>c.tall==null?null:pc(c.tall,c.homes)],['rent','Households that rent',c=>c.rent==null?null:pc(c.rent,c.own+c.rent)],['inc','Median household income, 2020',c=>c.inc?'$'+num(c.inc):null],['burdenRent','Renters spending 30% or more of income on housing',c=>c.burdenRent==null?null:c.burdenRent+'%'],['burdenOwn','Owners spending 30% or more of income on housing',c=>c.burdenOwn==null?null:c.burdenOwn+'%'],['emp','Employment rate, age 15 and over',c=>c.emp==null?null:c.emp+'%'],['transit','Commuters using transit',c=>c.transit==null?null:pc(c.transit,c.work)],['car','Commuters travelling by car',c=>c.car==null?null:pc(c.car,c.work)],['walk','Commuters walking',c=>c.walk==null?null:pc(c.walk,c.work)]];
export async function dossier(v){if(cache.has(v))return cache.get(v);const job=(async()=>{const [R,C,P,T,D,A]=await Promise.all([records(),changes(),places(),transit(),density(),areaFacts()]),s=await scope(v,R),L=s.L,open=L.filter(p=>OPEN.includes(p.std)),und=open.filter(p=>UNDECIDED.includes(p.std)),has=counted(L);
 const o={...s,s,open,und,has,stages:byStage(L),uses:Object.keys(USES).map(k=>[USES[k],open.filter(p=>p.k===k)]).filter(x=>x[1].length),years:byYear(L),bands:transitBands(open),loaded:LOADED,datasets:datasets(L)};
 for(const k in METRICS)if(k!=='open')o[k]=METRICS[k].f(L);/* o.open is the list itself */o.cover=[o.coverage,METRICS.coverage.of(L)];
 o.homesOpen=sum(open,off);o.storeys=open.filter(p=>p.storeys.v).sort((a,b)=>b.storeys.v-a.storeys.v);o.big=open.filter(off).sort((a,b)=>off(b)-off(a));o.recent=[...L].filter(p=>p.latest).sort((a,b)=>b.latest.localeCompare(a.latest));
 // Distance to rapid transit and GO stations, today and with every station now planned or being built
 const pos=open.filter(p=>p.at),d0=pos.map(p=>nearest(p.at,1)[0].km),d1=pos.map((p,i)=>Math.min(d0[i],...T.st.map(x=>km(p.at,x.at))));o.access={n:pos.length,med:med(d0),now:pos.filter((_,i)=>d0[i]<=.8).length,later:pos.filter((_,i)=>d1[i]<=.8).length,uNow:sum(pos.filter((_,i)=>d0[i]<=.8),off),uLater:sum(pos.filter((_,i)=>d1[i]<=.8),off),u:sum(pos,off)};
 o.lines=LINES.map(([k,n,,fu])=>{const i=byLine(k),Z=pos.filter(p=>toLine(p.at,T.lines[k])<=.8);return {k,n,s:i?.s||(fu?'Planned':'Open'),id:i?.id,open:i?.open,L:Z,u:sum(Z,off)}}).filter(x=>x.L.length).sort((a,b)=>b.L.length-a.L.length);
 const mid=s.at||[(s.b[0][0]+s.b[1][0])/2,(s.b[0][1]+s.b[1][1])/2];o.mid=mid;o.sites=INFRA.filter(i=>i.at&&(s.k==='gta'||(s.k==='city'?i.c.includes(s.city):s.poly&&inside(s.poly,i.at)||km(i.at,mid)<=2.5)));
 // Density
 o.cells=grid(open,has?off:()=>1).slice(0,8);o.perKm=s.km2&&{homes:s.homes21?s.homes21/s.km2:null,open:open.length/s.km2,add:has?o.homesOpen/s.km2:null};
 // Census: only for places the census or the City publishes
 const c=s.k==='nb'?A.census[s.n]:s.k==='city'?P.cities[s.city]:s.k==='hood'?P.hoods[s.h.id]?.cen:null;o.census=c||null;o.censusOf=!c?s.k==='gta'?'':'The census is not published for this shape.':s.k==='hood'?`The City neighbourhoods of ${c.areas.join(', ')}, which cover more ground than this area`:s.k==='nb'?`${s.n}, people in private households (25% sample)`:s.n;o.base=s.k==='nb'||s.k==='hood'||s.k==='city'&&s.city!=='Toronto'?P.cities.Toronto:null;o.chg=s.k==='city'?P.cities[s.city]?.chg:null;
 // Places people use. Only Toronto has official lists that we load
 const inn=s.poly?q=>inside(s.poly,q):s.r?q=>km(q,s.at)<=s.r:s.h?q=>q[0]>=s.b[0][0]&&q[0]<=s.b[1][0]&&q[1]>=s.b[0][1]&&q[1]<=s.b[1][1]:null,inTo=s.city==='Toronto'||s.r&&L.some(p=>p.c==='Toronto');
 if(inn){const f=L=>L.filter(x=>inn([x[2],x[3]])),PK=await parks(),ce=p=>[sum(p,q=>q[0])/p.length,sum(p,q=>q[1])/p.length];o.amen={school:inTo?f(A.school):null,library:inTo?f(A.library):null,child:inTo?f(A.child):null,park:PK.filter(p=>inn(ce(p.p)))};o.amen.spaces=inTo?sum(o.amen.child,x=>x[1]):null}
 const ids=new Set(L.map(p=>p.id));o.changes=C.items.filter(x=>ids.has(x.id));o.since=C.from;o.T=L.flatMap(p=>p.T);o.areas=s.k==='gta'||s.k==='city'&&s.city==='Toronto'?D.map(([n,h,k2,b,a,r,g])=>({n,h,km2:k2,b,a,r,g})).sort((x,y)=>y.a+y.r-x.a-x.r):null;
 o.obs=observe(o);o.limits=limits(o);return o})();cache.set(v,job);job.catch(()=>cache.delete(v));return job}
const cen=o=>o.census?.homes||o.homes21;
// Plain statements, each worked out from figures on the page. No forecasts and no cause and effect.
export function observe(o){const X=[],n=o.open.length;if(!n)return [['pipeline','No open project is on record here.']];
 X.push(['pipeline',`${num(o.und.length)} of ${plural(n,'open project')} ${o.und.length===1?'has':'have'} no approval on record${o.has?`. They hold ${num(o.homesReview)} homes. Approved files hold ${num(o.homesApproved)}`:''}.`]);
 if(o.has&&o.big.length>4&&o.homesOpen){const t=sum(o.big.slice(0,5),off);X.push(['concentration',`The five largest files hold ${pc(t,o.homesOpen)} of the homes in open files. The largest is ${o.big[0].name}, with ${num(off(o.big[0]))}.`])}
 if(o.access.n>4)X.push(['transit',`${num(o.access.now)} of ${num(o.access.n)} open projects (${pc(o.access.now,o.access.n)}) are within 800 m, in a straight line, of a rapid transit or GO station that is open today.${o.access.later>o.access.now?` Counting stations that are planned or being built, it would be ${num(o.access.later)}.`:''}`]);
 if(o.has&&cen(o)&&o.homesOpen&&o.k!=='hood')X.push(['scale',`Homes in open files equal ${pc(o.homesOpen,cen(o))} of the ${num(cen(o))} households counted in 2021. This compares sizes and is not a forecast, because some files will change or never be built.`]);
 const y=new Date(ASOF).getFullYear(),rec=o.L.filter(p=>p.latest>=`${y-1}`+ASOF.slice(4));X.push(['activity',`${plural(rec.length,'project')} here received an application in the 12 months to ${LOADED}.`]);
 const nr=sum(o.open,p=>p.space.v);if(o.has&&nr&&o.homesOpen)X.push(['mix',`Open files include ${num(nr)} m² of non-residential space, or ${(nr/o.homesOpen).toFixed(1)} m² for each home in them.`]);
 if(o.building&&o.approved)X.push(['construction',`${plural(o.building,'project')} ${o.building===1?'is':'are'} reported as under construction. The other approved files have no start that our sources confirm.`]);
 return X}
export function limits(o){const X=[];if(o.cover[1]&&o.cover[0]<o.cover[1])X.push(`${num(o.cover[1]-o.cover[0])} of ${num(o.cover[1])} open residential or mixed-use projects carry no official homes figure, so homes totals are ${o.has?'a minimum':'left out'}.`);
 for(const k of o.datasets)X.push(`${REGISTRY[k].name} (${REGISTRY[k].provider}): ${REGISTRY[k].limits}`);const none=[...new Set((o.k==='gta'?CITIES:o.city?[o.city]:[]).filter(c=>!o.L.some(p=>p.m&&p.c===c)))];if(none.length)X.push(`${none.join(', ')} ${none.length===1?'publishes':'publish'} no open application list that we could load, so only tracked towers appear there.`);
 const na=o.L.filter(p=>!p.at).length;if(na)X.push(`${plural(na,'record')} ${na===1?'has':'have'} no position and ${na===1?'is':'are'} left out of maps and distances.`);if(o.note)X.push(o.note);return X}
// Points in favour and points to check. Each rests on a count in the records. None of it is advice
export function considerations(o){const up=[],ck=[],A=o.open,five=`${+ASOF.slice(0,4)-5}`+ASOF.slice(4);if(!A.length)return {up,ck};
 const ap=o.storeys.find(p=>p.std==='AP'||p.std==='CO');if(ap)up.push(`Approved files here reach ${ap.storeys.v} storeys, at ${ap.name}. That is what was accepted on one site. It does not set a height for another.`);
 if(o.access.later>o.access.now)up.push(`${num(o.access.later-o.access.now)} more open projects would be within 800 m of a station if every planned or unfinished line opens. Opening dates are not confirmed.`);
 else if(o.access.now)up.push(`${num(o.access.now)} open projects are already within 800 m, in a straight line, of a station that is open.`);
 if(o.has&&o.homesApproved)up.push(`${num(o.homesApproved)} homes have an approval on record and are not listed as built.`);
 const sp=A.filter(p=>p.space.v);if(sp.length)up.push(`${plural(sp.length,'open file')} ${sp.length===1?'includes':'include'} non-residential space, ${num(sum(sp,p=>p.space.v))} m² in total. The files do not separate shops from offices.`);
 if(o.und.length)ck.push(`${num(o.und.length)} of ${plural(A.length,'open project')} (${pc(o.und.length,A.length)}) ${o.und.length===1?'has':'have'} no approval on record. They can change, be refused or be withdrawn.`);
 const old=A.filter(p=>['AP','CO'].includes(p.std)&&p.latest&&p.latest<five);if(old.length)ck.push(`${plural(old.length,'approved file')} ${old.length===1?'has':'have'} had no new application for five years or more. The files do not say which are stalled.`);
 if(o.has&&o.big.length>9&&o.homesOpen){const t=sum(o.big.slice(0,5),off);if(t/o.homesOpen>.5)ck.push(`Five files hold ${pc(t,o.homesOpen)} of the homes, so one change to a large plan would move the total a lot.`)}
 const nd=A.filter(p=>!p.dev.v).length;if(nd)ck.push(`${num(nd)} open projects have no developer named in any source we hold.`);
 ck.push('Zoning, servicing capacity, land ownership, prices and sales are not in these records. Check them separately.');return {up,ck}}
