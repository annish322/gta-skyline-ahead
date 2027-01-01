// Shared parts for the newer pages: public data loaders, evidence labels, draggable comparisons and printable maps.
import {TOWERS,HOODS,STATIONS,KIND,DONE_S,BUILD_S,OK_S,PLAN_S,PHOTOS} from './data.js';
import {$,$$,esc,km,num,sum,KEY,credit,when} from './core.js';
import {LINES,INFRA} from './infra.js';
import {geoData,geoMain,FARSHORE} from './map.js';

/* ---------- Public data, fetched once and only when a page needs it ---------- */
const memo=new Map(),json=f=>{if(!memo.has(f)){const p=fetch(f).then(r=>{if(!r.ok)throw Error(f+' '+r.status);return r.json()});p.catch(()=>memo.delete(f));memo.set(f,p)}return memo.get(f)};
export const places=()=>json('places.json'),density=()=>json('density.json');
const dec=a=>{const p=[];let x=0,y=0;for(let i=0;i<a.length;i+=2){x+=a[i];y+=a[i+1];p.push([43+x/1e5,y/1e5-80])}return p};export {dec};
let pk,tr,of;
export const parks=()=>pk??=json('parks.json').then(L=>L.map(([n,...a])=>({n,p:dec(a)}))).catch(e=>{pk=null;throw e});
export const transit=()=>tr??=json('transit.json').then(J=>({lines:Object.fromEntries(Object.entries(J.lines).map(([k,L])=>[k,L.map(dec)])),st:J.st.map(([l,n,a,b])=>({l,n,at:[a,b]}))})).catch(e=>{tr=null;throw e});
export const SRC={T:['City of Toronto','Toronto','Development Pipeline, City of Toronto Open Data','https://open.toronto.ca/dataset/development-pipeline/'],
 Ym:['York Region','Markham','Active development applications, York Region','https://ww8.yorkmaps.ca/arcgis/rest/services/OpenData/DevelopmentApplicationStatusAndTeams/MapServer/0'],
 Yv:['York Region','Vaughan','Active development applications, York Region','https://ww8.yorkmaps.ca/arcgis/rest/services/OpenData/DevelopmentApplicationStatusAndTeams/MapServer/0'],
 Yr:['York Region','Richmond Hill','Active development applications, York Region','https://ww8.yorkmaps.ca/arcgis/rest/services/OpenData/DevelopmentApplicationStatusAndTeams/MapServer/0'],
 B:['City of Brampton','Brampton','Planning applications, City of Brampton','https://services3.arcgis.com/rl7ACuZkiFsmDA2g/arcgis/rest/services/Planning_Land_Use_Development/FeatureServer'],
 Ta:['City of Toronto','Toronto','Development Applications, City of Toronto Open Data','https://open.toronto.ca/dataset/development-applications/'],
 O:['Town of Oakville','Oakville','Planning and development applications, Town of Oakville','https://services5.arcgis.com/QJebCdoMf4PF8fJP/arcgis/rest/services/Planning_and_Development_Applications/FeatureServer/0']};
export const USE={R:'Residential',M:'Mixed-use',C:'Commercial',I:'Institutional',X:'Not classified'};
export const OS={P:'Under review',A:'Approved or building',F:'Built'};
export const AIC=u=>u?.[0]==='~'?'https://app.toronto.ca/AIC/index.do?folderRsn='+u.slice(1):u||'';
// Municipal planning files for the maps and area pages: {rows,byKey,totals,years,files,asOf}. A view of the project records in records.js,
// limited to the six municipalities those pages describe, and to files that are open or built.
const STD={PR:'P',SU:'P',RV:'P',RC:'P',AP:'A',CO:'A',FI:'F'};
export const official=()=>of??=Promise.all([import('./records.js').then(m=>m.records()),import('./records.js').then(m=>m.applications())]).then(([R,X])=>{const rows=R.M.filter(m=>SRC[m.src]&&STD[m.std]&&m.at).map(m=>({src:m.src,no:m.no,a:m.a,at:m.at,date:m.latest&&m.src!=='T'?m.latest:m.date,k:m.k,s:STD[m.std],raw:m.raw,u:m.u,nr:m.nr,d:m.d,url:AIC(m.url),c:m.c,id:m.id}));
 const T=R.M.filter(m=>m.src==='T'),totals={},years={};for(const s of 'APF'){const L=T.filter(m=>STD[m.std]===s);totals[s]=[L.length,...['u','res','nr'].map(k=>sum(L,m=>m[k]))]}for(const m of T){const y=(m.date||'').slice(0,4);if(y>='2015'){const e=years[y]??=[0,0];e[0]++;e[1]+=m.u||0}}
 const files={};for(const [t,p] of R.tower)if(p.m)files[t]={id:p.id,f:(X[p.id]||[]).map(([no,type,date,raw,,,url])=>[date,type,no,raw,url]),p:p.src==='T'?[p.m.raw,p.m.u||0,p.m.nr||0,p.m.res||0,p.m.no]:null};
 return {asOf:R.asOf,rows,totals,years,files,byKey:new Map(rows.map(r=>[r.id,r]))}}).catch(e=>{of=null;throw e});
export const useOf=d=>({Residential:'R','Mixed-use':'M',Office:'C',Hotel:'C'})[d.group]||'X';

/* ---------- How firm a statement is ---------- */
const EV={doc:['Documented','A published record or count'],plan:['In the plan','Part of a design that can still change'],proj:['Official projection','A forecast by the agency in charge'],read:['Our reading','Our interpretation of the figures, not a finding']};
export const ev=k=>`<span class="ev ${k}" title="${EV[k][1]}">${EV[k][0]}</span>`;
export const evKey=()=>`<div class="evkey">${Object.keys(EV).map(k=>`<span>${ev(k)} ${EV[k][1]}</span>`).join('')}</div>`;
export const src=(t,u,period='')=>`<p class="srcline">Source: ${u?`<a href="${u}">${t}</a>`:t}${period?`. ${period}`:''}.</p>`;

/* ---------- Draggable comparison. a and b are HTML layers of the same shape ---------- */
export const ba=(a,b,la,lb,{ratio='16/9',start=50,label='Comparison'}={})=>`<div class="ba" style="--r:${ratio};--x:${start}%"><div class="lay">${b}</div><div class="lay over">${a}</div><span class="tag l">${la}</span><span class="tag r">${lb}</span><i class="bar"></i><input type="range" min="0" max="100" value="${start}" step=".5" aria-label="${esc(label)}: ${esc(la.replace(/<[^>]+>/g,''))} on the left, ${esc(lb.replace(/<[^>]+>/g,''))} on the right"></div>`;
export const wireBA=(root=document)=>$$('.ba',root).forEach(e=>{if(e.dataset.on)return;e.dataset.on=1;const i=$('input',e);i.addEventListener('input',()=>e.style.setProperty('--x',i.value+'%'))});
const pic=(f,alt)=>`<img src="img/${f}.jpg" alt="${esc(alt)}" loading="lazy">`;
export const photoBA=(a,b,title,note,ratio='4/3')=>`<figure class="cmpfig"><h3>${title}</h3>${ba(pic(a,title+', '+when(a)),pic(b,title+', '+when(b)),when(a),when(b),{ratio,label:title})}<figcaption>${note} Photos: ${credit(a)}; ${credit(b)}.</figcaption></figure>`;

/* ---------- Printable SVG map of any area ---------- */
const DOT={F:'#2f66b3',C:'#c47a0c',A:'#1f8a70',P:'#8d4fc4'};
export async function svgMap(b,{w=960,h=560,future=1,towers=[],dots=[],at=null,rad=0,label=1,title='Map',stations=1,roads='mps',areas=null}={}){
 const [G,P,T]=await Promise.all([/[tr]/.test(roads)?geoData():geoMain(),parks(),transit()]),kx=Math.cos((b[0][0]+b[1][0])/2*Math.PI/180)*111.32,ky=110.95;let W=(b[1][1]-b[0][1])*kx,H=(b[1][0]-b[0][0])*ky;const s=Math.min(w/W,h/H),cx=(b[0][1]+b[1][1])/2,cy=(b[0][0]+b[1][0])/2;
 const xy=([la,lo])=>[(w/2+(lo-cx)*kx*s),(h/2-(la-cy)*ky*s)],f=n=>n.toFixed(1),out=p=>{let a=1e9,c=-1e9,d=1e9,e=-1e9;for(const q of p){const [x,y]=xy(q);a=Math.min(a,x);c=Math.max(c,x);d=Math.min(d,y);e=Math.max(e,y)}return c<-20||a>w+20||e<-20||d>h+20},path=(p,z='')=>{let o='',px,py;for(const q of p){const [x,y]=xy(q);if(o&&Math.hypot(x-px,y-py)<.9)continue;o+=(o?'L':'M')+f(x)+' '+f(y);px=x;py=y}return o+z};
 const C={land:'var(--m-land)',water:'var(--m-water)',park:'var(--m-park)',r:{m:'var(--m-m)',p:'var(--m-p)',s:'var(--m-s)',t:'var(--m-t)',r:'var(--m-r)'},ink:'var(--m-ink)',halo:'var(--m-halo)'};
 const shore=G.find(g=>g.k==='w'),isl=G.filter(g=>g.k==='i').map(g=>g.p);let o=`<rect width="${w}" height="${h}" fill="${C.land}"/>`;
 if(areas)o+=areas.map(a=>`<path d="${path(a.p,'Z')}" fill="${a.fill}" stroke="${C.land}" stroke-width="1" ${a.tip?`data-tip="${esc(a.tip)}"`:''}/>`).join('');
 if(shore)o+=`<path fill-rule="evenodd" fill="${C.water}" d="${path([...shore.p,...FARSHORE],'Z')}${isl.map(p=>path(p,'Z')).join('')}"/>`;
 if(!areas)o+=`<path fill="${C.park}" d="${P.filter(p=>!out(p.p)).map(p=>path(p.p,'Z')).join('')}"/>`;
 const wd=W<6?{m:5,p:3,s:2,t:1.2,r:.8}:W<20?{m:3,p:1.6,s:1,t:.6,r:.4}:{m:2,p:.9,s:.5,t:.3,r:.2};for(const k of [...roads].reverse()){const d=G.filter(g=>g.k===k&&!out(g.p)).map(g=>path(g.p)).join('');if(d)o+=`<path fill="none" stroke="${C.r[k]}" stroke-width="${wd[k]}" stroke-linejoin="round" d="${d}" ${areas?'opacity=".45"':''}/>`}
 if(at&&rad)o+=`<circle cx="${f(xy(at)[0])}" cy="${f(xy(at)[1])}" r="${f(rad*s)}" fill="none" stroke="${C.ink}" stroke-dasharray="6 5"/>`;
 const names=[];for(const [k,n,c,fu] of LINES){if(fu&&!future)continue;const L=(T.lines[k]||[]).filter(p=>!out(p));if(!L.length)continue;const d=L.map(p=>path(p)).join('');o+=`<path fill="none" stroke="${C.halo}" stroke-width="7" d="${d}"/><path fill="none" stroke="${c}" stroke-width="3.6" ${fu?'stroke-dasharray="9 5"':'stroke-linecap="round"'} d="${d}"><title>${n}</title></path>`;names.push([k,n,c,fu])}
 if(stations){const S=[...STATIONS.filter(x=>x[1]!=='g'||W<30).map(x=>({n:x[0],at:[x[2],x[3]],fu:0})),...(future?T.st.map(x=>({...x,fu:1})):[])].filter(x=>!out([x.at]));o+=S.map(x=>{const [X,Y]=xy(x.at);return `<circle cx="${f(X)}" cy="${f(Y)}" r="${W<8?5:3}" fill="${x.fu?C.halo:C.ink}" stroke="${x.fu?C.ink:C.halo}" stroke-width="${x.fu?2:1}" data-tip="${esc(x.n)}|${x.fu?'Planned station':'Station'}"/>`}).join('');
  if(label&&W<9){const box=[];o+=S.map(x=>{const [X,Y]=xy(x.at),l=x.n.length*7+10,r=[X+8,Y-8,X+8+l,Y+8];if(r[2]>w||r[1]<0||box.some(q=>r[0]<q[2]&&r[2]>q[0]&&r[1]<q[3]&&r[3]>q[1]))return'';box.push(r);return `<text x="${f(X+9)}" y="${f(Y+4.5)}" class="mt" fill="${C.ink}" stroke="${C.halo}">${esc(x.n)}</text>`}).join('')}}
 const mx=Math.max(1,...dots.map(d=>d.u||0));o+=dots.map(d=>{const [X,Y]=xy(d.at);return `<circle cx="${f(X)}" cy="${f(Y)}" r="${f(2.5+Math.sqrt((d.u||0)/mx)*11)}" fill="${DOT[d.s]}" fill-opacity=".5" stroke="${DOT[d.s]}" data-tip="${esc(d.a)}|${OS[d.s]}${d.u?', '+num(d.u)+' homes':''}"/>`}).join('');
 o+=towers.map(d=>{const [X,Y]=xy(d.at),k=KEY[d.s];return `<a href="#/tower/${d.id}" aria-label="${esc(d.n)}">${k==='F'?`<rect x="${f(X-5)}" y="${f(Y-5)}" width="10" height="10" fill="${DOT.F}" stroke="${C.halo}" stroke-width="1.5" data-id="${d.id}"/>`:`<circle cx="${f(X)}" cy="${f(Y)}" r="${k==='C'?6:5.5}" fill="${k==='C'?DOT.C:C.halo}" stroke="${k==='C'?C.halo:DOT[k]}" stroke-width="${k==='C'?1.5:k==='A'?3.5:2.5}" ${k==='P'?'stroke-dasharray="4 2.4"':''} data-id="${d.id}"/>`}</a>`}).join('');
 return {names,svg:`<svg class="smap" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}" preserveAspectRatio="xMidYMid slice">${o}</svg>`}}
export const lineKey=names=>`<div class="legend lk">${names.map(([,n,c,f])=>`<span><i style="--c:${c}" class="${f?'f':''}"></i>${n}${f?' (not open yet)':''}</span>`).join('')}</div>`;

/* ---------- Transit access ---------- */
export const nearestStations=(at,T,n=3)=>[...STATIONS.map(s=>({n:s[0],k:KIND[s[1]],at:[s[2],s[3]],fu:0})),...(T?T.st.map(s=>({n:s.n,k:INFRA.find(i=>i.line===s.l)?.n,at:s.at,fu:1})):[])].map(s=>({...s,km:km(at,s.at)})).sort((a,b)=>a.km-b.km).slice(0,n);
// Distance from a place to a route, in km
export const toLine=(at,L)=>{const kx=Math.cos(at[0]*Math.PI/180)*111.32,ky=110.95;let m=1e9;for(const P of L||[])for(let i=0;i<P.length;i++){const x=(P[i][1]-at[1])*kx,y=(P[i][0]-at[0])*ky;if(!i){m=Math.min(m,Math.hypot(x,y));continue}const a=(P[i-1][1]-at[1])*kx,b=(P[i-1][0]-at[0])*ky,dx=x-a,dy=y-b,q=dx*dx+dy*dy,t=q?Math.max(0,Math.min(1,-(a*dx+b*dy)/q)):0;m=Math.min(m,Math.hypot(a+t*dx,b+t*dy))}return m};
// Closest point of each future line, in km
export const nearLines=(at,T,max=1)=>LINES.filter(l=>l[3]).map(l=>({k:l[0],n:l[1],km:toLine(at,T.lines[l[0]])})).filter(x=>x.km<=max).sort((a,b)=>a.km-b.km);
export const inBox=(b,p,k=0)=>p[0]>=b[0][0]-k/111&&p[0]<=b[1][0]+k/111&&p[1]>=b[0][1]-k/80.5&&p[1]<=b[1][1]+k/80.5;
export const pct=(a,b)=>b?Math.round(a/b*100)+'%':'–';
// The same spot in the other tools. Every profile ends with it, so no page is a dead end
export const further=(at,name,skip='')=>{const p=at.map(v=>(+v).toFixed(5)),n=encodeURIComponent(name.replace(/,/g,' ').slice(0,70));return `<nav class="fur" aria-label="The same place in other tools"><h3>The same place in other tools</h3><ul>${[['site',`#/site?at=${p}&r=0.5&n=${n}`,'Site Intelligence','Everything on record within 500 m'],['changes',`#/changes?at=${p}&r=0.5&n=${n}`,'Change Detector','What changed here, with the evidence'],['history',`#/history?v=${p[1]},${p[0]},15`,'Historical Atlas','Old shorelines and aerial photos'],['simulator',`#/simulator?at=${p}&n=${n}`,'Growth Simulator','Try hypothetical buildings'],['skyline',`#/skyline?site=${p},0.5,${n}&plans=1`,'3D model','Today’s and planned buildings']].filter(x=>x[0]!==skip).map(([,u,t,s])=>`<li><a href="${u}"><b>${t}</b><small>${s}</small></a></li>`).join('')}</ul></nav>`};
export const subnav=(on,L)=>`<nav class="sub" aria-label="Section">${L.map(([u,t])=>`<a href="#/${u}" ${u===on?'aria-current="page"':''}>${t}</a>`).join('')}<button class="bm" data-bm>Bookmark</button></nav>`;
// Section links that follow the reader down the page
export function wireNav(push){const B=$$('.pnav [data-to]');B.forEach(b=>b.addEventListener('click',()=>{const t=document.getElementById(b.dataset.to);t.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});t.tabIndex=-1;t.focus({preventScroll:true})}));
 const spy=new IntersectionObserver(E=>E.forEach(e=>{if(e.isIntersecting)B.forEach(b=>{const on=b.dataset.to===e.target.id;b.toggleAttribute('aria-current',on);if(on&&b.parentElement.scrollWidth>b.parentElement.clientWidth)b.parentElement.scrollLeft=b.offsetLeft-60})}),{rootMargin:'-25% 0px -70%'});$$('.ps').forEach(s=>spy.observe(s));push({destroy:()=>spy.disconnect()})}
// Groups of projects close together: the densest spot first, then what is left. Named after the street most of them share.
const street=a=>(a||'').split(/ (?:at|and|&) |,/)[0].replace(/^[\d–\-+&A-Z ]*\d[A-Z]?(?: to \d+)? /,'').trim();
export function clusters(L,r=.6,min=3){let R=L.map(d=>({d,n:L.filter(e=>km(d.at,e.at)<=r).length})),o=[];for(;;){R=R.map(x=>({...x,n:R.filter(y=>km(x.d.at,y.d.at)<=r).length})).sort((a,b)=>b.n-a.n);if(!R.length||R[0].n<min)return o;const c=R[0].d.at,G=R.filter(x=>km(c,x.d.at)<=r).map(x=>x.d),S={};for(const d of G){const s=street(d.a);if(/street|avenue|road|drive|boulevard|highway|quay|parkway/i.test(s))S[s]=(S[s]||0)+1}const top=Object.entries(S).sort((a,b)=>b[1]-a[1])[0],big=[...G].sort((a,b)=>(b.h||0)-(a.h||0)||b.f-a.f)[0];
  o.push({at:[sum(G,d=>d.at[0])/G.length,sum(G,d=>d.at[1])/G.length],L:G,big,homes:sum(G,d=>d.homes),n:top&&top[1]>1?top[0]:'Around '+big.n});R=R.filter(x=>!G.includes(x.d))}}
// The pages under each main section
export const EXPLORE=[['map','Map'],['skyline','3D model'],['observatory','Urban Observatory'],['architecture','Architecture'],['connections','Connections'],['simulator','Growth Simulator']],NET=[['transit','Transit map'],['infrastructure','Infrastructure Atlas'],['corridors','Growth Corridors']],TIME=[['timeline','Timeline'],['history','Historical Atlas'],['changes','Change Detector'],['before-after','Before and after']],PROJECTS=[['developments','Tracked towers'],['data','All records'],['compare-projects','Compare projects']],AREAS=[['neighbourhoods','Areas'],['compare-areas','Compare areas'],['impact','Community impact']],INSIGHTS=[['analytics','Development analytics'],['insights','Tracked towers']],REPORTS=[['report','Create a report'],['reports','Place reports and studies']],DATA=[['data','Data explorer'],['updates','Change log'],['methodology','Methodology and sources']],WORK=[['monitor','Regional Monitor'],['workspace','Saved items'],['industry','For industry']],BIZ=[['industry','Overview'],['intelligence','Development Intelligence'],['site','Site Intelligence'],['pipeline','Pipeline Index'],['market-reports','Market Reports'],['data-services','Data Services'],['enterprise','Enterprise']];