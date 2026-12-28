// Toronto landmarks: real cladding on mapped shapes, and hand-built shapes where flat outlines cannot describe the building.
// Dimensions come from the source on each entry. Everything is still a simplified model, and the interface says so.
import * as THREE from 'three';
import {BRICK,SLAB,GLASS,STEEL,GRID,PLAIN} from './look.js';
import {rgb,mid,dress,merge} from './shape.js';
const W='https://en.wikipedia.org/wiki/';

// h in metres, y = year opened or completed. `id` links to a tracked record, which then holds the facts.
export const MARKS=[
{id:'cn',n:'CN Tower',at:[43.64257,-79.38706],h:553.3,y:1976,top:560,r:900,a:'WZMH Architects, John Andrews',t:'A concrete communications tower with a main observation pod and a smaller pod near the top.',u:W+'CN_Tower'},
{id:'rogers',n:'Rogers Centre',at:[43.6414,-79.3893],y:1989,top:92,r:620,a:'Rod Robbie, NORR',t:'The stadium opened as SkyDome. Its roof is made of panels that slide open.',u:W+'Rogers_Centre'},
{id:'union-station',n:'Union Station',at:[43.6453,-79.3806],y:1927,top:38,r:420,a:'Ross and Macdonald',t:'The Beaux-Arts railway hall behind 22 limestone columns on Front Street, each 40 feet high.',u:W+'Union_Station_(Toronto)'},
{id:'city-hall',n:'Toronto City Hall',at:[43.6534,-79.3841],h:99.7,y:1965,top:106,r:420,a:'Viljo Revell',t:'Two curved towers of different heights around a saucer-shaped council chamber.',u:W+'Toronto_City_Hall'},
{id:'fcp',n:'First Canadian Place',tower:'fcp',top:305},{id:'scotia',n:'Scotia Plaza',tower:'scotia',top:282},{id:'td-bank',n:'TD Centre',tower:'td-bank',top:230},{id:'royal',n:'Royal Bank Plaza',tower:'royal-bank-plaza-south',top:187},{id:'absolute',n:'Absolute World',tower:'absolute-south',top:184}];

/* Cladding described by a published source: white fritted glass on First Canadian Place, red granite on Scotia Plaza, black steel at TD Centre, gold-coated glass on Royal Bank Plaza, stainless steel on Commerce Court West */
const CLAD={fcp:{k:GRID,c:rgb(0xf3f2ec),s:.2},scotia:{k:GRID,c:rgb(0x9a4a3c),s:.3},'td-bank':{k:STEEL,c:rgb(0x1b1a19),s:.4},'td-north-tower':{k:STEEL,c:rgb(0x1b1a19),s:.6},'td-south-tower':{k:STEEL,c:rgb(0x1b1a19),s:.7},'royal-bank-plaza-south':{k:GLASS,c:rgb(0xe0a63c),s:.5},'commerce-west':{k:GRID,c:rgb(0xb4bcc2),s:.5}};
export const cladding=id=>CLAD[id];

// Untracked mapped shapes that belong to a landmark. A shape matches when its middle falls inside the box.
const COPPER=rgb(0x7f9f90),LIME=rgb(0xcdbd9f),BUFF=rgb(0xc4ab85);
const ZONES=[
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

/* Absolute World: the mapped outline of each floor, turned a little more on every storey. The taller tower turns 209 degrees in all. */
export function twisted(vols,d){const p=vols.reduce((a,b)=>b.h>a.h?b:a).p,[cx,cz]=mid(p),N=d.f,H=d.h,turn=209*Math.PI/180*(d.f/56),c=rgb(0xe6e7e6),pos=[],q=p.map(([x,z])=>[x-cx,z-cz]);if(q.reduce((s,a,i)=>{const b=q[(i+1)%q.length];return s+a[0]*b[1]-b[0]*a[1]},0)<0)q.reverse();
 const at=(i,k)=>{const a=turn*k/N,C=Math.cos(a),S=Math.sin(a),[x,z]=q[i%q.length];return [cx+x*C-z*S,H*k/N,cz+x*S+z*C]};
 for(let k=0;k<N;k++)for(let i=0;i<q.length;i++){const A=at(i,k),B=at(i+1,k),D=at(i,k+1),E=at(i+1,k+1);pos.push(...A,...E,...B,...A,...D,...E)}
 for(let i=1;i<q.length-1;i++)pos.push(...at(0,N),...at(i+1,N),...at(i,N));
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.computeVertexNormals();return dress(g,{c,k:SLAB,s:.3,H})}
export const CUSTOM={'absolute-south':twisted,'absolute-north':twisted};

// Everything modelled by hand, as one geometry and therefore one draw
export const landmarks=xz=>{const [x,z]=xz(MARKS[0].at);return merge([...cnTower(x,z),...dome(),...union(),...chamber()])};
// Which landmark, if any, stands at a point on the model
export const markAt=(x,z,xz)=>MARKS.find(m=>{if(m.tower)return false;const [a,b]=xz(m.at);return Math.hypot(a-x,b-z)<({rogers:125,'union-station':75,'city-hall':58,cn:36})[m.id]});
