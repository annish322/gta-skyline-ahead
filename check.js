// Data self-check. Run `node check.js`, or in the browser console: (await import('./check.js')).default
import {TOWERS,HOODS,PHOTOS,STAGES,byId,DONE_S,BUILD_S,OK_S,PLAN_S,look} from './data.js';
import {STAGES as STAGES1} from './status.js';
import {SPONSORS} from './sponsors.js';
import {DISTRICTS,districtOf} from './districts.js';
const bad=[],need=(ok,m)=>{if(!ok)bad.push(m)};
need(byId.size===TOWERS.length,'duplicate tower id');
need(!/\u00e2\u20ac|\u00c3./.test(JSON.stringify([TOWERS,HOODS,PHOTOS])),'garbled characters');
for(const d of TOWERS){const n=d.id;
 need(d.n&&d.c&&d.f&&d.t&&/^https:/.test(d.u),n+': missing basics or source');
 need([DONE_S,BUILD_S,OK_S,PLAN_S].includes(d.s),n+': unknown status');
 need(d.s!==OK_S||(d.why&&d.whyUrl),n+': approved without a source');
 need(d.s!==DONE_S||(d.y<=2026&&d.h),n+': completed without year or height');
 need(HOODS.some(h=>h.id===d.hood),n+': unknown neighbourhood');
 need(d.at?.[0]>43.2&&d.at[0]<44&&d.at[1]>-80&&d.at[1]<-78.8,n+': bad position');
 need(!!districtOf(d),n+': neighbourhood is in no 3D district');
 need(!d.h||d.h/d.f>2.4&&d.h/d.f<8,n+': height and storeys do not fit together');
 need(!d.homes||d.homes>20,n+': odd home count');
 need(!d.ph||PHOTOS[d.ph],n+': photo has no credit');
 d.pics.forEach((p,i)=>{need(PHOTOS[p[0]]&&STAGES[p[1]],n+': bad progress photo '+p[0]);need(!i||PHOTOS[d.pics[i-1][0]][0]<=PHOTOS[p[0]][0],n+': progress photos out of order at '+p[0])})}
for(const h of HOODS)need((!h.p||PHOTOS[h.p])&&TOWERS.some(d=>d.hood===h.id),h.id+': no photo or no towers');
// A year view may hold only towers that a published date supports; undated plans are opt-in and never solid
for(const d of TOWERS)for(const y of [2026,2030,2035,2040]){if((d.s===OK_S||d.s===PLAN_S)&&!d.y)need(!look(d,y),d.id+': undated, but shown in '+y);need(!(d.s===OK_S||d.s===PLAN_S)||look(d,y,true)!=='solid',d.id+': shown as built when plans are added')}
// Unconfirmed towers must never look finished in the 3D timeline
for(const d of TOWERS)for(const y of [2026,2030,2035,2040])need(!(d.s===OK_S||d.s===PLAN_S)||look(d,y)!=='solid',d.id+': shown as built in '+y);
for(const a of DISTRICTS)for(const h of a.hoods)need(HOODS.some(x=>x.id===h),a.id+': unknown neighbourhood '+h);
for(const s of SPONSORS)need(byId.has(s.tower)&&s.sponsor&&s.headline&&s.text&&s.from<s.to&&(!s.link||/^https:/.test(s.link)),'sponsor entry for '+s.tower+' is incomplete');
let extra='';if(typeof window==='undefined'){const {existsSync,readFileSync}=await import('node:fs'),J=f=>JSON.parse(readFileSync(new URL(f,import.meta.url))),{INFRA}=await import('./infra.js'),O=J('./data/records.json'),AR=J('./data/areas.json'),P=J('./places.json');
 for(const k of Object.keys(PHOTOS))need(existsSync(new URL('./img/'+k+'.jpg',import.meta.url)),'photo file missing: '+k);
 for(const i of INFRA){need(/^https:/.test(i.u)&&i.n&&i.s&&i.c?.length,i.id+': infrastructure without a source or status');need(!i.ph||PHOTOS[i.ph],i.id+': photo has no credit');need(i.ms.every(m=>/^\d{4}(-\d\d){0,2}$/.test(m[0])),i.id+': bad milestone date')}
 const F=Object.fromEntries(O.fields.map((f,i)=>[f,i])),ids=new Set();
 for(const r of O.rows){const g=k=>r[F[k]],n='record '+g('id');need(!ids.has(g('id')),n+': duplicate ID');ids.add(g('id'));need(!g('lat')||g('lat')>43.2&&g('lat')<44.6&&g('lng')>-80.4&&g('lng')<-78.4,n+': position outside the GTA');need(STAGES1.includes(g('std')),n+': unknown stage');need(!g('date')||g('date')<=O.asOf,n+': dated after the load');for(const t of g('tw')||[])need(byId.has(t),n+': linked to an unknown tower '+t)}
 need(Object.keys(AR.census).length===158,'census facts do not cover 158 neighbourhoods');
 for(const h of HOODS)need(P.hoods[h.id],h.id+': no neighbourhood record');
 extra=`, with ${INFRA.length} infrastructure projects and ${O.rows.length} project records`}
const result= bad.length?bad:'All '+TOWERS.length+' towers pass'+extra;
export default result;
if(typeof window==='undefined'){console.log(result);if(bad.length)process.exitCode=1}
