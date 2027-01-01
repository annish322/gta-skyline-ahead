// Turns outlines into geometry, and gives ordinary buildings a plausible material.
// A volume is {p: outline [[x,z]], b: base, h: top, c: [r,g,b] linear, k: material class, s: 0..1 variation, H: height of the whole building}.
import * as THREE from 'three';
import {BRICK,SLAB,GLASS,GRID,PLAIN} from './look.js';

export const rgb=hex=>new THREE.Color(hex).toArray();
export const hash=(x,z)=>Math.abs(Math.sin(x*12.9898+z*78.233)*43758.5453)%1;
export const mid=p=>[p.reduce((s,q)=>s+q[0],0)/p.length,p.reduce((s,q)=>s+q[1],0)/p.length];
export const areaOf=p=>Math.abs(p.reduce((s,q,i)=>{const r=p[(i+1)%p.length];return s+q[0]*r[1]-r[0]*q[1]},0))/2;
export const within=(p,x,z)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>z)!==(p[j][1]>z)&&x<(p[j][0]-p[i][0])*(z-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;return c};

// Plain loops: this runs over millions of numbers before the first view
const pack=(A,a,k,lo)=>{const o=new A(a.length);for(let i=0;i<o.length;i++)o[i]=Math.max(lo,Math.min(k,Math.round(a[i]*k)));return o};
const buffers=(pos,nor,col,sd)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(pack(Int8Array,nor,127,-127),3,true));g.setAttribute('color',new THREE.BufferAttribute(pack(Uint8Array,col,255,0),3,true));g.setAttribute('aS',new THREE.Float32BufferAttribute(sd,2));return g};

// Walls with hard edges, plus roofs
export function extrude(vols){const pos=[],nor=[],col=[],sd=[];
 for(const {p,h,b,c,k=GLASS,s,H=h} of vols){const S=k+Math.min(.99,s??hash(...p[0])),n=p.length,area=p.reduce((s,q,i)=>{const r=p[(i+1)%n];return s+q[0]*r[1]-r[0]*q[1]},0),P=area<0?[...p].reverse():p;
  for(let i=0;i<n;i++){const [x1,z1]=P[i],[x2,z2]=P[(i+1)%n],l=Math.hypot(x2-x1,z2-z1)||1,nx=(z2-z1)/l,nz=-(x2-x1)/l;pos.push(x1,b,z1,x2,h,z2,x2,b,z2,x1,b,z1,x1,h,z1,x2,h,z2);for(let j=0;j<6;j++){nor.push(nx,0,nz);col.push(c[0],c[1],c[2]);sd.push(S,H)}}
  const V=P.map(q=>new THREE.Vector2(q[0],q[1]));for(const [i,j,m] of THREE.ShapeUtils.triangulateShape(V,[]))for(const t of [i,m,j]){pos.push(P[t][0],h,P[t][1]);nor.push(0,1,0);col.push(c[0],c[1],c[2]);sd.push(S,H)}}
 return buffers(pos,nor,col,sd)}

// Any three.js shape, given a material class and colour so it can share the building material
export function dress(geo,{c,k=PLAIN,s=.5,H=100}){const g=geo.index?geo.toNonIndexed():geo,n=g.attributes.position.count,col=[],sd=[];for(let i=0;i<n;i++){col.push(...c);sd.push(k+s,H)}return buffers(g.attributes.position.array,g.attributes.normal.array,col,sd)}
export function merge(list){const o=new THREE.BufferGeometry();for(const [name,size,A,norm] of [['position',3,Float32Array],['normal',3,Int8Array,true],['color',3,Uint8Array,true],['aS',2,Float32Array]]){const a=new A(list.reduce((s,g)=>s+g.attributes[name].array.length,0));let i=0;for(const g of list){a.set(g.attributes[name].array,i);i+=g.attributes[name].array.length}o.setAttribute(name,new THREE.BufferAttribute(a,size,!!norm))}list.forEach(g=>g.dispose());return o}

// A mechanical penthouse set back from the roof edge. The roof drops by its height, so the building's total height stays exactly as recorded.
export function crown(v){if(v.b>0||v.h<26)return [v];const a=areaOf(v.p);if(a<260||a>5200)return [v];const [x,z]=mid(v.p),f=.46+.16*(v.s??.5),q=v.p.map(([a,b])=>[x+(a-x)*f,z+(b-z)*f]);if(!within(v.p,x,z)||!q.every(t=>within(v.p,...t)))return [v];const up=v.h>70?5:3.6;
 return [{...v,h:v.h-up,H:v.h},{...v,p:q,b:v.h-up,k:PLAIN,c:v.c.map(t=>t*.72+.05),H:v.h}]}

/* Materials for buildings nobody has described to us: a guess from size and height, the same every time, and labelled as illustrative in the interface */
const BRICKS=[0x9a5a42,0xa66f50,0x86594a,0xb08d6b,0x7a4638,0x9c7b62,0xb9a184].map(rgb),CONC=[0xcfcac0,0xb9b4aa,0xd8cfbf,0xa8a7a4,0xc2b6a2].map(rgb),GLAZE=[0x86a9bb,0x6f93ab,0x8fb0ae,0x6b8496,0x9db7c4].map(rgb),STONE=[0xc9b797,0xb8ac98,0xd6d0c2,0xa58f78].map(rgb),SHEDS=[0xb7b9b8,0xc9c5bb,0x9fa5aa,0xb5a894].map(rgb);
const of=(L,t)=>L[Math.floor(t*997)%L.length];
// Districts with a clear character, as [lat, lon, metres, kind]: recent glass centres, older brick main streets, and 1960s to 70s concrete apartment areas
const AREAS=[[43.794,-79.527,1100,'new'],[43.852,-79.33,1300,'new'],[43.593,-79.643,1200,'new'],[43.767,-79.412,1100,'new'],[43.64,-79.4,650,'new'],
[43.686,-79.76,700,'old'],[43.866,-79.311,500,'old'],[43.551,-79.586,600,'old'],[43.65,-79.359,350,'old'],[43.654,-79.402,450,'old'],[43.898,-78.863,600,'old'],[43.446,-79.667,600,'old'],[43.849,-79.02,400,'old'],[43.877,-78.942,500,'old'],
[43.7155,-79.3315,800,'slab'],[43.7055,-79.345,800,'slab'],[43.67,-79.3735,420,'slab']].map(([a,b,r,k])=>({x:(b+79.3832)*80546,z:(43.6532-a)*110950,r,k}));
export const district=(x,z)=>AREAS.find(a=>Math.hypot(x-a.x,z-a.z)<a.r)?.k;
const RED=[0x9a5a42,0x86594a,0x7a4638,0xa66f50].map(rgb);
export function material(h,area,x,z,s=hash(x,z)){const core=Math.hypot(x-150,z-450)<750,D=district(x,z);
 if(D==='old'&&h<42&&!(h<13&&area>1400))return {k:BRICK,c:of(s<.75?RED:BRICKS,s),s};
 if(D==='new'&&h>=13)return s<.68?{k:GLASS,c:of(GLAZE,s),s}:{k:SLAB,c:of(CONC,s),s};
 if(D==='slab'&&h>=20)return s<.85?{k:SLAB,c:of(CONC,s),s}:{k:BRICK,c:of(BRICKS,s),s};
 if(h<13)return area>1400?{k:GRID,c:of(SHEDS,s),s}:{k:BRICK,c:of(BRICKS,s),s};
 if(h<42)return s<.5&&!core?{k:BRICK,c:of(BRICKS,s),s}:s<.8?{k:GRID,c:of(STONE,s),s}:{k:GLASS,c:of(GLAZE,s),s};
 return s<(core?.12:.56)?{k:SLAB,c:of(CONC,s),s}:s<(core?.5:.7)?{k:GRID,c:of(STONE,s),s}:{k:GLASS,c:of(GLAZE,s),s}}
// Completed towers we track: offices are mostly curtain wall, older homes concrete, newer ones glass with balconies
export const trackedMaterial=d=>{const s=hash(d.at[0]*1e3,d.at[1]*1e3),off=d.group==='Office'||d.group==='Hotel';return off?d.y<1992?{k:GRID,c:of(STONE,s),s}:{k:GLASS,c:of(GLAZE,s),s}:d.y<2004?{k:SLAB,c:of(CONC,s),s}:s<.55?{k:SLAB,c:of(GLAZE,s).map((v,i)=>v*.45+[.36,.37,.38][i]),s}:{k:GLASS,c:of(GLAZE,s),s}};
// Houses: brick for the most part, with painted siding and stucco between
export const house=(x,z,r)=>{const L=district(x,z)==='old'?RED:HOUSES;return L[Math.floor(r*9973)%L.length]};
export const HOUSES=[0xa5684d,0xb27b5b,0x96664f,0xbd9a76,0xa8866c,0xc7b79d,0xd3cbbb,0xb5b0a6,0x8f7a6b,0xc4a488,0x9c5f49,0xd9d2c3].map(rgb);
