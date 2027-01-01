// Toronto landmarks: real cladding on mapped shapes, and hand-built shapes where flat outlines cannot describe the building.
// Dimensions come from the source on each entry. Everything is still a simplified model, and the interface says so.
import * as THREE from 'three';
import {BRICK,SLAB,GLASS,STEEL,GRID,PLAIN} from './look.js';
import {rgb,mid,dress,merge} from './shape.js';
import {MARKS} from './marks-list.js';
export {MARKS};


/* Cladding described by a published source: white fritted glass on First Canadian Place, red granite on Scotia Plaza, black steel at TD Centre, gold-coated glass on Royal Bank Plaza, stainless steel on Commerce Court West */
const CLAD={fcp:{k:GRID,c:rgb(0xf3f2ec),s:.2},scotia:{k:GRID,c:rgb(0x9a4a3c),s:.3},'td-bank':{k:STEEL,c:rgb(0x1b1a19),s:.4},'td-north-tower':{k:STEEL,c:rgb(0x1b1a19),s:.6},'td-south-tower':{k:STEEL,c:rgb(0x1b1a19),s:.7},'royal-bank-plaza-south':{k:GLASS,c:rgb(0xe0a63c),s:.5},'commerce-west':{k:GRID,c:rgb(0xb4bcc2),s:.5}};
// Colours for mapped landmarks, where a source names the material and the map does not
export const TINTS={gooderham:{all:0x9c4b37,roof:0x7f9f90},legislature:{all:0xb78873},'st-michael':{wall:0xc2a878},'university-college':{wall:0xb5a184},'old-city-hall':{all:0xb49a7c},'mississauga-civic':{all:0xc9ad7c},'princes-gates':{plain:1}};
export const cladding=id=>CLAD[id];

// Untracked mapped shapes that belong to a landmark. A shape matches when its middle falls inside the box.
const COPPER=rgb(0x7f9f90),LIME=rgb(0xcdbd9f),BUFF=rgb(0xc4ab85);
const ZONES=[
 {b:[-300,690,-215,770],f:v=>v.h>=15&&v.h<25?'drop':null},// Roy Thomson Hall, modelled below
 {b:[268,374,316,450],f:v=>v.h>200?{...CLAD.scotia}:null},{b:[86,470,160,528],f:v=>v.h>200?{...CLAD.fcp}:null},// Scotia Plaza and First Canadian Place: parts without a building name
 {b:[55,755,220,862],f:v=>v.b>=60?{k:PLAIN,c:COPPER}:{k:BRICK,c:BUFF,s:.35}},// Fairmont Royal York: stone walls under a copper-green roof
 {b:[90,830,345,1010],f:v=>({k:v.b>0?PLAIN:GRID,c:LIME,s:.4})},// Union Station
 {b:[190,675,262,775],f:v=>v.h>60?{k:GLASS,c:rgb(0xe0a63c),s:.5}:null},// Royal Bank Plaza, north tower
 {b:[-120,-110,-15,40],f:v=>v.h<30&&v.b>10?'drop':{k:GRID,c:rgb(0xd9d5ca),s:.5}},// City Hall; the chamber is modelled below
 {b:[-612,1155,-350,1410],f:v=>v.h>60?{k:GRID,c:rgb(0xc9c6bd),s:.4,h:47}:{k:GRID,c:rgb(0xbfbcb4),s:.4}}];// Rogers Centre: the mapped block becomes the drum, and the roof is modelled below
export function restyle(v){const [x,z]=mid(v.p);for(const {b,f} of ZONES)if(x>b[0]&&x<b[2]&&z>b[1]&&z<b[3]){const s=f(v);return s==='drop'?null:s?{...v,...s,H:s.h||v.H}:v}return v}

const place=(g,x,y,z,r=0)=>{if(r)g.rotateY(r);g.translate(x,y,z);return g},lathe=(P,n)=>new THREE.LatheGeometry(P.map(q=>new THREE.Vector2(...q)),n);

/* CN Tower: published levels are 553.3 m to the tip, 457.2 m to the roof, main pod near 340 m, upper pod near 447 m */
function cnTower(x,z){const C=rgb(0xc9c6bf),P=rgb(0xe8e9e8),D=rgb(0x20262c),R=rgb(0xb8433a),o=[],add=(g,c,k=PLAIN)=>o.push(place(dress(g,{c,k,H:553}),x,0,z));
 add(lathe([[11.5,0],[9.6,120],[8,240],[7.2,331]],6).toNonIndexed(),C);
 for(let i=0;i<3;i++){const s=new THREE.Shape();s.moveTo(4,0);s.lineTo(33,0);s.quadraticCurveTo(14,95,8.4,331);s.lineTo(4,331);const g=new THREE.ExtrudeGeometry(s,{depth:6.4,bevelEnabled:false});g.translate(0,0,-3.2);g.rotateY(i*Math.PI*2/3+.5);add(g,C)}
 add(lathe([[7.2,326],[15,330],[19,333]],40),D);add(lathe([[19,333],[22.6,335],[23.8,337.5],[22.6,340],[20.5,341]],40),P);add(lathe([[20.5,341],[22.4,342],[22.4,346.5]],40),D);add(lathe([[22.4,346.5],[23,347.2],[21.6,349]],40),P);add(lathe([[21.6,349],[20.4,352.6]],40),D);add(lathe([[20.4,352.6],[16,356],[9,361],[6.4,367]],40),P);
 add(lathe([[6.2,364],[5,444]],12),C);add(lathe([[5,443],[8.4,445.6]],24),P);add(lathe([[8.4,445.6],[8.7,449.6]],24),D);add(lathe([[8.7,449.6],[7,452],[4.6,457.2],[0,457.4]],24),P);
 for(const [a,b,r,c] of [[457,486,2.9,P],[486,508,2.1,R],[508,530,1.5,P],[530,545,1,R],[545,553.3,.5,P]])add(new THREE.CylinderGeometry(r*.86,r,b-a,8).translate(0,(a+b)/2,0),c);return o}

/* Rogers Centre roof: four white panels on the mapped outline, the middle ones arched and the ends domed */
function dome(){const cx=-482,cz=1300,rx=103,rz=88,y0=46,rise=40,W0=rgb(0xe9ebea),W1=rgb(0xd4d8d8),t=17*Math.PI/180,o=[];
 for(const [a,b,f,c] of [[-1,-.36,.93,W1],[-.36,.06,.965,W0],[.06,.46,1,W1],[.46,1,.95,W0]]){const pos=[],N=36,M=7,at=(i,j)=>{const v=a+(b-a)*j/M,h=Math.sqrt(Math.max(0,1-v*v)),u=(i/N*2-1)*h,q=Math.max(0,1-u*u-v*v),X=u*rx*f,Z=v*rz,y=y0+rise*f*Math.pow(q,.55);return [cx+X*Math.cos(t)-Z*Math.sin(t),y,cz+X*Math.sin(t)+Z*Math.cos(t)]};
  for(let i=0;i<N;i++)for(let j=0;j<M;j++){const A=at(i,j),B=at(i+1,j),C=at(i+1,j+1),D=at(i,j+1);pos.push(...A,...C,...B,...A,...D,...C)}
  // The step where one panel slides under the next
  for(const j of [0,M])for(let i=0;i<N;i++){const A=at(i,j),B=at(i+1,j);pos.push(...A,...B,B[0],B[1]-5,B[2],...A,B[0],B[1]-5,B[2],A[0],A[1]-5,A[2])}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.computeVertexNormals();o.push(dress(g,{c,k:PLAIN,H:86}))}return o}

/* Union Station: 22 columns along the middle of the Front Street wall, and the vaulted roof of the Great Hall behind them */
function union(){const A=[165,877],B=[242,855],l=Math.hypot(B[0]-A[0],B[1]-A[1]),ux=(B[0]-A[0])/l,uz=(B[1]-A[1])/l,nx=uz,nz=-ux,o=[],put=(g,s,y,out,c=LIME)=>o.push(place(dress(g,{c,k:PLAIN,H:26}),A[0]+ux*s+nx*out,y,A[1]+uz*s+nz*out)),turn=-Math.atan2(uz,ux);
 for(let i=0;i<22;i++)put(new THREE.CylinderGeometry(.72,.86,12.2,10),l*(i+.5)/22,8.1,4);
 put(new THREE.BoxGeometry(l+3,2,5.6).rotateY(turn),l/2,1,2.6);put(new THREE.BoxGeometry(l+3,3,5.6).rotateY(turn),l/2,15.7,2.6);
 const v=new THREE.CylinderGeometry(12.5,12.5,l*.98,24,1,false,0,Math.PI);v.rotateZ(Math.PI/2);v.scale(1,.52,1);put(v.rotateY(turn),l/2,26,-24,COPPER);return o}

/* City Hall's council chamber: a shallow saucer on a central stem */
const chamber=()=>[place(dress(lathe([[5.5,0],[5.5,9],[14,11],[23.5,15.5],[24.2,18],[20,21.5],[11,24.4],[0,25.4]],44),{c:rgb(0xe2dfd6),k:PLAIN,H:26}),-61,0,-31)];

/* Sharp Centre: a box 84 by 31 by 9 m, 26 m up on twelve slanted legs. Which panels are black and the order of leg colours are ours */
function tabletop(x,z){const o=[],t=17*Math.PI/180,c=Math.cos(t),s=Math.sin(t),add=(g,col)=>{g.rotateY(t);o.push(place(dress(g,{c:rgb(col),k:PLAIN,H:35}),x,0,z))},bx=(w,h,d,a,y,b,col)=>add(new THREE.BoxGeometry(w,h,d).translate(a,y,b),col),r=n=>Math.abs(Math.sin(n*91.7)*4375.5)%1;
 bx(31,9,84,0,30.5,0,0xeceae4);
 for(let i=0;i<150;i++){const e=i%4,big=1.1+r(i)*1.5,y=27+r(i+200)*6.6,hi=1+r(i+300)*1.2,long=(r(i+100)-.5)*(e<2?80:27);e<2?bx(.16,hi,big,(e?1:-1)*15.55,y,long,0x1d1e20):bx(big,hi,.16,long,y,(e===2?1:-1)*42.05,0x1d1e20)}
 const LEG=[0xd63b34,0xf0c330,0x2c6fb5,0x1d1e20,0xe9e7e1,0xcf6fa8];for(let i=0;i<12;i++){const side=i%2?1:-1,b=-35+Math.floor(i/2)*14,lean=(i%4<2?1:-1)*4.5,a=new THREE.Vector3(side*12.5+lean*.5,0,b+lean),e=new THREE.Vector3(side*12,26,b-lean),l=a.distanceTo(e),g=new THREE.CylinderGeometry(.45,.45,l,8);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),e.clone().sub(a).normalize()));g.translate((a.x+e.x)/2,13,(a.z+e.z)/2);add(g,LEG[(i*5)%6])}return o}

/* Roy Thomson Hall: the mapped round outline and height, drawn as a glass skirt that curves in toward the top */
const concert=()=>{const g=lathe([[34.5,0],[34.3,3],[32.6,8],[29,13],[24.6,17],[20.5,19.4],[19.6,20]],56),top=lathe([[19.6,20],[18,20.2],[0,20.4]],56);return [place(dress(g,{c:rgb(0x8ea7b4),k:GLASS,s:.4,H:22}),-257,0,730),place(dress(top,{c:rgb(0x8f9295),k:PLAIN,H:22}),-257,0,730)]};

/* Absolute World: the mapped outline of each floor, turned a little more on every storey. The taller tower turns 209 degrees in all. */
export function twisted(vols,d){const p=vols.reduce((a,b)=>b.h>a.h?b:a).p,[cx,cz]=mid(p),N=d.f,H=d.h,turn=209*Math.PI/180*(d.f/56),c=rgb(0xe6e7e6),pos=[],q=p.map(([x,z])=>[x-cx,z-cz]);if(q.reduce((s,a,i)=>{const b=q[(i+1)%q.length];return s+a[0]*b[1]-b[0]*a[1]},0)<0)q.reverse();
 const at=(i,k)=>{const a=turn*k/N,C=Math.cos(a),S=Math.sin(a),[x,z]=q[i%q.length];return [cx+x*C-z*S,H*k/N,cz+x*S+z*C]};
 for(let k=0;k<N;k++)for(let i=0;i<q.length;i++){const A=at(i,k),B=at(i+1,k),D=at(i,k+1),E=at(i+1,k+1);pos.push(...A,...E,...B,...A,...D,...E)}
 for(let i=1;i<q.length-1;i++)pos.push(...at(0,N),...at(i+1,N),...at(i,N));
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.computeVertexNormals();return dress(g,{c,k:SLAB,s:.3,H})}
export const CUSTOM={'absolute-south':twisted,'absolute-north':twisted};

// Everything modelled by hand, as one geometry and therefore one draw
export const landmarks=xz=>{const [x,z]=xz(MARKS[0].at);return merge([...cnTower(x,z),...dome(),...union(),...chamber(),...tabletop(...xz(MARKS.find(m=>m.id==='ocad').at)),...concert()])};
// Which landmark, if any, stands at a point on the model. `over` answers for landmarks with a mapped outline
export const markAt=(x,z,xz,over)=>{const id=over?.(x,z);return MARKS.find(m=>{if(m.tower)return false;if(m.map)return m.id===id;const [a,b]=xz(m.at);return Math.hypot(a-x,b-z)<({rogers:125,'union-station':75,'city-hall':58,cn:36,ocad:45,rth:36})[m.id]})};
