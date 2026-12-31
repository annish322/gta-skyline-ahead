// One tidy set of lines per route: the most used pattern in each direction plus any pattern that adds new ground, then thinned
import fs from 'node:fs';import rl from 'node:readline';
const split=l=>{const o=[];let q=0,s='';for(const c of l){if(c==='"')q^=1;else if(c===','&&!q){o.push(s);s=''}else s+=c}o.push(s);return o};
async function rows(f,fn){let h;for await(const l of rl.createInterface({input:fs.createReadStream(f)})){const q=l.includes('"')?split(l):l.replace('\r','').split(',');if(!h){h=q.map(x=>x.replace(/^\uFEFF/,'').trim());continue}fn(q,h)}}
const at=(h,k)=>h.indexOf(k);
export const kx=80.4,ky=110.95; // km per degree near 43.7 N
export function simp(p,t){if(p.length<3)return p;const k=new Uint8Array(p.length);k[0]=k[p.length-1]=1;const S=[[0,p.length-1]];while(S.length){const [a,b]=S.pop();const ax=p[a][0]*kx,ay=p[a][1]*ky,dx=p[b][0]*kx-ax,dy=p[b][1]*ky-ay,L=dx*dx+dy*dy;let m=0,i=0;for(let j=a+1;j<b;j++){const x=p[j][0]*kx-ax,y=p[j][1]*ky-ay,u=L?Math.max(0,Math.min(1,(x*dx+y*dy)/L)):0,d=Math.hypot(x-u*dx,y-u*dy);if(d>m){m=d;i=j}}if(m>t){k[i]=1;S.push([a,i],[i,b])}}return p.filter((_,i)=>k[i])}
export const r5=p=>p.map(q=>[+q[0].toFixed(5),+q[1].toFixed(5)]);
export const len=p=>{let s=0;for(let i=1;i<p.length;i++)s+=Math.hypot((p[i][0]-p[i-1][0])*kx,(p[i][1]-p[i-1][1])*ky);return s};
async function net(dir,want,tol,near){const R=new Map();await rows(dir+'/routes.txt',(q,h)=>{const r={id:q[at(h,'route_id')],s:q[at(h,'route_short_name')],n:q[at(h,'route_long_name')],t:+q[at(h,'route_type')]};if(want(r))R.set(r.id,r)});
 const use=new Map();await rows(dir+'/trips.txt',(q,h)=>{const r=R.get(q[at(h,'route_id')]);if(!r)return;const k=r.s+'|'+q[at(h,'shape_id')];use.set(k,(use.get(k)||0)+1)});
 const need=new Set([...use.keys()].map(k=>k.split('|')[1])),P=new Map();await rows(dir+'/shapes.txt',(q,h)=>{const i=q[at(h,'shape_id')];if(!need.has(i))return;(P.get(i)||P.set(i,[]).get(i)).push([+q[at(h,'shape_pt_sequence')],+q[at(h,'shape_pt_lon')],+q[at(h,'shape_pt_lat')]])});
 const out=new Map();for(const [k,n] of [...use].sort((a,b)=>b[1]-a[1])){const [s,i]=k.split('|'),p=P.get(i)?.sort((a,b)=>a[0]-b[0]).map(q=>[q[1],q[2]]);if(!p)continue;const o=out.get(s)||out.set(s,{s,n:[...R.values()].find(r=>r.s===s).n,g:new Set(),L:[]}).get(s);
  const cell=near,key=(x,y)=>Math.round(x*kx/cell)+','+Math.round(y*ky/cell),seen=(x,y)=>{const a=Math.round(x*kx/cell),b=Math.round(y*ky/cell);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)if(o.g.has((a+i)+','+(b+j)))return true;return false};
  const dens=[];for(let i=0;i<p.length;i++){if(i){const l=len([p[i-1],p[i]]),m=Math.ceil(l/(cell*.8));for(let j=1;j<m;j++)dens.push([p[i-1][0]+(p[i][0]-p[i-1][0])*j/m,p[i-1][1]+(p[i][1]-p[i-1][1])*j/m])}dens.push(p[i])}
  let run=[];const flush=()=>{if(len(run)>cell*6)o.L.push(r5(simp(run,tol)));run=[]};for(const q of dens){if(seen(...q)){if(run.length)run.push(q);flush()}else run.push(q)}flush();for(const q of dens)o.g.add(key(...q))}
 return [...out.values()].map(o=>({s:o.s,n:o.n,L:o.L,km:+o.L.reduce((s,l)=>s+len(l),0).toFixed(1)}))}
if(process.argv[1]?.endsWith('transit.mjs')){const sc=await net('ttc',r=>r.t===0&&/^5\d\d$/.test(r.s),.004,.03),rail=await net('go',r=>r.t===2,.012,.12),bus=await net('go',r=>r.t===3,.02,.1);
fs.writeFileSync('net.json',JSON.stringify({sc,rail,bus}));for(const [k,v] of Object.entries({sc,rail,bus}))console.log(k,v.length,v.map(r=>`${r.s} ${r.n} ${r.km}km/${r.L.length}`).join('; '),JSON.stringify(v).length);

const S={};await rows('go/stops.txt',(q,h)=>{S[q[at(h,'stop_id')]]=[q[at(h,'stop_name')],+q[at(h,'stop_lat')],+q[at(h,'stop_lon')],q[at(h,'location_type')]]});fs.writeFileSync('gostops.json',JSON.stringify(S));console.log(Object.keys(S).length,Object.entries(S).slice(0,4))}
