// Landmarks from mapped parts: each part has an outline, a base, a top and a roof shape, as recorded in OpenStreetMap.
// A part's height includes its roof, so nothing here is taller than its source says.
import {OLD,GLASS,PLAIN} from './look.js';
import {rgb,mid,areaOf,within} from './shape.js';
import * as THREE from 'three';

const unpack=a=>{const p=[];for(let i=0;i<a.length;i+=2)p.push([a[i]/10,a[i+1]/10]);return p};
const turnOut=p=>p.reduce((s,q,i)=>{const r=p[(i+1)%p.length];return s+q[0]*r[1]-r[0]*q[1]},0)<0?[...p].reverse():p;
// The long way of an outline, from the smallest box around it
const axis=p=>{let best;for(let i=0;i<p.length;i++){const q=p[(i+1)%p.length],l=Math.hypot(q[0]-p[i][0],q[1]-p[i][1]);if(l<.3)continue;const c=(q[0]-p[i][0])/l,s=(q[1]-p[i][1])/l,U=p.map(t=>t[0]*c+t[1]*s),V=p.map(t=>t[1]*c-t[0]*s),a=Math.min(...U),b=Math.max(...U),e=Math.min(...V),f=Math.max(...V);if(!best||(b-a)*(f-e)<best.A)best={A:(b-a)*(f-e),c,s,L:(b-a)/2,W:(f-e)/2,u:(a+b)/2,v:(e+f)/2}}
 if(best.W>best.L)best={...best,c:-best.s,s:best.c,L:best.W,W:best.L,u:best.v,v:-best.u};return best};
// The part of an outline on one side of a line: keep where f is zero or more
const cut=(p,f)=>{const o=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],x=f(a),y=f(b);if(x>=0)o.push(a);if(x>=0!==y>=0){const t=x/(x-y);o.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}}return o};
const DOME=[...Array(7)].map((_,i)=>[Math.cos(i/6*Math.PI/2),Math.sin(i/6*Math.PI/2)]),ONION=[[.92,0],[1.12,.12],[1.18,.25],[1.08,.4],[.78,.56],[.42,.7],[.16,.84],[.05,.93],[0,1]],MANSARD=[[1,0],[.8,.85],[0,1]];

// Mapped colours are plain web colours, often far brighter than real stone or copper, so strong ones are calmed
const calm=h=>{const c=new THREE.Color(h),q=c.getHSL({},THREE.SRGBColorSpace);return rgb(c.setHSL(q.h,Math.min(q.s,.34),Math.min(q.l,.86),THREE.SRGBColorSpace).getHex())};
// `tint` is a published cladding colour for walls the map leaves without one
export function parts(list,tint={}){const pos=[],nor=[],col=[],sd=[],put=(T,c,S,H,up)=>{const [a,b,d]=T,u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const l=Math.hypot(...n);if(l<1e-4)return;n=n.map(q=>q/l);const flip=up&&n[1]<0;if(flip)n=n.map(q=>-q);for(const q of flip?[a,d,b]:T){pos.push(...q);nor.push(...n);col.push(...c);sd.push(S,H)}};
 for(const [h,b,s,rh,dir,wc,rc,glass,o] of list){const P=turnOut(unpack(o)),A=areaOf(P),eave=h-rh,C=calm(tint.all??(wc<0?tint.wall??0xc4b596:wc)),R=calm(rc<0?(s?tint.roof??0x6b6a66:0x9a978f):rc);
  // Windows only where a wall is big enough to have them. Metal skins and thin parts stay plain
  const kind=glass===1?GLASS:glass===2||tint.plain||A<45||h-b<5?PLAIN:OLD,S=kind+.31+.3*(Math.abs(P[0][0]*7+P[0][1]*3)%1),roof=PLAIN+.5;
  const wall=(a,c,y1,y2)=>{if(Math.max(y1,y2)-b<.05)return;const B0=[a[0],b,a[1]],B1=[c[0],b,c[1]],T0=[a[0],y1,a[1]],T1=[c[0],y2,c[1]];put([B0,T1,B1],C,S,h);put([B0,T0,T1],C,S,h)},cap=(p,y)=>{if(p.length<3)return;for(const t of THREE.ShapeUtils.triangulateShape(p.map(q=>new THREE.Vector2(...q)),[]))put(t.map(i=>[p[i][0],y(p[i]),p[i][1]]),R,roof,h,1)},ring=y=>P.forEach((a,i)=>{const c=P[(i+1)%P.length];wall(a,c,y(a),y(c))});
  // Roofs whose height follows a rule across the outline, in one or more flat pieces
  const pieces=L=>{for(const [f,y] of L){let p=P;for(const g of f)p=cut(p,g);if(p.length<3||areaOf(p)<.02)continue;cap(p,y);p.forEach((a,i)=>{const c=p[(i+1)%p.length],m=[(a[0]+c[0])/2,(a[1]+c[1])/2];if(f.some(g=>Math.abs(g(a))<1e-3&&Math.abs(g(c))<1e-3)&&!P.some((q,j)=>{const r=P[(j+1)%P.length],l=Math.hypot(r[0]-q[0],r[1]-q[1])||1;return Math.abs((m[0]-q[0])*(r[1]-q[1])-(m[1]-q[1])*(r[0]-q[0]))/l<.02}))return;wall(a,c,y(a),y(c))})}};
  const rings=K=>{const [x,z]=mid(P),at=([k,t],q)=>[x+(q[0]-x)*k,eave+rh*t,z+(q[1]-z)*k];ring(()=>eave);for(let i=1;i<K.length;i++)P.forEach((a,j)=>{const c=P[(j+1)%P.length],q=at(K[i-1],a),r=at(K[i-1],c),t=at(K[i],c),v=at(K[i],a);put([q,t,r],R,roof,h);put([q,v,t],R,roof,h)})};
  if(!s||rh<.05){ring(()=>h);cap(P,()=>h)}
  else if(s===1){const t=dir*Math.PI/180,f=q=>q[0]*Math.sin(t)-q[1]*Math.cos(t),V=P.map(f),lo=Math.min(...V),d=Math.max(...V)-lo||1,y=q=>h-rh*(f(q)-lo)/d;ring(y);cap(P,y)}
  else if(s===2)rings([[1,0],[0,1]]);else if(s===3)rings(DOME);else if(s===7)rings(ONION);else if(s===8)rings(MANSARD);
  else{let X=axis(P);if(dir)X={...X,c:-X.s,s:X.c,L:X.W,W:X.L,u:X.v,v:-X.u};const U=q=>q[0]*X.c+q[1]*X.s-X.u,V=q=>q[1]*X.c-q[0]*X.s-X.v,W=X.W||1;
   if(s===4)pieces([1,-1].map(k=>[[q=>k*V(q)],q=>eave+rh*(1-Math.abs(V(q))/W)]));
   else if(s===6){const N=8,g=i=>-W+2*W*i/N,arc=v=>eave+rh*Math.sqrt(Math.max(0,1-(v/W)**2));pieces([...Array(N)].map((_,i)=>[[q=>V(q)-g(i),q=>g(i+1)-V(q)],q=>arc(g(i))+(arc(g(i+1))-arc(g(i)))*(V(q)-g(i))/(2*W/N)]))}
   else{const side=k=>q=>W-k*V(q),end=k=>q=>X.L-k*U(q),H=f=>q=>eave+rh*Math.min(1,Math.max(0,f(q)/W));pieces([...[1,-1].map(k=>[[q=>k*V(q),q=>end(1)(q)-side(k)(q),q=>end(-1)(q)-side(k)(q)],H(side(k))]),...[1,-1].map(k=>[[q=>k*U(q),q=>side(1)(q)-end(k)(q),q=>side(-1)(q)-end(k)(q)],H(end(k))])])}}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(Int8Array.from(nor,v=>Math.round(v*127)),3,true));g.setAttribute('color',new THREE.BufferAttribute(Uint8Array.from(col,v=>Math.min(255,Math.round(v*255))),3,true));g.setAttribute('aS',new THREE.Float32BufferAttribute(sd,2));return g}

// Which landmark's outline, if any, covers a point
export const coverage=M=>{const L=Object.entries(M).map(([id,{o}])=>({id,o:o.map(unpack)})).flatMap(({id,o})=>o.map(p=>({id,p,x0:Math.min(...p.map(q=>q[0])),x1:Math.max(...p.map(q=>q[0])),z0:Math.min(...p.map(q=>q[1])),z1:Math.max(...p.map(q=>q[1]))})));return (x,z)=>L.find(k=>x>=k.x0&&x<=k.x1&&z>=k.z0&&z<=k.z1&&within(k.p,x,z))?.id};
