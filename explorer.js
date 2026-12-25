// 3D skyline: one continuous, true-scale model of the GTA. Tall buildings load at once; houses stream in around the viewer.
// Units are metres from downtown Toronto; x is east, z is south. Loaded only when a page needs it.
import * as THREE from 'three';
import {TOWERS,DONE_S,BUILD_S,OK_S,YEARS,look,STATIONS,KIND} from './data.js';
import {DISTRICTS,districtOf} from './districts.js';
import {geoData,FARSHORE} from './map.js';
import {parks,transit} from './kit.js';
import {LINES,byLine} from './infra.js';
import {source,VERIFIED,picks,info} from './core.js';

const LAST=Math.max(...TOWERS.filter(d=>d.s!==DONE_S&&d.y).map(d=>d.y));
// What the current year view means. Dates come only from sources, and the view says so when nothing is published.
const note=y=>y===2026?'<b>Today.</b> See-through amber towers are under construction, drawn at their planned height.':`<b>${y}, from published estimates.</b> ${y>LAST?`No project we track publishes a year after ${LAST}, so this looks the same as ${LAST}.`:'Dates often slip.'}`;
const TINT={F:0xc3d2ea,C:0xf0a13a,A:0x3fc4a2,P:0xb98ae6},KEY=d=>d.s===DONE_S?'F':d.s===BUILD_S?'C':d.s===OK_S?'A':'P';
const LA=43.6532,LO=-79.3832,KX=111320*Math.cos(LA*Math.PI/180),KY=110950,xz=([la,lo])=>[(lo-LO)*KX,-(la-LA)*KY],geoAt=(x,z)=>[LA-z/KY,LO+x/KX];
const TILE=4000,EDGE={x0:-44000,x1:38500,z0:-31500,z1:40500},MAP={x:-46000,z:-32000,w:86000,h:74000},SKYR=15000;
/* Three times of day. Colours are ours; only shapes, heights and positions come from data. */
const LIGHT={dusk:{haze:0x8f7480,sky:[[-1,0x8f7480],[.03,0x8f7480],[.085,0xc98f70],[.11,0x9a7588],[.28,0x40507c],[1,0x131f3c]],hemi:[0x9fb4e0,0x37303a,1.9],sun:[0xffb878,4.4],land:0x3a3b3e,water:0x2a3d50,park:0x35503a,tree:0x47694a,road:0x54575c,hwy:0x8a6a48,ctx:0x8d97a6,night:.8,exp:1.2,at:[-2600,1350,1500]},
 night:{haze:0x1a2440,sky:[[-1,0x1a2440],[0,0x243153],[.06,0x1e2a4a],[.22,0x111b35],[1,0x060b18]],hemi:[0x7088bd,0x161a24,1.7],sun:[0xa8bcff,1.3],land:0x21262f,water:0x14253d,park:0x1c3226,tree:0x284031,road:0x333843,hwy:0x5e4a35,ctx:0x66728a,night:1.45,exp:1.22,at:[-2600,1350,1500]},
 day:{haze:0xc9d8e4,sky:[[-1,0xc9d8e4],[0,0xc9d8e4],[.06,0xb4cde2],[.3,0x7eabd6],[1,0x4379b4]],hemi:[0xdbe8f6,0x8d877a,2.3],sun:[0xfff0d8,3.6],land:0xb4b6b3,water:0x4f86a6,park:0x86a968,tree:0x5c8547,road:0x8e9195,hwy:0xb39a72,ctx:0xcdd2d8,night:0,exp:.92,at:[-1700,2900,2100]}};
const NIGHT={value:1},HAZE_U={value:new THREE.Color()},SKY_U={value:new THREE.Color()},TIME={value:0},GMAP={value:null};let light='day';
const c1=new THREE.Color(),c2=new THREE.Color(),skyAt=(L,t,c)=>{const k=Math.max(1,L.sky.findIndex(q=>q[0]>=t)),p=L.sky[k-1],q=L.sky[k];return c.set(p[1]).lerp(c2.set(q[1]),(t-p[0])/(q[0]-p[0]))};
// k blends from one time of day to the next. Shadows are redrawn only when the sun has moved.
function setLight(w,m,to=m,k=0){const A=LIGHT[m],B=LIGHT[to],mix=(a,b)=>c1.set(a).lerp(c2.set(b),k),n=(a,b)=>a+(b-a)*k,a=w.dome.geometry.attributes,t2=new THREE.Color();
 for(let i=0,y0=NaN;i<a.position.count;i++){const y=a.position.getY(i);if(y!==y0){y0=y;skyAt(A,y/SKYR,c1);if(k)c1.lerp(skyAt(B,y/SKYR,t2),k)}a.color.setXYZ(i,c1.r,c1.g,c1.b)}a.color.needsUpdate=true;
 HAZE_U.value.copy(mix(A.haze,B.haze));SKY_U.value.copy(mix(A.sky.at(-2)[1],B.sky.at(-2)[1]));w.scene.background.copy(HAZE_U.value);w.scene.fog.color.copy(HAZE_U.value);
 w.hemi.color.copy(mix(A.hemi[0],B.hemi[0]));w.hemi.groundColor.copy(mix(A.hemi[1],B.hemi[1]));w.hemi.intensity=n(A.hemi[2],B.hemi[2]);w.sun.color.copy(mix(A.sun[0],B.sun[0]));w.sun.intensity=n(A.sun[1],B.sun[1]);
 for(const q in w.mats)w.mats[q].color.copy(mix(A[q],B[q]));NIGHT.value=n(A.night,B.night);renderer.toneMappingExposure=n(A.exp,B.exp);
 const s=(k<.5?A:B).at;if(w.sunAt!==s){w.sunAt=s;w.aim()}}

/* Extrudes flat outlines into one geometry: walls with hard edges, plus roofs */
function extrude(vols){const pos=[],nor=[],col=[],sd=[];
 for(const {p,h,b,c,t=[1,1,1],s} of vols){const C=[c*t[0],c*t[1],c*t[2]],S=s??Math.abs(Math.sin(p[0][0]*12.9898+p[0][1]*78.233)*43758.5453)%1;const n=p.length,area=p.reduce((s,q,i)=>{const r=p[(i+1)%n];return s+q[0]*r[1]-r[0]*q[1]},0),P=area<0?[...p].reverse():p;
  for(let i=0;i<n;i++){const [x1,z1]=P[i],[x2,z2]=P[(i+1)%n],l=Math.hypot(x2-x1,z2-z1)||1,nx=(z2-z1)/l,nz=-(x2-x1)/l;
   pos.push(x1,b,z1,x2,h,z2,x2,b,z2,x1,b,z1,x1,h,z1,x2,h,z2);for(let k=0;k<6;k++){nor.push(nx,0,nz);col.push(C[0],C[1],C[2]);sd.push(S)}}
  const V=P.map(q=>new THREE.Vector2(q[0],q[1]));for(const [i,j,k] of THREE.ShapeUtils.triangulateShape(V,[]))for(const t of [i,k,j]){pos.push(P[t][0],h,P[t][1]);nor.push(0,1,0);col.push(C[0],C[1],C[2]);sd.push(S)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(Int8Array.from(nor,v=>Math.round(v*127)),3,true));g.setAttribute('color',new THREE.BufferAttribute(Uint8Array.from(col,v=>Math.min(255,Math.round(v*255))),3,true));g.setAttribute('aS',new THREE.Float32BufferAttribute(sd,1));return g}

/* Facades: glass or punched windows, lit rooms, sky reflections and darker street canyons, all in one shader pass */
const patch=(m,frag,seed)=>{m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uNight:NIGHT,uHaze:HAZE_U,uSky:SKY_U,uTime:TIME});
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;varying vec3 vN;'+(seed?'attribute float aS;varying float vS;':'')).replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\nmat3 iM=mat3(instanceMatrix);vW=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;vN=normalize(mat3(modelMatrix)*(iM*(normal/vec3(dot(iM[0],iM[0]),dot(iM[1],iM[1]),dot(iM[2],iM[2])))));\n#else\nvW=(modelMatrix*vec4(position,1.)).xyz;vN=normalize(mat3(modelMatrix)*normal);\n#endif\n'+(seed?'vS=aS;':''));
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;varying vec3 vN;'+(seed?'varying float vS;':'')+'uniform float uNight,uTime;uniform vec3 uHaze,uSky;float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}').replace('#include <emissivemap_fragment>',frag+'\n#include <emissivemap_fragment>')};return m};
const facade=(opt,lit)=>patch(new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,...opt}),`{vec3 V=normalize(cameraPosition-vW);if(abs(vN.y)<.5){float gl=step(.42,vS),u=dot(vW.xz,vec2(-vN.z,vN.x));vec2 sz=mix(vec2(4.2,3.4),vec2(2.1,3.7),gl),q=vec2(u/sz.x,vW.y/sz.y),c=floor(q),f=fract(q);float w=max(fwidth(q.x),fwidth(q.y)),k=1.-smoothstep(.25,1.1,w);
 float pane=mix(step(.2,f.x)*step(f.x,.8)*step(.24,f.y)*step(f.y,.8),step(.07,f.x)*step(.17,f.y),gl);vec2 room=vec2(floor(c.x/mix(1.,3.,gl)),c.y);float on=step(1.-${lit}*(.55+vS*.9),hs(room+floor(vN.xz*7.+.37)*13.+floor(vS*991.+.5)));
 float fr=pow(1.-abs(dot(V,vN)),3.);vec3 rf=mix(uHaze,uSky,clamp(reflect(-V,vN).y*1.3+.3,0.,1.));
 diffuseColor.rgb*=mix(1.,.62+.38*(1.-pane),k*.75)*(.55+.45*smoothstep(0.,34.,vW.y));
 totalEmissiveRadiance+=rf*mix(.5,pane,k)*(gl*.16+.05+fr*(.2+gl*.45));
 totalEmissiveRadiance+=uNight*mix(vec3(1.,.7,.36),vec3(.82,.9,1.),step(.78,vS))*(on*pane*k*.7+${lit}*.2*(1.-k))*(.55+.45*hs(c.yx));}
 else diffuseColor.rgb*=.72+.2*vS;}`,1);
// Plans that do not exist yet: thin floor plates of light instead of walls
const plan=opt=>patch(new THREE.MeshLambertMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,...opt}),`{float q=vW.y/10.2,w=fwidth(q),ln=step(.7,fract(q)),k=1.-smoothstep(.2,.8,w);float fr=pow(1.-abs(dot(normalize(cameraPosition-vW),vN)),2.);
 diffuseColor.a*=mix(.95,.45+1.5*ln,k)*(.8+.9*fr);totalEmissiveRadiance+=diffuseColor.rgb*(.16+.16*uNight);}`);
const lake=()=>patch(new THREE.MeshLambertMaterial(),`{vec3 V=normalize(cameraPosition-vW);float d=length(cameraPosition-vW),r=sin(vW.x*.019+uTime*.45)*sin(vW.z*.031-uTime*.38)+.6*sin(vW.x*.083+vW.z*.061+uTime*.9)*(1.-smoothstep(900.,3200.,d));float fr=pow(1.-clamp(V.y,0.,1.),3.);
 diffuseColor.rgb*=.94+.07*r;totalEmissiveRadiance+=mix(uSky,uHaze,.35+.5*fr)*fr*(.42+.1*r);}`);

const glow=(o,frag)=>new THREE.ShaderMaterial({uniforms:{uTime:TIME,uNight:NIGHT},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:o,fragmentShader:'uniform float uNight,uTime;varying vec3 vC;varying float vA;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(vC,vA*uNight*smoothstep(.5,.05,d)'+frag+');}'});
const cars=segs=>{const a=[],b=[],c=[],ph=[];let i=0;for(const [p,q,w] of segs){const l=Math.hypot(q[0]-p[0],q[1]-p[1]);if(l<25)continue;const n=Math.min(6,Math.max(1,Math.round(l/70))),ox=-(q[1]-p[1])/l*w*.22,oz=(q[0]-p[0])/l*w*.22;for(let k=0;k<n&&i<9000;k++,i++){const f=k%2,s=f?1:-1,[u,v]=f?[p,q]:[q,p];a.push(u[0]+ox*s,3,u[1]+oz*s);b.push(v[0]+ox*s,3,v[1]+oz*s);c.push(...(f?[1,.86,.62]:[1,.2,.12]));ph.push((k+Math.abs(Math.sin(i*7.3)))/n,l)}}
 const g=new THREE.BufferGeometry();for(const [k,v,n] of [['position',a,3],['b',b,3],['color',c,3],['ph',ph,2]])g.setAttribute(k,new THREE.Float32BufferAttribute(v,n));const m=new THREE.Points(g,glow('uniform float uTime;attribute vec3 b,color;attribute vec2 ph;varying vec3 vC;varying float vA;void main(){vec4 v=modelViewMatrix*vec4(mix(position,b,fract(ph.x+uTime*13./ph.y)),1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(3600./-v.z,1.3,7.);vA=1.-smoothstep(2500.,6500.,-v.z);vC=color;}',''));m.frustumCulled=false;return m};
const beacons=P=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P.flat(),3));const m=new THREE.Points(g,glow('uniform float uTime;varying vec3 vC;varying float vA;void main(){vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(13000./-v.z,3.,12.);vC=vec3(1.,.13,.1);vA=.35+.65*smoothstep(.2,1.,sin(uTime*2.1+position.x*.05));}',''));m.frustumCulled=false;return m};
// Bare land from far away: a tint, and at night a glow, from how much of each 40 m square is covered by buildings
const landMat=()=>{const m=patch(new THREE.MeshLambertMaterial(),`{vec2 g=vec2((vW.x-(${MAP.x}.))/${MAP.w}.,1.-(vW.z-(${MAP.z}.))/${MAP.h}.);float d=length(cameraPosition-vW),b=g.x>0.&&g.x<1.&&g.y>0.&&g.y<1.?texture2D(uMap,g).r:0.;
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.r>.2?diffuseColor.rgb*vec3(.5,.51,.54):diffuseColor.rgb*1.9+.03,min(1.,b*1.5)*smoothstep(3000.,9000.,d));totalEmissiveRadiance+=uNight*vec3(1.,.66,.32)*b*b*.34*smoothstep(4000.,14000.,d);}`);const f=m.onBeforeCompile;m.onBeforeCompile=s=>{f(s);s.uniforms.uMap=GMAP;s.fragmentShader='uniform sampler2D uMap;\n'+s.fragmentShader};return m};
// Every tracked project, seen from afar: a marker of constant size in its status colour and shape. It fades out up close, where the model takes over.
const dots=items=>{const g=new THREE.BufferGeometry(),K={F:0,C:1,A:2,P:3},P=items.map(i=>{const [x,z]=xz(i.d.at);return [x,(i.d.h||10)+20,z]}),C=items.map(i=>new THREE.Color(TINT[KEY(i.d)]).toArray());
 g.setAttribute('position',new THREE.Float32BufferAttribute(P.flat(),3));g.setAttribute('color',new THREE.Float32BufferAttribute(C.flat(),3));g.setAttribute('kd',new THREE.Float32BufferAttribute(items.map(i=>K[KEY(i.d)]),1));g.setAttribute('on',new THREE.Float32BufferAttribute(items.map(()=>1),1));
 const m=new THREE.Points(g,new THREE.ShaderMaterial({uniforms:{uPx:{value:1}},transparent:true,depthWrite:false,vertexShader:'uniform float uPx;attribute vec3 color;attribute float kd,on;varying vec3 vC;varying float vA,vK;void main(){vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_Position.z-=.0004*gl_Position.w;gl_PointSize=13.*uPx;vC=color;vK=kd;vA=on*smoothstep(4600.,6400.,length(v.xyz));}',
  fragmentShader:'varying vec3 vC;varying float vA,vK;void main(){if(vA<.02)discard;vec2 p=gl_PointCoord-.5;float r=vK<.5?max(abs(p.x),abs(p.y))*1.25:length(p);if(r>.5)discard;float a=1.;vec3 c=vC;if(vK>1.5&&r<.24)c=vec3(.05,.08,.14);if(vK>2.5&&r>.24&&fract(atan(p.y,p.x)*1.2732)>.72)c=vec3(.05,.08,.14);if(r>.42)c=vec3(.04,.07,.13);gl_FragColor=vec4(c,vA*a);\n#include <colorspace_fragment>\n}'}));m.frustumCulled=false;return m};

let renderer,world;const getJson=f=>fetch(f).then(r=>{if(!r.ok)throw Error(f+' '+r.status);return r.json()}),rest=()=>new Promise(r=>setTimeout(r));
// The model is built once and kept while the visitor moves between pages
const getWorld=()=>world??=build().catch(e=>{world=null;throw e});
async function build(){
 const [CITY,geo,PK,TR]=await Promise.all([getJson('3d/tall.json'),geoData(),parks().catch(()=>[]),transit().catch(()=>({lines:{},st:[]}))]);
 if(!renderer){renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.toneMapping=THREE.ACESFilmicToneMapping}
 GMAP.value=new THREE.TextureLoader().load('3d/ground.png',()=>w.wake?.());GMAP.value.anisotropy=8;
 const mats={},mat=(k,o={})=>mats[k]=new THREE.MeshLambertMaterial(o),scene=new THREE.Scene();scene.background=new THREE.Color();scene.fog=new THREE.Fog(0,3000,14000);
 const dg=new THREE.SphereGeometry(SKYR,16,160);dg.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(dg.attributes.position.count*3),3));
 const dome=new THREE.Mesh(dg,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,fog:false,toneMapped:false,depthWrite:false,depthTest:false}));dome.renderOrder=-100;dome.frustumCulled=false;scene.add(dome);
 const hemi=new THREE.HemisphereLight(),sun=new THREE.DirectionalLight();sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-2700,right:2700,top:2500,bottom:-2500,near:100,far:7000});const SM=innerWidth<900?2048:4096;sun.shadow.mapSize.set(SM,SM);sun.shadow.bias=-.0006;sun.shadow.normalBias=1.5;scene.add(hemi,sun,sun.target);
 const w={scene,mats,dome,hemi,sun,at:[0,0],tiles:new Map(),busy:0,index:new Set(CITY.tiles),wake:null,
  aim(){const [x,z]=w.at,s=w.sunAt||LIGHT.day.at;sun.target.position.set(x,0,z);sun.position.set(x+s[0],s[1],z+s[2]);sun.target.updateMatrixWorld();renderer.shadowMap.needsUpdate=true}};
 /* Ground is painted in a fixed order without depth, so nothing flickers however far away it is seen from */
 const paint=(m,o)=>{m.renderOrder=o;for(const k of [m.material].flat()){k.depthTest=false;k.depthWrite=false}m.receiveShadow=true;m.frustumCulled=o>-90&&m.frustumCulled;scene.add(m);return m};
 const land=new THREE.Mesh(new THREE.PlaneGeometry(700000,700000),mats.land=landMat());land.rotation.x=-Math.PI/2;paint(land,-50);
 const flat=(pts,holes)=>{const V=a=>a.map(q=>{const [x,z]=xz(q);return new THREE.Vector2(x,-z)}),s=new THREE.Shape(V(pts));s.holes=holes.map(h=>new THREE.Path(V(h)));const m=new THREE.Mesh(new THREE.ShapeGeometry(s),mats.water=lake());m.rotation.x=-Math.PI/2;paint(m,-40)};
 const shore=geo.find(g=>g.k==='w'),isles=geo.filter(g=>g.k==='i').map(g=>g.p);if(shore)flat([...shore.p,...FARSHORE],isles);
 const lie=(a,m,o)=>{const g=new THREE.BufferGeometry(),n=new Int8Array(a.length);for(let i=1;i<n.length;i+=3)n[i]=127;g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));g.setAttribute('normal',new THREE.BufferAttribute(n,3,true));return paint(new THREE.Mesh(g,m),o)};
 const wire=(a,color,o)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));return paint(new THREE.LineSegments(g,color.isMaterial?color:new THREE.LineBasicMaterial({color,toneMapped:false})),o)};
 const strip=(a,p,q,w)=>{const dx=q[0]-p[0],dz=q[1]-p[1],l=Math.hypot(dx,dz);if(!l)return;const ux=dx/l,uz=dz/l,e=w*.35,nx=-uz*w/2,nz=ux*w/2,x1=p[0]-ux*e,z1=p[1]-uz*e,x2=q[0]+ux*e,z2=q[1]+uz*e;a.push(x1+nx,0,z1+nz,x2+nx,0,z2+nz,x2-nx,0,z2-nz,x1+nx,0,z1+nz,x2-nx,0,z2-nz,x1-nx,0,z1-nz)};
 const green=[],woods=new Map();for(const {p} of PK){const V=p.map(q=>new THREE.Vector2(...xz(q)));if(V.length>3&&V[0].equals(V.at(-1)))V.pop();if(V.length<3)continue;for(const [i,j,k] of THREE.ShapeUtils.triangulateShape(V,[])){const T=[V[i].x,V[i].y,V[j].x,V[j].y,V[k].x,V[k].y];green.push(T[0],0,T[1],T[4],0,T[5],T[2],0,T[3]);const key=Math.floor((T[0]+T[2]+T[4])/3/TILE)+','+Math.floor((T[1]+T[3]+T[5])/3/TILE);(woods.get(key)||woods.set(key,[]).get(key)).push(T)}}
 mat('tree',{flatShading:true});w.nature=green.length?[lie(green,mat('park',{side:THREE.DoubleSide}),-30)]:[];
 const WID={m:28,p:18,s:13,t:9,r:7},road=[],hwy=[],far=[],farH=[];w.segs=[];for(const {k,p} of geo){if(!WID[k])continue;const P=p.map(xz);for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i];strip(k==='m'?hwy:road,a,b,WID[k]);if(k==='m'||k==='p')(k==='m'?farH:far).push(a[0],0,a[1],b[0],0,b[1]);if(k!=='r')w.segs.push([a,b,WID[k],k])}}
 lie(road,mat('road',{side:THREE.DoubleSide}),-20);lie(hwy,mat('hwy',{side:THREE.DoubleSide}),-18);const lr=new THREE.LineBasicMaterial(),lh=new THREE.LineBasicMaterial();wire(far,lr,-19);wire(farH,lh,-17);mats.road.color=lr.color;mats.hwy.color=lh.color;
 w.lines=[];for(const [k,n,color,fu] of LINES){const solid=[],thin=[];for(const L of TR.lines[k]||[]){const Q=L.map(xz);let run=0;const dash=90,gap=60;for(let i=1;i<Q.length;i++){const a=Q[i-1],b=Q[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!l)continue;thin.push(a[0],0,a[1],b[0],0,b[1]);if(!fu){strip(solid,a,b,17);continue}
   for(let s=0;s<l;){const at=run%(dash+gap),e=Math.min(l,s+(at<dash?dash-at:dash+gap-at));if(at<dash){const f=s/l,g=e/l;strip(solid,[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f],[a[0]+(b[0]-a[0])*g,a[1]+(b[1]-a[1])*g],17)}run+=e-s+1e-6;s=e+1e-6}}}
  if(solid.length)w.lines.push({n,k,fu,mesh:[lie(solid,new THREE.MeshBasicMaterial({color,toneMapped:false,side:THREE.DoubleSide}),-15),wire(thin,color,-14)]})}
 w.halts=[...STATIONS.map(s=>({n:s[0],t:KIND[s[1]],at:[s[2],s[3]],fu:0})),...TR.st.map(s=>({n:s.n,t:'planned',l:s.l,at:s.at,fu:1}))].map(s=>{const p=xz(s.at),m=new THREE.Mesh(new THREE.CylinderGeometry(20,20,5,20),new THREE.MeshBasicMaterial({color:s.fu?0xffffff:0xf4f2ed,wireframe:!!s.fu,toneMapped:false}));m.position.set(p[0],3,p[1]);scene.add(m);return {...s,mesh:m,p:[p[0],22,p[1]]}});

 /* Buildings. Context first, tracked projects on top */
 const dec=(r,ox,oz)=>{const p=[];let x=0,z=0;for(let i=3;i<r.length;i+=2){x+=r[i];z+=r[i+1];p.push([ox+x/2,oz+z/2])}return p};
 const vol=(r,ox,oz)=>{const p=dec(r,ox,oz),h=r[0],u=Math.abs(r[3]*31+r[4]*17)&7,g=Math.abs(r[3]*7+r[4]*13)&15;return {p,h,b:r[1],c:.5+Math.min(h,200)/200*.16+g/110,t:h<14?(u<3?[1.06,.93,.82]:[1,.97,.92]):u<2?[1.08,.98,.87]:u<5?[.93,1,1.07]:[1,1,1]}};
 const ids=new Set(TOWERS.map(d=>d.id)),tagged={},tall=new Map();for(const [k,L] of Object.entries(CITY.tall)){const [i,j]=k.split(',').map(Number),out=[];for(const r of L){const v=vol(r,i*TILE,j*TILE);if(r[2]&&ids.has(r[2])){v.c=.9;v.t=[1,1,1];(tagged[r[2]]??=[]).push(v)}else out.push(v)}tall.set(k,out)}
 // Where a tracked project has no mapped shape yet, whatever is mapped there now is left out, so the new tower stands alone
 const grid=new Map();for(const d of TOWERS)if(!tagged[d.id]){const [x,z]=xz(d.at),k=Math.floor(x/100)+','+Math.floor(z/100);(grid.get(k)||grid.set(k,[]).get(k)).push([x,z])}
 const taken=(x,z)=>{const i=Math.floor(x/100),j=Math.floor(z/100);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)if(grid.get((i+a)+','+(j+b))?.some(s=>Math.hypot(s[0]-x,s[1]-z)<20))return true;return false};
 const mid=v=>[v.p.reduce((s,q)=>s+q[0],0)/v.p.length,v.p.reduce((s,q)=>s+q[1],0)/v.p.length],clear=v=>v.b>0||v.h>70||!taken(...mid(v));
 const ctx=mats.ctx=facade({},'.16');w.context=new THREE.Group();scene.add(w.context);
 const solid=(L,to)=>{const m=new THREE.Mesh(extrude(L),ctx);m.castShadow=m.receiveShadow=true;to.add(m);return m};
 // Downtown is on screen first; the other tall buildings follow in small steps so the page never freezes
 const order=[...tall].filter(q=>q[1].length).sort((a,b)=>{const f=q=>{const [i,j]=q[0].split(',').map(Number);return Math.hypot(i+.5,j+.5)};return f(a)-f(b)});
 for(const [,L] of order.splice(0,4))solid(L.filter(clear),w.context);
 (async()=>{for(const [,L] of order){await rest();solid(L.filter(clear),w.context);w.wake?.()}})();
 // A house: four walls and a pitched roof. A box: four walls and a flat roof. One shape each, repeated.
 const unit=(tris,hip)=>{const g=new THREE.BufferGeometry(),pos=[],nor=[],A=new THREE.Vector3(),B=new THREE.Vector3(),C=new THREE.Vector3();for(const t of tris){A.set(...t[0]);B.set(...t[1]);C.set(...t[2]);const n=B.clone().sub(A).cross(C.clone().sub(A)).normalize();for(const q of t){pos.push(...q);nor.push(n.x,n.y,n.z)}}g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(pos.length).fill(1),3));return g};
 const quad=(a,b,c,d)=>[[a,b,c],[a,c,d]],h=.5,walls=y=>[...quad([-h,0,h],[h,0,h],[h,y,h],[-h,y,h]),...quad([h,0,-h],[-h,0,-h],[-h,y,-h],[h,y,-h]),...quad([h,0,h],[h,0,-h],[h,y,-h],[h,y,h]),...quad([-h,0,-h],[-h,0,h],[-h,y,h],[-h,y,-h])];
 const E=.66,HOUSE=unit([...walls(E),[[h,E,h],[h,E,-h],[h,1,0]],[[-h,E,-h],[-h,E,h],[-h,1,0]],...quad([-h,E,h],[h,E,h],[h,1,0],[-h,1,0]),...quad([h,E,-h],[-h,E,-h],[-h,1,0],[h,1,0])]),BOX=unit([...walls(1),...quad([-h,1,h],[h,1,h],[h,1,-h],[-h,1,-h])]),TREE=new THREE.IcosahedronGeometry(1,0);
 const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),UP=new THREE.Vector3(0,1,0),V=new THREE.Vector3(),Z=new THREE.Vector3(),kol=new THREE.Color();
 const many=(geo,L,to)=>{if(!L.length)return;const g=geo.clone(),s=new Float32Array(L.length),m=new THREE.InstancedMesh(g,ctx,L.length);L.forEach(([x,z,a,b,t,y],i)=>{const r=Math.abs(Math.sin(x*12.9898+z*78.233)*43758.5453)%1;s[i]=r*.41;M.compose(V.set(x,0,z),Q.setFromAxisAngle(UP,-t*Math.PI/180),Z.set(a,y,b));m.setMatrixAt(i,M);const c=.5+r*.22;m.setColorAt(i,kol.setRGB(c*(r<.4?1.08:1),c*(r<.4?.92:.97),c*(r<.4?.8:.92)))});g.setAttribute('aS',new THREE.InstancedBufferAttribute(s,1));m.castShadow=m.receiveShadow=true;m.computeBoundingSphere();to.add(m)};
 async function tile(k){const [i,j]=k.split(',').map(Number),ox=i*TILE,oz=j*TILE,t=await getJson(`3d/${i}_${j}.json`),G=new THREE.Group(),part=[...Array(4)].map(()=>({n:new THREE.Group(),h:[],b:[],p:[]})),of=(x,z)=>part[(x-ox>TILE/2?1:0)+(z-oz>TILE/2?2:0)];let X=0;const [bx,bz,bw,bl,ba,bh]=t.b;
  for(let n=0;n<bx.length;n++){X+=bx[n];const x=ox+X/2,z=oz+bz[n]/2;if(taken(x,z))continue;let a=bw[n]/2,b=bl[n]/2,r=ba[n];if(b>a){[a,b]=[b,a];r+=90}const y=bh[n]/2;of(x,z)[y<12&&a*b<330?'h':'b'].push([x,z,a,b,r,y])}
  for(const r of t.p){const v=vol(r,ox,oz);if(clear(v))of(...mid(v)).p.push(v)}await rest();
  for(const q of part){many(HOUSE,q.h,q.n);many(BOX,q.b,q.n);if(q.p.length)solid(q.p,q.n);q.c=new THREE.Vector3(ox+(part.indexOf(q)%2?.75:.25)*TILE,0,oz+(part.indexOf(q)>1?.75:.25)*TILE);G.add(q.n);await rest()}
  let seed=Math.abs(i*7919+j*104729)+7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,spots=[];for(const [a,b,c,d,e,f] of woods.get(k)||[]){const s=Math.abs((c-a)*(f-b)-(e-a)*(d-b))/2,n=s/430;for(let q=Math.floor(n)+(rnd()<n%1?1:0);q>0&&spots.length<2600;q--){let u=rnd(),v=rnd();if(u+v>1){u=1-u;v=1-v}spots.push([a+(c-a)*u+(e-a)*v,b+(d-b)*u+(f-b)*v])}}
  if(spots.length){const m=new THREE.InstancedMesh(TREE,mats.tree,spots.length);spots.forEach(([x,z],n)=>{const r=3+rnd()*2.6;M.makeScale(r,r*1.25,r);M.setPosition(x,r*1.35,z);m.setMatrixAt(n,M)});m.castShadow=true;m.computeBoundingSphere();m.userData.wood=1;G.add(m)}
  return {G,part}}
 // Load what is near, drop what is long gone, and hide what is too far away to make out
 w.stream=(x,z,R,cam,keep)=>{const want=[];for(let i=Math.floor((x-R)/TILE);i<=Math.floor((x+R)/TILE);i++)for(let j=Math.floor((z-R)/TILE);j<=Math.floor((z+R)/TILE);j++){const k=i+','+j,d=Math.hypot(Math.max(i*TILE-x,0,x-(i+1)*TILE),Math.max(j*TILE-z,0,z-(j+1)*TILE));if(d<R&&w.index.has(k))want.push([d,k])}want.sort((a,b)=>a[0]-b[0]);const now=performance.now();
  for(const [,k] of want){const t=w.tiles.get(k);if(t){t.used=now;continue}if(w.busy>1)continue;w.busy++;const e={used:now};w.tiles.set(k,e);tile(k).then(r=>{Object.assign(e,r);scene.add(r.G);w.reach(cam);w.trees();renderer.shadowMap.needsUpdate=true}).catch(()=>{setTimeout(()=>w.tiles.delete(k),5000)}).finally(()=>{w.busy--;w.wake?.(1)})}
  if(w.tiles.size>keep)for(const [k,t] of [...w.tiles].sort((a,b)=>a[1].used-b[1].used).slice(0,w.tiles.size-keep))if(t.G&&now-t.used>4000){scene.remove(t.G);t.G.traverse(m=>{if(m.isInstancedMesh)m.dispose();if(m.geometry&&m.geometry!==TREE)m.geometry.dispose()});w.tiles.delete(k)}};
 w.woods=true;w.low=true;w.trees=()=>{for(const t of w.tiles.values())t.G?.children.forEach(m=>{if(m.userData.wood)m.visible=w.woods&&w.near})};w.near=true;
 w.reach=cam=>{w.near=cam.y<5200;for(const t of w.tiles.values())t.part?.forEach(q=>{q.n.visible=w.low&&q.c.distanceTo(cam)<9000})};

 // The map data holds the CN Tower as a few plain blocks, so it is modelled here from its published levels: 553 m, main pod near 340 m, upper pod near 447 m
 const cnMat=patch(new THREE.MeshLambertMaterial({color:0xd9dcdf,side:THREE.DoubleSide}),`totalEmissiveRadiance+=uNight*(mix(vec3(.2,.19,.21),vec3(1.,.2,.16),smoothstep(326.,336.,vW.y)*(1.-smoothstep(356.,364.,vW.y))*step(.5,fract(vW.y/5.)))+vec3(1.,.2,.16)*smoothstep(440.,446.,vW.y)*(1.-smoothstep(452.,456.,vW.y)))*.6;`);
 const cn=new THREE.Group(),lathe=(P,n)=>new THREE.LatheGeometry(P.map(q=>new THREE.Vector2(...q)),n),[tx,tz]=xz([43.64257,-79.38706]);
 for(const g of [lathe([[13,0],[10.5,120],[8.5,240],[7.5,330]],6),lathe([[7.5,326],[15,332],[22,338],[23.5,342],[23.5,349],[20,353],[13,357],[9,364],[5.5,368]],40),lathe([[5.5,366],[4.6,444]],12),lathe([[4.6,443],[8.6,446],[8.6,451],[4,455]],24),lathe([[3.6,454],[2.6,490],[1.5,522],[.5,553]],8)])cn.add(new THREE.Mesh(g,cnMat));
 for(let k=0;k<3;k++){const s=new THREE.Shape();s.moveTo(4,0);s.lineTo(33,0);s.quadraticCurveTo(14,95,8,332);s.lineTo(4,332);const m=new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth:7,bevelEnabled:false}),cnMat);m.geometry.translate(0,0,-3.5);m.rotation.y=k*Math.PI*2/3+.5;cn.add(m)}
 cn.position.set(tx,0,tz);cn.children.forEach(m=>{m.castShadow=m.receiveShadow=true});w.context.add(cn);

 // Simple block turned to the local street grid. shortcut: published heights only, swap in real footprints when they are mapped
 const spin=(d,L,cx,cz)=>{const t=-(districtOf(d)?.rot??17)*Math.PI/180,c=Math.cos(t),s=Math.sin(t);return L.map(([x,z])=>[cx+x*c-z*s,cz+x*s+z*c])};
 const block=d=>{const [cx,cz]=xz(d.at),o=d.group==='Office',a=!d.h?24:o?22:17,l=!d.h?24:o?24:20,k=4;if(!d.h||d.h<60)return [{b:0,h:d.h||5,c:.9,p:spin(d,[[-a,-l],[a,-l],[a,l],[-a,l]],cx,cz)}];
  const at=(f,b,h)=>({b,h,c:.92,s:.7,p:spin(d,[[-a+k,-l],[a-k,-l],[a,-l+k],[a,l-k],[a-k,l],[-a+k,l],[-a,l-k],[-a,-l+k]].map(q=>[q[0]*f,q[1]*f]),cx,cz)});return [at(1,0,d.h-9),at(.74,d.h-9,d.h)]};
 const steel=new THREE.MeshBasicMaterial({color:0xffb84d}),bar3=(a,b,l,x,y,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(a,b,l),steel);m.position.set(x,y,z);return m};
 const crane=d=>{const [cx,cz]=xz(d.at),H=d.h+26,g=new THREE.Group();g.add(bar3(2.6,H,2.6,0,H/2,0),bar3(54,2.2,2.2,17,H-7,0),bar3(5,5,5,-11,H-10,0));g.position.set(cx+22,0,cz+22);g.rotation.y=(d.at[1]*1e4)%6.28;scene.add(g);return g};
 w.items=TOWERS.map(d=>{const g=extrude(tagged[d.id]||block(d)),up=d.s!==DONE_S,k=KEY(d),color=TINT[k],mesh=new THREE.Mesh(g,facade({color},up?'.10':'.2'));mesh.userData.d=d;mesh.receiveShadow=true;scene.add(mesh);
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

/* Opening views: a place name becomes a camera position */
const FULL={downtown:[[700,420,2950],[-120,150,0]],toronto:[[-1500,17000,24500],[-1500,0,-5500]],gta:[[-3500,52000,58000],[-3500,0,3500]]};
function viewOf(id){if(FULL[id])return FULL[id];const A=DISTRICTS.find(d=>d.id===id);if(!A)return FULL.downtown;const all=TOWERS.filter(d=>A.hoods.includes(d.hood)).map(d=>xz(d.at)),near=p=>all.filter(q=>Math.hypot(p[0]-q[0],p[1]-q[1])<900),P=all.map(near).sort((a,b)=>b.length-a.length)[0]||[xz(A.o)],avg=k=>P.reduce((s,p)=>s+p[k],0)/P.length,x=avg(0),z=avg(1),r=Math.max(1300,...P.map(p=>Math.hypot(p[0]-x,p[1]-z)*1.5+800));return [[x+r*.28,r*.42,z+r*.95],[x,50,z]]}

export function openExplorer(el,o){let dead=false,off=()=>{};if(o.light)light=o.light;
 el.innerHTML='<div class="wait" role="status"><h1>Building the GTA</h1><p class="soft">Loading streets and buildings…</p></div>';
 getWorld().then(w=>{if(!dead){off=run(w,el,o);o.ready?.()}}).catch(e=>{console.error(e);if(!dead)el.innerHTML='<div class="wait"><h1>The 3D model could not start</h1><p>Your browser may have 3D graphics turned off, or the connection dropped. The map shows the same towers.</p><a class="btn go" href="#/map">Open the map</a></div>'});
 return {year:(y,p)=>off.year?.(y,p),destroy(){dead=true;off()}}}

const layer=d=>d.s===DONE_S?'done':d.s===BUILD_S?'build':d.s===OK_S?'ok':'plan',clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ico=p=>`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const SHORT={yongenorth:'Yonge and Steeles',richmondhill:'Richmond Hill',humberbay:'Humber Bay Shores',westend:'Junction and High Park'};
const SHIFT={arrowup:'tup',arrowdown:'tdn',arrowleft:'ccw',arrowright:'cw'};
const PIXEL=new THREE.WebGLRenderTarget(1,1),RGBA=new Uint8Array(4),PICK=new THREE.ShaderMaterial({side:THREE.DoubleSide,vertexShader:'varying float vZ;void main(){vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\nvec4 m=modelViewMatrix*p;vZ=-m.z;gl_Position=projectionMatrix*m;}',fragmentShader:'varying float vZ;void main(){vec3 e=fract(min(vZ/131072.,.99)*vec3(1.,255.,65025.));e.xy-=e.yz/255.;gl_FragColor=vec4(e,1.);}'});
const WALL=PICK.clone();WALL.side=THREE.FrontSide;const PROBE=new THREE.PerspectiveCamera(1,1,.2,200);
const KEYS={w:'fwd',arrowup:'fwd',s:'back',arrowdown:'back',a:'lt',arrowleft:'lt',d:'rt',arrowright:'rt',q:'ccw',e:'cw',r:'tup',f:'tdn','+':'zin','=':'zin','-':'zout',_:'zout'};
let plan0;// the small overview map is drawn once
function overview(geo,W,H){if(plan0)return plan0;const c=document.createElement('canvas'),k=2;c.width=W*k;c.height=H*k;const g=c.getContext('2d');g.scale(k,k);const at=q=>{const [x,z]=xz(q);return [(x-EDGE.x0)/(EDGE.x1-EDGE.x0)*W,(z-EDGE.z0)/(EDGE.z1-EDGE.z0)*H]},path=P=>P.forEach((q,i)=>g[i?'lineTo':'moveTo'](...at(q)));
 g.fillStyle='#26354f';g.fillRect(0,0,W,H);g.fillStyle='#101b30';g.beginPath();const sh=geo.find(r=>r.k==='w');if(sh)path([...sh.p,...FARSHORE]);g.fill();g.strokeStyle='#5d7093';g.lineWidth=.8;for(const r of geo)if(r.k==='m'){g.beginPath();path(r.p);g.stroke()}
 const C={F:'#8fa9d4',C:'#f0a13a',A:'#3fc4a2',P:'#b98ae6'};for(const d of TOWERS){const [x,y]=at(d.at);g.fillStyle=C[KEY(d)];g.fillRect(x-1.2,y-1.2,2.4,2.4)}return plan0=c}

function run(w,el,o){const {scene,camera,items}=w,canvas=renderer.domElement,still=matchMedia('(prefers-reduced-motion:reduce)').matches,small=innerWidth<900,full=!o.embed;
 let plans=!!o.plans,mode='all',blend=null,ratio=Math.min(devicePixelRatio,o.hero||small?1.5:2),slow=0,last=0,shade='',year=YEARS.includes(o.year)?o.year:2026,sel=null,hov=null,raf=0,fly=null,walk=null;
 const on={ctx:true,done:true,build:true,ok:true,plan:true,transit:!o.hero,park:true},fil={h:0,type:''},reach=o.hero?2500:small?3600:5600,keep=small?8:18;
 let cmp=o.compare?{y:o.compare,x:.5}:null;if(cmp&&!YEARS.includes(o.year))year=2040;if(o.hero)light='dusk';setLight(w,light);renderer.setPixelRatio(ratio);
 const count=k=>items.filter(i=>layer(i.d)===k).length,types=[...new Set(items.map(i=>i.d.group))].filter(Boolean).sort(),undated=items.filter(i=>i.d.s!==BUILD_S&&i.d.s!==DONE_S&&!i.d.y).length;
 el.innerHTML=`${full?`<h1 class="vh">3D skyline of Toronto and the GTA</h1>
<div class="g g-find"><input id="gq" type="search" autocomplete="off" placeholder="Go to a place or building" aria-label="Go to a place or building"><ul id="gr" hidden></ul><div class="g-go" role="group" aria-label="Jump to an area"><button data-go="downtown">Downtown</button><button data-go="toronto">All Toronto</button><button data-go="gta">Whole GTA</button><button data-areas>Areas</button></div></div>
<button class="g g-fb" aria-expanded="false" aria-controls="gf">${ico('<path d="M4 6h16M7 12h10M10 18h4"/>')}<span>Filters</span></button>
<div class="g g-filt" id="gf" hidden><div class="fh"><h2>Filters</h2><button class="x" data-shut aria-label="Close filters">×</button></div>
<fieldset><legend>Projects</legend>${[['done','F','Completed'],['build','C','Under construction'],['ok','A','Approved'],['plan','P','Proposed']].map(([k,c,t])=>`<label><input type="checkbox" data-l="${k}" checked><span class="st ${c}">${t}</span><small>${count(k)}</small></label>`).join('')}</fieldset>
<div class="two"><label>Height<select id="fh"><option value="0">Any</option><option value="100">100 m+</option><option value="150">150 m+</option><option value="200">200 m+</option><option value="300">300 m+</option></select></label><label>Type<select id="ft"><option value="">Any</option>${types.map(t=>`<option>${t}</option>`).join('')}</select></label></div>
<fieldset><legend>City</legend>${[['ctx','Other buildings'],['transit','Transit lines'],['park','Parks and trees']].map(([k,t])=>`<label><input type="checkbox" data-l="${k}" checked><span>${t}</span></label>`).join('')}</fieldset>
<fieldset><legend>Light</legend><div class="seg lts">${[['day','Day'],['dusk','Dusk'],['night','Night']].map(([k,t])=>`<button data-lt="${k}">${t}</button>`).join('')}</div></fieldset></div>`:''}
<div class="split" hidden><i></i><button role="slider" aria-label="Divider between the two years" aria-valuemin="5" aria-valuemax="95"></button><label class="sl"><span class="vh">Year on the left</span><select>${YEARS.map(y=>`<option>${y}</option>`).join('')}</select></label><b class="sr"></b></div>
<div class="tags"></div>
<div class="g-nav" role="group" aria-label="Camera">${full?`<button class="g wk fl" data-flat><b>2D</b><span>From above</span></button>`:''}
<div class="g pad"><button data-k="zin" title="Zoom in (+)" aria-label="Zoom in">${ico('<path d="M12 5v14M5 12h14"/>')}</button><button data-k="zout" title="Zoom out (-)" aria-label="Zoom out">${ico('<path d="M5 12h14"/>')}</button>
<button data-k="ccw" title="Turn left (Q)" aria-label="Turn left">${ico('<path d="M4 12a8 8 0 1 0 2.5-5.8M4 3v5h5"/>')}</button><button data-k="cw" title="Turn right (E)" aria-label="Turn right">${ico('<path d="M20 12a8 8 0 1 1-2.5-5.8M20 3v5h-5"/>')}</button>
${full?`<button data-k="tup" title="Look towards the horizon (R)" aria-label="Look towards the horizon">${ico('<path d="M3 17h18M7 11l5-5 5 5"/>')}</button><button data-k="tdn" title="Look down (F)" aria-label="Look down">${ico('<path d="M3 7h18M7 13l5 5 5-5"/>')}</button>
<button data-north title="Drag to turn and tilt. Click to face north" aria-label="Face north. Drag to turn and tilt" class="cp"><svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M12 2l4 10H8z" fill="#ff6b5e"/><path d="M12 22l4-10H8z" fill="#c9d4e6"/></svg></button><button data-help title="How to move" aria-label="How to move">?</button>`:''}</div>
${full?`<button class="g wk" data-walk aria-pressed="false">${ico('<circle cx="12" cy="4.5" r="2"/><path d="M12 8v6M8.5 10.5L12 8l3.5 2.5M12 14l-3 7M12 14l3 7"/>')}<span>Street level</span></button>`:''}</div>
${full?`<div class="g g-help" hidden><div class="fh"><h2>How to move</h2><button class="x" data-shut aria-label="Close help">×</button></div><dl class="mouse"><dt>Drag</dt><dd>Move the map</dd><dt>Scroll</dt><dd>Zoom to the pointer</dd><dt>Ctrl + drag, or right-drag</dt><dd>Turn and tilt</dd><dt>Double-click</dt><dd>Zoom in on a spot</dd><dt>Arrows or W A S D</dt><dd>Move</dd><dt>Shift + arrows</dt><dd>Turn and tilt</dd><dt>+ and −</dt><dd>Zoom</dd></dl><dl class="touch"><dt>One finger</dt><dd>Move the map</dd><dt>Pinch</dt><dd>Zoom</dd><dt>Twist two fingers</dt><dd>Turn</dd><dt>Two fingers up or down</dt><dd>Tilt</dd><dt>Double tap</dt><dd>Zoom in on a spot</dd></dl><p>You can also drag the compass to turn and tilt.</p><p>At street level, drag to look around. Use W A S D or zoom to walk, and R and F to rise and sink.</p></div>
<button class="g g-mini" aria-label="Overview map. Choose a spot to go there."><canvas></canvas></button>
<p class="g g-hint" hidden></p>`:''}
<aside class="g pick" hidden aria-live="polite"></aside>
<div class="g g-bar"><div class="row"><div class="seg yrs" role="group" aria-label="Year">${YEARS.map(y=>`<button data-y="${y}">${y}</button>`).join('')}</div>${full?`<div class="seg md" role="group" aria-label="Buildings shown">${[['all','Everything'],['old','Existing'],['new','Future']].map(([k,t])=>`<button data-md="${k}">${t}</button>`).join('')}</div>`:''}</div><output></output><div class="row"><label class="ck"><input type="checkbox" id="und"><span>Add ${undated} plans with no date</span></label><button class="link" id="cmp" aria-pressed="false">Compare two years</button></div></div>`;
 el.classList.toggle('emb',!!o.embed);el.classList.toggle('bare',!!o.hero);el.prepend(canvas);canvas.tabIndex=o.hero?-1:0;canvas.setAttribute('role',o.hero?'img':'application');canvas.setAttribute('aria-label','3D model of Toronto and the GTA. Arrow keys move, Shift with arrow keys turns and tilts, plus and minus zoom. Use the search box to choose a building by name.');canvas.style.touchAction=o.embed?'pan-y':'none';
 const $=s=>el.querySelector(s),$$=s=>el.querySelectorAll(s),pick=$('.pick'),ac=new AbortController(),S={signal:ac.signal},held=new Set(),tip=document.getElementById('tip');let live=true,gone=false,drift=0,tick=0,seen=0,saved=0;
 const V=THREE.Vector3,base=new V(),v3=new V(),sph=new THREE.Spherical(),T=w.target;
 const ask=()=>{if(!gone)raf||=requestAnimationFrame(draw)};

 /* Moving, the way a 3D map does: the spot under the pointer stays under it, zoom heads for the pointer, and the view glides to a stop */
 const dist=()=>camera.position.distanceTo(T),speed=()=>clamp(dist()*.95,60,30000),FAR=98000,LOW=.02;
 // From high up the view flattens towards a map; close in it can tip almost to the horizon
 const tip0=r=>r<4500?1.53:1.53-.68*Math.min(1,Math.log(r/4500)/Math.log(FAR/4500))**.6;
 const dirAt=(x,y,v)=>{const b=canvas.getBoundingClientRect();return v.set((x-b.left)/b.width*2-1,1-(y-b.top)/b.height*2,.5).unproject(camera).sub(v3.setFromMatrixPosition(camera.matrixWorld)).normalize()};
 // The real point under the pointer, roof or ground, read from a one-pixel depth picture. Null means sky.
 const reachOf=k=>Math.max(700,camera.position.y*k);
 // Distance to whatever fills one pixel of a camera, or 0 for sky
 function depth(cam,mat){const bg=scene.background,hide=[w.dome,w.dots,w.traffic].filter(m=>m?.visible),a=renderer.getClearAlpha();if(cam!==camera)for(const q of w.tiles.values())q.G?.children.forEach(m=>{if(m.userData.wood&&m.visible)hide.push(m)});renderer.getClearColor(c1);
  hide.forEach(m=>m.visible=false);scene.background=null;scene.overrideMaterial=mat;renderer.setClearColor(0xffffff,1);renderer.setScissorTest(false);renderer.setRenderTarget(PIXEL);renderer.render(scene,cam);renderer.readRenderTargetPixels(PIXEL,0,0,1,1,RGBA);
  renderer.setRenderTarget(null);scene.overrideMaterial=null;scene.background=bg;renderer.setClearColor(c1,a);hide.forEach(m=>m.visible=true);return RGBA[0]===255&&RGBA[1]===255?0:(RGBA[0]/255+RGBA[1]/65025+RGBA[2]/16581375)*131072}
 function grab(x,y,k=12){const b=canvas.getBoundingClientRect();camera.setViewOffset(b.width,b.height,Math.floor(x-b.left),Math.floor(y-b.top),1,1);const z=depth(camera,PICK);camera.clearViewOffset();if(!z)return null;const d=dirAt(x,y,new V()),f=camera.getWorldDirection(v3);return d.multiplyScalar(Math.min(z/d.dot(f),reachOf(k))).add(camera.position)}
 // On foot: look one step ahead, stop at walls and slide along them. Walls seen from inside do not count, so nobody gets stuck.
 const open=(x,z)=>{const l=Math.hypot(x,z);if(l<1e-4)return true;PROBE.position.copy(camera.position);PROBE.lookAt(v3.copy(camera.position).add(da.set(x,0,z)));const d=depth(PROBE,WALL);return !d||d>l+1.6};
 let side=1;const step=(x,z)=>{const p=camera.position;if(open(x,z)){p.x+=x;p.z+=z;return}for(const a of [.6*side,1.2*side,-.6*side,-1.2*side]){const c=Math.cos(a),s=Math.sin(a),u=(x*c-z*s)*c,v=(x*s+z*c)*c;if(open(u,v)){p.x+=u;p.z+=v;side=Math.sign(a);return}}};
 const shift=(x,z)=>{camera.position.x+=x;camera.position.z+=z;T.x+=x;T.z+=z};
 // Follows the pointer from one place to the next. Near the horizon a small movement would mean kilometres, so there it is held back.
 const da=new V(),db=new V();
 function pan(x0,y0,x1,y1,A){const S0=.15+.17*clamp((Math.acos(clamp((camera.position.y-T.y)/dist(),-1,1))-1.2)/.25,0,1);dirAt(x0,y0,da);dirAt(x1,y1,db);const h=camera.position.y-A.y;let x,z;if(h>0&&da.y<-S0&&db.y<-S0){x=h*(da.x/-da.y-db.x/-db.y);z=h*(da.z/-da.y-db.z/-db.y)}
  else{const d=Math.max(20,A.distanceTo(camera.position)),k=2*Math.tan(camera.fov*Math.PI/360)*d/el.clientHeight,s=Math.max(S0,h/d),y=Math.atan2(camera.position.x-T.x,camera.position.z-T.z),r=(x0-x1)*k,f=(y1-y0)*k/s;x=Math.cos(y)*r-Math.sin(y)*f;z=-Math.sin(y)*r-Math.cos(y)*f}shift(x,z);return [x,z]}
 // Turning goes around whatever is in the middle of the picture
 function pivot(){const b=canvas.getBoundingClientRect(),A=grab(b.left+b.width/2,b.top+b.height/2,8);if(A)T.copy(camera.position).addScaledVector(camera.getWorldDirection(v3),A.distanceTo(camera.position));level()}
 const spin=(t,p)=>{sph.setFromVector3(v3.copy(camera.position).sub(T));sph.theta+=t;const m=Math.max(tip0(sph.radius),Math.min(sph.phi,1.54));sph.phi=clamp(sph.phi+p,LOW,m);camera.position.setFromSpherical(sph).add(T)};
 const around0=(A,t)=>{const c=Math.cos(t),s=Math.sin(t);for(const q of [camera.position,T]){const x=q.x-A.x,z=q.z-A.z;q.x=A.x+x*c+z*s;q.z=A.z+z*c-x*s}};
 // Keeps the turning point on the city without moving the picture: it only slides along the line of sight
 const level=()=>{const c=camera.position,y=T.y<0?0:T.y>600?600:NaN;if(y===y&&c.y>y+1){const k=(c.y-y)/(c.y-T.y);T.sub(c).multiplyScalar(k).add(c)}const r=dist();if(r<40)T.sub(c).multiplyScalar(40/Math.max(r,.01)).add(c)};
 const za=new V();function zoom(f,at){const A=za.copy(at),d=camera.position.distanceTo(A);f=f<1?Math.max(f,Math.min(1,30/d)):Math.min(f,Math.max(1,FAR/dist()));for(const q of [camera.position,T])q.sub(A).multiplyScalar(f).add(A);level();if(f>1){sph.setFromVector3(v3.copy(camera.position).sub(T));const m=tip0(sph.radius);if(sph.phi>m){sph.phi=Math.max(m,sph.phi-.05);camera.position.setFromSpherical(sph).add(T)}}return f}
 let glide=null,goal=0,zA=null,zAt=0,zX=0,zY=0,trail=[],kv={f:0,s:0,t:0,p:0,z:0};
 const zoomTo=(n,x,y)=>{const now=performance.now();if(!zA||now-zAt>320||Math.hypot(x-zX,y-zY)>12){zA=grab(x,y)||T.clone();zX=x;zY=y}zAt=now;goal=clamp(goal+n,-2.4,2.4);glide=null;ask()};
 const stopAll=()=>{glide=null;goal=0;drift=0;if(fly&&!fly.then)fly=null};
 // Speed over the last tenth of a second becomes the glide after letting go
 const mark=(x,z,t,p)=>{const now=performance.now();trail.push([now,x,z,t,p]);while(trail.length&&now-trail[0][0]>100)trail.shift()};
 const release=()=>{const now=performance.now(),L=trail.filter(q=>now-q[0]<100);trail=[];if(still||L.length<2||now-L.at(-1)[0]>50)return;const s=Math.max(.06,(now-L[0][0])/1000),v=[1,2,3,4].map(i=>L.reduce((a,q)=>a+q[i],0)/s),n=Math.hypot(v[0],v[1]),m=dist()*1.3;if(n>m){v[0]*=m/n;v[1]*=m/n}glide=v};
 const coast=dt=>{if(goal){const n=still||Math.abs(goal)<.002?goal:goal*(1-Math.exp(-dt*11));goal-=n;if(Math.abs(Math.log(zoom(Math.exp(n),zA))-n)>1e-6)goal=0}
  if(glide){const [x,z,t,p]=glide;shift(x*dt,z*dt);if(t||p)spin(t*dt,p*dt);const e=Math.exp(-dt*5),g=Math.exp(-dt*7);glide=[x*e,z*e,t*g,p*g];if(Math.hypot(x,z)<dist()*.02&&Math.abs(t)+Math.abs(p)<.01)glide=null}};
 const go=(p,a,ms)=>{endWalk();const p1=new V(...p),a1=new V(...a),D=camera.position.distanceTo(p1);glide=null;goal=0;kv={f:0,s:0,t:0,p:0,z:0};fly={p0:camera.position.clone(),p1,a0:T.clone(),a1,t0:performance.now(),up:D>2500?Math.min(9000,D*.22):0,ms:still?1:ms||1000+Math.min(1700,D/12)};drift=0;ask()};
 const fit=([p,a])=>{const k=el.clientWidth<el.clientHeight?1.4:1;return [p.map((v,i)=>a[i]+(v-a[i])*k),a]};
 const place=id=>go(...fit(viewOf(id)));
 // Lands beside a spot, keeping the direction the visitor is already facing
 const toSpot=(x,z,r=dist(),y=40)=>{sph.setFromVector3(v3.copy(camera.position).sub(T));v3.setFromSphericalCoords(r,clamp(sph.phi,.5,1.3),sph.theta);go([x+v3.x,y+v3.y,z+v3.z],[x,y,z])};
 const ground=e=>{const b=canvas.getBoundingClientRect();pt.set((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2);ray.setFromCamera(pt,camera);const d=ray.ray.direction;if(d.y>-.01)return null;const t=-ray.ray.origin.y/d.y;return t>90000?null:[ray.ray.origin.x+d.x*t,ray.ray.origin.z+d.z*t]};
 function startWalk(){const s=w.street(T.x,T.z);if(!s)return;sph.setFromVector3(v3.copy(camera.position).sub(T));let yaw=s.yaw;if(Math.cos(yaw-sph.theta)<0)yaw+=Math.PI;const dir=[-Math.sin(yaw),-Math.cos(yaw)];go([s.x,3,s.z],[s.x+dir[0]*60,9,s.z+dir[1]*60],1500);fly.then=()=>{walk={yaw,pitch:.1};hint(small?'Drag to look around. Use + and − to walk.':'Drag to look around. W A S D or scroll to walk. R and F to rise and sink.');ui()};walkUi(true)}
 function endWalk(){if(fly?.then){fly=null}if(!walk)return walkUi(false);const y=walk.yaw;walk=null;T.set(camera.position.x-Math.sin(y)*400,20,camera.position.z-Math.cos(y)*400);walkUi(false)}
 function leaveWalk(){const p=camera.position.clone(),y=walk.yaw;endWalk();go([p.x+Math.sin(y)*700,p.y+520,p.z+Math.cos(y)*700],[p.x,30,p.z])}
 const walkUi=v=>{const b=$('[data-walk]');if(b){b.setAttribute('aria-pressed',v);b.lastElementChild.textContent=v?'Back to the air':'Street level'}el.classList.toggle('walking',v)};
 const moving=()=>held.size||kv.f||kv.s||kv.t||kv.p||kv.z,steer=dt=>{if(!moving())return;const k=a=>held.has(a)?1:0,W={f:k('fwd')-k('back'),s:k('rt')-k('lt'),t:k('cw')-k('ccw'),p:k('tup')-k('tdn'),z:k('zin')-k('zout')},e=still?1:1-Math.exp(-dt*10);if((W.t||W.p)&&!kv.t&&!kv.p&&!walk)pivot();for(const q in kv){kv[q]+=(W[q]-kv[q])*e;if(!W[q]&&Math.abs(kv[q])<.015)kv[q]=0}const {f,s,t,p,z}=kv;drift=0;goal=0;glide=null;if(fly&&!fly.then)fly=null;if(fly)return;
  if(walk){const v=22+camera.position.y*.5;walk.yaw-=t*1.3*dt;const a=f+z;if(a||s)step((-Math.sin(walk.yaw)*a+Math.cos(walk.yaw)*s)*v*dt,(-Math.cos(walk.yaw)*a-Math.sin(walk.yaw)*s)*v*dt);camera.position.y=clamp(camera.position.y+p*(14+camera.position.y*.5)*dt,2,700);return}
  const v=speed()*dt,y=Math.atan2(camera.position.x-T.x,camera.position.z-T.z);if(f||s)shift((-Math.sin(y)*f+Math.cos(y)*s)*v,(-Math.cos(y)*f-Math.sin(y)*s)*v);if(t||p)spin(t*1.2*dt,p*.7*dt);if(z)zoom(Math.exp(-z*1.7*dt),T)};
 const bound=()=>{const q=walk?camera.position:T,x=clamp(q.x,EDGE.x0,EDGE.x1),z=clamp(q.z,EDGE.z0,EDGE.z1),dx=x-q.x,dz=z-q.z;if(dx||dz){camera.position.x+=dx;camera.position.z+=dz;if(!walk){T.x=x;T.z=z}}if(!walk&&camera.position.y<6){const u=6-camera.position.y;camera.position.y+=u;T.y+=u}};

 /* Drawing. Frames are made only when something moves; if they come slowly, the picture gets a little coarser instead of stuttering */
 let amb=!still&&(o.hero||full);const t00=performance.now();
 function draw(){raf=0;if(gone)return;const now=performance.now(),dt=now-last;last=now;if(dt<200&&document.visibilityState==='visible'){slow=Math.max(0,slow+(dt>30?1:-.6));if(slow>24){slow=0;if(ratio>.8){ratio=Math.max(.8,ratio*.8);renderer.setPixelRatio(ratio);size()}else amb=false}}
  TIME.value=now/1000%3600;
  if(blend){const k=Math.min(1,(now-blend.t0)/(still?1:900));setLight(w,blend.a,blend.b,k*k*(3-2*k));if(k>=1){light=blend.b;blend=null}}else if(o.hero&&!still&&!(tick++%8))setLight(w,'dusk','night',.5-.5*Math.cos(Math.max(0,now-t00-4000)/19000));
  if(fly){const t=Math.min(1,(now-fly.t0)/fly.ms),e=t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;camera.position.lerpVectors(fly.p0,fly.p1,e);camera.position.y+=Math.sin(Math.PI*e)*fly.up;T.lerpVectors(fly.a0,fly.a1,e);if(t>=1){const f=fly.then;fly=null;f?.()}}
  if(drift){const a=Math.sin((now-drift)/16000)*.17;camera.position.set(base.x*Math.cos(a)-base.z*Math.sin(a),base.y,base.x*Math.sin(a)+base.z*Math.cos(a)).add(T)}
  steer(Math.min(dt,60)/1000);
  if(walk){const c=Math.cos(walk.pitch);T.set(camera.position.x-Math.sin(walk.yaw)*c*50,camera.position.y+Math.sin(walk.pitch)*50,camera.position.z-Math.cos(walk.yaw)*c*50);bound();camera.lookAt(T)}else if(fly||drift)camera.lookAt(T);else{coast(Math.min(dt,60)/1000);bound();camera.lookAt(T)}
  lens();if(now-seen>180){seen=now;around();if(now-saved>1000){saved=now;save()}}paint();overlay();if(live&&(fly||drift||blend||glide||goal||moving()||amb&&camera.position.y<6000))ask();else late()}
 let lt=0,warm=0;const late=()=>{clearTimeout(lt);lt=setTimeout(()=>{if(!gone){around();save();if(!warm&&!o.hero){warm=1;grab(canvas.getBoundingClientRect().left+5,canvas.getBoundingClientRect().top+5)}}},220)};
 // The clipping range and haze follow the height, so the view is crisp on a street and still reaches the whole region from above
 const lens=()=>{const y=Math.max(1,camera.position.y),far=16000+y*26;camera.near=clamp(y*.05,.6,500);camera.far=far*1.25;scene.fog.near=3200+y*7;scene.fog.far=far;w.dome.position.copy(camera.position);w.dome.scale.setScalar(far*1.1/SKYR);camera.updateProjectionMatrix()};
 const around=()=>{const far=dist(),x=walk||far<2500?camera.position.x*.4+T.x*.6:T.x,z=walk||far<2500?camera.position.z*.4+T.z*.6:T.z;if(camera.position.y<9500&&!(fly&&fly.up>1500))w.stream(x,z,reach,camera.position,keep);w.reach(camera.position);w.trees();if((Math.hypot(x-w.at[0],z-w.at[1])>900||!w.traffic)&&camera.position.y<7000)w.settle(x,z);if(w.traffic)w.traffic.visible=on.ctx||mode!=='new'};
 w.wake=n=>{if(n)around();ask()};
 // Two years at once: the same view drawn twice, each half clipped. Shadows follow the earlier year.
 const paint=()=>{if(!cmp){renderer.setScissorTest(false);return renderer.render(scene,camera)}const W=el.clientWidth,H=el.clientHeight,x=Math.round(W*cmp.x);renderer.setScissorTest(true);state(cmp.y,false);renderer.setScissor(0,0,x,H);renderer.render(scene,camera);state(year,plans);renderer.setScissor(x,0,W-x,H);renderer.render(scene,camera);renderer.setScissorTest(false)};

 /* Labels: areas from high up, stations close in */
 const box=$('.tags'),tags=[];if(!o.hero){if(full)for(const d of DISTRICTS){const L=items.filter(i=>d.hoods.includes(i.d.hood)),n=L.length,b=document.createElement('button'),name=SHORT[d.id]||d.n.replace(/ Toronto$|,.*| and .*|:.*/,'');b.addEventListener('click',()=>place(d.id));box.append(b);const v=viewOf(d.id)[1];tags.push({b,n,L,name,area:1,p:[v[0],420,v[2]],w:0})}tags.sort((a,b)=>b.n-a.n);
  for(const h of w.halts){const b=document.createElement('span');b.textContent=h.n+(h.fu?' (planned)':'');b.className=h.fu?'fu':'';box.append(b);tags.push({b,p:h.p,h,w:b.textContent.length*7.6+26})}}
 let bl=[],blAt=0;const blocks=()=>{const n=performance.now();if(n-blAt>400){blAt=n;const b=el.getBoundingClientRect();bl=[...$$('.g-find,.g-fb,.g-filt,.g-help,.g-nav,.g-mini,.g-bar,.pick')].map(p=>p.getBoundingClientRect()).filter(r=>r.width).map(r=>[r.left-b.left,r.top-b.top,r.right-b.left,r.bottom-b.top])}return bl.slice()};const hide=t=>{if(t.css!==''){t.css='';t.b.style.display='none'}};
 function overlay(){const W=el.clientWidth,H=el.clientHeight,used=blocks(),cp=camera.position,far=dist();for(const t of tags){const d=Math.hypot(t.p[0]-cp.x,t.p[2]-cp.z,cp.y);if(t.area?far<4500||walk:!t.h.mesh.visible||d>(walk?900:4200)||far>5200){hide(t);continue}v3.set(...t.p).project(camera);const x=(v3.x+1)/2*W,y=(1-v3.y)/2*H,r=[x-t.w/2,y-34,x+t.w/2,y];
   if(v3.z>=1||r[0]<4||r[2]>W-4||r[1]<70||r[3]>H-120||used.some(q=>r[0]<q[2]&&r[2]>q[0]&&r[1]<q[3]&&r[3]>q[1])){hide(t);continue}used.push(r);const css=`transform:translate(${Math.round(x-t.w/2)}px,${Math.round(y-34)}px);width:${Math.round(t.w)}px`;if(css!==t.css){t.css=css;t.b.style.cssText=css}}
  if(!full)return;const yaw=walk?walk.yaw:Math.atan2(cp.x-T.x,cp.z-T.z),c=$('.cp svg'),deg=Math.round(yaw*180/Math.PI);if(c.dataset.a!=deg){c.dataset.a=deg;c.style.transform=`rotate(${deg}deg)`}const up=!walk&&cp.y-T.y>dist()*.97,fb=$('.fl');if(fb.dataset.up!==String(up)){fb.dataset.up=up;fb.firstChild.textContent=up?'3D':'2D';fb.lastChild.textContent=up?'Tilted view':'From above'}mini(yaw)}
 let mk='';const mc=$('.g-mini canvas'),MW=212,MH=Math.round(212*(EDGE.z1-EDGE.z0)/(EDGE.x1-EDGE.x0));let bg=null;if(mc){mc.width=MW*2;mc.height=MH*2;geoData().then(g=>{bg=overview(g,MW,MH);mk='';ask()})}
 function mini(yaw){if(!bg)return;const X=(T.x-EDGE.x0)/(EDGE.x1-EDGE.x0)*MW,Y=(T.z-EDGE.z0)/(EDGE.z1-EDGE.z0)*MH,r=clamp(dist()/900,13,60),k=[X.toFixed(1),Y.toFixed(1),yaw.toFixed(2),r.toFixed(0)].join();if(k===mk)return;mk=k;const g=mc.getContext('2d');g.setTransform(2,0,0,2,0,0);g.drawImage(bg,0,0,MW,MH);const a=-yaw-Math.PI/2;g.fillStyle='#6ea8ff55';g.beginPath();g.moveTo(X,Y);g.arc(X,Y,r,a-.45,a+.45);g.fill();g.fillStyle='#fff';g.strokeStyle='#0b1424';g.lineWidth=2;g.beginPath();g.arc(X,Y,4.5,0,7);g.fill();g.stroke()}

 /* What is shown */
 const openBy=l=>!l.fu||plans||byLine(l.k)?.s==='Under construction',glowUp=()=>{for(const i of items){const hot=i===sel?.42:i===hov?.22:0;i.solid.emissive.set(TINT[KEY(i.d)]).multiplyScalar(hot);i.ghost.emissive.copy(i.solid.emissive)}};
 function state(y,p=plans){for(const i of items){const old=i.d.s===DONE_S,v=on[layer(i.d)]&&(mode==='all'||(mode==='old')===old)&&(!fil.h||i.d.h>=fil.h)&&(!fil.type||i.d.group===fil.type)?look(i.d,y,p):'';i.now=v;i.mesh.visible=!!v;if(i.edge)i.edge.visible=v==='ghost';if(i.rig)i.rig.visible=v==='ghost';i.mesh.material=v==='ghost'?i.ghost:i.solid;i.mesh.castShadow=(cmp?look(i.d,cmp.y):v)==='solid'&&!!v;i.mesh.renderOrder=v==='ghost'?2:0}}
 function apply(){state(year);glowUp();for(const t of tags)if(t.area){const n=t.L.filter(i=>i.now).length;t.b.textContent=t.name+(n?' '+n:'');t.b.title=`${n} of ${t.n} tracked projects shown`;t.w=t.b.textContent.length*7.6+26;t.css=null}const da=w.dots.geometry.attributes.on;items.forEach((i,n)=>da.setX(n,i.now?1:0));da.needsUpdate=true;w.dots.visible=!o.hero;
  for(const l of w.lines)l.mesh.forEach(m=>m.visible=on.transit&&openBy(l));for(const h of w.halts)h.mesh.visible=on.transit&&openBy({fu:h.fu,k:h.l});
  w.nature.forEach(m=>m.visible=on.park);w.woods=on.park;w.low=on.ctx;w.context.visible=on.ctx;w.reach(camera.position);w.trees();for(const i of items)if(i.d.s!==DONE_S)i.ghost.opacity=(i.d.s===BUILD_S?.4:.27)*((blend?.b||light)==='day'?1.7:1);
  const sk=on.ctx+'|'+on.park+items.map(i=>i.mesh.castShadow?1:0).join('');if(sk!==shade){shade=sk;renderer.shadowMap.needsUpdate=true}ui();save();ask()}
 function ui(){blAt=0;$('.g-bar output').innerHTML=note(year)+(plans?' Plans with no date are included. That is not a forecast.':'');$('#und').checked=plans;
  for(const [a,v] of [['md',mode],['lt',blend?.b||light],['y',year]])$$(`[data-${a}]`).forEach(b=>b.setAttribute('aria-pressed',b.dataset[a]==v));
  $('.split').hidden=!cmp;$('#cmp').setAttribute('aria-pressed',!!cmp);$('#cmp').textContent=cmp?'Stop comparing':'Compare two years';if(cmp){$('.split').style.setProperty('--x',cmp.x*100+'%');$('.split select').value=cmp.y;$('.split .sr').textContent=year;$('.split button').setAttribute('aria-valuenow',Math.round(cmp.x*100))}
  const n=(fil.h?1:0)+(fil.type?1:0)+Object.keys(on).filter(k=>!on[k]&&!(k==='ctx'&&mode==='new')).length,f=$('.g-fb span');if(f)f.textContent=n?`Filters (${n})`:'Filters'}
 // The address keeps the exact view, so it can be bookmarked or shared
 const save=()=>{if(!full||gone||fly||walk||touches.size||glide||goal||!location.hash.startsWith('#/skyline'))return;sph.setFromVector3(v3.copy(camera.position).sub(T));const [la,lo]=geoAt(T.x,T.z),u='#/skyline?at='+[la.toFixed(5),lo.toFixed(5),Math.round(sph.radius),Math.round(sph.theta*180/Math.PI),Math.round(sph.phi*180/Math.PI),Math.round(T.y)].join()+(sel?'&tower='+sel.d.id:'')+'&year='+year+(plans?'&plans=1':'')+(cmp?'&compare='+cmp.y:'');if(u!==location.hash)history.replaceState(null,'',u)};
 function reveal(i){const d=i.d;if(i.now)return;fil.h=0;fil.type='';if($('#fh')){$('#fh').value=0;$('#ft').value=''}if(mode!=='all'&&(mode==='old')!==(d.s===DONE_S))mode='all';if(!look(d,year,plans)){year=YEARS.find(y=>look(d,y))||year;if(!look(d,year))plans=true}on[layer(d)]=true;const c=$(`[data-l=${layer(d)}]`);if(c)c.checked=true}
 function choose(i,move){sel=i;pick.hidden=!i;el.classList.toggle('picked',!!i);if(i){const d=i.d;reveal(i);const s=source(d);
   pick.innerHTML=`<button class="x" aria-label="Close">×</button>${d.ph?`<img src="img/${d.ph}.jpg" alt="${d.phCap||d.n}">`:''}<div>${d.phCap?`<p class="cap">${d.phCap}</p>`:''}${o.status(d)}<h2>${d.n}</h2>${info(d)}<p>${!d.h?'The height in metres is not published, so only the site is marked.':i.real?'Shape from OpenStreetMap.':d.tw>1?`Simplified shape for the tallest of ${d.tw} buildings. The others are not drawn.`:'Simplified shape: the height is right, the design is not.'} Source: <a href="${s.u}">${s.n}</a>, checked ${VERIFIED}.</p><div class="btns"><a class="btn go sm" href="#/tower/${d.id}">Full profile</a><button class="btn sm" data-add>${picks.get().includes(d.id)?'In comparison':'Compare'}</button></div></div>`;
   if(move){panel();const H=d.h||40,tall=el.clientWidth<900,r=Math.max(620,H*3.4)*(tall?1.35:1);v3.set(camera.position.x-T.x,0,camera.position.z-T.z);if(v3.length()<1)v3.set(.4,0,1);v3.normalize().multiplyScalar(r);go([i.x+v3.x,H*.95+130,i.z+v3.z],[i.x,tall?0:H*.45,i.z])}}apply()}

 /* Pointing */
 const ray=new THREE.Raycaster(),pt=new THREE.Vector2();
 function hit(e){const b=canvas.getBoundingClientRect(),X=e.clientX-b.left,Y=e.clientY-b.top;if(cmp){const l=X/b.width<cmp.x;state(l?cmp.y:year,!l&&plans)}pt.set(X/b.width*2-1,1-Y/b.height*2);ray.setFromCamera(pt,camera);const h=ray.intersectObjects(items.filter(i=>i.mesh.visible).map(i=>i.mesh))[0];if(h&&h.distance<5200)return items.find(i=>i.mesh===h.object);
  let best=null,m=e.pointerType==='touch'?22:13;if(w.dots.visible)for(const i of items)if(i.now){v3.set(i.x,(i.d.h||10)+20,i.z);if(v3.distanceTo(camera.position)<5200)continue;v3.project(camera);if(v3.z>1)continue;const d=Math.hypot((v3.x+1)/2*b.width-X,(1-v3.y)/2*b.height-Y);if(d<m){m=d;best=i}}return best||h&&items.find(i=>i.mesh===h.object)}
 /* Mouse, trackpad and touch */
 let down=null,busy=0,tapAt=0,act=null,zoomOn=full;const touches=new Map(),two=()=>{const [a,b]=[...touches.values()];return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(20,Math.hypot(a.x-b.x,a.y-b.y)),a:Math.atan2(b.y-a.y,b.x-a.x)}};
 const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),TURN=()=>Math.PI/Math.max(500,el.clientHeight);
 // A press becomes a move or a turn; with a second finger, a pinch or a tilt
 const begin=(x,y,turn)=>{trail=[];if(turn)pivot();act={k:turn?'turn':'pan',x,y,A:turn?null:grab(x,y)||dirAt(x,y,new V()).multiplyScalar(Math.min(dist(),reachOf(12))).add(camera.position)};canvas.style.cursor=turn?'move':'grabbing'};
 canvas.addEventListener('contextmenu',e=>e.preventDefault(),S);
 canvas.addEventListener('pointerdown',e=>{if(o.hero)return;stopAll();hintOff();tip.hidden=true;zoomOn=true;if(!o.embed||e.pointerType!=='touch')canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,{x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY});act=null;
  down=touches.size>1?null:{x:e.clientX,y:e.clientY,turn:e.button>0||e.ctrlKey||e.shiftKey||e.metaKey,touch:e.pointerType==='touch'};if(o.embed&&down)down.turn=!down.turn;
  if(touches.size===2&&!walk){const m=two();act={k:'wait',m,A:grab(m.x,m.y)||T.clone(),sum:0}}ask()},S);
 canvas.addEventListener('pointermove',e=>{const q=touches.get(e.pointerId);if(!q){hover(e);return}const px=q.x,py=q.y;q.x=e.clientX;q.y=e.clientY;
  if(walk){if(touches.size>1)return;const k=.0032*(small?1.4:1);walk.yaw+=(q.x-px)*k;walk.pitch=clamp(walk.pitch+(q.y-py)*k,-1.3,1.4);return ask()}
  if(touches.size===2&&act?.m){const m=two(),l=act.m;
   if(act.k==='wait'){const [a,b]=[...touches.values()].map(t=>[t.x-t.x0,t.y-t.y0]),la=Math.hypot(...a),lb=Math.hypot(...b);if(Math.min(la,lb)<4&&Math.max(la,lb)<20)return;const up=v=>Math.abs(v[1])>1.6*Math.abs(v[0]);act.k=Math.min(la,lb)>=4&&up(a)&&up(b)&&a[1]*b[1]>0?'tilt':'pinch';if(act.k==='tilt')pivot();act.m=m;return}
   if(act.k==='tilt')spin(0,(l.y-m.y)*TURN()*1.3);else{pan(l.x,l.y,m.x,m.y,act.A);zoom(l.d/m.d,act.A);const t=wrap(m.a-l.a);act.sum+=t;if(act.free||Math.abs(act.sum)>.13){act.free=1;around0(act.A,t)}}act.m=m;return ask()}
  if(touches.size>1)return;
  if(!act){if(down&&Math.hypot(q.x-down.x,q.y-down.y)<(down.touch?8:4))return;down?begin(down.x,down.y,down.turn):begin(px,py,!!o.embed)}
  if(act.k==='turn'){const t=(act.x-q.x)*TURN(),p=(act.y-q.y)*TURN()*(o.embed&&e.pointerType==='touch'?0:.8);spin(t,p);mark(0,0,t,p)}else{const [x,z]=pan(act.x,act.y,q.x,q.y,act.A);mark(x,z,0,0)}act.x=q.x;act.y=q.y;ask()},S);
 function hover(e){if(e.pointerType==='touch'||e.buttons||busy||fly||glide||goal||o.hero)return;busy=1;requestAnimationFrame(()=>{busy=0});const i=hit(e);canvas.style.cursor=i?'pointer':'grab';if(i!==hov){hov=i;glowUp();ask()}if(!i){tip.hidden=true;return}
  requestAnimationFrame(()=>{if(gone||hov!==i||touches.size)return;tip.innerHTML=`<b>${i.d.n}</b><em>${o.size(i.d)}</em>${i.d.top?'Topped out':i.d.s}. ${o.due(i.d)}`;tip.hidden=false;tip.style.left=Math.min(e.clientX+18,innerWidth-310)+'px';tip.style.top=Math.min(e.clientY+18,innerHeight-120)+'px'})}
 const lift=e=>{if(!touches.delete(e.pointerId))return;canvas.style.cursor='grab';if(touches.size){act=null;down=null;return}
  if(act){if(e.type==='pointerup'&&(act.k==='pan'||act.k==='turn'))release()}
  else if(down&&!walk&&e.type==='pointerup'&&e.button===0&&!e.ctrlKey){const now=performance.now();if(full&&now-tapAt<340){tapAt=0;if(!fly)zoomTo(-.95,e.clientX,e.clientY)}else{tapAt=now;const i=hit(e);if(i||sel)choose(i||null,!!i&&full&&Math.hypot(i.x-camera.position.x,i.z-camera.position.z)>2600)}}act=null;down=null;ask()};
 for(const t of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(t,lift,S);
 canvas.addEventListener('pointerleave',()=>{if(o.embed&&!touches.size)zoomOn=false;tip.hidden=true;if(hov){hov=null;glowUp();ask()}},S);
 // Wheel notches, trackpad scrolling and trackpad pinches all feed one smooth zoom
 canvas.addEventListener('wheel',e=>{if(!zoomOn||o.hero)return;e.preventDefault();hintOff();tip.hidden=true;drift=0;if(fly&&!fly.then)fly=null;if(fly)return;const px=e.deltaY*(e.deltaMode===1?33:e.deltaMode===2?400:1);
  if(walk){const v=clamp(-px*.07,-9,9);step(-Math.sin(walk.yaw)*v,-Math.cos(walk.yaw)*v);return ask()}zoomTo(clamp(px*(e.ctrlKey?.011:.0023),-.4,.4),e.clientX,e.clientY)},{...S,passive:false});
 // The compass works like a small joystick: drag it to turn and tilt, click it to face north
 const cp=$('.cp');if(cp){let q=null,far=0;cp.addEventListener('pointerdown',e=>{cp.setPointerCapture(e.pointerId);stopAll();hintOff();q=[e.clientX,e.clientY];far=0;if(!walk)pivot()},S);cp.addEventListener('pointermove',e=>{if(!q)return;const x=e.clientX-q[0],y=e.clientY-q[1];far+=Math.hypot(x,y);if(far<4)return;q=[e.clientX,e.clientY];if(walk){walk.yaw+=x*.012;walk.pitch=clamp(walk.pitch-y*.008,-1.3,1.4)}else spin(x*.012,-y*.008);ask()},S);for(const t of ['pointerup','pointercancel'])cp.addEventListener(t,()=>{q=null},S);
  cp.addEventListener('click',e=>{if(e.detail&&far>=4)return;if(walk){walk.yaw=0;return ask()}sph.setFromVector3(v3.copy(camera.position).sub(T));v3.setFromSphericalCoords(sph.radius,sph.phi,0);go(v3.add(T).toArray(),T.toArray(),600)},S)}
 // Keyboard, for anyone not typing in a field
 const key=e=>{const n=e.key.toLowerCase(),k=e.shiftKey&&SHIFT[n]||KEYS[n];if(!k||e.altKey||o.hero||e.type==='keydown'&&(e.ctrlKey||e.metaKey))return;if(e.type==='keyup'&&SHIFT[n])for(const q of [SHIFT[n],KEYS[n]])if(q!==k)held.delete(q);const a=document.activeElement;if(e.type==='keydown'){if(a!==canvas&&(o.embed||a!==document.body&&a?.id!=='view'&&!a?.closest('.g-nav')))return;e.preventDefault();hintOff();if(!held.size)last=performance.now();held.add(k);downAt.set(k,performance.now());ask()}else setTimeout(()=>{if(performance.now()-(downAt.get(k)||0)>=110)held.delete(k)},Math.max(0,120-(performance.now()-(downAt.get(k)||0))))},downAt=new Map();
 addEventListener('keydown',key,S);addEventListener('keyup',key,S);addEventListener('blur',()=>held.clear(),S);
 $$('[data-k]').forEach(b=>{const k=b.dataset.k;let t0=0;const start=()=>{t0=performance.now();hintOff();if(!held.size)last=t0;held.add(k);ask()},stop=()=>{if(!t0)return;const left=170-(performance.now()-t0);t0=0;setTimeout(()=>held.delete(k),Math.max(0,left))};b.addEventListener('pointerdown',e=>{b.setPointerCapture(e.pointerId);start()},S);for(const t of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(t,stop,S);b.addEventListener('click',e=>{if(!e.detail){start();stop()}},S);b.addEventListener('contextmenu',e=>e.preventDefault(),S)});

 /* Panels */
 const hintBox=$('.g-hint');let ht=0;function hint(t){if(!hintBox)return;hintBox.textContent=t;hintBox.hidden=false;clearTimeout(ht);ht=setTimeout(hintOff,9000)}function hintOff(){if(hintBox)hintBox.hidden=true}
 const panel=id=>{for(const [s,b] of [['.g-filt','.g-fb'],['.g-help','[data-help]']]){const p=$(s);if(!p)return;p.hidden=s!==id||!p.hidden;$(b).setAttribute('aria-expanded',!p.hidden)}};
 const FIND=full?[{n:'Whole GTA',s:'All tracked projects',go:()=>place('gta')},{n:'All Toronto',s:'The whole city',go:()=>place('toronto')},...DISTRICTS.map(d=>({n:d.n,s:d.c,go:()=>place(d.id)})),...items.map(i=>({n:i.d.n,s:[i.d.a,i.d.c].filter(Boolean).join(', '),go:()=>choose(i,true)})),...w.halts.map(h=>({n:h.n+' station',s:h.fu?'Planned station':h.t||'Station',go:()=>toSpot(h.p[0],h.p[2],1100,30)}))].map(f=>({...f,k:(f.n+' '+f.s).toLowerCase()})):[];
 if(full){const q=$('#gq'),ul=$('#gr');let R=[];const list=()=>{const t=q.value.trim().toLowerCase(),W=t.split(/\s+/);R=t?FIND.filter(f=>W.every(x=>f.k.includes(x))).sort((a,b)=>(b.n.toLowerCase().startsWith(t)-a.n.toLowerCase().startsWith(t))).slice(0,8):FIND.slice(0,2+DISTRICTS.length);ul.innerHTML=R.map((f,n)=>`<li><button data-r="${n}"><b>${f.n}</b><small>${f.s}</small></button></li>`).join('')||'<li class="no">Nothing matches. Try a building, station or area.</li>';ul.hidden=false},shut=()=>{ul.hidden=true},take=n=>{const f=R[n];if(!f)return;q.value='';shut();q.blur();canvas.focus({preventScroll:true});f.go()};
  q.addEventListener('focus',list,S);q.addEventListener('input',list,S);ul.addEventListener('click',e=>{const b=e.target.closest('[data-r]');if(b)take(+b.dataset.r)},S);$('.g-find').addEventListener('keydown',e=>{const L=[...ul.querySelectorAll('button')],n=L.indexOf(document.activeElement);if(e.key==='Enter'&&e.target===q){e.preventDefault();take(0)}if(e.key==='Escape'){shut();q.blur()}if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const m=n+(e.key==='ArrowDown'?1:-1);(L[m]||(m<0?q:L.at(-1)))?.focus()}},S);document.addEventListener('pointerdown',e=>{if(!e.target.closest?.('.g-find'))shut()},S);
  $('.g-mini').addEventListener('click',e=>{if(!e.detail)return place('gta');const b=mc.getBoundingClientRect();toSpot(EDGE.x0+(e.clientX-b.left)/b.width*(EDGE.x1-EDGE.x0),EDGE.z0+(e.clientY-b.top)/b.height*(EDGE.z1-EDGE.z0),clamp(dist(),900,5000),20)},S)}
 el.addEventListener('click',e=>{const f=s=>e.target.closest(s);let b;
  if(b=f('[data-go]'))place(b.dataset.go);if(f('[data-areas]'))$('#gq').focus();if(b=f('[data-flat]')){const up=b.dataset.up==='true';if(walk){leaveWalk();return}pivot();sph.setFromVector3(v3.copy(camera.position).sub(T));v3.setFromSphericalCoords(sph.radius,up?Math.min(1.15,tip0(sph.radius)):LOW,sph.theta);go(v3.add(T).toArray(),T.toArray(),800)}
  if(f('[data-walk]'))walk?leaveWalk():fly?.then?endWalk():startWalk();if(f('.g-fb'))panel('.g-filt');if(f('[data-help]'))panel('.g-help');if(f('[data-shut]'))panel();
  if(b=f('[data-y]')){year=+b.dataset.y;apply()}if(b=f('[data-md]')){mode=b.dataset.md;on.ctx=mode!=='new';const c=$('[data-l=ctx]');if(c)c.checked=on.ctx;if(mode==='new'&&year===2026&&!plans&&undated)plans=true;if(sel&&(mode==='old')!==(sel.d.s===DONE_S)&&mode!=='all')choose(null);else apply()}
  if((b=f('[data-lt]'))&&b.dataset.lt!==light&&!blend){blend={a:light,b:b.dataset.lt,t0:performance.now()};apply()}
  if((b=f('[data-add]'))&&sel){const id=sel.d.id;if(picks.get().includes(id))location.hash='#/compare';else b.textContent=picks.toggle(id)?'In comparison':'Four is the limit'}if(f('.pick .x'))choose(null)},S);
 el.addEventListener('keydown',e=>{if(e.key==='Escape'){if($('.g-filt')&&(!$('.g-filt').hidden||!$('.g-help').hidden))panel();else if(sel)choose(null)}},S);
 $('#und').addEventListener('change',e=>{plans=e.target.checked;apply()},S);$('#cmp').addEventListener('click',()=>{cmp=cmp?null:{y:2026,x:.5};if(cmp&&year===2026)year=2030;apply()},S);
 for(const [id,k] of [['#fh','h'],['#ft','type']])$(id)?.addEventListener('change',e=>{fil[k]=k==='h'?+e.target.value:e.target.value;apply()},S);
 $$('[data-l]').forEach(c=>c.addEventListener('change',()=>{on[c.dataset.l]=c.checked;if(sel&&!on[layer(sel.d)])choose(null);else apply()},S));
 const bar=$('.split button'),slide=x=>{cmp.x=clamp(x,.05,.95);apply()};$('.split select').addEventListener('change',e=>{cmp.y=+e.target.value;apply()},S);
 bar.addEventListener('pointerdown',e=>{bar.setPointerCapture(e.pointerId);e.preventDefault();bar.focus()},S);bar.addEventListener('pointermove',e=>{if(bar.hasPointerCapture(e.pointerId)){const b=el.getBoundingClientRect();slide((e.clientX-b.left)/b.width)}},S);bar.addEventListener('keydown',e=>{const k={ArrowLeft:-.03,ArrowRight:.03}[e.key];if(k){e.preventDefault();e.stopPropagation();slide(cmp.x+k)}},S);

 function size(){const W=el.clientWidth,H=el.clientHeight;if(!W||!H)return;renderer.setSize(W,H,false);camera.aspect=W/H;camera.fov=W<H?56:38;w.dots.material.uniforms.uPx.value=renderer.getPixelRatio();camera.updateProjectionMatrix();ask()}const ro=new ResizeObserver(size);ro.observe(el);size();
 /* Where to begin: a shared view, a chosen building, or an area */
 const first=items.find(i=>i.d.id===o.tower),at=String(o.at||'').split(',').map(Number),set=(p,a)=>{camera.position.set(...p);T.set(...a)};
 if(o.hero){set([-1050,215,2500],[-190,265,0]);base.copy(camera.position).sub(T);if(!still)drift=performance.now()}
 else if(at.length>4&&at.every(Number.isFinite)){const [x,z]=xz(at);T.set(clamp(x,EDGE.x0,EDGE.x1),clamp(at[5]||0,0,600),clamp(z,EDGE.z0,EDGE.z1));camera.position.setFromSphericalCoords(clamp(at[2],40,98000),clamp(at[4]*Math.PI/180,.02,1.54),at[3]*Math.PI/180).add(T)}
 else if(first&&full)set([first.x+900,1100,first.z+1900],[first.x,0,first.z]);else{const v=fit(viewOf(first?districtOf(first.d).id:o.area));set(...v);if(o.embed)camera.position.sub(T).multiplyScalar(.85).add(T)}
 around();if(first&&!(at.length>4&&at.every(Number.isFinite)))choose(first,full);else if(first)choose(first);else apply();
 if(full&&!first){let k=0;try{k=localStorage.getItem('g3d2');localStorage.setItem('g3d2','1')}catch{}if(!k)hint(small?'Drag to move. Pinch to zoom, twist to turn, two fingers up or down to tilt.':'Drag to move. Scroll to zoom. Hold Ctrl and drag to turn and tilt.')}
 const io=new IntersectionObserver(e=>{live=e[0].isIntersecting;if(live)ask()});io.observe(el);
 const end=()=>{gone=true;live=false;io.disconnect();renderer.setScissorTest(false);canvas.style.cursor='';ac.abort();ro.disconnect();cancelAnimationFrame(raf);clearTimeout(lt);clearTimeout(ht);w.wake=null;tip.hidden=true};end.year=(y,p)=>{year=y;if(p!=null)plans=p;apply()};return end}
