// Development Pipeline Index: how much building activity is on file in each Toronto neighbourhood compared with the other 157.
// It describes the files. It does not predict prices, returns, demand or what will be built.
import {OPEN,sum,inside} from './records.js';
const off=p=>p.homes.b==='src'?p.homes.v:0,back=(d,y)=>`${+d.slice(0,4)-y}`+d.slice(4);
// key, name, unit, what it measures, value from {L: records, O: open records, km2, homes, asOf}
export const PARTS=[
 ['homesKm','Homes in open files','per km²','Official homes in open files, divided by land area',o=>sum(o.O,off)/o.km2],
 ['growth','Homes in open files against homes today','% of 2021 homes','The same homes as a share of private dwellings counted in 2021',o=>o.homes?sum(o.O,off)/o.homes*100:0],
 ['open','Open projects','per km²','Projects proposed, under review, approved or under construction, divided by land area',o=>o.O.length/o.km2],
 ['approved','Homes with an approval','per km²','Official homes in approved files and files under construction, divided by land area',o=>sum(o.O.filter(p=>p.std==='AP'||p.std==='CO'),off)/o.km2],
 ['recent','Projects with a new application','per km², last 24 months','Projects whose latest application came in during the 24 months before the files were loaded, divided by land area',o=>o.L.filter(p=>p.latest>=back(o.asOf,2)).length/o.km2]];
// The share of other neighbourhoods with a lower value, counting ties as half. 0 is the lowest of all and 100 the highest
export const pctile=(v,A)=>A.length<2?50:(A.filter(a=>a<v).length+(A.filter(a=>a===v).length-1)/2)/(A.length-1)*100;
// D: rows of density.json, [name, homes 2021, km², …, outline]. dec unpacks an outline
export function pipelineIndex(L,D,dec,asOf){const by=new Map(D.map(d=>[d[0],[]])),lost=[];for(const p of L)if(p.c==='Toronto'&&p.at)by.has(p.area)?by.get(p.area).push(p):lost.push(p);
 if(lost.length){const Z=D.map(d=>[d[0],dec(d[6])]);for(const p of lost){const z=Z.find(z=>inside(z[1],p.at));if(z)by.get(z[0]).push(p)}}
 const rows=D.map(d=>{const l=by.get(d[0]),o={n:d[0],L:l,O:l.filter(p=>OPEN.includes(p.std)),km2:d[2],homes:d[1],asOf};return {...o,raw:PARTS.map(p=>p[4](o))}}),cols=PARTS.map((_,i)=>rows.map(r=>r.raw[i]));
 for(const r of rows){r.pct=r.raw.map((v,i)=>pctile(v,cols[i]));r.v=Math.round(sum(r.pct,x=>x)/PARTS.length)}rows.sort((a,b)=>b.v-a.v||sum(b.pct,x=>x)-sum(a.pct,x=>x));rows.forEach((r,i)=>{r.rank=i+1});return rows}
let done;export const index=()=>done??=Promise.all([import('./records.js').then(m=>m.records()),import('./kit.js').then(async m=>[await m.density(),m.dec])]).then(([R,[D,dec]])=>pipelineIndex(R.L,D,dec,R.asOf)).catch(e=>{done=null;throw e});
export const HOW='Each neighbourhood is ranked against the other 157 on five measures. A measure scores 0 when no neighbourhood is lower and 100 when none is higher. The index is the plain average of the five scores, with equal weights.';
export const NOT='It is a relative count of what is on file. It does not predict prices, returns, demand or what will be built, and it cannot be compared with places outside Toronto, whose files are kept by other rules and mostly carry no homes figure.';
