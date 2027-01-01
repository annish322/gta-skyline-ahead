// The model itself: ground, streets, transit, buildings and tracked projects, built once and kept while the visitor moves between pages.
// Tall buildings load at once; houses stream in around the viewer. Units are metres from downtown; x is east, z is south.
import * as THREE from 'three';
import {TOWERS,DONE_S,BUILD_S,OK_S,STATIONS,KIND} from '../data.js';
import {districtOf} from '../districts.js';
import {geoMain,geoLanes,FARSHORE} from '../map.js';
import {parks,transit} from '../kit.js';
import {LINES} from '../infra.js';
import {LIGHT,SKYR,U,GLASS,SLAB,GRID,facade,plan,lake,landMat,grass,roadMat,skyMat,cars,beacons} from './look.js';
import {extrude,crown,material,trackedMaterial,mid,areaOf,house} from './shape.js';
import {parts,coverage} from './roofs.js';
import {MARKS,TINTS,CUSTOM,cladding,restyle,landmarks} from './landmarks.js';

export const TINT={F:0xc3d2ea,C:0xf0a13a,A:0x3fc4a2,P:0xb98ae6},KEY=d=>d.s===DONE_S?'F':d.s===BUILD_S?'C':d.s===OK_S?'A':'P';
const LA=43.6532,LO=-79.3832,KX=111320*Math.cos(LA*Math.PI/180),KY=110950;
export const xz=([la,lo])=>[(lo-LO)*KX,-(la-LA)*KY],geoAt=(x,z)=>[LA-z/KY,LO+x/KX];
export const TILE=4000,EDGE={x0:-44000,x1:38500,z0:-31500,z1:40500};const MAP={x:-46000,z:-32000,w:86000,h:74000};

// Browsers can take the graphics context away, for example after sleep. Say so and offer a way back instead of leaving a frozen picture.
const canvasGuard=c=>c.addEventListener('webglcontextlost',e=>{e.preventDefault();dispatchEvent(new Event('skyline-lost'))});
// Every tracked project, seen from afar: a marker of constant size in its status colour and shape. It fades out up close, where the model takes over.
const dots=items=>{const g=new THREE.BufferGeometry(),K={F:0,C:1,A:2,P:3},P=items.map(i=>{const [x,z]=xz(i.d.at);return [x,(i.d.h||10)+20,z]}),C=items.map(i=>new THREE.Color(TINT[KEY(i.d)]).toArray());
 g.setAttribute('position',new THREE.Float32BufferAttribute(P.flat(),3));g.setAttribute('color',new THREE.Float32BufferAttribute(C.flat(),3));g.setAttribute('kd',new THREE.Float32BufferAttribute(items.map(i=>K[KEY(i.d)]),1));g.setAttribute('on',new THREE.Float32BufferAttribute(items.map(()=>1),1));
 const m=new THREE.Points(g,new THREE.ShaderMaterial({uniforms:{uPx:{value:1}},transparent:true,depthWrite:false,vertexShader:'uniform float uPx;attribute vec3 color;attribute float kd,on;varying vec3 vC;varying float vA,vK;void main(){vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_Position.z-=.0004*gl_Position.w;gl_PointSize=13.*uPx;vC=color;vK=kd;float d=length(v.xyz);vA=on*(kd<.5?smoothstep(12000.,16000.,d):smoothstep(4600.,6400.,d));}',
  fragmentShader:'varying vec3 vC;varying float vA,vK;void main(){if(vA<.02)discard;vec2 p=gl_PointCoord-.5;float r=vK<.5?max(abs(p.x),abs(p.y))*1.25:length(p);if(r>.5)discard;float a=1.;vec3 c=vC;if(vK>1.5&&r<.24)c=vec3(.05,.08,.14);if(vK>2.5&&r>.24&&fract(atan(p.y,p.x)*1.2732)>.72)c=vec3(.05,.08,.14);if(r>.42)c=vec3(.04,.07,.13);gl_FragColor=vec4(c,vA*a);\n#include <colorspace_fragment>\n}'}));m.frustumCulled=false;return m};

export let renderer;let world;const getJson=f=>fetch(f).then(r=>{if(!r.ok)throw Error(f+' '+r.status);return r.json()}),rest=()=>new Promise(r=>setTimeout(r));
// The model is built once and kept while the visitor moves between pages
const step=(k,t)=>dispatchEvent(new CustomEvent('skyline-step',{detail:[k,t]}));
export const getWorld=()=>world??=build().catch(e=>{world=null;throw e});
async function build(){
 const [CITY,ML,geo,TR]=await Promise.all([getJson('3d/core.json'),getJson('3d/marks.json').catch(()=>({})),geoMain(),transit().catch(()=>({lines:{},st:[]}))]);
 if(!renderer){renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});canvasGuard(renderer.domElement);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.toneMapping=THREE.ACESFilmicToneMapping}
 // Only what the first view needs is waited for. Parks, small streets and tall buildings outside downtown are fetched next and added as they arrive
 const soon=(f,n=4)=>f().catch(e=>n?new Promise(r=>setTimeout(r,4000)).then(()=>soon(f,n-1)):(console.warn('Part of the city did not load',e),null)),later=[soon(parks),soon(geoLanes),soon(()=>getJson('3d/far.json'))];
 let W;U.map.value=new THREE.TextureLoader().load('3d/ground.png',()=>W?.wake?.());U.map.value.anisotropy=8;
 step(.55,'Laying out streets and parks…');await rest();
 const mats={},mat=(k,o={})=>mats[k]=new THREE.MeshLambertMaterial(o),scene=new THREE.Scene();scene.background=new THREE.Color();scene.fog=new THREE.Fog(0,3000,14000);
 const dg=new THREE.SphereGeometry(SKYR,16,160);dg.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(dg.attributes.position.count*3),3));
 const dome=new THREE.Mesh(dg,skyMat());dome.renderOrder=-100;dome.frustumCulled=false;scene.add(dome);
 const hemi=new THREE.HemisphereLight(),sun=new THREE.DirectionalLight();sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-2700,right:2700,top:2500,bottom:-2500,near:100,far:7000});const SM=innerWidth<900?2048:4096;sun.shadow.mapSize.set(SM,SM);sun.shadow.bias=-.0006;sun.shadow.normalBias=1.5;scene.add(hemi,sun,sun.target);
 const over=coverage(ML),w=W={over,scene,mats,dome,hemi,sun,at:[0,0],tiles:new Map(),busy:0,index:new Set(CITY.tiles),wake:null,
  aim(){const [x,z]=w.at,s=w.sunAt||LIGHT.day.at;sun.target.position.set(x,0,z);sun.position.set(x+s[0],s[1],z+s[2]);sun.target.updateMatrixWorld();renderer.shadowMap.needsUpdate=true}};
 /* Ground is painted in a fixed order without depth, so nothing flickers however far away it is seen from */
 const paint=(m,o)=>{m.renderOrder=o;for(const k of [m.material].flat()){k.depthTest=false;k.depthWrite=false}m.receiveShadow=true;m.frustumCulled=o>-90&&m.frustumCulled;scene.add(m);return m};
 const land=new THREE.Mesh(new THREE.PlaneGeometry(700000,700000),mats.land=landMat(MAP));land.rotation.x=-Math.PI/2;paint(land,-50);
 const flat=(pts,holes)=>{const V=a=>a.map(q=>{const [x,z]=xz(q);return new THREE.Vector2(x,-z)}),s=new THREE.Shape(V(pts));s.holes=holes.map(h=>new THREE.Path(V(h)));const m=new THREE.Mesh(new THREE.ShapeGeometry(s),mats.water??=lake());m.rotation.x=-Math.PI/2;paint(m,-40)};
 const shore=geo.find(g=>g.k==='w'),isles=geo.filter(g=>g.k==='i').map(g=>g.p);if(shore)flat([...shore.p,...FARSHORE],isles);
 const lie=(a,m,o)=>{const g=new THREE.BufferGeometry(),n=new Int8Array(a.length);for(let i=1;i<n.length;i+=3)n[i]=127;g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));g.setAttribute('normal',new THREE.BufferAttribute(n,3,true));return paint(new THREE.Mesh(g,m),o)};
 const wire=(a,color,o)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));return paint(new THREE.LineSegments(g,color.isMaterial?color:new THREE.LineBasicMaterial({color,toneMapped:false})),o)};
 w.lie=lie;w.wire=wire;
 const strip=(a,p,q,w)=>{const dx=q[0]-p[0],dz=q[1]-p[1],l=Math.hypot(dx,dz);if(!l)return;const ux=dx/l,uz=dz/l,e=w*.35,nx=-uz*w/2,nz=ux*w/2,x1=p[0]-ux*e,z1=p[1]-uz*e,x2=q[0]+ux*e,z2=q[1]+uz*e;a.push(x1+nx,0,z1+nz,x2+nx,0,z2+nz,x2-nx,0,z2-nz,x1+nx,0,z1+nz,x2-nx,0,z2-nz,x1-nx,0,z1-nz)};
 const ribbon=(a,r,p,q,w)=>{const dx=q[0]-p[0],dz=q[1]-p[1],l=Math.hypot(dx,dz);if(!l)return;const ux=dx/l,uz=dz/l,e=w*.35,nx=-uz,nz=ux,P=[p[0]-ux*e,p[1]-uz*e],Q=[q[0]+ux*e,q[1]+uz*e],h=w/2;for(const [c,s,t] of [[P,1,0],[Q,1,l],[Q,-1,l],[P,1,0],[Q,-1,l],[P,-1,0]]){a.push(c[0]+nx*s*h,0,c[1]+nz*s*h);r.push(nx,nz,s,t)}};
 mats.park=grass({side:THREE.DoubleSide});w.nature=[];const woods=new Map(),wooded=later[0].then(PK=>{const green=[];for(const {p} of PK||[]){const V=p.map(q=>new THREE.Vector2(...xz(q)));if(V.length>3&&V[0].equals(V.at(-1)))V.pop();if(V.length<3)continue;for(const [i,j,k] of THREE.ShapeUtils.triangulateShape(V,[])){const T=[V[i].x,V[i].y,V[j].x,V[j].y,V[k].x,V[k].y];green.push(T[0],0,T[1],T[4],0,T[5],T[2],0,T[3]);const key=Math.floor((T[0]+T[2]+T[4])/3/TILE)+','+Math.floor((T[1]+T[3]+T[5])/3/TILE);(woods.get(key)||woods.set(key,[]).get(key)).push(T)}}
  if(green.length){const m=lie(green,mats.park,-30);m.visible=w.woods!==false;w.nature.push(m);w.wake?.()}});
 mat('tree',{flatShading:true});
 const WID={m:28,p:18,s:13,t:9,r:7},hwy=[],hwyR=[],far=[],farH=[];w.segs=[];const roads=(L,road=[],roadR=[])=>{for(const {k,p} of L){if(!WID[k])continue;const P=p.map(xz);for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i];ribbon(k==='m'?hwy:road,k==='m'?hwyR:roadR,a,b,WID[k]);if(k==='m'||k==='p')(k==='m'?farH:far).push(a[0],0,a[1],b[0],0,b[1]);if(k!=='r')w.segs.push([a,b,WID[k],k])}}return [road,roadR]},main=roads(geo);
 const lane=(a,r,m,o)=>{const g=lie(a,m,o);g.geometry.setAttribute('aR',new THREE.Float32BufferAttribute(r,4));return g},DS={side:THREE.DoubleSide};mats.road=roadMat(DS,0,'1.');mats.walk=roadMat(DS,3.2,'');w.walks=new THREE.Group();scene.add(w.walks);
 const pave=r=>{const m=lane(...r,mats.road,-20);w.walks.add(paint(new THREE.Mesh(m.geometry,mats.walk),-21))};pave(main);later[1].then(L=>{if(L){pave(roads(L));w.wake?.()}});lane(hwy,hwyR,mats.hwy=roadMat(DS,0,'.6'),-18);const lr=new THREE.LineBasicMaterial(),lh=new THREE.LineBasicMaterial();wire(far,lr,-19);wire(farH,lh,-17);mats.road.color=lr.color;mats.hwy.color=lh.color;
 w.lines=[];for(const [k,n,color,fu] of LINES){const solid=[],thin=[];for(const L of TR.lines[k]||[]){const Q=L.map(xz);let run=0;const dash=90,gap=60;for(let i=1;i<Q.length;i++){const a=Q[i-1],b=Q[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!l)continue;thin.push(a[0],0,a[1],b[0],0,b[1]);if(!fu){strip(solid,a,b,8);continue}
   for(let s=0;s<l;){const at=run%(dash+gap),e=Math.min(l,s+(at<dash?dash-at:dash+gap-at));if(at<dash){const f=s/l,g=e/l;strip(solid,[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f],[a[0]+(b[0]-a[0])*g,a[1]+(b[1]-a[1])*g],11)}run+=e-s+1e-6;s=e+1e-6}}}
  if(solid.length)w.lines.push({n,k,fu,mesh:[lie(solid,new THREE.MeshBasicMaterial({color,toneMapped:false,side:THREE.DoubleSide}),-15),wire(thin,color,-14)]})}
 w.halts=[...STATIONS.map(s=>({n:s[0],t:KIND[s[1]],at:[s[2],s[3]],fu:0})),...TR.st.map(s=>({n:s.n,t:'planned',l:s.l,at:s.at,fu:1}))].map(s=>{const p=xz(s.at);return {...s,on:true,p:[p[0],22,p[1]]}});
 // All stations of a kind are one draw; a hidden station is scaled to nothing
 const disc=new THREE.CylinderGeometry(13,13,5,20),place=new THREE.Matrix4(),pins=[0,1].map(fu=>{const L=w.halts.filter(h=>h.fu===fu),m=new THREE.InstancedMesh(disc,new THREE.MeshBasicMaterial({color:fu?0xffffff:0xf4f2ed,wireframe:!!fu,toneMapped:false}),L.length);m.frustumCulled=false;scene.add(m);return {L,m}});
 w.stops=()=>{for(const {L,m} of pins){L.forEach((h,i)=>{const k=h.on?1:0;m.setMatrixAt(i,place.makeScale(k,k,k).setPosition(h.p[0],3,h.p[2]))});m.instanceMatrix.needsUpdate=true;m.visible=L.some(h=>h.on)}};w.stops();

 step(.75,'Raising buildings…');await rest();
 /* Buildings. Context first, tracked projects on top */
 const dec=(r,ox,oz)=>{const p=[];let x=0,z=0;for(let i=3;i<r.length;i+=2){x+=r[i];z+=r[i+1];p.push([ox+x/2,oz+z/2])}return p};
 const vol=(r,ox,oz)=>{const p=dec(r,ox,oz),h=r[0],[x,z]=mid(p);return {p,h,b:r[1],H:h,...material(h,areaOf(p),x,z)}};
 const ids=new Set(TOWERS.map(d=>d.id)),tagged={},read=T=>{const tall=new Map();for(const [k,L] of Object.entries(T)){const [i,j]=k.split(',').map(Number),out=[];for(const r of L){const v=vol(r,i*TILE,j*TILE);if(r[2]&&ids.has(r[2])){(tagged[r[2]]??=[]).push(v)}else if(!over(...mid(v.p))){const q=restyle(v);if(q)out.push(q)}}tall.set(k,out)}return tall},tall=read(CITY.tall);
 const site=new Map(TOWERS.map(d=>[d.id,cladding(d.id)||(d.s===DONE_S?trackedMaterial(d):{k:GLASS,c:[.8,.8,.8],s:.6})]));for(const [id,L] of Object.entries(tagged)){const top=Math.max(...L.map(v=>v.h));tagged[id]=L.map(v=>({...v,...site.get(id),H:top}))}
 // Where a tracked project has no mapped shape yet, whatever is mapped there now is left out, so the new tower stands alone
 const grid=new Map();for(const d of TOWERS)if(!tagged[d.id]){const [x,z]=xz(d.at),k=Math.floor(x/100)+','+Math.floor(z/100);(grid.get(k)||grid.set(k,[]).get(k)).push([x,z])}
 const taken=(x,z)=>{const i=Math.floor(x/100),j=Math.floor(z/100);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)if(grid.get((i+a)+','+(j+b))?.some(s=>Math.hypot(s[0]-x,s[1]-z)<20))return true;return false};
 const clear=v=>v.b>0||v.h>70||!taken(...mid(v.p));
 const ctx=mats.ctx=facade({},'.13');w.context=new THREE.Group();scene.add(w.context);
 const solid=(L,to)=>{const m=new THREE.Mesh(extrude(L.flatMap(crown)),ctx);m.castShadow=m.receiveShadow=true;to.add(m);return m};
 // Downtown is on screen first; the other tall buildings follow in small steps so the page never freezes
 const nearest=(M,x,z)=>[...M].filter(q=>q[1].length).sort((a,b)=>{const f=q=>{const [i,j]=q[0].split(',').map(Number);return Math.hypot((i+.5)*TILE-x,(j+.5)*TILE-z)};return f(a)-f(b)}),order=nearest(tall,0,0);
 for(const [,L] of order.splice(0,4))solid(L.filter(clear),w.context);
 const raise=async L=>{for(const [,q] of L){await rest();solid(q.filter(clear),w.context);w.wake?.()}renderer.shadowMap.needsUpdate=true;w.wake?.()};
 // The rest of the region follows, starting with whatever the visitor is looking at
 const region=raise(order).then(()=>later[2]).then(async T=>{if(!T)return;await rest();return raise(nearest(read(T),w.target?.x||0,w.target?.z||0))});
 w.whole=Promise.all([wooded,later[1],region]);
 // A house: four walls and a pitched roof. A box: four walls and a flat roof. One shape each, repeated.
 const unit=(tris,hip)=>{const g=new THREE.BufferGeometry(),pos=[],nor=[],A=new THREE.Vector3(),B=new THREE.Vector3(),C=new THREE.Vector3();for(const t of tris){A.set(...t[0]);B.set(...t[1]);C.set(...t[2]);const n=B.clone().sub(A).cross(C.clone().sub(A)).normalize();for(const q of t){pos.push(...q);nor.push(n.x,n.y,n.z)}}g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(pos.length).fill(1),3));return g};
 const quad=(a,b,c,d)=>[[a,b,c],[a,c,d]],h=.5,walls=y=>[...quad([-h,0,h],[h,0,h],[h,y,h],[-h,y,h]),...quad([h,0,-h],[-h,0,-h],[-h,y,-h],[h,y,-h]),...quad([h,0,h],[h,0,-h],[h,y,-h],[h,y,h]),...quad([-h,0,-h],[-h,0,h],[-h,y,h],[-h,y,-h])];
 const E=.66,HOUSE=unit([...walls(E),[[h,E,h],[h,E,-h],[h,1,0]],[[-h,E,-h],[-h,E,h],[-h,1,0]],...quad([-h,E,h],[h,E,h],[h,1,0],[-h,1,0]),...quad([h,E,-h],[-h,E,-h],[-h,1,0],[h,1,0])]),BOX=unit([...walls(1),...quad([-h,1,h],[h,1,h],[h,1,-h],[-h,1,-h])]),TREE=new THREE.IcosahedronGeometry(1,0);
 const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),UP=new THREE.Vector3(0,1,0),V=new THREE.Vector3(),Z=new THREE.Vector3(),kol=new THREE.Color();
 const many=(geo,L,to)=>{if(!L.length)return;const g=geo.clone(),s=new Float32Array(L.length*2),m=new THREE.InstancedMesh(g,ctx,L.length);L.forEach(([x,z,a,b,t,y],i)=>{const r=Math.abs(Math.sin(x*12.9898+z*78.233)*43758.5453)%1;s[i*2]=y>=13&&r>.5?SLAB+r*.9:a*b>1400&&y<13?GRID+r*.9:r*.95;s[i*2+1]=y;M.compose(V.set(x,0,z),Q.setFromAxisAngle(UP,-t*Math.PI/180),Z.set(a,y,b));m.setMatrixAt(i,M);const c=a*b>1400?material(y,a*b,x,z).c:house(x,z,r);m.setColorAt(i,kol.setRGB(...c))});g.setAttribute('aS',new THREE.InstancedBufferAttribute(s,2));m.castShadow=m.receiveShadow=true;m.computeBoundingSphere();to.add(m)};
 async function tile(k){const [i,j]=k.split(',').map(Number),ox=i*TILE,oz=j*TILE,t=(await Promise.all([getJson(`3d/${i}_${j}.json`),wooded]))[0],G=new THREE.Group(),part=[...Array(4)].map(()=>({n:new THREE.Group(),h:[],b:[],p:[]})),of=(x,z)=>part[(x-ox>TILE/2?1:0)+(z-oz>TILE/2?2:0)];let X=0;const [bx,bz,bw,bl,ba,bh]=t.b;
  for(let n=0;n<bx.length;n++){X+=bx[n];const x=ox+X/2,z=oz+bz[n]/2;if(taken(x,z)||over(x,z))continue;let a=bw[n]/2,b=bl[n]/2,r=ba[n];if(b>a){[a,b]=[b,a];r+=90}const y=bh[n]/2;of(x,z)[y<12&&a*b<330?'h':'b'].push([x,z,a,b,r,y])}
  for(const r of t.p){const v=vol(r,ox,oz);if(clear(v)&&!over(...mid(v.p)))of(...mid(v.p)).p.push(v)}await rest();
  for(const q of part){many(HOUSE,q.h,q.n);many(BOX,q.b,q.n);if(q.p.length)solid(q.p,q.n);q.c=new THREE.Vector3(ox+(part.indexOf(q)%2?.75:.25)*TILE,0,oz+(part.indexOf(q)>1?.75:.25)*TILE);G.add(q.n);await rest()}
  let seed=Math.abs(i*7919+j*104729)+7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,spots=[];for(const [a,b,c,d,e,f] of woods.get(k)||[]){const s=Math.abs((c-a)*(f-b)-(e-a)*(d-b))/2,n=s/430;for(let q=Math.floor(n)+(rnd()<n%1?1:0);q>0&&spots.length<2600;q--){let u=rnd(),v=rnd();if(u+v>1){u=1-u;v=1-v}spots.push([a+(c-a)*u+(e-a)*v,b+(d-b)*u+(f-b)*v])}}
  if(spots.length){const m=new THREE.InstancedMesh(TREE,mats.tree,spots.length);spots.forEach(([x,z],n)=>{const r=3+rnd()*2.6;M.makeScale(r,r*1.25,r);M.setPosition(x,r*1.35,z);m.setMatrixAt(n,M);const t=rnd();m.setColorAt(n,kol.setRGB(.72+t*.5,.8+t*.3,.66+t*.3))});m.castShadow=true;m.computeBoundingSphere();m.userData.wood=1;G.add(m)}
  return {G,part}}
 // Load what is near, drop what is long gone, and hide what is too far away to make out
 w.stream=(x,z,R,cam,keep)=>{const want=[];for(let i=Math.floor((x-R)/TILE);i<=Math.floor((x+R)/TILE);i++)for(let j=Math.floor((z-R)/TILE);j<=Math.floor((z+R)/TILE);j++){const k=i+','+j,d=Math.hypot(Math.max(i*TILE-x,0,x-(i+1)*TILE),Math.max(j*TILE-z,0,z-(j+1)*TILE));if(d<R&&w.index.has(k))want.push([d,k])}want.sort((a,b)=>a[0]-b[0]);const now=performance.now();
  for(const [,k] of want){const t=w.tiles.get(k);if(t){t.used=now;continue}if(w.busy>1)continue;w.busy++;const e={used:now};w.tiles.set(k,e);tile(k).then(r=>{Object.assign(e,r);scene.add(r.G);w.reach(cam);w.trees();renderer.shadowMap.needsUpdate=true}).catch(()=>{setTimeout(()=>w.tiles.delete(k),5000)}).finally(()=>{w.busy--;w.wake?.(1)})}
  if(w.tiles.size>keep)for(const [k,t] of [...w.tiles].sort((a,b)=>a[1].used-b[1].used).slice(0,w.tiles.size-keep))if(t.G&&now-t.used>4000){scene.remove(t.G);t.G.traverse(m=>{if(m.isInstancedMesh)m.dispose();if(m.geometry&&m.geometry!==TREE)m.geometry.dispose()});w.tiles.delete(k)}};
 w.woods=true;w.low=true;w.trees=()=>{for(const t of w.tiles.values())t.G?.children.forEach(m=>{if(m.userData.wood)m.visible=w.woods&&w.near})};w.near=true;
 w.reach=cam=>{w.near=cam.y<5200;for(const t of w.tiles.values())t.part?.forEach(q=>{q.n.visible=w.low&&q.c.distanceTo(cam)<9000})};

 // The CN Tower, Rogers Centre roof, Union Station's front and City Hall's chamber are modelled by hand in landmarks.js
 const [tx,tz]=xz(MARKS[0].at),cn=new THREE.Mesh(landmarks(xz),ctx);cn.castShadow=cn.receiveShadow=true;w.context.add(cn);
 // Landmarks with mapped parts are one more draw each, so those out of view cost nothing
 for(const [id,M] of Object.entries(ML)){const m=new THREE.Mesh(parts(M.p,TINTS[id]),ctx);m.castShadow=m.receiveShadow=true;w.context.add(m)}
 w.marks=MARKS.filter(m=>!m.map||ML[m.id]).map(m=>{const d=m.tower&&TOWERS.find(t=>t.id===m.tower),[x,z]=xz(d?d.at:m.at);return {...m,d,x,z}});

 // Simple block turned to the local street grid. shortcut: published heights only, swap in real footprints when they are mapped
 const spin=(d,L,cx,cz)=>{const t=-(districtOf(d)?.rot??17)*Math.PI/180,c=Math.cos(t),s=Math.sin(t);return L.map(([x,z])=>[cx+x*c-z*s,cz+x*s+z*c])};
 const block=d=>{const [cx,cz]=xz(d.at),o=d.group==='Office',a=!d.h?24:o?22:17,l=!d.h?24:o?24:20,k=4;if(!d.h||d.h<60)return [{b:0,h:d.h||5,...site.get(d.id),H:d.h||5,p:spin(d,[[-a,-l],[a,-l],[a,l],[-a,l]],cx,cz)}];
  const at=(f,b,h)=>({b,h,...site.get(d.id),H:d.h,p:spin(d,[[-a+k,-l],[a-k,-l],[a,-l+k],[a,l-k],[a-k,l],[-a+k,l],[-a,l-k],[-a,-l+k]].map(q=>[q[0]*f,q[1]*f]),cx,cz)});return [at(1,0,d.h-9),at(.74,d.h-9,d.h)]};
 const steel=new THREE.MeshBasicMaterial({color:0xffb84d}),bar3=(a,b,l,x,y,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(a,b,l),steel);m.position.set(x,y,z);return m};
 const crane=d=>{const [cx,cz]=xz(d.at),H=d.h+26,g=new THREE.Group();g.add(bar3(2.6,H,2.6,0,H/2,0),bar3(54,2.2,2.2,17,H-7,0),bar3(5,5,5,-11,H-10,0));g.position.set(cx+22,0,cz+22);g.rotation.y=(d.at[1]*1e4)%6.28;scene.add(g);return g};
 w.items=TOWERS.map(d=>{const real=tagged[d.id],g=CUSTOM[d.id]&&real?CUSTOM[d.id](real,d):extrude(real?real.length===1?crown(real[0]):real:block(d)),up=d.s!==DONE_S,k=KEY(d),color=TINT[k],mesh=new THREE.Mesh(g,facade({color:up?color:0xffffff},'.13'));mesh.castShadow=true;mesh.userData.d=d;mesh.receiveShadow=true;scene.add(mesh);
  let edge=null,rig=null,ghost=null;if(up){ghost=plan({color,opacity:d.s===BUILD_S?.38:.26});edge=new THREE.LineSegments(new THREE.EdgesGeometry(g,30),k==='P'?new THREE.LineDashedMaterial({color,dashSize:9,gapSize:7}):new THREE.LineBasicMaterial({color}));if(k==='P')edge.computeLineDistances();scene.add(edge);if(d.s===BUILD_S&&!d.top&&d.h)rig=crane(d)}
  const [x,z]=xz(d.at);return {d,x,z,mesh,edge,rig,solid:mesh.material,ghost:ghost||mesh.material,real:!!tagged[d.id]}});
 w.dots=dots(w.items);scene.add(w.dots);
 w.lamps=beacons([...TOWERS.filter(d=>d.h>170&&(d.s===DONE_S||d.top)).map(d=>{const p=xz(d.at);return [p[0],d.h+3,p[1]]}),[tx,555,tz]]);scene.add(w.lamps);
 // Traffic and shadows are kept only around the viewer
 w.settle=(x,z)=>{w.at=[x,z];w.aim();if(w.traffic){scene.remove(w.traffic);w.traffic.geometry.dispose()}w.traffic=cars(w.segs.filter(([a,,,k])=>k!=='t'&&Math.abs(a[0]-x)<3200&&Math.abs(a[1]-z)<3200));scene.add(w.traffic)};
 // The nearest mapped street, and which way it runs
 w.street=(x,z)=>{let best=null;for(const [a,b,,k] of w.segs){if(k==='m')continue;const dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz;if(!l)continue;const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/l)),px=a[0]+dx*t,pz=a[1]+dz*t,d=Math.hypot(px-x,pz-z);if(!best||d<best.d)best={d,x:px,z:pz,yaw:Math.atan2(-dx,-dz)}}return best};
 w.camera=new THREE.PerspectiveCamera(38,1,5,40000);w.target=new THREE.Vector3();
 return w}
