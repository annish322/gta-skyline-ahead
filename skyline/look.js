// How the 3D city looks: times of day, sky, water, ground, facades and see-through plans.
// Colours and facade patterns are ours. Shapes, heights and positions come from data and are never changed here.
import * as THREE from 'three';

export const SKYR=15000;
export const LIGHT={
 dusk:{haze:0xa9837f,sky:[[-1,0xa9837f],[.02,0xb98a7c],[.06,0xdba072],[.13,0xb58791],[.32,0x5b6795],[1,0x1e2d55]],hemi:[0xaeb9e0,0x4a3d3c,1.7],sun:[0xffb070,4.6],land:0x5d5c52,paved:0x5a5550,water:0x33506a,park:0x4c6440,tree:0x55703f,road:0x46474b,walk:0x7b736c,hwy:0x54514f,ctx:0xf0e6de,night:.55,exp:1.08,cloud:0xffc9a4,at:[-2600,1150,1100]},
 night:{haze:0x1a2440,sky:[[-1,0x1a2440],[0,0x263556],[.06,0x1e2a4a],[.22,0x111b35],[1,0x060b18]],hemi:[0x7088bd,0x161a24,1.5],sun:[0xa8bcff,1.1],land:0x2c3230,paved:0x2b2f38,water:0x14253d,park:0x1f3626,tree:0x2b442f,road:0x2a2d34,walk:0x3f434c,hwy:0x33343a,ctx:0x9aa6be,night:1.25,exp:1.18,cloud:0x2c3a5c,at:[-2600,1350,1500]},
 day:{haze:0xc4d5e3,sky:[[-1,0xc4d5e3],[0,0xc4d5e3],[.05,0xaecbe4],[.28,0x6fa3d6],[1,0x2f6bb0]],hemi:[0xcfe0f5,0x7f7a6a,1.9],sun:[0xfff0d6,4.1],land:0x98a088,paved:0xa19f99,water:0x2c6483,park:0x6d9650,tree:0x4c7a38,road:0x63666b,walk:0xb4b1a8,hwy:0x74757a,ctx:0xffffff,night:0,exp:.9,cloud:0xffffff,at:[-1700,2900,2100]}};

/* Values shared by every shader */
export const U={night:{value:1},haze:{value:new THREE.Color()},sky:{value:new THREE.Color()},time:{value:0},map:{value:null},sun:{value:new THREE.Vector3(0,1,0)},sunCol:{value:new THREE.Color()},paved:{value:new THREE.Color()},cloud:{value:new THREE.Color()},heat:{value:0}};
const SHARED={uNight:U.night,uHaze:U.haze,uSky:U.sky,uTime:U.time,uSun:U.sun,uSunCol:U.sunCol,uHeat:U.heat};

const c1=new THREE.Color(),c2=new THREE.Color(),t2=new THREE.Color(),va=new THREE.Vector3(),vb=new THREE.Vector3();
const skyAt=(L,t,c)=>{const k=Math.max(1,L.sky.findIndex(q=>q[0]>=t)),p=L.sky[k-1],q=L.sky[k];return c.set(p[1]).lerp(c2.set(q[1]),(t-p[0])/(q[0]-p[0]))};
// k blends from one time of day to the next. Shadows are redrawn only when the sun has moved.
export function setLight(w,renderer,m,to=m,k=0){
 const A=LIGHT[m],B=LIGHT[to],mix=(a,b)=>c1.set(a).lerp(c2.set(b),k),n=(a,b)=>a+(b-a)*k,a=w.dome.geometry.attributes;
 for(let i=0,y0=NaN;i<a.position.count;i++){const y=a.position.getY(i);if(y!==y0){y0=y;skyAt(A,y/SKYR,c1);if(k)c1.lerp(skyAt(B,y/SKYR,t2),k)}a.color.setXYZ(i,c1.r,c1.g,c1.b)}
 a.color.needsUpdate=true;
 U.haze.value.copy(mix(A.haze,B.haze));U.sky.value.copy(mix(A.sky.at(-2)[1],B.sky.at(-2)[1]));U.paved.value.copy(mix(A.paved,B.paved));U.cloud.value.copy(mix(A.cloud,B.cloud));
 w.scene.background.copy(U.haze.value);w.scene.fog.color.copy(U.haze.value);
 w.hemi.color.copy(mix(A.hemi[0],B.hemi[0]));w.hemi.groundColor.copy(mix(A.hemi[1],B.hemi[1]));w.hemi.intensity=n(A.hemi[2],B.hemi[2]);
 w.sun.color.copy(mix(A.sun[0],B.sun[0]));w.sun.intensity=n(A.sun[1],B.sun[1]);U.sunCol.value.copy(w.sun.color).multiplyScalar(w.sun.intensity/4);
 U.sun.value.copy(va.set(...A.at).normalize()).lerp(vb.set(...B.at).normalize(),k).normalize();
 for(const q in w.mats)if(q in A)w.mats[q].color.copy(mix(A[q],B[q]));
 U.night.value=n(A.night,B.night);renderer.toneMappingExposure=n(A.exp,B.exp);
 const s=(k<.5?A:B).at;if(w.sunAt!==s){w.sunAt=s;w.aim()}}

/* Adds world position, normal and shared values to a standard lit material, then runs one extra step of shading */
// three.js shares compiled shaders between materials whose hooks have the same text, so each distinct step needs its own key
const patch=(m,frag,seed,head='')=>{m.customProgramCacheKey=()=>frag+head;m.onBeforeCompile=s=>{Object.assign(s.uniforms,SHARED,{uMap:U.map,uPaved:U.paved});
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;varying vec3 vN;'+(seed?'attribute vec2 aS;varying vec2 vS;':'')).replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\nmat3 iM=mat3(instanceMatrix);vW=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;vN=normalize(mat3(modelMatrix)*(iM*(normal/vec3(dot(iM[0],iM[0]),dot(iM[1],iM[1]),dot(iM[2],iM[2])))));\n#else\nvW=(modelMatrix*vec4(position,1.)).xyz;vN=normalize(mat3(modelMatrix)*normal);\n#endif\n'+(seed?'vS=aS;':''));
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;varying vec3 vN;'+(seed?'varying vec2 vS;':'')+'uniform float uNight,uTime,uHeat;uniform vec3 uHaze,uSky,uSun,uSunCol,uPaved;uniform sampler2D uMap;float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}'+head).replace('#include <emissivemap_fragment>',frag+'\n#include <emissivemap_fragment>')};return m};

/* Facades. aS.x holds the material class plus a random fraction; aS.y the building's height.
   0 brick with punched windows, 1 concrete slabs with balconies, 2 curtain-wall glass, 3 dark steel and glass, 4 stone or metal grid, 5 plain, 6 older masonry with arched windows and no shopfronts. */
export const BRICK=0,SLAB=1,GLASS=2,STEEL=3,GRID=4,PLAIN=5,OLD=6;
// Heights as colour: low to high, readable without relying on red against green
export const RAMP=[[0,0x34507d],[30,0x3f7fa6],[75,0x4fb0a5],[125,0xa7cf7a],[175,0xf2d160],[240,0xf08a45],[300,0xd1453f]];
const rampGLSL=`vec3 heat(float h){vec3 c=vec3(${new THREE.Color(RAMP[0][1]).toArray().map(v=>v.toFixed(4))});${RAMP.slice(1).map(([h,x],i)=>`c=mix(c,vec3(${new THREE.Color(x).toArray().map(v=>v.toFixed(4))}),smoothstep(${RAMP[i][0]}.,${h}.,h));`).join('')}return c;}`;
// A window opening with edges softened to one pixel, so distant walls do not shimmer
const box='vec2 pw;float bx(vec2 f,float a,float b,float c,float d){vec2 w=pw*.5;return smoothstep(a-w.x,a+w.x,f.x)*(1.-smoothstep(b-w.x,b+w.x,f.x))*smoothstep(c-w.y,c+w.y,f.y)*(1.-smoothstep(d-w.y,d+w.y,f.y));}';
export const facade=(opt,lit)=>patch(new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,...opt}),`{
 vec3 V=normalize(cameraPosition-vW);float cls=floor(vS.x+.001),sd=fract(vS.x),top=vS.y;vec3 wall=diffuseColor.rgb;
 if(abs(vN.y)<.5){
  float u=dot(vW.xz,vec2(-vN.z,vN.x)),y=vW.y,avg=.3,shine=.1,glow=.34;vec2 sz=vec2(3.4,3.2);
  if(cls>5.5){sz=vec2(2.9,4.4);avg=.22;shine=.08;glow=.3;}else if(cls>4.5)avg=0.;else if(cls>3.5){sz=vec2(3.,3.9);avg=.42;shine=.18;glow=.24;}else if(cls>2.5){sz=vec2(1.6,3.8);avg=.62;shine=.24;glow=.2;}else if(cls>1.5){sz=vec2(1.6,3.8);avg=.78;shine=.36;glow=.2;}else if(cls>.5){sz=vec2(6.4,2.95);avg=.44;shine=.2;glow=.32;}
  vec2 q=vec2(u,y)/sz,c=floor(q),f=fract(q);float w=max(fwidth(q.x),fwidth(q.y)),deep=0.,k=1.-smoothstep(.28,1.1,w),pane=0.;vec3 tone=wall;pw=min(fwidth(q)+1e-4,.5);float fy=fwidth(y);
  if(cls>1.5&&cls<3.5)k=mix(min(k,1.-smoothstep(.12,.45,w)),k,min(uNight,1.));// By day, fine glazing bars blur sooner than windows in a wall
  // Window detail is worked out only where it is near enough to show
  if(k<=0.){if(cls>1.5&&cls<2.5)tone=mix(mix(vec3(.10,.125,.145),wall*.5,.55),mix(wall,vec3(.62,.66,.69),.6)*(fract(sd*17.)<.4?1.15:.75),.1);}
  else if(cls>5.5){float ar=.84-1.5*(f.x-.5)*(f.x-.5)/.2;pane=bx(f,.34,.66,.2,min(.84,ar));deep=.34;tone*=mix(1.,.93+.14*hs(floor(vec2(u/.9,y/.45))),1.-smoothstep(.2,.8,fy/.45));tone*=1.-.16*smoothstep(.965,.985,f.y)*k;tone*=1.+.16*bx(f,.29,.71,.14,.2)*k;}
  else if(cls<.5){deep=.16;pane=bx(f,.27,.73,.3,.82);float course=1.-smoothstep(.1,.5,fy/.3);tone*=1.-.1*course*step(.78,fract(y/.3));tone*=1.+.22*bx(f,.23,.77,.24,.3)*k;}
  else if(cls<1.5){float slab=step(f.y,.1),bal=step(.5,hs(vec2(c.x,floor(sd*97.))));pane=bx(f,.05,.95,mix(.34,.1,bal),1.1);deep=.3*bal;tone*=1.+.1*slab*k;tone=mix(tone,tone*mix(1.,.6,step(.44,f.y)),bal*(1.-slab)*k*.7);pane*=mix(1.,.8,bal);}
  else if(cls<3.5){float v=fract(sd*17.);pane=bx(f,.07,1.1,cls>2.5?.24:v<.4?.1:v<.75?.3:.2,1.1);if(cls<2.5){float mul=mix(.1,1.-smoothstep(.07,.07+pw.x,f.x),k);tone=mix(mix(vec3(.10,.125,.145),wall*.5,.55),mix(wall,vec3(.62,.66,.69),.6)*(v<.4?1.15:.75),mul);}}
  else if(cls<4.5){pane=bx(f,.24,.76,.2,.86);deep=.2;}
  // Street level of larger buildings is mostly shopfront; the last metre is a parapet
  float shop=step(y,4.6)*step(12.,top)*step(cls,4.5),cap=step(top-1.3,y)*step(12.,top);pane=mix(pane,step(.04,f.x)*step(y,3.9)*step(.5,y),shop)*(1.-cap);deep*=1.-shop;
  // Windows sit back from the wall: the head and the side away from the sun fall in shadow
  float side=dot(uSun.xz,vec2(-vN.z,vN.x)),face=max(dot(uSun,vN),.12),hd=clamp(deep*uSun.y/face/sz.y*1.3,0.,.4),sd2=clamp(deep*abs(side)/face/sz.x*1.3,0.,.3);float edge=side>0.?f.x+sd2:1.-f.x+sd2;float hide=deep*k>0.?max(smoothstep(.84-hd,.86-hd,f.y),smoothstep(.72,.75,edge))*pane*k*(1.-.6*min(uNight,1.)):0.;
  // Tall buildings have a louvred service floor every so often
  float mech=step(110.,top)*step(.5,cls)*step(cls,4.5)*step(mod(c.y+floor(sd*23.),23.),.5)*step(12.,c.y);pane*=1.-mech;tone=mix(tone,tone*(.74+.14*step(.5,fract(y*1.6))*k),mech);tone*=1.+.12*cap;
  vec3 pan=mix(vec3(.075,.095,.115),wall*.42,step(1.5,cls)*step(cls,2.5));pan=mix(pan,vec3(.03,.026,.022),step(2.5,cls)*step(cls,3.5));pan*=mix(1.,.75+.5*hs(c+sd*31.),k);
  diffuseColor.rgb=mix(mix(tone,pan,avg*.8),mix(tone,pan,pane),k)*(1.-.45*hide)*(.62+.38*smoothstep(0.,30.,y));
  // Each pane leans very slightly, so a glass wall breaks the sky up instead of mirroring it as one sheet
  vec3 nn=normalize(vN+k*(vec3(hs(c+7.1),hs(c+3.7),hs(c+9.3))-.5)*.05),r=reflect(-V,nn);float fr=pow(1.-clamp(dot(V,nn),0.,1.),4.);
  vec3 rf=mix(uHaze*.42,mix(uHaze,uSky,clamp(r.y*1.6,0.,1.)),smoothstep(-.12,.1,r.y+.04*hs(floor(vec2(u/19.,sd*9.)))));float g=mix(avg,pane,k)*(1.-.72*hide);
  totalEmissiveRadiance+=g*rf*(shine+fr*(.35+shine));totalEmissiveRadiance+=g*uSunCol*pow(max(dot(r,uSun),0.),180.)*shine*5.;
  vec2 room=vec2(floor(c.x/(cls>1.5?4.:1.)),c.y);float on=step(1.-glow*(.45+sd*.9),hs(room+floor(vN.xz*7.+.37)*13.+floor(sd*991.)));
  vec3 lamp=mix(vec3(1.,.72,.4),vec3(.86,.92,1.),step(.62,hs(vec2(sd*91.,3.))));
  totalEmissiveRadiance+=uNight*lamp*(on*pane*k*.62*(.5+.5*hs(c.yx))+${lit}*(1.-k)*avg+shop*pane*k*.45);
 }else{
  float house=step(cls,.5)*step(top,13.);vec3 roof=mix(vec3(.2,.2,.205)+.2*sd,wall*.6,.3);roof=mix(roof,mix(mix(vec3(.13,.125,.125),vec3(.2,.15,.12),fract(sd*7.)),vec3(.27,.26,.25),step(.72,fract(sd*13.))),house);
  if(cls>4.5)roof=wall;float d=length(cameraPosition-vW);diffuseColor.rgb=roof*(1.+(vn(vW.xz*.9)-.5)*.22*(1.-smoothstep(300.,1400.,d)));}
 if(uHeat>.5){float l=dot(diffuseColor.rgb,vec3(.33))/max(.04,dot(wall,vec3(.33)));diffuseColor.rgb=heat(top)*clamp(.45+l*.45,.4,1.05);totalEmissiveRadiance=totalEmissiveRadiance*.12+diffuseColor.rgb*.05;}
}`,1,box+rampGLSL);
// Plans that do not exist yet: thin floor plates of light instead of walls
export const plan=opt=>patch(new THREE.MeshLambertMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,...opt}),`{float q=vW.y/10.2,w=fwidth(q),ln=step(.7,fract(q)),k=1.-smoothstep(.2,.8,w);float fr=pow(1.-abs(dot(normalize(cameraPosition-vW),vN)),2.);
 diffuseColor.a*=mix(.95,.45+1.5*ln,k)*(.8+.9*fr);totalEmissiveRadiance+=diffuseColor.rgb*(.16+.16*uNight);}`);

// Three crossing wave trains give the lake a real slope, so the sun breaks into glitter instead of one flat patch
export const lake=()=>patch(new THREE.MeshLambertMaterial(),`{vec3 V=normalize(cameraPosition-vW);float d=length(cameraPosition-vW),a=1.-smoothstep(500.,5200.,d);vec2 p=vW.xz;
 vec2 s=vec2(cos(p.x*.019+uTime*.45),cos(p.y*.031-uTime*.38))*.03+a*(vec2(.8,.6)*cos(dot(p,vec2(.083,.061))+uTime*.9)*.05+vec2(-.5,.86)*cos(dot(p,vec2(-.17,.29))+uTime*1.3)*.06+(vec2(vn(p*.22+uTime*.3),vn(p*.22+9.-uTime*.25))-.5)*.2);
 vec3 n=normalize(vec3(s.x,1.,s.y)),r=reflect(-V,n);float fr=.03+.97*pow(1.-clamp(dot(V,n),0.,1.),5.);
 diffuseColor.rgb*=.86+.2*vn(p*.0016)+.06*(s.x+s.y)*8.*a;totalEmissiveRadiance+=mix(uHaze,uSky,clamp(r.y*1.5,0.,1.))*min(fr,.72)*.85;
 totalEmissiveRadiance+=uSunCol*pow(max(dot(r,uSun),0.),mix(60.,260.,a))*mix(.35,1.6,a);}`);

// Open land is green and built-up land is paved, from how much of each 40 m square is covered by buildings. At night the same map is the city's glow.
export const landMat=MAP=>patch(new THREE.MeshLambertMaterial(),`{vec2 g=vec2((vW.x-(${MAP.x}.))/${MAP.w}.,1.-(vW.z-(${MAP.z}.))/${MAP.h}.);float d=length(cameraPosition-vW),b=g.x>0.&&g.x<1.&&g.y>0.&&g.y<1.?texture2D(uMap,g).r:0.;
 diffuseColor.rgb=mix(diffuseColor.rgb*(.9+.2*vn(vW.xz*.0021)),uPaved,smoothstep(.2,.62,b));diffuseColor.rgb*=1.+(vn(vW.xz*.35)-.5)*.14*(1.-smoothstep(200.,1100.,d));
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.74,.7,.7),min(1.,b*1.5)*smoothstep(3000.,9000.,d));totalEmissiveRadiance+=uNight*vec3(1.,.66,.32)*b*b*.34*smoothstep(4000.,14000.,d);}`);
export const grass=o=>patch(new THREE.MeshLambertMaterial(o),`{float d=length(cameraPosition-vW);diffuseColor.rgb*=.88+.24*vn(vW.xz*.012)+(vn(vW.xz*.5)-.5)*.2*(1.-smoothstep(150.,900.,d));}`);

/* Streets: one ribbon geometry drawn twice, wider underneath for the sidewalks. aR = sideways direction, side (-1 or 1), distance along. */
export const roadMat=(o,grow,lanes)=>{const m=patch(new THREE.MeshLambertMaterial(o),lanes?`{float d=length(cameraPosition-vW),k=1.-smoothstep(260.,900.,d);float px=fwidth(vR.x)+.001,mid=1.-smoothstep(.016,.016+px,abs(vR.x));
 diffuseColor.rgb*=1.+(vn(vW.xz*.7)-.5)*.12*k;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.7,.38)*(.3+.7*(1.-uNight*.5)),mid*k*step(.45,fract(vR.y/9.))*${lanes});}`:'',0,'varying vec2 vR;'),f=m.onBeforeCompile;
 m.onBeforeCompile=s=>{f(s);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aR;varying vec2 vR;').replace('#include <begin_vertex>',`vec3 transformed=position+vec3(aR.x,0.,aR.y)*aR.z*${grow.toFixed(1)};vR=aR.zw;`)};
 m.customProgramCacheKey=()=>'road'+grow+lanes;return m};

/* Sky: the gradient of the hour, a soft sun, thin high cloud, and stars after dark */
export const skyMat=()=>new THREE.ShaderMaterial({uniforms:{uSun:U.sun,uSunCol:U.sunCol,uCloud:U.cloud,uNight:U.night},side:THREE.BackSide,depthWrite:false,depthTest:false,fog:false,toneMapped:false,
 vertexShader:'attribute vec3 color;varying vec3 vC,vD;void main(){vC=color;vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform vec3 uSun,uSunCol,uCloud;uniform float uNight;varying vec3 vC,vD;
 float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 void main(){vec3 d=normalize(vD),c=vC;float s=max(dot(d,uSun),0.),dark=smoothstep(.8,1.2,uNight);c+=uSunCol*(pow(s,900.)*1.4+pow(s,14.)*.16)*(1.-dark);
 if(d.y>.015){vec2 p=d.xz/(d.y+.16)*vec2(1.1,1.9)+3.;float f=n(p)*.5+n(p*2.1+4.)*.26+n(p*4.3+1.)*.15+n(p*8.7)*.09;c=mix(c,uCloud,smoothstep(.5,.86,f)*.62*smoothstep(.015,.2,d.y));
  vec2 g=d.xz/(d.y+.4)*190.;float st=step(.9965,h(floor(g)))*smoothstep(.42,.05,length(fract(g)-.5));c+=st*dark*.75*smoothstep(.08,.4,d.y);}
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`});

/* Moving points: car lights on real streets, and red beacons on real tall roofs */
const glow=(o,extra='')=>new THREE.ShaderMaterial({uniforms:{uTime:U.time,uNight:U.night},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:o,fragmentShader:'uniform float uNight,uTime;varying vec3 vC;varying float vA;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(vC,vA*uNight*smoothstep(.5,.05,d)'+extra+');}'});
export const cars=segs=>{const a=[],b=[],c=[],ph=[];let i=0;for(const [p,q,w] of segs){const l=Math.hypot(q[0]-p[0],q[1]-p[1]);if(l<25)continue;const n=Math.min(6,Math.max(1,Math.round(l/70))),ox=-(q[1]-p[1])/l*w*.22,oz=(q[0]-p[0])/l*w*.22;for(let k=0;k<n&&i<9000;k++,i++){const f=k%2,s=f?1:-1,[u,v]=f?[p,q]:[q,p];a.push(u[0]+ox*s,3,u[1]+oz*s);b.push(v[0]+ox*s,3,v[1]+oz*s);c.push(...(f?[1,.86,.62]:[1,.2,.12]));ph.push((k+Math.abs(Math.sin(i*7.3)))/n,l)}}
 const g=new THREE.BufferGeometry();for(const [k,v,n] of [['position',a,3],['b',b,3],['color',c,3],['ph',ph,2]])g.setAttribute(k,new THREE.Float32BufferAttribute(v,n));const m=new THREE.Points(g,glow('uniform float uTime;attribute vec3 b,color;attribute vec2 ph;varying vec3 vC;varying float vA;void main(){vec4 v=modelViewMatrix*vec4(mix(position,b,fract(ph.x+uTime*13./ph.y)),1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(3600./-v.z,1.3,7.);vA=1.-smoothstep(2500.,6500.,-v.z);vC=color;}'));m.frustumCulled=false;return m};
export const beacons=P=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P.flat(),3));const m=new THREE.Points(g,glow('uniform float uTime;varying vec3 vC;varying float vA;void main(){vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(13000./-v.z,3.,12.);vC=vec3(1.,.13,.1);vA=.35+.65*smoothstep(.2,1.,sin(uTime*2.1+position.x*.05));}'));m.frustumCulled=false;return m};
