// Data self-check. With the site open, run in the browser console: (await import('./check.js')).default
import {TOWERS,HOODS,PHOTOS,STAGES,byId,DONE_S,BUILD_S,OK_S,PLAN_S} from './data.js';
import {look} from './explorer.js';
const bad=[],need=(ok,m)=>{if(!ok)bad.push(m)};
need(byId.size===TOWERS.length,'duplicate tower id');
need(!/\u00e2\u20ac|\u00c3./.test(JSON.stringify([TOWERS,HOODS,PHOTOS])),'garbled characters');
for(const d of TOWERS){const n=d.id;
 need(d.n&&d.a&&d.c&&d.f&&d.t&&d.type&&/^https:/.test(d.u),n+': missing basics or source');
 need([DONE_S,BUILD_S,OK_S,PLAN_S].includes(d.s),n+': unknown status');
 need(d.s!==OK_S||(d.why&&d.whyUrl),n+': approved without a source');
 need(d.s!==DONE_S||(d.y<=2026&&d.h),n+': completed without year or height');
 need(HOODS.some(h=>h.id===d.hood),n+': unknown neighbourhood');
 need(d.at?.[0]>43.4&&d.at[0]<44&&d.at[1]>-80&&d.at[1]<-79,n+': bad position');
 need(!d.ph||PHOTOS[d.ph],n+': photo has no credit');
 d.pics.forEach((p,i)=>{need(PHOTOS[p[0]]&&STAGES[p[1]],n+': bad progress photo '+p[0]);need(!i||PHOTOS[d.pics[i-1][0]][0]<=PHOTOS[p[0]][0],n+': progress photos out of order at '+p[0])})}
for(const h of HOODS)need(PHOTOS[h.p]&&TOWERS.some(d=>d.hood===h.id),h.id+': no photo or no towers');
// Unconfirmed towers must never look finished in the 3D timeline
for(const d of TOWERS)for(const y of [2026,2030,2035,2040])need(!(d.s===OK_S||d.s===PLAN_S)||look(d,y)!=='solid',d.id+': shown as built in '+y);
export default bad.length?bad:'All '+TOWERS.length+' towers pass';