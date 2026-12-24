// 3D downtown. Loaded only when the Explore Skyline page opens. Units are metres; x is east, z is south.
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {TOWERS,byId,DONE_S,BUILD_S,OK_S} from './data.js';
import {geoData,FARSHORE} from './map.js';

const LA=43.6532,LO=-79.3832,KX=111320*Math.cos(LA*Math.PI/180),KY=110950;
const xz=([la,lo])=>[(lo-LO)*KX,-(la-LA)*KY];
const YEARS=[2026,2030,2035,2040];
const NOTE={2026:'<b>Today.</b> Solid amber towers have reached full height. See-through ones are still rising and are drawn at their planned height.',
2030:'<b>Published estimates.</b> Towers with a completion date by 2030 turn solid. These dates often slip.',
2035:'<span class="sc">Scenario, not a forecast.</span> Adds approved towers that have no completion date. We chose the year; no source confirms it.',
2040:'<span class="sc">Scenario, not a forecast.</span> Adds proposals still in planning. Some may change or never be built.'};
// What a tower looks like in a given year: solid, ghost or absent
export const look=(d,y)=>d.s===DONE_S?'solid':d.s===BUILD_S?(d.top||d.y<=y&&y>2026?'solid':'ghost'):y>=(d.s===OK_S?2035:2040)?'ghost':'';

/* Extrudes flat outlines into one geometry: walls with hard edges, plus roofs */
function extrude(vols){const pos=[],nor=[],col=[];
 for(const {p,h,b,c} of vols){const n=p.length,area=p.reduce((s,q,i)=>{const r=p[(i+1)%n];return s+q[0]*r[1]-r[0]*q[1]},0),P=area<0?[...p].reverse():p;
  for(let i=0;i<n;i++){const [x1,z1]=P[i],[x2,z2]=P[(i+1)%n],l=Math.hypot(x2-x1,z2-z1)||1,nx=(z2-z1)/l,nz=-(x2-x1)/l;
   pos.push(x1,b,z1,x2,h,z2,x2,b,z2,x1,b,z1,x1,h,z1,x2,h,z2);for(let k=0;k<6;k++){nor.push(nx,0,nz);col.push(c,c,c)}}
  const V=P.map(q=>new THREE.Vector2(q[0],q[1]));for(const [i,j,k] of THREE.ShapeUtils.triangulateShape(V,[]))for(const t of [i,k,j]){pos.push(P[t][0],h,P[t][1]);nor.push(0,1,0);col.push(c,c,c)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));return g}

/* Facades: faint floor lines and scattered lit windows, faded out before they shimmer */
function facade(opt,lit){const m=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,...opt});
 m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;varying vec3 vN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;vN=normal;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;varying vec3 vN;float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}')
   .replace('#include <emissivemap_fragment>',`if(abs(vN.y)<.5){float u=dot(vW.xz,vec2(-vN.z,vN.x));vec2 q=vec2(u/3.6,vW.y/3.4),c=floor(q),f=fract(q);float w=max(fwidth(q.x),fwidth(q.y)),k=1.-smoothstep(.25,1.1,w);
    float pane=step(.14,f.x)*step(f.x,.86)*step(.22,f.y)*step(f.y,.84);float on=step(1.-${lit},hs(c+floor(vN.xz*7.)*13.));
    diffuseColor.rgb*=mix(1.,.72+.28*pane,k);totalEmissiveRadiance+=vec3(1.,.72,.38)*(on*pane*k*.62+${lit}*.22*(1.-k))*(.6+.4*hs(c.yx));}
    #include <emissivemap_fragment>`)};return m}

let world; // kept between visits so the model is built once
async function buildWorld(){
 const [city,geo]=await Promise.all([fetch('city3d.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json()}),geoData()]);
 const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;
 const scene=new THREE.Scene(),HAZE=0x8a6a5c;scene.background=new THREE.Color(HAZE);scene.fog=new THREE.Fog(HAZE,1900,7600);
 // Dusk sky: colour by height above the horizon
 const dome=new THREE.SphereGeometry(15000,48,32),dp=dome.attributes.position,dc=[],stops=[[-1,HAZE],[0,HAZE],[.05,0xa9785a],[.14,0x6d6673],[.34,0x33435f],[1,0x18243a]],tint=new THREE.Color();
 for(let i=0;i<dp.count;i++){const t=dp.getY(i)/15000,k=Math.max(1,stops.findIndex(q=>q[0]>=t)),[a,b]=[stops[k-1],stops[k]];tint.set(a[1]).lerp(new THREE.Color(b[1]),(t-a[0])/(b[0]-a[0]));dc.push(tint.r,tint.g,tint.b)}
 dome.setAttribute('color',new THREE.Float32BufferAttribute(dc,3));scene.add(new THREE.Mesh(dome,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,fog:false,toneMapped:false,depthWrite:false})));
 scene.add(new THREE.HemisphereLight(0xa9bee0,0x3a322c,2.1));
 const sun=new THREE.DirectionalLight(0xffc48c,4.2);sun.position.set(-2600,1350,1500);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-2700,right:2700,top:2500,bottom:-2500,near:100,far:7000});sun.shadow.mapSize.set(4096,4096);sun.shadow.bias=-.0006;sun.shadow.normalBias=1.5;scene.add(sun);
 const flat=(pts,holes,y,color)=>{const V=a=>a.map(q=>{const [x,z]=xz(q);return new THREE.Vector2(x,-z)}),s=new THREE.Shape(V(pts));s.holes=holes.map(h=>new THREE.Path(V(h)));const m=new THREE.Mesh(new THREE.ShapeGeometry(s),new THREE.MeshLambertMaterial({color}));m.rotation.x=-Math.PI/2;m.position.y=y;m.receiveShadow=true;scene.add(m)};
 const land=new THREE.Mesh(new THREE.PlaneGeometry(60000,60000),new THREE.MeshLambertMaterial({color:0x34363a}));land.rotation.x=-Math.PI/2;land.position.y=-1.5;land.receiveShadow=true;scene.add(land);
 const shore=geo.find(g=>g.k==='w'),isles=geo.filter(g=>g.k==='i').map(g=>g.p);if(shore)flat([...shore.p,...FARSHORE],isles,-.7,0x2a3d50);
 const seg={big:[],small:[]};for(const {k,p} of geo){if(!'mpstr'.includes(k))continue;const P=p.map(xz);for(let i=1;i<P.length;i++){const [a,b]=[P[i-1],P[i]];if(Math.abs(a[0])>4500||Math.abs(a[1])>4500||Math.abs(b[0])>4500||Math.abs(b[1])>4500)continue;(k==='m'||k==='p'?seg.big:seg.small).push(a[0],.6,a[1],b[0],.6,b[1])}}
 for(const [a,color] of [[seg.big,0xb07a3c],[seg.small,0x565a5f]]){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));scene.add(new THREE.LineSegments(g,new THREE.LineBasicMaterial({color,transparent:true,opacity:.75})))}

 const plain=[],tagged={};
 for(const [h,b,id,...a] of city){const p=[];let x=0,y=0;for(let i=0;i<a.length;i+=2){x+=a[i];y+=a[i+1];p.push([x/2,-y/2])}const v={p,h,b,c:.42+Math.min(h,200)/200*.2+((x*7+y*13)&15)/150};if(id){v.c=.9;(tagged[id]??=[]).push(v)}else plain.push(v)}
 delete tagged['one-bloor']; // only its columns are mapped, which would leave the tower on stilts
 // Upcoming sites: hide whatever is mapped there now, so the new tower stands alone
 const T=TOWERS.filter(d=>d.hood&&d.at[0]>43.6375&&d.at[0]<43.676&&d.at[1]>-79.4015&&d.at[1]<-79.3645),sites=T.filter(d=>!tagged[d.id]).map(d=>xz(d.at));
 const context=new THREE.Mesh(extrude(plain.filter(v=>{const cx=v.p.reduce((s,q)=>s+q[0],0)/v.p.length,cz=v.p.reduce((s,q)=>s+q[1],0)/v.p.length;return v.b>0||v.h>70||!sites.some(s=>Math.hypot(s[0]-cx,s[1]-cz)<20)})),facade({color:0x8d97a6},'.16'));
 context.castShadow=context.receiveShadow=true;scene.add(context);
 const cn=new THREE.Mesh(extrude(tagged['cn-tower']||[]),new THREE.MeshLambertMaterial({color:0xd4d8dc,side:THREE.DoubleSide}));cn.castShadow=true;scene.add(cn);
 // Simple block on Toronto's street grid, turned about 17° from true north. shortcut: published heights only, swap in real footprints when they are mapped
 const block=d=>{const [cx,cz]=xz(d.at),t=-17*Math.PI/180,w=d.type==='Office'?22:17,l=d.type==='Office'?24:20,c=Math.cos(t),s=Math.sin(t);return [{b:0,h:d.h,c:.9,p:[[-w,-l],[w,-l],[w,l],[-w,l]].map(([x,z])=>[cx+x*c-z*s,cz+x*s+z*c])}]};
 const items=T.filter(d=>d.h).map(d=>{const g=extrude(tagged[d.id]||block(d)),up=d.s!==DONE_S,color=d.s===DONE_S?0xe6e9ec:d.s===BUILD_S||d.s===OK_S?0xf0a13a:0xf4f2ed;
  const solid=facade({color},up?'.10':'.2'),ghost=new THREE.MeshLambertMaterial({color,transparent:true,opacity:d.s===BUILD_S?.38:.22,depthWrite:false,side:THREE.DoubleSide});
  const mesh=new THREE.Mesh(g,solid);mesh.userData.d=d;mesh.receiveShadow=true;scene.add(mesh);
  const edge=new THREE.LineSegments(new THREE.EdgesGeometry(g,30),d.s===BUILD_S||d.s===OK_S?new THREE.LineBasicMaterial({color}):new THREE.LineDashedMaterial({color,dashSize:9,gapSize:7}));edge.computeLineDistances();scene.add(edge);
  return {d,mesh,edge,solid,ghost,real:!!tagged[d.id]}});
 const camera=new THREE.PerspectiveCamera(38,1,10,24000),controls=new OrbitControls(camera,renderer.domElement);
 Object.assign(controls,{enableDamping:!matchMedia('(prefers-reduced-motion:reduce)').matches,dampingFactor:.08,minDistance:220,maxDistance:7000,maxPolarAngle:1.5,zoomToCursor:true,screenSpacePanning:false});
 controls.addEventListener('change',()=>{const t=controls.target;t.x=Math.max(-2500,Math.min(2500,t.x));t.z=Math.max(-3000,Math.min(2600,t.z));t.y=Math.max(-130,Math.min(300,t.y))});
 return {renderer,scene,camera,controls,context,cn,items}}

const VIEWS={lake:[[700,300,2750],[-120,190,0]],north:[[700,560,-3300],[-60,120,-500]],top:[[100,4300,650],[100,0,600]]};
export function openExplorer(el,o){let dead=false,off=()=>{};
 (world??=buildWorld()).then(w=>{if(!dead)off=run(w,el,o)}).catch(e=>{world=null;console.error(e);if(!dead)el.innerHTML='<div class="wait"><h1>The 3D model could not start</h1><p>Your browser may have 3D graphics turned off, or the connection dropped. The map shows the same towers.</p><a class="btn go" href="#/map">Open the map</a></div>'});
 return {destroy(){dead=true;off()}}}

function run(w,el,o){const {renderer,scene,camera,controls,items}=w,canvas=renderer.domElement,still=matchMedia('(prefers-reduced-motion:reduce)').matches;
 let year=YEARS.includes(o.year)?o.year:2026,sel=null,hov=null,raf=0,fly=null;const on={ctx:true,done:true,build:true,ok:true,plan:true};
 const opt=items.slice().sort((a,b)=>a.d.n.localeCompare(b.d.n,'en',{numeric:true})).map(i=>`<option value="${i.d.id}">${i.d.n}</option>`).join('');
 el.innerHTML=`<div class="ttl"><h1>Downtown Toronto in 3D</h1><p>Drag to turn, scroll or pinch to zoom, right-drag or use two fingers to move. Select a tower for details.</p></div>
<details class="layers" ${innerWidth>900?'open':''}><summary>Layers and views</summary><div>${[['build','C','Under construction'],['ok','A','Approved'],['plan','P','Proposed'],['done','F','Completed (200 m+)'],['ctx','','Other buildings']].map(([k,c,t])=>`<label><input type="checkbox" data-l="${k}" checked><span class="${c?'st '+c:''}">${t}</span></label>`).join('')}
<label class="col">Find a tower<select id="fly"><option value="">Choose one</option>${opt}</select></label><div class="cams"><button data-v="lake">Lake</button><button data-v="north">North</button><button data-v="top">Above</button></div></div></details>
<aside class="pick" hidden aria-live="polite"></aside>
<div class="time"><output for="yr"></output><input type="range" id="yr" min="0" max="3" step="1" aria-label="Year"><div class="ticks">${YEARS.map(y=>`<button class="num" data-y="${y}">${y}</button>`).join('')}</div></div>`;
 el.prepend(canvas);canvas.setAttribute('role','img');canvas.setAttribute('aria-label','3D model of downtown Toronto. Use Find a tower to choose a building by name.');
 const $=s=>el.querySelector(s),pick=$('.pick'),slider=$('#yr');
 const draw=()=>{raf=0;if(fly){const t=Math.min(1,(performance.now()-fly.t0)/fly.ms),e=t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;camera.position.lerpVectors(fly.p0,fly.p1,e);controls.target.lerpVectors(fly.a0,fly.a1,e);if(t>=1)fly=null}
  controls.update();renderer.render(scene,camera);if(fly)ask()},ask=()=>{raf||=requestAnimationFrame(draw)};
 const go=(p,a)=>{fly={p0:camera.position.clone(),p1:new THREE.Vector3(...p),a0:controls.target.clone(),a1:new THREE.Vector3(...a),t0:performance.now(),ms:still?1:1300};ask()};
 const layer=d=>d.s===DONE_S?'done':d.s===BUILD_S?'build':d.s===OK_S?'ok':'plan';
 function apply(){for(const i of items){const v=on[layer(i.d)]?look(i.d,year):'';i.now=v;i.mesh.visible=!!v;i.edge.visible=v==='ghost';i.mesh.material=v==='ghost'?i.ghost:i.solid;i.mesh.castShadow=v==='solid';i.mesh.renderOrder=v==='ghost'?2:0;
   const hot=i===sel?.55:i===hov?.28:0;i.solid.emissive.set(i.d.s===DONE_S?0x6f8fc0:0xb8630a).multiplyScalar(hot);i.ghost.emissive.copy(i.solid.emissive)}
  w.context.visible=on.ctx;renderer.shadowMap.needsUpdate=true;
  const n=k=>items.filter(i=>i.now===k&&i.d.s!==DONE_S).length;$('.time output').innerHTML=`${NOTE[year]} <span class="soft">${n('solid')} at full height, ${n('ghost')} see-through.</span>`;
  slider.value=YEARS.indexOf(year);slider.setAttribute('aria-valuetext',year);el.querySelectorAll('[data-y]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.y===year));ask()}
 function choose(i,move){sel=i;$('#fly').value=i?i.d.id:'';pick.hidden=!i;if(i){const d=i.d;
   if(!i.now){year=YEARS.find(y=>look(d,y))||2040;on[layer(d)]=true;$(`[data-l=${layer(d)}]`).checked=true}
   pick.innerHTML=`<button class="x" aria-label="Close">×</button>${d.ph?`<img src="img/${d.ph}.jpg" alt="${d.phCap||d.n}">`:''}<div>${d.phCap?`<p class="cap" style="margin:0 0 6px">${d.phCap}</p>`:''}<h2 style="font-size:23px;margin-bottom:4px">${d.n}</h2>${o.size(d)}<br>${o.status(d)}<br><span class="soft">${o.due(d)}</span><p>${i.real?'Shape from OpenStreetMap.':'Simplified block: the height is right, the shape is not.'}</p><a class="btn go" href="#/tower/${d.id}">Open full profile</a></div>`;
   if(move){i.mesh.geometry.computeBoundingSphere();const c=i.mesh.geometry.boundingSphere.center,small=el.clientWidth<900,r=Math.max(620,d.h*3.4)*(small?1.35:1),v=new THREE.Vector3(camera.position.x-c.x,0,camera.position.z-c.z);if(v.length()<1)v.set(.4,0,1);v.normalize().multiplyScalar(r);go([c.x+v.x,d.h*.95+120,c.z+v.z],[c.x,d.h*(small?-.35:.45),c.z])}}
  apply()}
 // Picking
 const ray=new THREE.Raycaster(),pt=new THREE.Vector2(),hit=e=>{const b=canvas.getBoundingClientRect();pt.set((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1);ray.setFromCamera(pt,camera);const h=ray.intersectObjects(items.filter(i=>i.mesh.visible).map(i=>i.mesh))[0];return h&&items.find(i=>i.mesh===h.object)};
 const tip=document.getElementById('tip'),ac=new AbortController(),S={signal:ac.signal};let down=null;
 canvas.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY];fly=null},S);
 canvas.addEventListener('pointerup',e=>{if(down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])<6){const i=hit(e);if(i||sel)choose(i||null)}down=null},S);
 canvas.addEventListener('pointermove',e=>{if(e.pointerType==='touch'||e.buttons)return;const i=hit(e);canvas.style.cursor=i?'pointer':'';if(i!==hov){hov=i;apply()}
  requestAnimationFrame(()=>{if(!i||dead)return;tip.innerHTML=`<b>${i.d.n}</b><em>${o.size(i.d)}</em>${i.d.top?'Topped out':i.d.s}. ${o.due(i.d)}`;tip.hidden=false;tip.style.left=Math.min(e.clientX+18,innerWidth-310)+'px';tip.style.top=Math.min(e.clientY+18,innerHeight-120)+'px'})},S);
 let dead=false;canvas.addEventListener('pointerleave',()=>{if(hov){hov=null;apply()}},S);canvas.addEventListener('wheel',()=>{fly=null},{...S,passive:true});
 el.addEventListener('click',e=>{const v=e.target.closest('[data-v]'),y=e.target.closest('[data-y]');if(v)go(...VIEWS[v.dataset.v]);if(y){year=+y.dataset.y;apply()}if(e.target.closest('.x'))choose(null)},S);
 slider.addEventListener('input',()=>{year=YEARS[slider.value];apply()},S);$('#fly').addEventListener('change',e=>choose(items.find(i=>i.d.id===e.target.value)||null,true),S);
 el.querySelectorAll('[data-l]').forEach(c=>c.addEventListener('change',()=>{on[c.dataset.l]=c.checked;if(sel&&!on[layer(sel.d)])choose(null);else apply()},S));
 controls.addEventListener('change',ask);
 const size=()=>{const W=el.clientWidth,H=el.clientHeight;if(!W||!H)return;renderer.setSize(W,H,false);camera.aspect=W/H;camera.fov=W<H?56:38;camera.updateProjectionMatrix();ask()},ro=new ResizeObserver(size);ro.observe(el);size();
 camera.position.set(...VIEWS.lake[0]);controls.target.set(...VIEWS.lake[1]);apply();
 const start=items.find(i=>i.d.id===o.tower);if(start)choose(start,true);else if(!still){camera.position.set(1900,1100,3900);go(...VIEWS.lake)}
 return ()=>{dead=true;ac.abort();ro.disconnect();controls.removeEventListener('change',ask);cancelAnimationFrame(raf);tip.hidden=true}}
