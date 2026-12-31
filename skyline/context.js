// Optional layers around the towers: Toronto neighbourhood outlines, homes on file, park names, infrastructure sites, and the ring around a chosen project.
import * as THREE from 'three';
import {density,dec,parks} from '../kit.js';
import {INFRA,byLine} from '../infra.js';
import {xz} from './world.js';
import {areaOf,mid,within} from './shape.js';

// Homes in active and proposed planning files, per square kilometre. One hue, light to dark, so it reads without a colour key.
export const BINS=[[0,0xf3e3c3,'Under 250'],[250,0xf0c48a,'250 to 1,000'],[1000,0xe5985a,'1,000 to 3,000'],[3000,0xc7623f,'3,000 to 8,000'],[8000,0x8c2f39,'Over 8,000']];
const bin=v=>BINS.reduce((k,b,i)=>v>=b[0]?i:k,0);
// Blended by hand so it stays in the ground pass, under the buildings
const film=color=>new THREE.MeshBasicMaterial({color,opacity:.66,side:THREE.DoubleSide,toneMapped:false,blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor});

let hoods;
export const loadHoods=w=>hoods??=density().then(D=>{
 const line=[],fill=BINS.map(()=>[]),L=D.map(([n,homes,km2,,active,proposed,g])=>{const p=dec(g).map(xz);if(p.length>3&&p[0][0]===p.at(-1)[0]&&p[0][1]===p.at(-1)[1])p.pop();const add=active+proposed,per=add/km2;
  p.forEach((a,i)=>{const b=p[(i+1)%p.length];line.push(a[0],0,a[1],b[0],0,b[1])});
  const V=p.map(q=>new THREE.Vector2(...q));for(const t of THREE.ShapeUtils.triangulateShape(V,[]))for(const i of t)fill[bin(per)].push(p[i][0],0,p[i][1]);
  return {n,homes,km2,active,proposed,add,per,p,at:mid(p)}});
 const lines=w.wire(line,new THREE.LineBasicMaterial({color:0xffffff,toneMapped:false}),-13),fills=fill.map((a,i)=>a.length?w.lie(a,film(BINS[i][1]),-45):null).filter(Boolean);
 return {L,lines,fills}}).catch(e=>{hoods=null;throw e});
export const hoodAt=(H,x,z)=>H?.L.find(h=>within(h.p,x,z));

// Named parks, largest first, for labels
let named;
export const loadParks=()=>named??=parks().then(P=>{const M=new Map();for(const {n,p} of P){if(!n)continue;const q=p.map(xz),a=areaOf(q),o=M.get(n);if(!o||a>o.a)M.set(n,{n,a,at:mid(q),p:q})}return [...M.values()].sort((a,b)=>b.a-a.a)}).catch(e=>{named=null;throw e});
export const parkNear=(P,x,z,r=1200)=>P.map(k=>({n:k.n,m:within(k.p,x,z)?0:Math.min(...k.p.map(q=>Math.hypot(q[0]-x,q[1]-z)))})).filter(k=>k.m<=r).sort((a,b)=>a.m-b.m);

// Hospitals, parks and public works that sit on one site
export const SITES=INFRA.filter(i=>i.at).map(i=>{const [x,z]=xz(i.at);return {i,x,z}});
export const lineOf=k=>byLine(k);

/* A ring on the ground, 500 m and 1 km from the chosen project */
export function ring(w,R=[[500,5],[1000,8]],color=0xffffff){const a=[];for(const [r,t] of R)for(let i=0;i<96;i++){const p=i/96*6.28319,q=(i+1)/96*6.28319,A=[Math.cos(p),Math.sin(p)],B=[Math.cos(q),Math.sin(q)],R=r+t;a.push(A[0]*r,0,A[1]*r,B[0]*r,0,B[1]*r,B[0]*R,0,B[1]*R,A[0]*r,0,A[1]*r,B[0]*R,0,B[1]*R,A[0]*R,0,A[1]*R)}
 const m=w.lie(a,new THREE.MeshBasicMaterial({color,toneMapped:false,side:THREE.DoubleSide}),-12);m.visible=false;return m}
// The site being analysed: a post at the point and the edge of the chosen distance
export function siteMark(w,x,z,r){const g=ring(w,[[12,6],[r,Math.max(5,r*.008)]],0x6ea8ff),post=new THREE.Mesh(new THREE.CylinderGeometry(2.2,2.2,170,10).translate(0,85,0),new THREE.MeshBasicMaterial({color:0x6ea8ff,toneMapped:false}));// The ground ring hides behind buildings downtown, so a low see-through wall repeats it
 const wall=new THREE.Mesh(new THREE.CylinderGeometry(r,r,70,128,1,true).translate(0,35,0),new THREE.MeshBasicMaterial({color:0x6ea8ff,toneMapped:false,transparent:true,opacity:.34,side:THREE.DoubleSide,depthWrite:false}));w.scene.add(post,wall);const all=[g,post,wall];for(const m of all){m.position.set(x,0,z);m.visible=true}return {remove(){for(const m of all){w.scene.remove(m);m.geometry.dispose();m.material.dispose()}}}}
