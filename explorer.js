// 3D skyline: one world per district, plus a whole-region view. Loaded only when the page opens. Units are metres; x is east, z is south.
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {TOWERS,DONE_S,BUILD_S,OK_S,YEARS,look} from './data.js';
import {DISTRICTS,districtOf} from './districts.js';
import {geoData,FARSHORE} from './map.js';
import {parks,transit,inBox} from './kit.js';
import {LINES} from './infra.js';
import {STATIONS,KIND} from './data.js';

const NOTE={2026:'<b>Today.</b> Solid towers have reached full height. See-through ones are still rising and are drawn at their planned height.',
2030:'<b>Published estimates.</b> Towers with a completion date by 2030 turn solid. These dates often slip.',
2035:'<span class="sc">Scenario, not a forecast.</span> Adds approved towers that have no completion date. We chose the year; no source confirms it.',
2040:'<span class="sc">Scenario, not a forecast.</span> Adds proposals still in planning. Some may change or never be built.'};
const TINT={F:0xc3d2ea,C:0xf0a13a,A:0x3fc4a2,P:0xb98ae6},KEY=d=>d.s===DONE_S?'F':d.s===BUILD_S?'C':d.s===OK_S?'A':'P';
// The region view covers 100 km, so real proportions would be invisible. Both factors are stated on screen.
const TALL=12,WIDE=150,REGION={id:'gta',n:'the whole GTA',o:[43.68,-79.42],rot:17,region:1};
/* Two times of day. Colours are ours; only shapes, heights and positions come from data. */
const LIGHT={dusk:{haze:0x97705f,sky:[[-1,0x97705f],[0,0x97705f],[.05,0xc08a62],[.13,0x86707a],[.32,0x3b4b6b],[1,0x18243a]],hemi:[0xa9bee0,0x3a322c,2.1],sun:[0xffc48c,4.2],land:0x3a3b3e,water:0x2a3d50,park:0x35503a,tree:0x47694a,road:0x54575c,hwy:0x8a6a48,ctx:0x8d97a6,night:1,exp:1.25},
 day:{haze:0xc9d8e4,sky:[[-1,0xc9d8e4],[0,0xc9d8e4],[.06,0xb4cde2],[.3,0x7eabd6],[1,0x4379b4]],hemi:[0xdbe8f6,0x8d877a,2.3],sun:[0xfff0d8,3.6],land:0xa9a89f,water:0x4f86a6,park:0x7da05f,tree:0x5c8547,road:0x85878a,hwy:0xb39a72,ctx:0xc3c8cd,night:0,exp:.92}};
const NIGHT={value:1};let light='dusk';
function setLight(w,m){const L=LIGHT[m],c=new THREE.Color(),a=w.dome.geometry.attributes,R=15000*w.Z;for(let i=0;i<a.position.count;i++){const t=a.position.getY(i)/R,k=Math.max(1,L.sky.findIndex(q=>q[0]>=t)),p=L.sky[k-1],q=L.sky[k];c.set(p[1]).lerp(new THREE.Color(q[1]),(t-p[0])/(q[0]-p[0]));a.color.setXYZ(i,c.r,c.g,c.b)}a.color.needsUpdate=true;
 w.scene.background.set(L.haze);w.scene.fog?.color.set(L.haze);w.hemi.color.set(L.hemi[0]);w.hemi.groundColor.set(L.hemi[1]);w.hemi.intensity=L.hemi[2];w.sun.color.set(L.sun[0]);w.sun.intensity=L.sun[1];w.sun.position.set(...(m==='day'?[-1700,2900,2100]:[-2600,1350,1500]));for(const k in w.mats)w.mats[k].color.set(L[k]);NIGHT.value=L.night;renderer.toneMappingExposure=L.exp;renderer.shadowMap.needsUpdate=true}
const areaById=id=>id==='gta'?REGION:DISTRICTS.find(d=>d.id===id);

/* Extrudes flat outlines into one geometry: walls with hard edges, plus roofs */
function extrude(vols){const pos=[],nor=[],col=[];
 for(const {p,h,b,c,t=[1,1,1]} of vols){const C=[c*t[0],c*t[1],c*t[2]];const n=p.length,area=p.reduce((s,q,i)=>{const r=p[(i+1)%n];return s+q[0]*r[1]-r[0]*q[1]},0),P=area<0?[...p].reverse():p;
  for(let i=0;i<n;i++){const [x1,z1]=P[i],[x2,z2]=P[(i+1)%n],l=Math.hypot(x2-x1,z2-z1)||1,nx=(z2-z1)/l,nz=-(x2-x1)/l;
   pos.push(x1,b,z1,x2,h,z2,x2,b,z2,x1,b,z1,x1,h,z1,x2,h,z2);for(let k=0;k<6;k++){nor.push(nx,0,nz);col.push(...C)}}
  const V=P.map(q=>new THREE.Vector2(q[0],q[1]));for(const [i,j,k] of THREE.ShapeUtils.triangulateShape(V,[]))for(const t of [i,k,j]){pos.push(P[t][0],h,P[t][1]);nor.push(0,1,0);col.push(...C)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));return g}

/* Facades: faint floor lines and scattered lit windows, faded out before they shimmer */
function facade(opt,lit){const m=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,...opt});
 m.onBeforeCompile=s=>{s.uniforms.uNight=NIGHT;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;varying vec3 vN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;vN=normal;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;varying vec3 vN;uniform float uNight;float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}')
   .replace('#include <emissivemap_fragment>',`if(abs(vN.y)<.5){float u=dot(vW.xz,vec2(-vN.z,vN.x));vec2 q=vec2(u/3.6,vW.y/3.4),c=floor(q),f=fract(q);float w=max(fwidth(q.x),fwidth(q.y)),k=1.-smoothstep(.25,1.1,w);
    float pane=step(.14,f.x)*step(f.x,.86)*step(.22,f.y)*step(f.y,.84);float on=step(1.-${lit},hs(c+floor(vN.xz*7.)*13.));
    diffuseColor.rgb*=mix(1.,.72+.28*pane,k);totalEmissiveRadiance+=uNight*vec3(1.,.72,.38)*(on*pane*k*.62+${lit}*.22*(1.-k))*(.6+.4*hs(c.yx));}
    #include <emissivemap_fragment>`)};return m}

const worlds=new Map();let renderer; // the renderer and the last few districts are kept between visits
const getJson=f=>fetch(f).then(r=>{if(!r.ok)throw Error(f+' '+r.status);return r.json()});
function shapes(A){return A.region?Promise.resolve([]):A.id==='downtown'?Promise.all([getJson('city3d.json'),getJson('city/downeast.json')]).then(([a,b])=>a.concat(b)):getJson('city/'+A.id+'.json')}
async function buildWorld(A){
 const [city,geo,PK,TR]=await Promise.all([shapes(A),geoData(),parks().catch(()=>[]),transit().catch(()=>({lines:{},st:[]}))]),[LA,LO]=A.o,KX=111320*Math.cos(LA*Math.PI/180),KY=110950,xz=([la,lo])=>[(lo-LO)*KX,-(la-LA)*KY];
 const Z=A.region?16:1,hx=A.region?52000:Math.max(1500,(A.b[1][1]-A.b[0][1])*KX/2),hz=A.region?40000:Math.max(1500,(A.b[1][0]-A.b[0][0])*KY/2);
 if(!renderer){renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25}
 const mats={},mat=(k,o={})=>mats[k]=new THREE.MeshLambertMaterial(o),scene=new THREE.Scene(),HAZE=0x8a6a5c;scene.background=new THREE.Color(HAZE);scene.fog=A.region?null:new THREE.Fog(HAZE,1900,7600);
 // Dusk sky: colour by height above the horizon
 const dome=new THREE.SphereGeometry(15000*Z,48,32),dp=dome.attributes.position;
 dome.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(dp.count*3),3));const sky=new THREE.Mesh(dome,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,fog:false,toneMapped:false,depthWrite:false}));sky.renderOrder=-1;scene.add(sky);
 const hemi=new THREE.HemisphereLight(0xa9bee0,0x3a322c,2.1);scene.add(hemi);
 const sun=new THREE.DirectionalLight(0xffc48c,4.2);sun.position.set(-2600,1350,1500);sun.castShadow=!A.region;Object.assign(sun.shadow.camera,{left:-2700,right:2700,top:2500,bottom:-2500,near:100,far:7000});sun.shadow.mapSize.set(4096,4096);sun.shadow.bias=-.0006;sun.shadow.normalBias=1.5;scene.add(sun);
 const flat=(pts,holes,y,key)=>{const V=a=>a.map(q=>{const [x,z]=xz(q);return new THREE.Vector2(x,-z)}),s=new THREE.Shape(V(pts));s.holes=holes.map(h=>new THREE.Path(V(h)));const m=new THREE.Mesh(new THREE.ShapeGeometry(s),mat(key));m.rotation.x=-Math.PI/2;m.position.y=y;m.receiveShadow=true;scene.add(m)};
 const land=new THREE.Mesh(new THREE.PlaneGeometry(60000*Math.max(1,Z/3),60000*Math.max(1,Z/3)),mat('land'));land.rotation.x=-Math.PI/2;land.position.y=-1.5*Z;land.receiveShadow=true;scene.add(land);
 const shore=geo.find(g=>g.k==='w'),isles=geo.filter(g=>g.k==='i').map(g=>g.p);if(shore)flat([...shore.p,...FARSHORE],isles,-.7*Z,'water');
 // Flat meshes built from strips: streets, and transit lines drawn at ground level even where they run underground
 const lie=(a,m,y)=>{const g=new THREE.BufferGeometry(),n=new Float32Array(a.length);for(let i=1;i<n.length;i+=3)n[i]=1;g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));g.setAttribute('normal',new THREE.BufferAttribute(n,3));const o=new THREE.Mesh(g,m);o.position.y=y;scene.add(o);return o};
 const strip=(a,p,q,w)=>{const dx=q[0]-p[0],dz=q[1]-p[1],l=Math.hypot(dx,dz);if(!l)return;const ux=dx/l,uz=dz/l,e=w*.35,nx=-uz*w/2,nz=ux*w/2,x1=p[0]-ux*e,z1=p[1]-uz*e,x2=q[0]+ux*e,z2=q[1]+uz*e;a.push(x1+nx,0,z1+nz,x2+nx,0,z2+nz,x2-nx,0,z2-nz,x1+nx,0,z1+nz,x2-nx,0,z2-nz,x1-nx,0,z1-nz)};
 const within=([x,z],k)=>Math.abs(x)<hx+k&&Math.abs(z)<hz+k;
 const green=[],spots=[];let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
 for(const {p} of PK){const P=p.map(xz);if(!P.some(q=>within(q,1500)))continue;const V=P.map(q=>new THREE.Vector2(q[0],q[1]));if(V.length>3&&V[0].equals(V.at(-1)))V.pop();if(V.length<3)continue;
  for(const [i,j,k] of THREE.ShapeUtils.triangulateShape(V,[])){green.push(V[i].x,0,V[i].y,V[k].x,0,V[k].y,V[j].x,0,V[j].y);if(A.region)continue;
   const s=Math.abs((V[j].x-V[i].x)*(V[k].y-V[i].y)-(V[k].x-V[i].x)*(V[j].y-V[i].y))/2,n=s/420;for(let c=Math.floor(n)+(rnd()<n%1?1:0);c>0&&spots.length<5200;c--){let u=rnd(),v=rnd();if(u+v>1){u=1-u;v=1-v}spots.push([V[i].x+(V[j].x-V[i].x)*u+(V[k].x-V[i].x)*v,V[i].y+(V[j].y-V[i].y)*u+(V[k].y-V[i].y)*v])}}}
 const nature=[];if(green.length){const g=lie(green,mat('park',{side:THREE.DoubleSide}),-.2*Z);g.receiveShadow=true;nature.push(g)}
 if(spots.length){const t=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),mat('tree',{flatShading:true}),spots.length),M=new THREE.Matrix4();spots.forEach(([x,z],i)=>{const r=3+rnd()*2.6;M.makeScale(r,r*1.25,r);M.setPosition(x,r*1.35,z);t.setMatrixAt(i,M)});t.castShadow=true;scene.add(t);nature.push(t)}
 const lines=[];for(const [k,n,color,fu] of LINES){const solid=[],P=(TR.lines[k]||[]).map(L=>L.map(xz)),w=A.region?420:15;for(const L of P){let run=0;const dash=A.region?1500:70,gap=A.region?900:45;for(let i=1;i<L.length;i++){const a=L[i-1],b=L[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!l||!within(a,4000)&&!within(b,4000))continue;if(!fu){strip(solid,a,b,w);continue}
   for(let s=0;s<l;){const at=run%(dash+gap),left=at<dash?dash-at:dash+gap-at,e=Math.min(l,s+left);if(at<dash){const f=s/l,g=e/l;strip(solid,[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f],[a[0]+(b[0]-a[0])*g,a[1]+(b[1]-a[1])*g],w)}run+=e-s+1e-6;s=e+1e-6}}}
  if(solid.length)lines.push({n,k,fu,mesh:lie(solid,new THREE.MeshBasicMaterial({color,toneMapped:false,side:THREE.DoubleSide}),3.4*Z)})}
 const halts=A.region?[]:[...STATIONS.map(s=>({n:s[0],t:KIND[s[1]],at:[s[2],s[3]],fu:0})),...TR.st.map(s=>({n:s.n,t:'planned',l:s.l,at:s.at,fu:1}))].filter(s=>inBox(A.b,s.at,.3)).map(s=>{const p=xz(s.at),m=new THREE.Mesh(new THREE.CylinderGeometry(20,20,5,28),new THREE.MeshBasicMaterial({color:s.fu?0xffffff:0xf4f2ed,wireframe:!!s.fu,toneMapped:false}));m.position.set(p[0],5,p[1]);scene.add(m);return {...s,mesh:m,p:[p[0],22,p[1]]}});
 const lanes=[],WID={m:26,p:18,s:13,t:9,r:7},road=[],hwy=[];if(!A.region)for(const {k,p} of geo){if(!WID[k])continue;const P=p.map(xz);if(k==='p'||k==='s'||k==='t'){let L=[];for(let i=1;i<P.length;i++){const [a,b]=[P[i-1],P[i]],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(within(a,0)&&within(b,0))for(let s=0;s<l;s+=30)L.push([a[0]+(b[0]-a[0])*s/l,a[1]+(b[1]-a[1])*s/l]);else if(L.length){lanes.push(L);L=[]}}if(L.length>5)lanes.push(L)}
  for(let i=1;i<P.length;i++)if(within(P[i-1],2600)||within(P[i],2600))strip(k==='m'?hwy:road,P[i-1],P[i],WID[k])}
 if(road.length)lie(road,mat('road',{side:THREE.DoubleSide}),.5).receiveShadow=true;if(hwy.length)lie(hwy,mat('hwy',{side:THREE.DoubleSide}),.9).receiveShadow=true;
 const seg={big:[],small:[]};if(A.region)for(const {k,p} of geo){if(!(A.region?'mp':'mpstr').includes(k))continue;const P=p.map(xz);for(let i=1;i<P.length;i++){const [a,b]=[P[i-1],P[i]];if(!A.region&&(Math.abs(a[0])>hx+2600||Math.abs(a[1])>hz+2600||Math.abs(b[0])>hx+2600||Math.abs(b[1])>hz+2600))continue;(k==='m'||k==='p'&&!A.region?seg.big:seg.small).push(a[0],.6*Z,a[1],b[0],.6*Z,b[1])}}
 for(const [a,color] of [[seg.big,0xb07a3c],[seg.small,0x565a5f]]){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));scene.add(new THREE.LineSegments(g,new THREE.LineBasicMaterial({color,transparent:true,opacity:.75})))}

 const plain=[],tagged={};
 for(const [h,b,id,...a] of city){const p=[];let x=0,y=0;for(let i=0;i<a.length;i+=2){x+=a[i];y+=a[i+1];p.push([x/2,-y/2])}const u=(x*31+y*17)&7,v={p,h,b,c:.5+Math.min(h,200)/200*.16+((x*7+y*13)&15)/110,t:h<14?(u<3?[1.06,.93,.82]:[1,.97,.92]):u<2?[1.08,.98,.87]:u<5?[.93,1,1.07]:[1,1,1]};if(id){v.c=.9;(tagged[id]??=[]).push(v)}else plain.push(v)}
 delete tagged['one-bloor']; // only its columns are mapped, which would leave the tower on stilts
 // Upcoming sites: hide whatever is mapped there now, so the new tower stands alone
 const T=TOWERS.filter(d=>A.region?d.h:A.hoods.includes(d.hood)),sites=T.filter(d=>!tagged[d.id]).map(d=>xz(d.at));
 const mid=v=>[v.p.reduce((s,q)=>s+q[0],0)/v.p.length,v.p.reduce((s,q)=>s+q[1],0)/v.p.length];
 const context=new THREE.Mesh(extrude(plain.filter(v=>{const [cx,cz]=mid(v);return v.b>0||v.h>70||!sites.some(s=>Math.hypot(s[0]-cx,s[1]-cz)<20)})),mats.ctx=facade({color:0x8d97a6},'.16'));
 context.castShadow=context.receiveShadow=true;scene.add(context);
 const cn=new THREE.Mesh(extrude(tagged['cn-tower']||[]),new THREE.MeshLambertMaterial({color:0xd4d8dc,side:THREE.DoubleSide}));cn.castShadow=true;scene.add(cn);
 // Simple block turned to the local street grid. shortcut: published heights only, swap in real footprints when they are mapped
 const turn=(cx,cz,w,l,b,h)=>{const t=-A.rot*Math.PI/180,c=Math.cos(t),s=Math.sin(t);return [{b,h,c:.9,p:[[-w,-l],[w,-l],[w,l],[-w,l]].map(([x,z])=>[cx+x*c-z*s,cz+x*s+z*c])}]};
 const block=d=>{const [cx,cz]=xz(d.at);return A.region?turn(cx,cz,WIDE,WIDE,0,d.h*TALL):!d.h?turn(cx,cz,24,24,0,5):turn(cx,cz,d.group==='Office'?22:17,d.group==='Office'?24:20,0,d.h)};
 const items=T.map(d=>{const g=extrude(tagged[d.id]||block(d)),up=d.s!==DONE_S,k=KEY(d),color=TINT[k];
  const solid=A.region?new THREE.MeshLambertMaterial({color,vertexColors:true}):facade({color},up?'.10':'.2'),ghost=new THREE.MeshLambertMaterial({color,transparent:true,opacity:d.s===BUILD_S?.38:.24,depthWrite:false,side:THREE.DoubleSide});
  const mesh=new THREE.Mesh(g,solid);mesh.userData.d=d;mesh.receiveShadow=!A.region;scene.add(mesh);
  const edge=new THREE.LineSegments(new THREE.EdgesGeometry(g,30),k==='C'||k==='A'?new THREE.LineBasicMaterial({color}):new THREE.LineDashedMaterial({color,dashSize:9*Z,gapSize:7*Z}));edge.computeLineDistances();scene.add(edge);
  return {d,mesh,edge,solid,ghost,real:!!tagged[d.id]}});
 const camera=new THREE.PerspectiveCamera(38,1,10*Z,24000*Z),controls=new OrbitControls(camera,renderer.domElement);
 Object.assign(controls,{enableDamping:!matchMedia('(prefers-reduced-motion:reduce)').matches,dampingFactor:.08,minDistance:A.region?9000:220,maxDistance:A.region?150000:9000,maxPolarAngle:1.5,zoomToCursor:true,screenSpacePanning:false});
 controls.addEventListener('change',()=>{const t=controls.target;t.x=Math.max(-hx-900,Math.min(hx+900,t.x));t.z=Math.max(-hz-900,Math.min(hz+900,t.z));t.y=Math.max(-130*Z,Math.min(300*Z,t.y))});
 // Opening views: aimed at the middle of the tracked towers, far enough back to hold them all
 // The opening view frames the densest cluster of towers; the rest of the district is a drag away
 const all=items.map(i=>xz(i.d.at)),nearTo=p=>all.filter(q=>Math.hypot(p[0]-q[0],p[1]-q[1])<900),P=all.map(nearTo).sort((a,b)=>b.length-a.length)[0]||[],avg=k=>P.reduce((s,p)=>s+p[k],0)/(P.length||1),cx=avg(0),cz=avg(1),far=Math.max(1300,...P.map(p=>Math.hypot(p[0]-cx,p[1]-cz)*1.5+800));
 const views=A.region?{south:[[4000,24000,47000],[-1500,0,3500]],north:[[-9000,30000,-60000],[-1500,0,-3000]],top:[[-1500,92000,1000],[-1500,0,0]]}:A.id==='downtown'?{south:[[700,300,2750],[-120,190,0]],north:[[700,560,-3300],[-60,120,-500]],top:[[100,4300,650],[100,0,600]]}
  :{south:[[cx+far*.28,far*.36,cz+far*.95],[cx,60,cz]],north:[[cx+far*.28,far*.42,cz-far*.95],[cx,60,cz]],top:[[cx,far*1.7,cz+40],[cx,0,cz]]};
 // Eye level: stand on the nearest mapped street and look along it
 const street=f=>{let best=null;for(const L of lanes)L.forEach((p,i)=>{const d=Math.hypot(p[0]-f[0],p[1]-f[1]);if(!best||d<best.d)best={d,L,i}});if(!best)return null;const {L,i}=best,back=i>=8?i-8:i+8<L.length?i+8:i>L.length/2?0:L.length-1;return [[L[back][0],5,L[back][1]],[L[i][0],30,L[i][1]]]};
 return {A,scene,camera,controls,context,cn,items,views,xz,Z,dome:sky,hemi,sun,mats,nature,lines,halts,street,mid:[cx,cz]}}
function getWorld(A){if(!worlds.has(A.id)){const p=buildWorld(A);worlds.set(A.id,p);p.catch(()=>worlds.delete(A.id));
  if(worlds.size>4){const [k,old]=worlds.entries().next().value;worlds.delete(k);old.then(w=>{w.controls.dispose();w.scene.traverse(m=>{m.geometry?.dispose();[m.material].flat().forEach(x=>x?.dispose?.())})}).catch(()=>{})}}
 return worlds.get(A.id)}

export function openExplorer(el,o){let dead=false,off=()=>{},turn=0;if(o.light)light=o.light;
 const start=TOWERS.find(d=>d.id===o.tower);
 const open=(id,tower)=>{const A=areaById(id)||DISTRICTS[0],me=++turn;off();off=()=>{};el.innerHTML=`<div class="wait" role="status"><h1>Building ${A.n}</h1><p class="soft">Loading building shapes…</p></div>`;
  if(!o.embed)history.replaceState(null,'','#/skyline?area='+A.id+(tower?'&tower='+tower:o.year?'&year='+o.year+(o.compare?'&compare='+o.compare:''):''));
  getWorld(A).then(w=>{if(!dead&&me===turn){off=run(w,el,{...o,tower,open});o.ready?.()}}).catch(e=>{console.error(e);if(!dead&&me===turn)el.innerHTML='<div class="wait"><h1>The 3D model could not start</h1><p>Your browser may have 3D graphics turned off, or the connection dropped. The map shows the same towers.</p><a class="btn go" href="#/map">Open the map</a></div>'})};
 open(start?districtOf(start).id:o.area,o.tower);
 return {year:y=>off.year?.(y),destroy(){dead=true;off()}}}

const layer=d=>d.s===DONE_S?'done':d.s===BUILD_S?'build':d.s===OK_S?'ok':'plan';
function run(w,el,o){const {A,scene,camera,controls,items,views,xz,Z}=w,canvas=renderer.domElement,still=matchMedia('(prefers-reduced-motion:reduce)').matches;
 let year=YEARS.includes(o.year)?o.year:2026,sel=null,hov=null,raf=0,fly=null;const on={ctx:true,done:true,build:true,ok:true,plan:true,transit:!o.hero,park:true},fil={h:0,type:''};controls.enabled=true;controls.enableZoom=!o.embed;let cmp=o.compare?{y:o.compare,x:.5}:null,low=false;if(cmp&&!YEARS.includes(o.year))year=2040;if(o.hero)light='dusk';setLight(w,light);renderer.setPixelRatio(Math.min(devicePixelRatio,o.hero?1.5:2));canvas.style.touchAction=o.embed?'pan-y':'none';
 const opt=items.slice().sort((a,b)=>a.d.n.localeCompare(b.d.n,'en',{numeric:true})).map(i=>`<option value="${i.d.id}">${i.d.n}</option>`).join('');
 const groups=[...new Set(DISTRICTS.map(d=>d.c))],count=k=>items.filter(i=>layer(i.d)===k).length,types=[...new Set(items.map(i=>i.d.group))].sort();
 el.innerHTML=`<div class="ttl"><h1>${A.region?'The whole GTA in 3D':A.n+' in 3D'}</h1><label class="area"><span>Area</span><select id="area" aria-label="Area"><option value="gta">Whole GTA</option>${groups.map(c=>`<optgroup label="${c}">${DISTRICTS.filter(d=>d.c===c).map(d=>`<option value="${d.id}">${d.n}</option>`).join('')}</optgroup>`).join('')}</select></label>
<p>${A.region?`Heights are drawn ${TALL} times taller and towers much wider than life, so they show at this distance. Choose a label to go there at true scale. Projects without a published height are left out here.`:'Drag to turn, scroll or pinch to zoom, right-drag or use two fingers to move. Select a tower for details.'}</p></div>
<details class="layers" ${innerWidth>900&&!o.embed?'open':''}><summary>Filters and views</summary><div>${[['build','C','Under construction'],['ok','A','Approved'],['plan','P','Proposed'],['done','F','Completed'],...(A.region?[]:[['ctx','','Other buildings']]),['transit','','Transit lines'],['park','',A.region?'Parks':'Parks and trees']].map(([k,c,t])=>`<label><input type="checkbox" data-l="${k}" checked><span class="${c?'st '+c:''}">${t}</span>${c?`<small>${count(k)}</small>`:''}</label>`).join('')}
<div class="pair"><label class="col">Height<select id="fh"><option value="0">Any</option><option value="100">100 m+</option><option value="150">150 m+</option><option value="200">200 m+</option><option value="300">300 m+</option></select></label><label class="col">Type<select id="ft"><option value="">Any</option>${types.map(t=>`<option>${t}</option>`).join('')}</select></label></div>
<label class="col">Find a tower<select id="fly"><option value="">Choose one</option>${opt}</select></label><div class="cams"><button data-v="south">South</button><button data-v="north">North</button><button data-v="top">Above</button>${A.region?'':'<button data-v="street">Street</button>'}<button id="lit">Daylight</button></div></div></details>
<div class="split" hidden><i></i><button role="slider" aria-label="Divider between the two years" aria-valuemin="5" aria-valuemax="95"></button><label class="sl"><span class="vh">Year on the left</span><select>${YEARS.map(y=>`<option>${y}</option>`).join('')}</select></label><b class="sr"></b></div>
<div class="tags"></div>
<aside class="pick" hidden aria-live="polite"></aside>
<div class="time"><output for="yr"></output><input type="range" id="yr" min="0" max="3" step="1" aria-label="Year"><div class="ticks">${YEARS.map(y=>`<button class="num" data-y="${y}">${y}</button>`).join('')}</div><button class="link" id="cmp" aria-pressed="false">Compare two years side by side</button></div>`;
 el.classList.toggle('emb',!!o.embed);el.classList.toggle('bare',!!o.hero);
 el.querySelector('#area').value=A.id;el.querySelector('#area').addEventListener('change',e=>o.open(e.target.value));
 el.prepend(canvas);canvas.setAttribute('role','img');canvas.setAttribute('aria-label',`3D model of ${A.n}. Use Find a tower to choose a building by name.`);
 const $=s=>el.querySelector(s),pick=$('.pick'),slider=$('#yr');
 const draw=()=>{raf=0;if(fly){const t=Math.min(1,(performance.now()-fly.t0)/fly.ms),e=t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;camera.position.lerpVectors(fly.p0,fly.p1,e);controls.target.lerpVectors(fly.a0,fly.a1,e);if(t>=1)fly=null}
  if(drift){const t=(performance.now()-drift)/1000,a=Math.sin(t/14)*.2;camera.position.set(base.x*Math.cos(a)-base.z*Math.sin(a),base.y,base.x*Math.sin(a)+base.z*Math.cos(a)).add(controls.target)}
  controls.update();if(low&&camera.position.y<3)camera.position.y=3;paint();place();if(fly||drift&&live)ask()},ask=()=>{raf||=requestAnimationFrame(draw)};
 let drift=0,live=true;const base=new THREE.Vector3();
 // Two years at once: the same view drawn twice, each half clipped. Shadows follow the earlier year.
 const paint=()=>{if(!cmp){renderer.setScissorTest(false);return renderer.render(scene,camera)}const W=el.clientWidth,H=el.clientHeight,x=Math.round(W*cmp.x);renderer.setScissorTest(true);state(cmp.y);renderer.setScissor(0,0,x,H);renderer.render(scene,camera);state(year);renderer.setScissor(x,0,W-x,H);renderer.render(scene,camera);renderer.setScissorTest(false)};
 const go=(p,a,eye)=>{low=!!eye;controls.minDistance=low?15:A.region?9000:220;controls.maxPolarAngle=low?1.95:1.5;fly={p0:camera.position.clone(),p1:new THREE.Vector3(...p),a0:controls.target.clone(),a1:new THREE.Vector3(...a),t0:performance.now(),ms:still?1:1300};ask()};

 // Region labels: one button per district, hidden where they would collide
 const box=$('.tags'),v3=new THREE.Vector3(),tags=!A.region?[]:DISTRICTS.map(d=>{const L=items.filter(i=>d.hoods.includes(i.d.hood)),b=document.createElement('button');b.textContent=d.n.replace(/ Toronto$|,.*| and .*/,'')+(L.length?' '+L.length:'');b.addEventListener('click',()=>o.open(d.id));box.append(b);const p=xz(d.o);return {b,show:()=>true,n:L.length,p:[p[0],Math.max(0,...L.map(i=>i.d.h||0))*TALL+900,p[1]]}}).sort((a,b)=>b.n-a.n);
 if(!o.hero)for(const h of w.halts){const b=document.createElement('span');b.textContent=h.n+(h.fu?' (planned)':'');b.className=h.fu?'fu':'';box.append(b);tags.push({b,p:h.p,show:()=>h.mesh.visible})}
 function place(){if(!tags.length)return;const W=el.clientWidth,H=el.clientHeight,used=[];for(const t of tags){v3.set(...t.p).project(camera);const x=(v3.x+1)/2*W,y=(1-v3.y)/2*H,w=t.b.textContent.length*7.6+26,r=[x-w/2,y-34,x+w/2,y];const ok=t.show()&&v3.z<1&&r[0]>4&&r[2]<W-4&&r[1]>70&&r[3]<H-150&&!used.some(q=>r[0]<q[2]&&r[2]>q[0]&&r[1]<q[3]&&r[3]>q[1]);if(ok)used.push(r);t.b.style.cssText=ok?`transform:translate(${x-w/2}px,${y-34}px);width:${w}px`:'display:none'}}
 const openBy=(l,y)=>!l.fu||y>=(l.k==='wert'?2040:2030);
 function state(year){for(const l of w.lines)l.mesh.visible=on.transit&&openBy(l,year);for(const h of w.halts)h.mesh.visible=on.transit&&(!h.fu||year>=2030);
  for(const i of items){const v=on[layer(i.d)]&&(!fil.h||i.d.h>=fil.h)&&(!fil.type||i.d.group===fil.type)?look(i.d,year):'';i.now=v;i.mesh.visible=!!v;i.edge.visible=v==='ghost';i.mesh.material=v==='ghost'?i.ghost:i.solid;i.mesh.castShadow=(cmp?look(i.d,cmp.y):v)==='solid'&&!!v;i.mesh.renderOrder=v==='ghost'?2:0;
   const hot=i===sel?.42:i===hov?.2:0;i.solid.emissive.set(TINT[KEY(i.d)]).multiplyScalar(hot);i.ghost.emissive.copy(i.solid.emissive)}}
 function apply(){if(!o.embed&&!o.tower)history.replaceState(null,'','#/skyline?area='+A.id+'&year='+year+(cmp?'&compare='+cmp.y:''));state(year);w.nature.forEach(m=>m.visible=on.park);for(const i of items)i.ghost.opacity=(i.d.s===BUILD_S?.38:.24)*(light==='day'?1.8:1);
  w.context.visible=on.ctx;renderer.shadowMap.needsUpdate=true;
  const n=k=>items.filter(i=>i.now===k&&i.d.s!==DONE_S).length;$('.time output').innerHTML=`${NOTE[year]} <span class="soft">${n('solid')} at full height, ${n('ghost')} see-through.${on.transit&&year>2026&&w.lines.some(l=>l.fu)?' Dashed lines are planned or being built. Most have no confirmed opening year.':''}</span>`;
  $('.split').hidden=!cmp;$('#cmp').setAttribute('aria-pressed',!!cmp);$('#cmp').textContent=cmp?'Stop comparing':'Compare two years side by side';if(cmp){$('.split').style.setProperty('--x',cmp.x*100+'%');$('.split select').value=cmp.y;$('.split .sr').textContent=year;$('.split button').setAttribute('aria-valuenow',Math.round(cmp.x*100))}
  $('#lit').textContent=light==='day'?'Dusk':'Daylight';
  slider.value=YEARS.indexOf(year);slider.setAttribute('aria-valuetext',year);el.querySelectorAll('[data-y]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.y===year));ask()}
 function choose(i,move){sel=i;$('#fly').value=i?i.d.id:'';pick.hidden=!i;if(i){const d=i.d;
   if(!i.now){fil.h=0;fil.type='';$('#fh').value=0;$('#ft').value='';if(!look(d,year))year=YEARS.find(y=>look(d,y))||2040;on[layer(d)]=true;$(`[data-l=${layer(d)}]`).checked=true}
   pick.innerHTML=`<button class="x" aria-label="Close">×</button>${d.ph?`<img src="img/${d.ph}.jpg" alt="${d.phCap||d.n}">`:''}<div>${d.phCap?`<p class="cap" style="margin:0 0 6px">${d.phCap}</p>`:''}<h2 style="font-size:23px;margin-bottom:4px">${d.n}</h2>${o.size(d)}<br>${o.status(d)}<br><span class="soft">${o.due(d)}</span><p>${A.region?'':!d.h?'The height in metres is not published, so only the site is marked.':i.real?'Shape from OpenStreetMap.':d.tw>1?`Simplified block for the tallest of ${d.tw} buildings. The others are not drawn.`:'Simplified block: the height is right, the shape is not.'}</p>${A.region?`<button class="btn" data-near>See it at true scale</button> `:''}<a class="btn go" href="#/tower/${d.id}">Open full profile</a></div>`;
   if(move){i.mesh.geometry.computeBoundingSphere();const c=i.mesh.geometry.boundingSphere.center,small=el.clientWidth<900,H=(d.h||40)*(A.region?TALL:1),r=Math.max(620*Z,H*3.4)*(small?1.35:1),v=new THREE.Vector3(camera.position.x-c.x,0,camera.position.z-c.z);if(v.length()<1)v.set(.4,0,1);v.normalize().multiplyScalar(r);go([c.x+v.x,H*.95+120*Z,c.z+v.z],[c.x,H*(small?-.35:.45),c.z])}}
  apply()}
 // Picking
 const ray=new THREE.Raycaster(),pt=new THREE.Vector2(),hit=e=>{const b=canvas.getBoundingClientRect();if(cmp)state((e.clientX-b.left)/b.width<cmp.x?cmp.y:year);pt.set((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1);ray.setFromCamera(pt,camera);const h=ray.intersectObjects(items.filter(i=>i.mesh.visible).map(i=>i.mesh))[0];return h&&items.find(i=>i.mesh===h.object)};
 const tip=document.getElementById('tip'),ac=new AbortController(),S={signal:ac.signal};let down=null;
 canvas.addEventListener('pointerdown',e=>{drift=0;if(!o.hero)controls.enableZoom=true;down=[e.clientX,e.clientY];fly=null},S);
 canvas.addEventListener('pointerup',e=>{if(down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])<6){const i=hit(e);if(i||sel)choose(i||null)}down=null},S);
 canvas.addEventListener('pointermove',e=>{if(e.pointerType==='touch'||e.buttons)return;const i=hit(e);canvas.style.cursor=i?'pointer':'';if(i!==hov){hov=i;apply()}
  requestAnimationFrame(()=>{if(!i||dead)return;tip.innerHTML=`<b>${i.d.n}</b><em>${o.size(i.d)}</em>${i.d.top?'Topped out':i.d.s}. ${o.due(i.d)}`;tip.hidden=false;tip.style.left=Math.min(e.clientX+18,innerWidth-310)+'px';tip.style.top=Math.min(e.clientY+18,innerHeight-120)+'px'})},S);
 let dead=false;canvas.addEventListener('pointerleave',()=>{if(o.embed)controls.enableZoom=false;if(hov){hov=null;apply()}},S);
 $('#lit').addEventListener('click',()=>{light=light==='day'?'dusk':'day';setLight(w,light);apply()},S);
 $('#cmp').addEventListener('click',()=>{cmp=cmp?null:{y:2026,x:.5};if(cmp&&year===2026)year=2040;apply()},S);
 const bar=$('.split button'),slide=x=>{cmp.x=Math.max(.05,Math.min(.95,x));apply()};$('.split select').addEventListener('change',e=>{cmp.y=+e.target.value;apply()},S);
 bar.addEventListener('pointerdown',e=>{bar.setPointerCapture(e.pointerId);e.preventDefault();bar.focus()},S);bar.addEventListener('pointermove',e=>{if(bar.hasPointerCapture(e.pointerId)){const b=el.getBoundingClientRect();slide((e.clientX-b.left)/b.width)}},S);
 bar.addEventListener('keydown',e=>{const k={ArrowLeft:-.03,ArrowRight:.03}[e.key];if(k){e.preventDefault();slide(cmp.x+k)}},S);canvas.addEventListener('wheel',()=>{fly=null},{...S,passive:true});
 el.addEventListener('click',e=>{const v=e.target.closest('[data-v]'),y=e.target.closest('[data-y]');if(e.target.closest('[data-near]')&&sel)return o.open(districtOf(sel.d).id,sel.d.id);if(v){if(v.dataset.v==='street'){const f=sel?xz(sel.d.at):w.mid,s=w.street(f);if(s)go(...s,true)}else go(...views[v.dataset.v])}if(y){year=+y.dataset.y;apply()}if(e.target.closest('.x'))choose(null)},S);
 slider.addEventListener('input',()=>{year=YEARS[slider.value];apply()},S);for(const [id,k] of [['#fh','h'],['#ft','type']])$(id).addEventListener('change',e=>{fil[k]=k==='h'?+e.target.value:e.target.value;apply()},S);
 $('#fly').addEventListener('change',e=>choose(items.find(i=>i.d.id===e.target.value)||null,true),S);
 el.querySelectorAll('[data-l]').forEach(c=>c.addEventListener('change',()=>{on[c.dataset.l]=c.checked;if(sel&&!on[layer(sel.d)])choose(null);else apply()},S));
 controls.addEventListener('change',ask);
 const size=()=>{const W=el.clientWidth,H=el.clientHeight;if(!W||!H)return;renderer.setSize(W,H,false);camera.aspect=W/H;camera.fov=W<H?56:38;camera.updateProjectionMatrix();ask()},ro=new ResizeObserver(size);ro.observe(el);size();
 camera.position.set(...views.south[0]);controls.target.set(...views.south[1]);controls.minDistance=A.region?9000:220;controls.maxPolarAngle=1.5;if(o.embed&&!A.region&&A.id!=='downtown')camera.position.sub(controls.target).multiplyScalar(.8).add(controls.target);if(camera.aspect<1){camera.position.sub(controls.target).multiplyScalar(1.35).add(controls.target)}apply();
 const start=items.find(i=>i.d.id===o.tower);if(o.hero){camera.position.set(-520,300,3150);controls.target.set(170,430,-100);base.copy(camera.position).sub(controls.target);if(!still)drift=performance.now()}
 else if(start)choose(start,true);else if(!still&&!A.region){const p=camera.position.toArray(),t=controls.target.toArray();camera.position.set(p[0]*1.5+300,p[1]*1.6+350,p[2]*1.3);go(p,t)}
 const io=new IntersectionObserver(e=>{live=e[0].isIntersecting;if(live)ask()});io.observe(el);
 const end=()=>{dead=true;live=false;io.disconnect();renderer.setScissorTest(false);controls.enabled=false;ac.abort();ro.disconnect();controls.removeEventListener('change',ask);cancelAnimationFrame(raf);tip.hidden=true};end.year=y=>{year=y;apply()};return end}
