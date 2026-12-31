// Planning files and amenities as flat markers on the ground. A file gives a position, not a building, so no shape or height is drawn for it.
import * as THREE from 'three';
import {records,OPEN,UNDECIDED,label,colour,USES,REGISTRY,SRCS,LOADED} from '../records.js';
import {areaFacts} from '../dossier.js';
import {chip,val,day} from '../ui.js';
import {esc} from '../core.js';
import {saveBtn} from '../watch.js';
import {xz} from './world.js';

export const HUES={P:0x9a5fd8,A:0x1f9e80,C:0xe0931f},AM=[['School',0x3f7fe8],['Library',0xe0609a]];
const disc=new THREE.CylinderGeometry(1,1,7,24),M=new THREE.Matrix4(),K=new THREE.Color();
// A disc that reads close up and a dot that reads from far away, drawn as two calls however many there are
function markers(scene,n){const d=new THREE.InstancedMesh(disc,new THREE.MeshBasicMaterial({toneMapped:false}),n),g=new THREE.BufferGeometry();d.frustumCulled=false;d.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(n*3),3);
 g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(n*3),3));const p=new THREE.Points(g,new THREE.PointsMaterial({size:5,sizeAttenuation:false,vertexColors:true,toneMapped:false}));p.frustumCulled=false;scene.add(d,p);
 const set=L=>{L.forEach((m,i)=>{d.setMatrixAt(i,M.makeScale(m.r,1,m.r).setPosition(m.x,4,m.z));d.setColorAt(i,K.set(m.c));p.geometry.attributes.position.setXYZ(i,m.x,9,m.z);p.geometry.attributes.color.setXYZ(i,K.r,K.g,K.b)});d.count=L.length;p.geometry.setDrawRange(0,L.length);d.instanceMatrix.needsUpdate=d.instanceColor.needsUpdate=true;for(const k of ['position','color'])p.geometry.attributes[k].needsUpdate=true};
 return {set,dots:p,show:v=>{d.visible=p.visible=v}}}
let files,amen;
export const loadFiles=w=>files??=records().then(R=>{const L=R.L.filter(p=>p.at&&!p.T.length&&OPEN.includes(p.std)).map(p=>{const [x,z]=xz(p.at);return {p,x,z,r:p.homes.v?Math.min(75,14+Math.sqrt(p.homes.v)*1.15):14,c:HUES[colour(p.std)]}}).sort((a,b)=>b.r-a.r);return {R,L,...markers(w.scene,L.length),seen:[]}}).catch(e=>{files=null;throw e});
export const loadAmen=w=>amen??=areaFacts().then(A=>{const L=[['school',0],['library',1]].flatMap(([k,i])=>A[k].map(a=>{const [x,z]=xz([a[2],a[3]]);return {n:a[0],x,z,r:16,c:AM[i][1],k:AM[i][0]}}));const m=markers(w.scene,L.length);m.set(L);return {L,...m}}).catch(e=>{amen=null;throw e});
// The same filters as the towers. A figure the file does not give never passes a limit
export const filePass=(p,f,stage)=>(!f.city||p.c===f.city)&&(!f.type||USES[p.k]===f.type)&&(!f.f||p.storeys.v>=f.f)&&!f.h&&!f.done&&(!stage||(stage==='und'?UNDECIDED.includes(p.std):p.std===stage));
export const filesKey=n=>`<b>Planning files (${n.toLocaleString('en-CA')})</b><ul>${[['P','Not yet approved'],['A','Approved'],['C','Under construction']].map(([k,t])=>`<li><i style="background:#${HUES[k].toString(16).padStart(6,'0')}"></i>${t}</li>`).join('')}</ul><small>Wider discs hold more homes. No building shape is drawn.</small>`;
export const amenKey=()=>`<b>Amenities</b><ul>${AM.map(([t,c])=>`<li><i style="background:#${c.toString(16).padStart(6,'0')}"></i>${t}</li>`).join('')}</ul><small>City of Toronto lists only.</small>`;
const row=(a,b)=>b?`<div><dt>${a}</dt><dd>${b}</dd></div>`:'';
export const filePanel=p=>`<button class="x" aria-label="Close">×</button><div class="pb">${chip(p)}<h2>${esc(p.name)}</h2><p>${[p.area&&esc(p.area),p.c].filter(Boolean).join(', ')}</p><dl class="info">${row('Municipal wording',esc(p.raw))}${row('Use',USES[p.k])}${row('Homes',val(p.homes))}${row('Storeys',val(p.storeys))}${row('First application',p.date&&day(p.date))}${row('Latest',p.latest&&day(p.latest))}${row('File',esc(p.no))}</dl>${p.d?`<p>${esc(p.d.slice(0,260))}${p.d.length>260?'…':''}</p>`:''}<p class="gap">${REGISTRY[SRCS[p.src][0]].provider}, loaded ${LOADED}.${p.approx?' The position is approximate.':''} The file gives no building shape, so only its site is marked.</p></div><div class="btns"><a class="btn go sm" href="${p.href}">Open the record</a>${saveBtn('r',p.id,'btn sm')}</div>`;
