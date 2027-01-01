// 3D skyline: camera, controls and state. The rest is in skyline/: world.js builds the model, look.js its materials and light,
// landmarks.js the hand-made shapes, years.js the year and filter rules, ui.js and panel.js the markup, context.js the optional layers.
import * as THREE from 'three';
import {TOWERS,DONE_S,BUILD_S} from './data.js';
import {DISTRICTS,districtOf} from './districts.js';
import {geoMain,FARSHORE} from './map.js';
import {transit,official} from './kit.js';
import {picks,num} from './core.js';
import {label,colour} from './status.js';
import {renderer,getWorld,TINT,KEY,xz,geoAt,EDGE} from './skyline/world.js';
import {U,SKYR,setLight as paintLight} from './skyline/look.js';
import {markAt} from './skyline/landmarks.js';
import {inquire} from './skyline/inquire.js';
import {TODAY,snap,SNAPS,LAST,lookAt,layer,sentence,headline,passes,BLANK} from './skyline/years.js';
import {markup,views,spot,diff,stop,STOPS,VIEWS,heightKey,homesKey,mine as mineList} from './skyline/ui.js';
import {project,landmark,planning} from './skyline/panel.js';
import {loadFiles,loadAmen,filePass,filesKey,amenKey,filePanel,sitePanel,foundPanel} from './skyline/files.js';
import {loadHoods,hoodAt,loadParks,parkNear,SITES,ring,siteMark,lineOf} from './skyline/context.js';

const CLEAR=new THREE.Color();let light='day';const setLight=(w,...a)=>paintLight(w,renderer,...a);

/* Opening views: a place name becomes a camera position */
const FULL={downtown:[[700,420,2950],[-120,150,0]],toronto:[[-1500,17000,24500],[-1500,0,-5500]],gta:[[-3500,52000,58000],[-3500,0,3500]],financial:[[640,560,1420],[185,110,560]],waterfront:[[300,190,2750],[-30,120,760]],entertainment:[[-980,470,2250],[-400,150,980]]};
function viewOf(id){if(FULL[id])return FULL[id];const A=DISTRICTS.find(d=>d.id===id);if(!A)return FULL.downtown;const all=TOWERS.filter(d=>A.hoods.includes(d.hood)).map(d=>xz(d.at)),near=p=>all.filter(q=>Math.hypot(p[0]-q[0],p[1]-q[1])<900),P=all.map(near).sort((a,b)=>b.length-a.length)[0]||[xz(A.o)],avg=k=>P.reduce((s,p)=>s+p[k],0)/P.length,x=avg(0),z=avg(1),r=Math.max(1300,...P.map(p=>Math.hypot(p[0]-x,p[1]-z)*1.5+800));return [[x+r*.28,r*.42,z+r*.95],[x,50,z]]}

const wait=(h,b)=>`<div class="wait" role="status"><h1>${h}</h1>${b}</div>`;
export function openExplorer(el,o){let dead=false,off=()=>{};const step=e=>{const p=el.querySelector('.load i'),t=el.querySelector('.wait .soft');if(p){p.style.width=e.detail[0]*100+'%';t.textContent=e.detail[1]}};
 const lost=()=>{if(dead)return;off();off=()=>{};el.innerHTML=wait('The 3D view stopped','<p>The browser took back its graphics memory. Nothing is lost: reload to carry on from the same view.</p><button class="btn go" data-reload>Reload the view</button>');el.querySelector('[data-reload]').addEventListener('click',()=>location.reload())};
 const start=()=>{el.innerHTML=wait('Building the city','<p class="soft">Loading streets and buildings…</p><div class="load"><i></i></div>');
  getWorld().then(w=>{if(!dead){off=run(w,el,o);o.ready?.()}}).catch(e=>{console.error(e);if(dead)return;const gl=!/WebGL/i.test(e.message||'');
   el.innerHTML=wait('The 3D model could not start',`<p>${gl?'Part of the city data did not load. Check your connection and try again.':'This browser has 3D graphics turned off or does not support them.'} The map shows the same towers.</p><div class="btns">${gl?'<button class="btn go" data-retry>Try again</button>':''}<a class="btn" href="#/map">Open the map</a></div>`);el.querySelector('[data-retry]')?.addEventListener('click',start)})};
 addEventListener('skyline-step',step);addEventListener('skyline-lost',lost);start();
 return {year:(y,p)=>off.year?.(y,p),layer:(k,v)=>off.layer?.(k,v),destroy(){dead=true;removeEventListener('skyline-step',step);removeEventListener('skyline-lost',lost);off()}}}

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const SHORT={yongenorth:'Yonge and Steeles',richmondhill:'Richmond Hill',humberbay:'Humber Bay Shores',westend:'Junction and High Park'};
const SHIFT={arrowup:'tup',arrowdown:'tdn',arrowleft:'ccw',arrowright:'cw'};
const PIXEL=new THREE.WebGLRenderTarget(1,1),RGBA=new Uint8Array(4),PICK=new THREE.ShaderMaterial({side:THREE.DoubleSide,vertexShader:'varying float vZ;void main(){vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\nvec4 m=modelViewMatrix*p;vZ=-m.z;gl_Position=projectionMatrix*m;}',fragmentShader:'varying float vZ;void main(){vec3 e=fract(min(vZ/131072.,.99)*vec3(1.,255.,65025.));e.xy-=e.yz/255.;gl_FragColor=vec4(e,1.);}'});
const WALL=PICK.clone();WALL.side=THREE.FrontSide;const PROBE=new THREE.PerspectiveCamera(1,1,.2,200);
const KEYS={w:'fwd',arrowup:'fwd',s:'back',arrowdown:'back',a:'lt',arrowleft:'lt',d:'rt',arrowright:'rt',q:'ccw',e:'cw',r:'tup',f:'tdn','+':'zin','=':'zin','-':'zout',_:'zout'};
let plan0;// the small overview map is drawn once
function overview(geo,W,H){if(plan0)return plan0;const c=document.createElement('canvas'),k=2;c.width=W*k;c.height=H*k;const g=c.getContext('2d');g.scale(k,k);const at=q=>{const [x,z]=xz(q);return [(x-EDGE.x0)/(EDGE.x1-EDGE.x0)*W,(z-EDGE.z0)/(EDGE.z1-EDGE.z0)*H]},path=P=>P.forEach((q,i)=>g[i?'lineTo':'moveTo'](...at(q)));
 g.fillStyle='#26354f';g.fillRect(0,0,W,H);g.fillStyle='#101b30';g.beginPath();const sh=geo.find(r=>r.k==='w');if(sh)path([...sh.p,...FARSHORE]);g.fill();g.strokeStyle='#5d7093';g.lineWidth=.8;for(const r of geo)if(r.k==='m'){g.beginPath();path(r.p);g.stroke()}
 const C={F:'#8fa9d4',C:'#f0a13a',A:'#3fc4a2',P:'#b98ae6'};for(const d of TOWERS){const [x,y]=at(d.at);g.fillStyle=C[KEY(d)];g.fillRect(x-1.2,y-1.2,2.4,2.4)}return plan0=c}

const RED=new THREE.LineBasicMaterial({color:0xffffff,toneMapped:false});

function run(w,el,o){const {scene,camera,items}=w,canvas=renderer.domElement,still=matchMedia('(prefers-reduced-motion:reduce)').matches,small=innerWidth<900,full=!o.embed;
 let plans=!!o.plans,mode='all',blend=null,ratio=Math.min(devicePixelRatio,o.hero||small?1.5:2),slow=0,last=0,shade='',year=snap(o.year)||TODAY,from=year,sel=null,lm=null,hov=null,raf=0,fly=null,walk=null,heat=!!o.heat,T0=null,PK=null,HD=null,FL=null,AMN=null,pf=null,stage='',playing=0,tour=-1,sideKind='';
 const on={ctx:true,done:true,build:true,ok:true,plan:true,transit:!o.hero,future:!o.hero&&!o.norail,park:true,names:false,sites:false,hoods:false,dens:false,files:!!o.files||!!o.record||!!o.site,amen:false},fil={...BLANK},reach=o.hero?2500:small?3600:5600,keep=small?8:18;
 let mine=full&&o.mine?new Set(o.mine.filter(id=>items.some(i=>i.d.id===id&&i.d.s!==DONE_S))):null,mineArea='';if(mine)plans=true;
 let site=null,mark3=null,picking=false,found=o.find?{q:o.find}:null;if(o.site){const [x,z]=xz(o.site.at);site={...o.site,x,z}}
 let cmp=snap(o.compare)?{y:snap(o.compare),x:.5}:null;if(cmp&&!snap(o.year))year=2040;light=o.light||(o.hero?'dusk':'day');setLight(w,light);U.heat.value=heat?1:0;renderer.setPixelRatio(ratio);
 el.innerHTML=markup(full,on);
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
 function depth(cam,mat){const bg=scene.background,hide=[w.dome,w.dots,w.traffic,FL?.dots,AMN?.dots].filter(m=>m?.visible),a=renderer.getClearAlpha();if(cam!==camera)for(const q of w.tiles.values())q.G?.children.forEach(m=>{if(m.userData.wood&&m.visible)hide.push(m)});renderer.getClearColor(CLEAR);
  hide.forEach(m=>m.visible=false);scene.background=null;scene.overrideMaterial=mat;renderer.setClearColor(0xffffff,1);renderer.setScissorTest(false);renderer.setRenderTarget(PIXEL);renderer.render(scene,cam);renderer.readRenderTargetPixels(PIXEL,0,0,1,1,RGBA);
  renderer.setRenderTarget(null);scene.overrideMaterial=null;scene.background=bg;renderer.setClearColor(CLEAR,a);hide.forEach(m=>m.visible=true);return RGBA[0]===255&&RGBA[1]===255?0:(RGBA[0]/255+RGBA[1]/65025+RGBA[2]/16581375)*131072}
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
 // Everything scales about one point, and any tilt turns about it too, so that point never leaves the pointer
 const za=new V(),side3=new V();function zoom(f,at){const A=za.copy(at),d=camera.position.distanceTo(A);f=f<1?Math.max(f,Math.min(1,30/d)):Math.min(f,Math.max(1,FAR/dist()));for(const q of [camera.position,T])q.sub(A).multiplyScalar(f).add(A);level();if(f>1){sph.setFromVector3(v3.copy(camera.position).sub(T));const m=tip0(sph.radius);if(sph.phi>m){const t=Math.max(m,sph.phi-.05)-sph.phi;side3.set(Math.cos(sph.theta),0,-Math.sin(sph.theta));for(const q of [camera.position,T])q.sub(A).applyAxisAngle(side3,t).add(A);level()}}return f}
 let glide=null,goal=0,zA=null,zAt=0,zX=0,zY=0,trail=[],kv={f:0,s:0,t:0,p:0,z:0};
 // Pointing at the sky: fly along that open line of sight, and back away level so the view never sinks into the ground
 let sky=false;const ahead=(x,y,n)=>{const d=dirAt(x,y,new V());if(n>0)d.y=0;return d.normalize().multiplyScalar(Math.max(dist(),camera.position.y)).add(camera.position)};
 const zoomTo=(n,x,y)=>{const now=performance.now();if(!zA||sky||now-zAt>320||Math.hypot(x-zX,y-zY)>12){zA=grab(x,y,60);sky=!zA;zA??=ahead(x,y,n);zX=x;zY=y}zAt=now;goal=clamp(goal+n,-2.4,2.4);glide=null;ask()};
 const stopAll=()=>{glide=null;goal=0;drift=0;if(fly&&!fly.then)fly=null};
 // Speed over the last tenth of a second becomes the glide after letting go
 const mark=(x,z,t,p)=>{const now=performance.now();trail.push([now,x,z,t,p]);while(trail.length&&now-trail[0][0]>100)trail.shift()};
 const release=()=>{const now=performance.now(),L=trail.filter(q=>now-q[0]<100);trail=[];if(still||L.length<2||now-L.at(-1)[0]>50)return;const s=Math.max(.06,(now-L[0][0])/1000),v=[1,2,3,4].map(i=>L.reduce((a,q)=>a+q[i],0)/s),n=Math.hypot(v[0],v[1]),m=dist()*1.3;if(n>m){v[0]*=m/n;v[1]*=m/n}glide=v};
 const coast=dt=>{if(goal){const n=still||Math.abs(goal)<.002?goal:goal*(1-Math.exp(-dt*11));goal-=n;if(Math.abs(Math.log(zoom(Math.exp(n),zA))-n)>1e-6)goal=0}
  if(glide){const [x,z,t,p]=glide;shift(x*dt,z*dt);if(t||p)spin(t*dt,p*dt);const e=Math.exp(-dt*5),g=Math.exp(-dt*7);glide=[x*e,z*e,t*g,p*g];if(Math.hypot(x,z)<dist()*.02&&Math.abs(t)+Math.abs(p)<.01)glide=null}};
 // Every jump can be undone. Views are kept only when the visitor did not ask to go back.
 const past=[],remember=()=>{if(fly||walk||o.embed)return;const l=past.at(-1),d=dist();if(l&&l.p.distanceTo(camera.position)<d*.05&&l.a.distanceTo(T)<d*.05)return;past.push({p:camera.position.clone(),a:T.clone()});if(past.length>30)past.shift();backUi()},backUi=()=>{const b=$('[data-back]');if(b)b.disabled=!past.length},back=()=>{const v=past.pop();if(v)go(v.p.toArray(),v.a.toArray(),0,1);backUi()};
 const go=(p,a,ms,quiet)=>{if(!quiet)remember();endWalk();const p1=new V(...p),a1=new V(...a),D=camera.position.distanceTo(p1);glide=null;goal=0;kv={f:0,s:0,t:0,p:0,z:0};fly={p0:camera.position.clone(),p1,a0:T.clone(),a1,t0:performance.now(),up:D>2500?Math.min(9000,D*.22):0,ms:still?1:ms||900+Math.min(1500,D/12)};drift=0;ask()};
 const fit=([p,a])=>{const k=el.clientWidth<el.clientHeight?1.4:1;return [p.map((v,i)=>a[i]+(v-a[i])*k),a]};
 const place=id=>go(...fit(viewOf(id)));
 // Lands beside a spot, keeping the direction the visitor is already facing
 const toSpot=(x,z,r=dist(),y=40)=>{sph.setFromVector3(v3.copy(camera.position).sub(T));v3.setFromSphericalCoords(r,clamp(sph.phi,.5,1.3),sph.theta);go([x+v3.x,y+v3.y,z+v3.z],[x,y,z])};
 function startWalk(){const s=w.street(T.x,T.z);if(!s)return;sph.setFromVector3(v3.copy(camera.position).sub(T));let yaw=s.yaw;if(Math.cos(yaw-sph.theta)<0)yaw+=Math.PI;const dir=[-Math.sin(yaw),-Math.cos(yaw)];go([s.x,3,s.z],[s.x+dir[0]*60,9,s.z+dir[1]*60],1500);fly.then=()=>{walk={yaw,pitch:.1};hint(small?'Drag to look around. Use + and − to walk.':'Drag to look around. W A S D or scroll to walk. R and F to rise and sink.');ui()};walkUi(true)}
 function endWalk(){if(fly?.then){fly=null}if(!walk)return walkUi(false);const y=walk.yaw;walk=null;T.set(camera.position.x-Math.sin(y)*400,20,camera.position.z-Math.cos(y)*400);walkUi(false)}
 function leaveWalk(){const p=camera.position.clone(),y=walk.yaw;endWalk();go([p.x+Math.sin(y)*700,p.y+520,p.z+Math.cos(y)*700],[p.x,30,p.z])}
 const walkUi=v=>{const b=$('[data-walk]');if(b){b.setAttribute('aria-pressed',v);b.title=v?'Back to the air':'Walk at street level';b.setAttribute('aria-label',v?'Leave street level':'Street level')}el.classList.toggle('walking',v)};
 const moving=()=>held.size||kv.f||kv.s||kv.t||kv.p||kv.z,steer=dt=>{if(!moving())return;const k=a=>held.has(a)?1:0,W={f:k('fwd')-k('back'),s:k('rt')-k('lt'),t:k('cw')-k('ccw'),p:k('tup')-k('tdn'),z:k('zin')-k('zout')},e=still?1:1-Math.exp(-dt*10);if((W.t||W.p)&&!kv.t&&!kv.p&&!walk)pivot();for(const q in kv){kv[q]+=(W[q]-kv[q])*e;if(!W[q]&&Math.abs(kv[q])<.015)kv[q]=0}const {f,s,t,p,z}=kv;drift=0;goal=0;glide=null;if(fly&&!fly.then)fly=null;if(fly)return;
  if(walk){const v=22+camera.position.y*.5;walk.yaw-=t*1.3*dt;const a=f+z;if(a||s)step((-Math.sin(walk.yaw)*a+Math.cos(walk.yaw)*s)*v*dt,(-Math.cos(walk.yaw)*a-Math.sin(walk.yaw)*s)*v*dt);camera.position.y=clamp(camera.position.y+p*(14+camera.position.y*.5)*dt,2,700);return}
  const v=speed()*dt,y=Math.atan2(camera.position.x-T.x,camera.position.z-T.z);if(f||s)shift((-Math.sin(y)*f+Math.cos(y)*s)*v,(-Math.cos(y)*f-Math.sin(y)*s)*v);if(t||p)spin(t*1.2*dt,p*.7*dt);if(z)zoom(Math.exp(-z*1.7*dt),T)};
 const bound=()=>{const q=walk?camera.position:T,x=clamp(q.x,EDGE.x0,EDGE.x1),z=clamp(q.z,EDGE.z0,EDGE.z1),dx=x-q.x,dz=z-q.z;if(dx||dz){camera.position.x+=dx;camera.position.z+=dz;if(!walk){T.x=x;T.z=z}}if(!walk&&camera.position.y<6){const u=6-camera.position.y;camera.position.y+=u;T.y+=u}};

 /* Drawing. Frames are made only when something moves; if they come slowly, the picture gets a little coarser instead of stuttering */
 let amb=!still&&(o.hero||full);const t00=performance.now();
 function draw(){raf=0;if(gone)return;const now=performance.now(),dt=now-last;last=now;if(dt<200&&document.visibilityState==='visible'){slow=Math.max(0,slow+(dt>30?1:-.6));if(slow>24){slow=0;if(ratio>.8){ratio=Math.max(.8,ratio*.8);renderer.setPixelRatio(ratio);size()}else amb=false}}
  U.time.value=now/1000%3600;
  if(blend){const k=Math.min(1,(now-blend.t0)/(still?1:900));setLight(w,blend.a,blend.b,k*k*(3-2*k));if(k>=1){light=blend.b;blend=null}}else if(o.hero&&!still&&!(tick++%8))setLight(w,'dusk','night',.5-.5*Math.cos(Math.max(0,now-t00-4000)/19000));
  if(fly){const t=Math.min(1,(now-fly.t0)/fly.ms),e=t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;camera.position.lerpVectors(fly.p0,fly.p1,e);camera.position.y+=Math.sin(Math.PI*e)*fly.up;T.lerpVectors(fly.a0,fly.a1,e);if(t>=1){const f=fly.then;fly=null;f?.()}}
  if(drift){const a=Math.sin((now-drift)/16000)*.17;camera.position.set(base.x*Math.cos(a)-base.z*Math.sin(a),base.y,base.x*Math.sin(a)+base.z*Math.cos(a)).add(T)}
  if(grow)growing(now);
  steer(Math.min(dt,60)/1000);
  if(walk){const c=Math.cos(walk.pitch);T.set(camera.position.x-Math.sin(walk.yaw)*c*50,camera.position.y+Math.sin(walk.pitch)*50,camera.position.z-Math.cos(walk.yaw)*c*50);bound();camera.lookAt(T)}else if(fly||drift)camera.lookAt(T);else{coast(Math.min(dt,60)/1000);bound();camera.lookAt(T)}
  lens();if(now-seen>180){seen=now;around();if(now-saved>1000){saved=now;save()}}paint();overlay();if(live&&(fly||drift||blend||grow||glide||goal||moving()||amb&&camera.position.y<6000&&(U.night.value>.2||camera.position.y<1800)))ask();else late()}
 let lt=0,warm=0;const late=()=>{clearTimeout(lt);lt=setTimeout(()=>{if(!gone){around();save();if(!warm&&!o.hero){warm=1;grab(canvas.getBoundingClientRect().left+5,canvas.getBoundingClientRect().top+5)}}},220)};
 // The clipping range and haze follow the height, so the view is crisp on a street and still reaches the whole region from above
 const lens=()=>{const y=Math.max(1,camera.position.y),far=16000+y*26;camera.near=clamp(y*.05,.6,500);camera.far=far*1.25;scene.fog.near=3200+y*7;scene.fog.far=far;w.dome.position.copy(camera.position);w.dome.scale.setScalar(far*1.1/SKYR);w.walks.visible=y<2600;camera.updateProjectionMatrix()};
 const around=()=>{const far=dist(),x=walk||far<2500?camera.position.x*.4+T.x*.6:T.x,z=walk||far<2500?camera.position.z*.4+T.z*.6:T.z;if(camera.position.y<9500&&!(fly&&fly.up>1500))w.stream(x,z,reach,camera.position,keep);w.reach(camera.position);w.trees();if((Math.hypot(x-w.at[0],z-w.at[1])>900||!w.traffic)&&camera.position.y<7000)w.settle(x,z);if(w.traffic)w.traffic.visible=on.ctx&&U.night.value>0};
 w.wake=n=>{if(n)around();ask()};
 // Two years at once: the same view drawn twice, each half clipped. Shadows follow the earlier year.
 const paint=()=>{if(!cmp){renderer.setScissorTest(false);return renderer.render(scene,camera)}const W=el.clientWidth,H=el.clientHeight,x=Math.round(W*cmp.x);renderer.setScissorTest(true);state(cmp.y,false);renderer.setScissor(0,0,x,H);renderer.render(scene,camera);state(year,plans);renderer.setScissor(x,0,W-x,H);renderer.render(scene,camera);renderer.setScissorTest(false)};

 /* Labels. Earlier ones win when two would overlap: the chosen building, then areas, stations and parks. A building is named only once it is chosen; station and park names are a layer. */
 const box=$('.tags'),tags=[],own=[];const add=(L,t)=>{t.b=document.createElement(t.href?'a':t.act?'button':'span');t.b.textContent=t.text;t.b.className=t.c||'';if(t.href)t.b.href=t.href;if(t.act)t.b.addEventListener('click',t.act);t.b.style.display='none';t.css='';box.append(t.b);t.w=t.text.length*7.6+26;L.push(t);return t};
 if(!o.hero){if(full){
   const AR=DISTRICTS.map(d=>{const L=items.filter(i=>d.hoods.includes(i.d.hood)),v=viewOf(d.id)[1];return {L,d,p:[v[0],420,v[2]]}}).sort((a,b)=>b.L.length-a.L.length);for(const {L,d,p} of AR)add(tags,{L,n:L.length,name:SHORT[d.id]||d.n.replace(/ Toronto$|,.*| and .*|:.*/,''),area:1,p,text:'',act:()=>place(d.id),see:(_,far)=>far>=4500&&!walk&&!on.dens&&!on.hoods});
   for(const s of SITES)add(tags,{text:s.i.n+(s.i.s==='Open'?'':` (${s.i.s.toLowerCase()})`),c:'si',href:'#/transit/'+s.i.id,p:[s.x,60,s.z],see:(_,far)=>on.sites&&far<26000&&!walk})}
  for(const h of w.halts)add(tags,{text:h.n+(h.fu?' (planned)':''),c:h.fu?'fu':'',p:h.p,h,see:(d,far)=>on.names&&h.on&&d<=(walk?700:clamp(far*2.6,1500,3600))&&far<=5200})}
 let bl=[],blAt=0;const blocks=()=>{const n=performance.now();if(n-blAt>400){blAt=n;const b=el.getBoundingClientRect();bl=[...$$('.g-find,.g-side,.g-fb,.g-filt,.g-help,.g-nav,.g-mini,.g-bar,.g-key,.pick')].map(p=>p.getBoundingClientRect()).filter(r=>r.width).map(r=>[r.left-b.left,r.top-b.top,r.right-b.left,r.bottom-b.top])}return bl.slice()};const hide=t=>{if(t.css!==''){t.css='';t.b.style.display='none'}};
 function overlay(){const W=el.clientWidth,H=el.clientHeight,used=blocks(),cp=camera.position,far=dist();for(const t of [...own,...tags]){const d=Math.hypot(t.p[0]-cp.x,t.p[2]-cp.z,cp.y);if(!t.text||!t.see(d,far)){hide(t);continue}v3.set(...t.p).project(camera);const x=(v3.x+1)/2*W,y=(1-v3.y)/2*H,r=[x-t.w/2,y-34,x+t.w/2,y];
   if(v3.z>=1||r[0]<4||r[2]>W-4||r[1]<4||r[3]>H-20||used.some(q=>r[0]<q[2]&&r[2]>q[0]&&r[1]<q[3]&&r[3]>q[1])){hide(t);continue}used.push(r);const css=`transform:translate(${Math.round(x-t.w/2)}px,${Math.round(y-34)}px);width:${Math.round(t.w)}px`;if(css!==t.css){t.css=css;t.b.style.cssText=css}}
  if(!full)return;const yaw=walk?walk.yaw:Math.atan2(cp.x-T.x,cp.z-T.z),c=$('.cp svg'),deg=Math.round(yaw*180/Math.PI);if(c.dataset.a!=deg){c.dataset.a=deg;c.style.transform=`rotate(${deg}deg)`}const up=!walk&&cp.y-T.y>dist()*.97,fb=$('.fl');if(fb.dataset.up!==String(up)){fb.dataset.up=up;fb.textContent=up?'3D':'2D';fb.setAttribute('aria-label',up?'Tilted view':'View from above')}mini(yaw)}
 let mk='';const mc=$('.g-mini canvas'),MW=212,MH=Math.round(212*(EDGE.z1-EDGE.z0)/(EDGE.x1-EDGE.x0));let bg=null;if(mc){mc.width=MW*2;mc.height=MH*2;geoMain().then(g=>{bg=overview(g,MW,MH);mk='';ask()})}
 function mini(yaw){if(!bg)return;const X=(T.x-EDGE.x0)/(EDGE.x1-EDGE.x0)*MW,Y=(T.z-EDGE.z0)/(EDGE.z1-EDGE.z0)*MH,r=clamp(dist()/900,13,60),k=[X.toFixed(1),Y.toFixed(1),yaw.toFixed(2),r.toFixed(0)].join();if(k===mk)return;mk=k;const g=mc.getContext('2d');g.setTransform(2,0,0,2,0,0);g.drawImage(bg,0,0,MW,MH);const a=-yaw-Math.PI/2;g.fillStyle='#4ea3ff55';g.beginPath();g.moveTo(X,Y);g.arc(X,Y,r,a-.45,a+.45);g.fill();g.fillStyle='#fff';g.strokeStyle='#070e1b';g.lineWidth=2;g.beginPath();g.arc(X,Y,4.5,0,7);g.fill();g.stroke()}

 /* What is shown */
 const openBy=l=>!l.fu||plans||lineOf(l.k)?.s==='Under construction',glowUp=()=>{for(const i of items){const hot=i===sel?(i.now==='solid'?.12:.3):i===hov?.2:i.flash||0;i.solid.emissive.set(TINT[KEY(i.d)]).multiplyScalar(hot);i.ghost.emissive.copy(i.solid.emissive)}};
 function state(y,p=plans){for(const i of items){const old=i.d.s===DONE_S,v=on[layer(i.d)]&&(mode==='all'||(mode==='old')===old)&&passes(i.d,fil)&&(old||!found?.id||found.tw.has(i.d.id))&&(old||!mine||cmp&&y===cmp.y&&!p||mine.has(i.d.id))?lookAt(i.d,y,p):'';i.now=v;show(i,v);i.mesh.castShadow=(cmp?lookAt(i.d,cmp.y):v)==='solid'&&!!v}}
 const show=(i,v)=>{i.mesh.visible=!!v;if(i.edge)i.edge.visible=v==='ghost';if(i.rig)i.rig.visible=v==='ghost';i.mesh.material=v==='ghost'?i.ghost:i.solid;i.mesh.renderOrder=v==='ghost'?2:0};
 // A tower that arrives rises from its site, one that leaves sinks into it, and one that is finished lights up for a moment
 let grow=null;const tall=(i,k)=>{for(const m of [i.mesh,i.edge,i.rig])if(m)m.scale.y=k},settle=()=>{if(!grow)return;for(const g of grow){tall(g.i,1);show(g.i,g.i.now);g.i.flash=0}grow=null;glowUp();renderer.shadowMap.needsUpdate=true};
 function growing(now){let busy=false;for(const g of grow){const t=clamp((now-g.t0)/700,0,1),e=1-(1-t)**3;if(g.up)tall(g.i,Math.max(.002,e));if(g.down){tall(g.i,Math.max(.002,1-e));if(t>=1)show(g.i,'')}const f=clamp((now-g.t0)/2600,0,1);g.i.flash=g.down?0:.5*(1-f);if(f<1)busy=true}glowUp();if(!(tick++%5))renderer.shadowMap.needsUpdate=true;if(!busy)settle()}
 function apply(moved){const was=moved&&!cmp?items.map(i=>i.now):null;settle();state(year);
  if(was&&!still){const G=[];items.forEach((i,n)=>{if(was[n]===i.now)return;const g={i,up:!was[n],down:!i.now};if(g.down)show(i,was[n]);G.push(g)});G.sort((a,b)=>a.i.x-b.i.x).forEach((g,n)=>{g.t0=performance.now()+n/G.length*600;if(g.up)tall(g.i,.002)});if(G.length)grow=G}
  glowUp();for(const t of tags)if(t.area){const n=t.L.filter(i=>i.now).length;t.text=t.name+(n?' '+n:'');t.b.textContent=t.text;t.b.title=`${n} of ${t.n} tracked projects shown`;t.w=t.text.length*7.6+26;t.css=null}const da=w.dots.geometry.attributes.on;items.forEach((i,n)=>da.setX(n,i.now?1:0));da.needsUpdate=true;w.dots.visible=!o.hero;
  for(const l of w.lines)l.mesh.forEach(m=>m.visible=on[l.fu?'future':'transit']&&year>=TODAY-(l.fu?0:99)&&openBy(l));for(const h of w.halts)h.on=on[h.fu?'future':'transit']&&(!h.fu||year>=TODAY)&&openBy({fu:h.fu,k:h.l});w.stops();
  w.nature.forEach(m=>m.visible=on.park);w.woods=on.park;w.low=on.ctx;w.context.visible=on.ctx;w.reach(camera.position);w.trees();for(const i of items)if(i.d.s!==DONE_S)i.ghost.opacity=(i.d.s===BUILD_S?.4:.27)*((blend?.b||light)==='day'?1.7:1);
  if(HD){HD.lines.visible=on.hoods;HD.fills.forEach(m=>m.visible=on.dens)}
  if(FL){const v=on.files&&year>=TODAY;FL.seen=v?FL.L.filter(m=>filePass(m.p,fil,stage)&&(!found?.id||found.id.has(m.p.id))&&(full||!site||Math.hypot(m.x-site.x,m.z-site.z)<=site.r*1000)):[];FL.set(FL.seen);FL.show(v)}AMN?.show(on.amen);
  const sk=on.ctx+'|'+on.park+items.map(i=>i.mesh.castShadow?1:0).join('');if(sk!==shade){shade=sk;renderer.shadowMap.needsUpdate=true}labels();ui();save();ask()}
 // Labels that depend on the moment: the chosen building, and parks and neighbourhoods when those names are on
 function labels(){own.splice(0).forEach(t=>t.b.remove());if(o.hero)return;
  const pick1=sel?{text:sel.d.n,c:'me '+KEY(sel.d),p:[sel.x,(sel.d.h||20)+14,sel.z],see:()=>!!sel?.now}:lm?{text:lm.n,c:'me F',p:[lm.x,lm.top,lm.z],see:()=>true}:pf?{text:pf.p.name,c:'me '+colour(pf.p.std),p:[pf.x,14,pf.z],see:()=>true}:null;if(pick1)add(own,pick1);if(site)add(own,{text:site.n||'Selected site',c:'me F',p:[site.x,186,site.z],see:()=>true});if(!full)return;
  if(PK&&on.park&&on.names)for(const k of PK.slice(0,220))add(own,{text:k.n,c:'pk',p:[k.at[0],14,k.at[1]],see:(d,far)=>d<(k.a>120000?3800:1500)&&far<4200&&!walk});
  if(AMN&&on.amen)for(const m of AMN.L)add(own,{text:m.n,c:'pk',p:[m.x,12,m.z],see:(d,far)=>d<1400&&far<2600&&!walk});
  if(HD&&(on.hoods||on.dens))for(const h of HD.L)add(own,{text:h.n+(on.dens?`, ${num(h.per)}`:''),c:'hd',p:[h.at[0],20,h.at[1]],see:(d,far)=>camera.position.y>900&&far<30000&&!walk})}
 function ui(){blAt=0;requestAnimationFrame(()=>{const b=$('.g-bar');if(b)el.style.setProperty('--dock',b.offsetHeight+'px')});const near=cmp?`Left ${cmp.y}, right ${year}. Drag the line to compare the same view.`:mine?'':from!==year&&headline(from,year,TOWERS.filter(d=>passes(d,fil)))||'';
  $('.say').innerHTML=(near?`<b>${near}${/\.$/.test(near)?'':'.'}</b> `:'')+sentence(year)+(mine&&year>=TODAY?mineLine():plans&&year>=TODAY?' Plans with no date are included, which is not a forecast.':'');if($('#und'))$('#und').checked=plans;
  if(full){const nw=$('.ynow');nw.firstChild.textContent=year;nw.lastChild.textContent=year===TODAY?'Today':year<TODAY?'Past':year>LAST?'No dates yet':'Estimated';nw.className='ynow '+(year===TODAY?'':year<TODAY?'past':'next');
   for(const b of $$('[data-st]')){const k=b.dataset.st,late=k==='ok'||k==='plan';b.setAttribute('aria-pressed',on[k]&&(!late||plans));b.disabled=year<TODAY&&k!=='done';b.lastChild.textContent=items.filter(i=>layer(i.d)===k&&(k==='done'||!mine||mine.has(i.d.id))).length}
   const n=items.filter(i=>i.now).length,q=Object.keys(fil).filter(k=>fil[k]).length+(stage?1:0);$('.shown').innerHTML=q&&!n?`Nothing tracked matches these filters in ${year}. Clear one to see more.`:`<b>${n}</b> of ${items.length} tracked projects in view for ${year}`;$('[data-clear]').hidden=!q;$('.g-fb span').textContent=q?`Layers (${q})`:'Layers';for(const s of $$('[data-f]'))s.value=fil[s.dataset.f];$('[data-fst]').value=stage;
   const key=[heat?heightKey():'',on.dens?homesKey():'',on.files&&FL&&year>=TODAY?filesKey(FL.seen.length):'',on.amen&&AMN?amenKey():''].filter(Boolean).join('');$('.g-key').hidden=!key;$('.g-key').innerHTML=key;$('[data-play]').setAttribute('aria-pressed',!!playing);if(sideKind==='changes')drawer('changes',1);if(sideKind==='mine')$('#msum').textContent=mineTotal();$('[data-side=mine]').textContent=mine?'My skyline':'Build your own'}
  for(const [a,v] of [['md',mode],['lt',blend?.b||light],['y',year],['heat',heat?'height':'']])$$(`[data-${a}]`).forEach(b=>b.setAttribute('aria-pressed',b.dataset[a]==v));
  if(full){const r=$('.yrs'),b=r.querySelector('[aria-pressed=true]');if(b&&r.scrollWidth>r.clientWidth)r.scrollLeft=b.offsetLeft-r.offsetLeft-r.clientWidth/2+26}
  $('.split').hidden=!cmp;$('#cmp').setAttribute('aria-pressed',!!cmp);$('#cmp').textContent=cmp?'Stop comparing':'Compare two years';if(cmp){$('.split').style.setProperty('--x',cmp.x*100+'%');$('[data-cy=a]').value=cmp.y;$('[data-cy=b]').value=year;$('.split button').setAttribute('aria-valuenow',Math.round(cmp.x*100))}}
 // The address keeps the exact view, so it can be bookmarked or shared
 const save=()=>{if(!full||gone||fly||walk||touches.size||glide||goal||!location.hash.startsWith('#/skyline'))return;sph.setFromVector3(v3.copy(camera.position).sub(T));const [la,lo]=geoAt(T.x,T.z),lit=blend?.b||light,u='#/skyline?at='+[la.toFixed(5),lo.toFixed(5),Math.round(sph.radius),Math.round(sph.theta*180/Math.PI),Math.round(sph.phi*180/Math.PI),Math.round(T.y)].join()+(sel?'&tower='+sel.d.id:'')+'&year='+year+(plans?'&plans=1':'')+(mine?'&mine='+[...mine].join():'')+(mine&&!on.future?'&rail=0':'')+(cmp?'&compare='+cmp.y:'')+(lit!=='day'?'&light='+lit:'')+(heat?'&color=height':'')+(on.files?'&files=1':'')+(pf?'&record='+encodeURIComponent(pf.p.id):'')+(found?'&find='+encodeURIComponent(found.q):'')+(site?'&site='+encodeURIComponent([...site.at.map(v=>v.toFixed(5)),site.r,site.n||''].join()):'');if(u!==location.hash)history.replaceState(null,'',u)};
 const setYear=y=>{if(y===year)return;from=year;year=y;if(sel&&!lookAt(sel.d,y,plans))choose(null,0,1);apply(true)};
 // Plays the years in order and stops at the last one with a published date, or as soon as the visitor chooses a year
 const stopPlay=()=>{clearTimeout(playing);playing=0},play=()=>{if(playing){stopPlay();return ui()}if(cmp)cmp=null;const L=SNAPS.filter(y=>y<=LAST),next=()=>{const i=L.indexOf(year);if(gone||i>=L.length-1||i<0){stopPlay();return ui()}playing=setTimeout(next,2600);setYear(L[i+1])};if(year>=LAST){playing=setTimeout(next,2600);setYear(L[0])}else{playing=1;next()}};
 function reveal(i){const d=i.d;if(i.now)return;if(mine&&d.s!==DONE_S)mine.add(d.id);if(!passes(d,fil))Object.assign(fil,BLANK);if(mode!=='all'&&(mode==='old')!==(d.s===DONE_S))mode='all';on[layer(d)]=true;if(!lookAt(d,year,plans)){const y=year;year=SNAPS.filter(q=>q>=TODAY).find(q=>lookAt(d,q))||Math.max(TODAY,year);from=y;if(!lookAt(d,year))plans=true}}
 /* The chosen building */
 let outline=null,halo=null;const frame=i=>{if(outline){scene.remove(outline);outline.geometry.dispose();outline=null}if(i&&full){outline=new THREE.LineSegments(new THREE.EdgesGeometry(i.mesh.geometry,30),RED);scene.add(outline)}};
 const circle=(x,z)=>{if(!full)return;if(site)x=null;halo??=w.halo??=ring(w);halo.visible=x!=null;if(x!=null)halo.position.set(x,0,z)};
 const facts=()=>({T:T0,parks:PK&&(sel||lm)?parkNear(PK,(sel||lm).x,(sel||lm).z):null}),card=html=>{pick.innerHTML=html;pick.hidden=!html;pick.scrollTop=0;el.classList.toggle('picked',!!html)};
 function chooseFile(m,move){sel=lm=null;pf=m;frame(null);circle(m.x,m.z);drawer('');panel();card(filePanel(m.p));if(move)toSpot(m.x,m.z,900,20);apply()}
 function choose(i,move,quiet){sel=i;lm=null;pf=null;frame(i);circle(i?.x,i?.z);if(i){drawer('');panel();reveal(i);card(project(i.d,{real:i.real,...facts()}));if(move)focus()}else card(site&&full?sitePanel(site,FL?.R):found?.id&&full?foundPanel(found):'');if(!quiet)apply()}
 // The records chosen in Development Intelligence, on the model. The filters themselves are the ones the table uses
 const find3=async()=>{const [D,r]=await Promise.all([import('./database.js'),import('./records.js').then(m=>m.records())]),S=D.fromQuery(found.q),L=await D.filterBy(S,r);if(gone||!found)return;const P=L.filter(p=>p.at&&(p.T.length||!['FI','WD','UN'].includes(p.std)));found={q:found.q,name:D.describe(S),n:L.length,shown:P.length,id:new Set(L.map(p=>p.id)),tw:new Set(L.flatMap(p=>p.T.map(t=>t.id)))};
  if(P.length&&!o.at){const X=P.map(p=>xz(p.at)),mid=k=>X.map(v=>v[k]).sort((a,b)=>a-b)[X.length>>1],x=mid(0),z=mid(1),far=X.map(v=>Math.hypot(v[0]-x,v[1]-z)).sort((a,b)=>a-b)[Math.floor(X.length*.8)]||0;toSpot(x,z,clamp(far*2.6,1100,60000),30)}if(sel||pf||lm||site)apply();else choose(null)};
 // A chosen point and the distance around it. Its counts come from the shared records
 const drawSite=()=>{mark3?.remove();mark3=site?siteMark(w,site.x,site.z,site.r*1000):null},closeUp=()=>toSpot(site.x,site.z,Math.max(900,site.r*2600)*(el.clientWidth<900?1.3:1),30);
 function setSite(s,move){site=s;drawSite();choose(null,0,1);if(s&&!FL){on.files=true;const c=$('[data-l=files]');if(c)c.checked=true;needFiles()}if(s&&move)closeUp();apply()}
 const pickMode=v=>{picking=v;$('[data-pick]')?.setAttribute('aria-pressed',v);canvas.style.cursor=v?'crosshair':'grab';if(v)hint('Click the ground, or a building, to choose the site.');else hintOff()};
 function chooseMark(m,move){sel=pf=null;lm=m;frame(null);circle(m.x,m.z);drawer('');panel();card(landmark(m,facts()));if(move)focus();apply()}
 // Lands beside the building with its full height in view, clear of the panel, keeping the direction the visitor is already facing
 function focus(){const q=sel||lm;if(!q)return;const H=sel?sel.d.h||40:q.h||q.top||90,narrow=el.clientWidth<900,r=Math.max(lm?q.r:480,H*3)*(narrow?1.35:1);v3.set(camera.position.x-T.x,0,camera.position.z-T.z);if(v3.length()<1)v3.set(.4,0,1);if(!sel&&q.from)v3.set(q.from[0],0,q.from[1]);v3.normalize();const off=narrow?0:r*.13,low=narrow&&H<150?r*.3:0;// On phones a low building is lifted clear of its panel
  go([q.x+v3.x*r-v3.z*off,H*.85+120,q.z+v3.z*r+v3.x*off],[q.x-v3.z*off+v3.x*low,narrow?0:H*.45,q.z+v3.x*off+v3.z*low])}

 /* Pointing */
 const ray=new THREE.Raycaster(),pt=new THREE.Vector2();
 function hit(e){const b=canvas.getBoundingClientRect(),X=e.clientX-b.left,Y=e.clientY-b.top;if(cmp){const l=X/b.width<cmp.x;state(l?cmp.y:year,!l&&plans)}pt.set(X/b.width*2-1,1-Y/b.height*2);ray.setFromCamera(pt,camera);let h=ray.intersectObjects(items.filter(i=>i.mesh.visible).map(i=>i.mesh))[0];
  // A tower behind another building is not the one being pointed at
  if(h){const g=grab(e.clientX,e.clientY,1e6);if(g&&g.distanceTo(camera.position)<h.distance-8)h=null}
  if(h&&h.distance<5200)return items.find(i=>i.mesh===h.object);
  let best=null,m=e.pointerType==='touch'?22:13;if(w.dots.visible)for(const i of items)if(i.now){v3.set(i.x,(i.d.h||10)+20,i.z);if(v3.distanceTo(camera.position)<5200)continue;v3.project(camera);if(v3.z>1)continue;const d=Math.hypot((v3.x+1)/2*b.width-X,(1-v3.y)/2*b.height-Y);if(d<m){m=d;best=i}}return best||h&&items.find(i=>i.mesh===h.object)}
 const hitMark=e=>{if(!full)return null;const g=grab(e.clientX,e.clientY,1e6),on=g&&g.y>4&&dist()<9000;if(on)g.add(dirAt(e.clientX,e.clientY,new V()).multiplyScalar(3));// A wall is the very edge of its outline, so look just inside it
  const m=on&&markAt(g.x,g.z,xz,w.over);return m?w.marks.find(q=>q.id===m.id):null};
 // The planning file under the pointer: the closest marker on screen that no building hides
 const hitFile=e=>{if(!full&&!site||!FL?.seen.length)return null;const b=canvas.getBoundingClientRect(),X=e.clientX-b.left,Y=e.clientY-b.top,k=b.height/2/Math.tan(camera.fov*Math.PI/360);let best=null,m=1e9;for(const q of FL.seen){v3.set(q.x,6,q.z);const D=v3.distanceTo(camera.position);v3.project(camera);if(v3.z>1)continue;const d=Math.hypot((v3.x+1)/2*b.width-X,(1-v3.y)/2*b.height-Y);if(d<Math.max(e.pointerType==='touch'?18:9,q.r*k/D)&&d<m){m=d;best=q;best.D=D}}if(best){const g=grab(e.clientX,e.clientY,1e6);if(g&&g.distanceTo(camera.position)<best.D*.93-best.r-10)return null}return best};
 /* Mouse, trackpad and touch */
 const floor=e=>{const d=dirAt(e.clientX,e.clientY,new V());if(d.y>-.01)return null;const t=-camera.position.y/d.y;return [camera.position.x+d.x*t,camera.position.z+d.z*t]};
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
 function hover(e){if(e.pointerType==='touch'||e.buttons||busy||fly||glide||goal||o.hero)return;busy=1;requestAnimationFrame(()=>{busy=0});const i=hit(e),F=!i&&hitFile(e);canvas.style.cursor=picking?'crosshair':i||F?'pointer':'grab';if(i!==hov){hov=i;glowUp();ask()}if(F){tip.innerHTML=`<b>${F.p.name.replace(/</g,'&lt;')}</b><em>${label(F.p.std)}</em>${F.p.homes.v?num(F.p.homes.v)+' homes'+(F.p.homes.b==='src'?'':', read from the description'):'No homes figure in the file'}`;tip.hidden=false;tip.style.left=Math.min(e.clientX+18,innerWidth-310)+'px';tip.style.top=Math.min(e.clientY+18,innerHeight-120)+'px';return}if(!i){const h=on.dens&&HD?floor(e):null,q=h&&hoodAt(HD,h[0],h[1]);if(q){tip.innerHTML=`<b>${q.n}</b><em>${num(q.add)} homes on file</em>${num(q.active)} active, ${num(q.proposed)} proposed. ${num(q.homes)} homes in the last census.`;tip.hidden=false;tip.style.left=Math.min(e.clientX+18,innerWidth-310)+'px';tip.style.top=Math.min(e.clientY+18,innerHeight-120)+'px'}else tip.hidden=true;return}
  // A building only lights up under the pointer; its name and details wait for a click
  tip.hidden=true}
 const lift=e=>{if(!touches.delete(e.pointerId))return;canvas.style.cursor='grab';if(touches.size){act=null;down=null;return}
  if(act){if(e.type==='pointerup'&&(act.k==='pan'||act.k==='turn'))release()}
  else if(picking&&down&&!walk&&e.type==='pointerup'&&e.button===0){const i=hit(e),q=i?[i.x,i.z]:floor(e);if(q){const at=geoAt(q[0],q[1]);pickMode(false);setSite({at,x:q[0],z:q[1],r:site?.r||.5,n:i?i.d.n:'Selected site'},1)}}
  else if(down&&!walk&&e.type==='pointerup'&&e.button===0&&!e.ctrlKey){const now=performance.now();if(full&&now-tapAt<340){tapAt=0;if(sel||lm)focus();else if(!fly)zoomTo(-.95,e.clientX,e.clientY)}else{tapAt=now;const i=hit(e),F=!i&&hitFile(e),m=!i&&!F&&hitMark(e);if(F)chooseFile(F);else if(m)chooseMark(m);else if(i||sel||lm||pf)choose(i||null)}}act=null;down=null;ask()};
 for(const t of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(t,lift,S);
 el.addEventListener('pointerleave',()=>{if(o.embed&&!touches.size)zoomOn=false},S);canvas.addEventListener('pointerleave',()=>{tip.hidden=true;if(hov){hov=null;glowUp();ask()}},S);
 // Wheel notches, trackpad scrolling and trackpad pinches all feed one smooth zoom
 // The wheel works wherever the pointer is, labels and buttons included. Only panels that scroll keep it.
 el.addEventListener('wheel',e=>{if(!zoomOn||o.hero||e.target.closest('.g-side,.pick,.g-filt,.g-help,#gr'))return;e.preventDefault();hintOff();tip.hidden=true;drift=0;if(fly&&!fly.then)fly=null;if(fly)return;const px=e.deltaY*(e.deltaMode===1?33:e.deltaMode===2?400:1);
  if(walk){const v=clamp(-px*.07,-9,9);step(-Math.sin(walk.yaw)*v,-Math.cos(walk.yaw)*v);return ask()}zoomTo(clamp(px*(e.ctrlKey?.011:.005),-.7,.7),e.clientX,e.clientY)},{...S,passive:false});
 // The compass works like a small joystick: drag it to turn and tilt, click it to face north
 const cp=$('.cp');if(cp){let q=null,far=0;cp.addEventListener('pointerdown',e=>{cp.setPointerCapture(e.pointerId);stopAll();hintOff();q=[e.clientX,e.clientY];far=0;if(!walk)pivot()},S);cp.addEventListener('pointermove',e=>{if(!q)return;const x=e.clientX-q[0],y=e.clientY-q[1];far+=Math.hypot(x,y);if(far<4)return;q=[e.clientX,e.clientY];if(walk){walk.yaw+=x*.012;walk.pitch=clamp(walk.pitch-y*.008,-1.3,1.4)}else spin(x*.012,-y*.008);ask()},S);for(const t of ['pointerup','pointercancel'])cp.addEventListener(t,()=>{q=null},S);
  cp.addEventListener('click',e=>{if(e.detail&&far>=4)return;if(walk){walk.yaw=0;return ask()}sph.setFromVector3(v3.copy(camera.position).sub(T));v3.setFromSphericalCoords(sph.radius,sph.phi,0);go(v3.add(T).toArray(),T.toArray(),600)},S)}
 // Keyboard, for anyone not typing in a field
 const key=e=>{const n=e.key.toLowerCase();if(full&&e.type==='keydown'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&(document.activeElement===canvas||document.activeElement===document.body||document.activeElement?.id==='view')){if(n==='h')return place('downtown');if(n==='b')return back();if(n==='?')return panel('.g-help')}const k=e.shiftKey&&SHIFT[n]||KEYS[n];if(!k||e.altKey||o.hero||e.type==='keydown'&&(e.ctrlKey||e.metaKey))return;if(e.type==='keyup'&&SHIFT[n])for(const q of [SHIFT[n],KEYS[n]])if(q!==k)held.delete(q);const a=document.activeElement;if(e.type==='keydown'){if(a!==canvas&&(o.embed||a!==document.body&&a?.id!=='view'&&!a?.closest('.g-nav')))return;e.preventDefault();hintOff();if(!held.size)last=performance.now();held.add(k);downAt.set(k,performance.now());ask()}else setTimeout(()=>{if(performance.now()-(downAt.get(k)||0)>=110)held.delete(k)},Math.max(0,120-(performance.now()-(downAt.get(k)||0))))},downAt=new Map();
 addEventListener('keydown',key,S);addEventListener('keyup',key,S);addEventListener('blur',()=>held.clear(),S);
 $$('[data-k]').forEach(b=>{const k=b.dataset.k;let t0=0;const start=()=>{t0=performance.now();hintOff();if(!held.size)last=t0;held.add(k);ask()},stop=()=>{if(!t0)return;const left=170-(performance.now()-t0);t0=0;setTimeout(()=>held.delete(k),Math.max(0,left))};b.addEventListener('pointerdown',e=>{b.setPointerCapture(e.pointerId);start()},S);for(const t of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(t,stop,S);b.addEventListener('click',e=>{if(!e.detail){start();stop()}},S);b.addEventListener('contextmenu',e=>e.preventDefault(),S)});

 /* Panels */
 const hintBox=$('.g-hint');let ht=0;function hint(t){if(!hintBox)return;hintBox.textContent=t;hintBox.hidden=false;clearTimeout(ht);ht=setTimeout(hintOff,9000)}function hintOff(){if(hintBox)hintBox.hidden=true}
 const panel=id=>{for(const [s,b] of [['.g-filt','.g-fb'],['.g-help','[data-help]']]){const p=$(s);if(!p)return;p.hidden=s!==id||!p.hidden;$(b).setAttribute('aria-expanded',!p.hidden)}blAt=0;ask()};
 let since=0;function drawer(kind,keepOpen){const p=$('.g-side');if(!p)return;if(kind===sideKind&&!keepOpen)kind='';const top=p.scrollTop;if(kind&&(sel||lm||pf)){choose(null)}if(kind!=='tour')tour=-1;sideKind=kind;const base=since&&since!==year?since:from!==year?from:year===SNAPS[0]?SNAPS[1]:SNAPS[SNAPS.indexOf(year)-1];
  p.innerHTML=kind==='views'?views():kind==='spot'?spot():kind==='changes'?diff(base,year,TOWERS.filter(d=>passes(d,fil))):kind==='mine'?mineList(mineRows(),mine,mineArea):kind==='tour'?stop(tour):'';p.hidden=!kind;if(kind==='mine'){$('[data-minet]').checked=on.future;$('#msum').textContent=mineTotal()}if(keepOpen)p.scrollTop=top;$$('[data-side]').forEach(b=>{if(b.dataset.side)b.setAttribute('aria-expanded',b.dataset.side===kind)});el.classList.toggle('siding',!!kind);blAt=0;ask()}
 // Build your own skyline. Totals use published counts only.
 const mineL=()=>items.filter(i=>mine.has(i.d.id)).map(i=>i.d),mineTotal=()=>{const L=mineL(),h=L.reduce((s,d)=>s+(d.homes||0),0),k=L.filter(d=>d.homes).length;return L.length?`${L.length} of ${items.filter(i=>i.d.s!==DONE_S).length} projects${h?`, with ${num(h)} homes in the ${k} that publish a count`:''}.`:'No project chosen yet.'},mineLine=()=>` <b>Your own mix: ${mineTotal()}</b> It is hypothetical, not a plan or a forecast.`;
 const mineRows=()=>{const U=items.filter(i=>i.d.s!==DONE_S),A=mineArea&&DISTRICTS.find(a=>a.id===mineArea);return (A?U.filter(i=>A.hoods.includes(i.d.hood)).sort((a,b)=>(b.d.h||0)-(a.d.h||0)||b.d.f-a.d.f):U.sort((a,b)=>Math.hypot(a.x-T.x,a.z-T.z)-Math.hypot(b.x-T.x,b.z-T.z)).slice(0,30)).map(i=>i.d)};
 const mineSet=k=>{mine=new Set(k==='none'?[]:items.filter(i=>k==='all'?i.d.s!==DONE_S:i.d.s===BUILD_S).map(i=>i.d.id))},mineOn=()=>{mineSet('build');plans=on.build=on.ok=on.plan=true;mode='all';if(year<TODAY)year=from=TODAY},mineOff=()=>{mine=null;plans=false;mineArea='';if(sideKind==='mine')drawer('');apply()};
 const toStop=i=>{if(i<0)return;if(i>=STOPS.length)return drawer('');const s=STOPS[i];if(sel||lm){sel=lm=null;frame(null);circle(null);card('')}if(s.tower){sel=items.find(q=>q.d.id===s.tower);reveal(sel);focus();sel=null}else if(s.mark){lm=w.marks.find(m=>m.id===s.mark);focus();lm=null}else place(s.go);tour=i;drawer('tour',1);apply()};
 const FIND=full?[...VIEWS.flatMap(([g,L])=>L.map(([k,n])=>({n,s:g,go:()=>place(k)}))),...w.marks.filter(m=>!m.d).map(m=>({n:m.n,s:'Landmark',go:()=>chooseMark(m,1)})),...items.map(i=>({n:i.d.n,s:[i.d.a,i.d.c].filter(Boolean).join(', '),go:()=>choose(i,true)})),...w.halts.map(h=>({n:h.n+' station',s:h.fu?'Planned station':h.t||'Station',go:()=>toSpot(h.p[0],h.p[2],1100,30)}))].map(f=>({...f,k:(f.n+' '+f.s).toLowerCase()})):[];
 if(full){const q=$('#gq'),ul=$('#gr');let R=[];const list=()=>{const t=q.value.trim().toLowerCase(),W=t.split(/\s+/);if(!t){ul.hidden=true;return}R=FIND.filter(f=>W.every(x=>f.k.includes(x))).sort((a,b)=>(b.n.toLowerCase().startsWith(t)-a.n.toLowerCase().startsWith(t))||a.n.length-b.n.length).slice(0,8);ul.innerHTML=R.map((f,n)=>`<li><button data-r="${n}"><b>${f.n}</b><small>${f.s}</small></button></li>`).join('')||'<li class="no">Nothing matches. Try a building, station or area.</li>';ul.hidden=false},shut=()=>{ul.hidden=true},take=n=>{const f=R[n];if(!f)return;q.value='';shut();q.blur();canvas.focus({preventScroll:true});f.go()};
  q.addEventListener('focus',list,S);q.addEventListener('input',list,S);ul.addEventListener('click',e=>{const b=e.target.closest('[data-r]');if(b)take(+b.dataset.r)},S);$('.g-find').addEventListener('keydown',e=>{const L=[...ul.querySelectorAll('button')],n=L.indexOf(document.activeElement);if(e.key==='Enter'&&e.target===q){e.preventDefault();take(0)}if(e.key==='Escape'){shut();q.blur()}if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const m=n+(e.key==='ArrowDown'?1:-1);(L[m]||(m<0?q:L.at(-1)))?.focus()}},S);document.addEventListener('pointerdown',e=>{if(!e.target.closest?.('.g-find'))shut()},S);
  $('.g-mini').addEventListener('click',e=>{if(!e.detail)return place('gta');const b=mc.getBoundingClientRect();toSpot(EDGE.x0+(e.clientX-b.left)/b.width*(EDGE.x1-EDGE.x0),EDGE.z0+(e.clientY-b.top)/b.height*(EDGE.z1-EDGE.z0),clamp(dist(),900,5000),20)},S)}
 const needFiles=()=>loadFiles(w).then(F=>{FL=F;if(gone)return F.show(false);const m=o.record&&F.L.find(q=>q.p.id===o.record);if(m&&!o.at)chooseFile(m,1);else if(m)chooseFile(m);else{if(site&&!sel&&!pf&&!lm&&full)card(sitePanel(site,F.R));apply();if(o.record)import('./records.js').then(async r=>{const t=(await r.records()).id.get(o.record)?.T[0];if(t&&!gone)location.replace('#/skyline?tower='+t.id)})}}).catch(()=>{on.files=false;const c=$('[data-l=files]');if(c)c.checked=false;hint('The planning files did not load. Check your connection and try again.')}),needAmen=()=>loadAmen(w).then(A=>{AMN=A;gone?A.show(false):apply()}).catch(()=>{on.amen=false;$('[data-l=amen]').checked=false;hint('The school and library lists did not load. Check your connection and try again.')});if(on.files)needFiles();
 const byId=id=>items.find(i=>i.d.id===id),needHoods=()=>loadHoods(w).then(H=>{HD=H;if(!gone)apply()}).catch(()=>{on.hoods=on.dens=false;$$('[data-l=hoods],[data-l=dens]').forEach(c=>c.checked=false);hint('The neighbourhood data did not load. Check your connection and try again.')});
 el.addEventListener('click',e=>{const f=s=>e.target.closest(s);let b;
  if(b=f('[data-go]')){place(b.dataset.go);if(small)drawer('')}if(b=f('[data-side]')){since=0;if(b.dataset.side==='mine'&&!mine){stopPlay();mineOn();apply()}drawer(b.dataset.side)}if(b=f('[data-tower]'))choose(byId(b.dataset.tower),true);if(b=f('[data-near]'))choose(byId(b.dataset.near),true);
  if((b=f('[data-mine]'))&&mine){const k=b.dataset.mine;if(k==='stop')mineOff();else if(k==='copy'){save();navigator.clipboard.writeText(location.href).then(()=>{b.textContent='Link copied'},()=>{b.textContent='Copy it from the address bar'})}else{mineSet(k);if(sel&&sel.d.s!==DONE_S&&!mine.has(sel.d.id))choose(null);drawer('mine',1);apply()}}
  if(f('[data-tour]'))tour<0?toStop(0):drawer('');if(b=f('[data-step]'))toStop(tour+ +b.dataset.step);if(f('[data-focus]'))focus();if(f('[data-home]'))place('downtown');if(f('[data-back]'))back();if(f('[data-play]'))play();
  if(b=f('[data-flat]')){const up=b.dataset.up==='true';if(walk){leaveWalk();return}pivot();sph.setFromVector3(v3.copy(camera.position).sub(T));v3.setFromSphericalCoords(sph.radius,up?Math.min(1.15,tip0(sph.radius)):LOW,sph.theta);go(v3.add(T).toArray(),T.toArray(),800)}
  if(f('[data-walk]'))walk?leaveWalk():fly?.then?endWalk():startWalk();if(f('.g-fb'))panel('.g-filt');if(f('[data-help]'))panel('.g-help');if(f('[data-shut]'))panel();
  if(b=f('[data-y]')){stopPlay();setYear(+b.dataset.y)}if(b=f('[data-md]')){mode=b.dataset.md;on.ctx=mode!=='new';const c=$('[data-l=ctx]');if(c)c.checked=on.ctx;if(mode==='new'){if(year<TODAY)year=from=TODAY;if(year===TODAY&&!plans)plans=true}if(sel&&(mode==='old')!==(sel.d.s===DONE_S)&&mode!=='all')choose(null);else apply()}
  // Approved and proposed projects have no dates, so choosing either also adds undated plans
  if(b=f('[data-st]')){const k=b.dataset.st,late=k==='ok'||k==='plan';if(!late)on[k]=!on[k];else if(!plans){plans=true;on.ok=k==='ok';on.plan=k==='plan'}else{on[k]=!on[k];if(!on.ok&&!on.plan){plans=false;on.ok=on.plan=true}}if(sel&&(!on[layer(sel.d)]||!lookAt(sel.d,year,plans)))choose(null);else apply()}
  if((b=f('[data-lt]'))&&b.dataset.lt!==light&&!blend){blend={a:light,b:b.dataset.lt,t0:performance.now()};apply()}if(b=f('[data-heat]')){heat=!!b.dataset.heat;U.heat.value=heat?1:0;apply()}
  if(f('[data-clear]')){Object.assign(fil,BLANK);stage='';apply()}
  if(f('[data-inquire]')&&sel)inquire(sel.d);if((b=f('[data-add]'))&&sel){const id=sel.d.id;if(picks.get().includes(id))location.hash='#/compare';else b.textContent=picks.toggle(id)?'In comparison':'Four is the limit'}if(b=f('[data-pick]')){if(small)drawer('');pickMode(!picking)}if((b=f('[data-sr]'))&&site){setSite({...site,r:+b.dataset.sr},1);$(`[data-sr="${b.dataset.sr}"]`)?.focus()}if(f('.pick .x')){if(!sel&&!lm&&!pf&&!site)found=null;sel||lm||pf||!site?choose(null):setSite(null)}},S);
 el.addEventListener('keydown',e=>{if(e.key==='Escape'){if(picking)pickMode(false);else if($('.g-filt')&&(!$('.g-filt').hidden||!$('.g-help').hidden))panel();else if(sideKind)drawer('');else if(sel||lm||pf)choose(null)}},S);
 pick.addEventListener('toggle',e=>{const q=e.target;if(q.dataset?.sec!=='plan'||!q.open||q.dataset.got||!sel)return;const d=sel.d,b=q.lastElementChild;b.innerHTML='<p role="status">Loading the municipal files…</p>';official().catch(()=>null).then(O=>{if(q.isConnected){b.innerHTML=planning(d,O);if(O)q.dataset.got=1}})},{...S,capture:true});
 $('#und')?.addEventListener('change',e=>{plans=e.target.checked;apply()},S);$('#cmp').addEventListener('click',()=>{stopPlay();cmp=cmp?null:{y:TODAY,x:.5};if(cmp){if(year===TODAY)year=2030;from=year;drawer('')}apply()},S);
 $$('[data-f]').forEach(s=>s.addEventListener('change',()=>{const k=s.dataset.f;fil[k]=typeof BLANK[k]==='number'?+s.value:s.value;if(sel&&!passes(sel.d,fil))choose(null);else apply()},S));
 $('[data-fst]')?.addEventListener('change',e=>{stage=e.target.value;if(stage&&!on.files){on.files=true;$('[data-l=files]').checked=true;if(!FL)needFiles()}apply()},S);
 $$('[data-l]').forEach(c=>c.addEventListener('change',()=>{on[c.dataset.l]=c.checked;if((on.hoods||on.dens)&&!HD)needHoods();if(on.files&&!FL)needFiles();if(on.amen&&!AMN)needAmen();if(!on.files&&pf)choose(null,0,1);apply()},S));$('.g-side')?.addEventListener('change',e=>{const q=e.target;if(q.dataset.mid&&mine){q.checked?mine.add(q.dataset.mid):mine.delete(q.dataset.mid);apply()}if(q.matches('[data-minet]')){on.future=q.checked;const c=$('[data-l=future]');if(c)c.checked=q.checked;apply()}if(q.matches('[data-minea]')){mineArea=q.value;if(mineArea)place(mineArea);drawer('mine',1);$('[data-minea]').focus()}if(e.target.matches('[data-base]')){since=+e.target.value;drawer('changes',1)}},S);
 const rail=$('.split button'),slide=x=>{cmp.x=clamp(x,.05,.95);apply()};$('[data-cy=a]').addEventListener('change',e=>{cmp.y=+e.target.value;apply()},S);$('[data-cy=b]').addEventListener('change',e=>{from=year=+e.target.value;apply()},S);
 rail.addEventListener('pointerdown',e=>{rail.setPointerCapture(e.pointerId);e.preventDefault();rail.focus()},S);rail.addEventListener('pointermove',e=>{if(rail.hasPointerCapture(e.pointerId)){const b=el.getBoundingClientRect();slide((e.clientX-b.left)/b.width)}},S);rail.addEventListener('keydown',e=>{const k={ArrowLeft:-.03,ArrowRight:.03}[e.key];if(k){e.preventDefault();e.stopPropagation();slide(cmp.x+k)}},S);
 if(!o.hero){transit().then(v=>{T0=v}).catch(()=>{});if(full)loadParks().then(v=>{PK=v;if(!gone)labels()}).catch(()=>{})}

 function size(){const W=el.clientWidth,H=el.clientHeight;if(!W||!H)return;renderer.setSize(W,H,false);camera.aspect=W/H;camera.fov=W<H?56:38;w.dots.material.uniforms.uPx.value=renderer.getPixelRatio();camera.updateProjectionMatrix();ask()}const ro=new ResizeObserver(size);ro.observe(el);size();
 /* Where to begin: a shared view, a chosen building, or an area */
 const first=items.find(i=>i.d.id===o.tower),at=String(o.at||'').split(',').map(Number),set=(p,a)=>{camera.position.set(...p);T.set(...a)};
 if(o.hero){set([-1050,215,2500],[-190,265,0]);base.copy(camera.position).sub(T);if(!still)drift=performance.now()}
 else if(at.length>4&&at.every(Number.isFinite)){const [x,z]=xz(at);T.set(clamp(x,EDGE.x0,EDGE.x1),clamp(at[5]||0,0,600),clamp(z,EDGE.z0,EDGE.z1));camera.position.setFromSphericalCoords(clamp(at[2],40,98000),clamp(at[4]*Math.PI/180,.02,1.54),at[3]*Math.PI/180).add(T)}
 else if(site){set([site.x+site.r*3000,site.r*4200+900,site.z+site.r*5200],[site.x,0,site.z])}
 else if(first&&full)set([first.x+900,1100,first.z+1900],[first.x,0,first.z]);else{const v=fit(viewOf(first?districtOf(first.d).id:o.area));set(...v);if(o.embed)camera.position.sub(T).multiplyScalar(.85).add(T)}
 around();if(first&&!(at.length>4&&at.every(Number.isFinite)))choose(first,full);else if(first)choose(first);else if(site){setSite(site,!(at.length>4&&at.every(Number.isFinite)))}else apply();
 if(found&&full)find3().catch(e=>{console.error(e);found=null;hint('The filtered records did not load, so every project is shown.')});
 if(full&&!first){let k=0;try{k=localStorage.getItem('g3d2');localStorage.setItem('g3d2','1')}catch{}if(!k)hint(small?'Drag to move. Pinch to zoom, twist to turn, two fingers up or down to tilt.':'Drag to move. Scroll to zoom. Hold Ctrl and drag to turn and tilt.')}
 if(mine&&!first&&!small)drawer('mine');
 const io=new IntersectionObserver(e=>{live=e[0].isIntersecting;if(live)ask()});io.observe(el);
 const end=()=>{gone=true;live=false;io.disconnect();renderer.setScissorTest(false);canvas.style.cursor='';ac.abort();ro.disconnect();cancelAnimationFrame(raf);stopPlay();settle();frame(null);if(w.halo)w.halo.visible=false;mark3?.remove();mark3=null;if(HD){HD.lines.visible=false;HD.fills.forEach(m=>m.visible=false)}FL?.show(false);AMN?.show(false);U.heat.value=0;clearTimeout(lt);clearTimeout(ht);w.wake=null;tip.hidden=true};end.year=(y,p)=>{from=year;year=snap(y)||year;if(p!=null)plans=p;apply(true)};end.layer=(k,v)=>{on[k]=v;if(k==='files'&&v&&!FL)needFiles();apply()};return end}

// For tests and measurements from the console: (await import('./explorer.js')).inspect()
export const inspect=()=>getWorld().then(world=>({world,renderer}));
