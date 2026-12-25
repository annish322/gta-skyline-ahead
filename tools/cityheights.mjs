// Heights from the City of Toronto's 3D Massing file, looked up by building outline.
// Every City outline is painted on a 2 m grid that remembers which one it is, so a shape can be checked against the outline it sits in.
import {rows} from './massread.mjs';
const X0=-22500,Z0=-23500,C=2,W=23000,H=17000;
const scan=(rings,f)=>{let a=1e9,b=-1e9;for(const p of rings)for(const q of p){if(q[1]<a)a=q[1];if(q[1]>b)b=q[1]}
 for(let y=Math.max(0,Math.ceil((a-Z0)/C-.5)),y1=Math.min(H-1,Math.floor((b-Z0)/C-.5));y<=y1;y++){const z=Z0+(y+.5)*C,xs=[];for(const p of rings)for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>z)!==(p[j][1]>z))xs.push((p[j][0]-p[i][0])*(z-p[i][1])/(p[j][1]-p[i][1])+p[i][0]);xs.sort((s,t)=>s-t);
  for(let k=0;k+1<xs.length;k+=2)for(let x=Math.max(0,Math.ceil((xs[k]-X0)/C-.5)),e=Math.min(W-1,Math.floor((xs[k+1]-X0)/C-.5));x<=e;x++)f(y*W+x)}};
// unfinished: [x,z] of tracked projects that are not completed
export function cityHeights(dir,unfinished){const grid=new Uint32Array(W*H),own=[null],models=new Map();
 for(const r of rows(dir)){if(!(r.h>0))continue;const c=r.src[0]==='C';if(c&&r.area<4)continue;let i;if(c){const k=r.id+'/'+r.h;i=models.get(k);if(!i){i=own.push({h:r.h,c,n:0,best:0})-1;models.set(k,i)}}else i=own.push({h:r.h,c,n:0,best:0})-1;
  scan(r.rings,at=>{const o=own[grid[at]];if(!o||(o.c===c?o.h<r.h:o.c))grid[at]=i})}
 for(let i=0;i<grid.length;i++)if(grid[i])own[grid[i]].n++;
 const stat={};const say=(k,h)=>{stat[k]=(stat[k]||0)+1;return h};
 // Returns the height to draw, or 0 when the City file cannot settle it. was = recorded height, 0 if none
 const at=(p,m,was)=>{let n=0;const S=new Map();scan([p],i=>{n++;const g=grid[i];if(g)S.set(g,(S.get(g)||0)+1)});let cov=0;for(const v of S.values())cov+=v;if(!n||cov/n<.5)return say('not in City file',was);
  const L=[...S].sort((a,b)=>b[1]-a[1]),[id,k]=L[0],o=own[id];let v=o.h;if(k<cov/2){const q=L.map(([i,c])=>[own[i].h,c]).sort((a,b)=>a[0]-b[0]);let s=0;for(const [h,c] of q){s+=c;if(s>=cov/2){v=h;break}}}
  const fill=k/o.n,mark=h=>{o.best=Math.max(o.best,h);return h};
  if(was>=30)return say('published height kept',mark(was));
  if(o.c&&(fill<.5||unfinished.some(u=>Math.hypot(u[0]-m[0],u[1]-m[1])<70)))return say('shared or unfinished model, not used',mark(was));
  if(v>=20&&fill<.4)return say('small part of a tall outline, not used',mark(was));
  // One outline round a whole complex carries its tallest tower's height; a tower that wide is not real
  if(v>=75&&n*C*C>3500||v>=40&&n*C*C>6000)return say('whole complex in one outline, not used',mark(was));
  if(v>=40&&n*C*C<60)return say('sliver, not used',mark(was));
  if(v>=40&&unfinished.some(u=>Math.hypot(u[0]-m[0],u[1]-m[1])<40))return say('beside an unfinished project, not used',mark(was));
  if(was>=12&&v<was/2)return say('City much lower, recorded kept',mark(was));
  return say(was?'recorded height replaced':'missing height filled',mark(v))};
 return {at,stat,low:()=>own.filter(o=>o&&o.best>0&&o.h>=30&&o.best<o.h*.6).length,tall:()=>own.filter(o=>o&&o.h>=30&&o.n>50).length}}
