// Shared helpers: formatting, cards, scale drawings, downloads and enquiries
import {TOWERS,HOODS,HOODCAP,PHOTOS,STATIONS,KIND,byId,DONE_S,BUILD_S,OK_S,PLAN_S,TORONTO} from './data.js';
import {CONFIG} from './config.js';
import {SPONSORS} from './sponsors.js';

export const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
export const main=$('#view'),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
export const KEY={[DONE_S]:'F',[BUILD_S]:'C',[OK_S]:'A',[PLAN_S]:'P'},ORDER=[BUILD_S,OK_S,PLAN_S,DONE_S];
export const hood=id=>HOODS.find(h=>h.id===id),upcoming=d=>d.s!==DONE_S;
export const metres=d=>d.h?Math.round(d.h)+' m':'',size=d=>(d.h?metres(d)+', ':'')+d.f+' storeys'+(d.tw>1?`, tallest of ${d.tw}`:'');
export const stage=d=>d.top?'Topped out, finishing':d.s;
export const status=d=>`<span class="st ${KEY[d.s]}">${stage(d)}</span>`;
export const due=d=>!d.y?'No date published':d.s===DONE_S?'Finished '+d.y:'Expected '+d.y;
export const place=d=>d.c===TORONTO?hood(d.hood).n:hood(d.hood).n.includes(d.c)?hood(d.hood).n:hood(d.hood).n+', '+d.c;
export const tall=(a,b)=>(b.h||0)-(a.h||0)||b.f-a.f;
export const LIC={'CC BY-SA 4.0':'by-sa/4.0','CC BY-SA 3.0':'by-sa/3.0','CC BY-SA 2.0':'by-sa/2.0','CC BY 4.0':'by/4.0','CC BY 3.0':'by/3.0','CC BY 2.0':'by/2.0'};
export const licence=l=>l==='CC0'?'https://creativecommons.org/publicdomain/zero/1.0/':'https://creativecommons.org/licenses/'+LIC[l]+'/';
export const commons=f=>'https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(PHOTOS[f][3].replace(/ /g,'_'));
export const credit=f=>{const [,by,l]=PHOTOS[f];return `<a href="${commons(f)}">${by}</a>, ${l==='CC0'||LIC[l]?`<a href="${licence(l)}">${l}</a>`:l==='Attribution'?'free to reuse with attribution':l}`};
export const when=f=>{const [y,m,d]=PHOTOS[f][0].split('-');return m?new Date(y,m-1,d||1).toLocaleDateString('en-CA',d?{year:'numeric',month:'long',day:'numeric'}:{year:'numeric',month:'long'}):y};
// Photos wider than 700 pixels have a smaller copy in img/s (see tools/photos.html). The browser takes the smallest that still looks sharp.
export const img=(f,alt,eager)=>`<img src="img/${f}.jpg" ${PHOTOS[f][4]>700?`srcset="img/s/${f}.webp ${Math.min(800,PHOTOS[f][4])}w${PHOTOS[f][4]>800?`, img/${f}.jpg ${PHOTOS[f][4]}w`:''}" sizes="${eager?'':'auto, '}(max-width:700px) 100vw, 640px" `:''}width="${PHOTOS[f][4]}" height="${PHOTOS[f][5]}" alt="${esc(alt)}" ${eager?'fetchpriority="high"':'loading="lazy" decoding="async"'}>`;
/* Scale drawing for towers without a photo: a plain bar at the published height, never a stand-in for a rendering */
export const blank=d=>{const k=KEY[d.s],top=400,y=m=>236-m/top*210,w=34;return d.h?`<svg class="scale" viewBox="0 0 200 250" role="img" aria-label="${esc(d.n)}: ${Math.round(d.h)} metres, drawn to scale">${[100,200,300].map(m=>`<path d="M0 ${y(m)}H200" class="gl"/><text x="196" y="${y(m)-4}" text-anchor="end">${m} m</text>`).join('')}<path d="M0 236H200" class="gb"/><rect class="b ${k}" x="${100-w/2-20}" y="${y(d.h)}" width="${w}" height="${236-y(d.h)}"/></svg><span class="cap">Height to scale, not a rendering</span>`:`<span class="none"><span class="num">${d.f}</span>storeys. The height in metres is not published.</span>`};
// A project's own photo, or else a still from our 3D model. A photo of the street nearby is never passed off as the building.
export const own=d=>!!d.ph&&!d.phCap;
export const shot=(d,eager)=>own(d)?`<span class="shot">${img(d.ph,d.n+', '+when(d.ph),eager)}</span>`:`<span class="shot mdl"><img src="img/m/${d.id}.webp" width="800" height="600" alt="${esc(d.n)} in our 3D model of the area" ${eager?'':'loading="lazy" decoding="async"'}><span class="cap">${d.h?'3D model, not a rendering':'3D model. Site only, height not published'}</span></span>`;
export const card=d=>`<li><a class="card" href="#/tower/${d.id}">${shot(d)}<h3>${d.n}</h3><span class="place">${place(d)}</span><span class="meta">${status(d)}</span><span class="meta"><span>${size(d)}</span><span class="soft">${due(d)}</span></span></a></li>`;
// A neighbourhood's photo, or our 3D model of it with every tracked plan added
export const areaPic=(h,eager)=>h.p?`<span class="shot">${img(h.p,(HOODCAP[h.id]||h.n)+', '+when(h.p),eager)}</span>`:`<span class="shot mdl"><img src="img/m/a-${h.id}-plan.webp" width="1200" height="675" alt="${esc(h.n)} in our 3D model, with planned towers tinted" ${eager?'':'loading="lazy" decoding="async"'}><span class="cap">3D model with planned towers</span></span>`;
export const hoodCard=h=>{const L=TOWERS.filter(d=>d.hood===h.id),U=L.filter(upcoming).sort((a,b)=>ORDER.indexOf(a.s)-ORDER.indexOf(b.s)||tall(a,b)),homes=sum(U,d=>d.homes),V=(U.length?U:[...L].sort(tall)).slice(0,3);return `<li class="hc"><a class="hcp" href="#/neighbourhood/${h.id}" tabindex="-1" aria-hidden="true">${areaPic(h)}</a><div class="hcb"><h3><a href="#/neighbourhood/${h.id}">${h.n}</a></h3><p class="place">${h.n.includes(h.c)?'':h.c+'. '}${U.length?plural(U.length,'project')+' on the way':'No upcoming project tracked'}${homes?', '+num(homes)+' homes':''}</p><ul>${V.map(d=>`<li><a href="#/tower/${d.id}"><i class="st ${KEY[d.s]}"></i>${d.n}</a><span>${d.f} storeys</span></li>`).join('')}</ul></div></li>`};
export const hoodCards=ids=>`<ul class="hoods">${ids.map(hood).map(hoodCard).join('')}</ul>`;
export const cards=(L,c='')=>`<ul class="grid ${c}">${L.map(card).join('')}</ul>`;
export const slug=c=>c.toLowerCase().replace(/ /g,'-');
export const km=(a,b)=>{const x=(a[1]-b[1])*Math.cos(a[0]*Math.PI/180)*111.32,y=(a[0]-b[0])*110.95;return Math.hypot(x,y)};
export const far=k=>k<1?Math.max(50,Math.round(k*20)*50)+' m':k.toFixed(1).replace('.0','')+' km';
export const num=n=>n==null?'':Math.round(n).toLocaleString('en-CA');
export const sum=(L,f)=>L.reduce((s,d)=>s+(f(d)||0),0);
export const plural=(n,one,many=one+'s')=>num(n)+' '+(n===1?one:many);
export const CITIES=[...new Set(TOWERS.map(d=>d.c))].sort((a,b)=>TOWERS.filter(d=>d.c===b).length-TOWERS.filter(d=>d.c===a).length);
/* Where a record comes from, how recent that source is, and when we last checked it */
export const VERIFIED='December 24, 2026',NV='<span class="nv">Not verified</span>';
const PRESS={'urbantoronto.ca':'UrbanToronto','www.blogto.com':'blogTO','toronto.skyrisecities.com':'SkyriseCities','www.link2build.ca':'Link2Build'};
export const source=d=>{const h=new URL(d.u).hostname,m=d.u.match(/\/(20\d\d)\/(\d\d)\//);return {n:PRESS[h]||(h.includes('wikipedia')?'Wikipedia':h.replace('www.','')),k:h.includes('wikipedia')?'Reference list':PRESS[h]?'News report':'Official page',on:m?new Date(m[1],m[2]-1).toLocaleDateString('en-CA',{year:'numeric',month:'long'}):'',u:d.u}};
// What the completion year is worth: a fact, a published estimate, or nothing at all
export const yearBasis=d=>d.s===DONE_S?['ok','Confirmed']:d.y?['est','Published estimate']:['no','Not verified'];
export const CATS={R:'Residential',M:'Mixed-use',C:'Commercial',I:'Institutional',T:'Transit',X:'Not classified'},catOf=d=>({Residential:'R','Mixed-use':'M',Office:'C',Hotel:'C'})[d.group]||'X';
export const CERT={built:'Finished',dated:'Rising, completion year published',rising:'Rising, no completion year published',approved:'Approved, no start date',proposal:'Proposal, not approved'};
const FACTS=[['h','height in metres'],['homes','number of homes'],['d','developer'],['r','architect'],['y','completion year'],['start','construction start']];
// What nobody has published (or we have not verified) for this tower
export const missing=d=>FACTS.filter(([k])=>!d[k]&&!(k==='homes'&&/Office|Hotel/.test(d.type))&&!(k==='start'&&(d.cert==='approved'||d.cert==='proposal'||d.s===DONE_S))&&!(k==='homes'&&d.s===DONE_S)).map(f=>f[1]);
/* One set of facts for every panel and card. A gap is always named, never filled. */
export const compares=d=>/Office|Hotel/.test(d.type||'');
export const info=d=>{const [k,t]=yearBasis(d),row=(a,b)=>`<div><dt>${a}</dt><dd>${b||NV}</dd></div>`,up=d.s!==DONE_S;return `<dl class="info">${row('Developer',d.d&&esc(d.d))}${row('Address',d.a&&esc(d.a))}${row(up?'Planned height':'Height',metres(d))}${row('Storeys',d.f)}${compares(d)?'':row('Homes',num(d.homes))}${row(up?'Completion':'Finished',d.y&&`${d.y} <span class="yb ${k}">${t}</span>`)}</dl>`};
export const cmpBtn=(id,c='btn sm')=>{const on=picks.get().includes(id);return `<button class="${c}" data-cmpid="${id}" aria-pressed="${on}">${on?'In comparison':'Compare'}</button>`};
// Database card: photo or scale drawing, the key facts, how fresh the record is, and a compare button
export const dcard=d=>{const off=/Office|Hotel/.test(d.type||''),sp=(v,t)=>`<div><b class="num">${v||'–'}</b><span>${t}</span></div>`;return `<li class="dc"><a href="#/tower/${d.id}" class="dcp" tabindex="-1" aria-hidden="true">${shot(d)}</a><span class="dcs">${status(d)}</span><div class="dcb"><h3><a href="#/tower/${d.id}">${d.n}</a></h3><p class="place">${place(d)}</p><div class="k4">${sp(d.f,'storeys')}${sp(d.h&&Math.round(d.h),d.h?'metres':'height not verified')}${off?sp('','offices or hotel').replace('–',''):sp(num(d.homes),d.homes?'homes':'homes not verified')}</div><p class="dcf"><span>${due(d)}</span>${cmpBtn(d.id)}</p></div></li>`};
// Month of the latest dated report we cite for a project
export const fresh=d=>[d.u,d.i,d.whyUrl].map(u=>(u||'').match(/\/(20\d\d)\/(\d\d)\//)).filter(Boolean).map(m=>m[1]+m[2]).sort().pop()||'';
// Category symbols, shared by the map, its legend and its filters
const GL={R:'M2.5 8 8 3.2 13.500 8v5.500h-11z',M:'M2.500 13.500V7H7v6.500zM7 13.500v-11h6.500v11z',C:'M2 5.500h12v8H2zM6 5.500V3h4v2.500',I:'M2 6.500 8 2.500l6 4zM4 7v5M8 7v5M12 7v5M2.500 13.500h11',T:'M4 2.500h8v8.500H4zM4 7h8M5.500 11l-1.500 3M10.500 11l1.500 3',X:'M5 8h6'};
export const glyph=k=>`<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${GL[k]||GL.X}"/></svg>`;

// Each municipality's own development file search
export const PORTAL={Toronto:'https://www.toronto.ca/city-government/planning-development/application-information-centre/',Mississauga:'https://www.mississauga.ca/services-and-programs/building-and-renovating/development-applications/active-development-applications/',Vaughan:'https://maps.vaughan.ca',Markham:'https://www.markham.ca/economic-development-business/planning-development-services/mappit','Richmond Hill':'https://www.richmondhill.ca/en/learn-more/Planning-Development.aspx',Brampton:'https://brampton.ca/en/Business/planning-development/Pages/development-application-process.aspx',Pickering:'https://www.pickering.ca/devapp',Oakville:'https://www.oakville.ca/business-development/planning-development/active-development-applications/ward-3-development-and-site-plan-applications/',Burlington:'https://www.burlington.ca/en/planning-and-development/development-applications.aspx'};

// Joint projects list several firms; the same firm can be spelled two ways
const SAME={Menkes:'Menkes Developments','Diamond Corp':'DiamondCorp','Core Architects':'CORE Architects','B+H':'B+H Architects','Turner Fleischer':'Turner Fleischer Architects','Hariri Pontarini':'Hariri Pontarini Architects'};
const firms=(v,cut)=>(v||'').split(cut).map(x=>x.replace(/\(.*?\)/g,'').trim()).filter(Boolean).map(x=>SAME[x]||x);
export const FIRMS={d:d=>firms(d.d,/, /),r:d=>firms(d.r,/; ?/)};

/* Skyline strip: every tower drawn to one scale, west to east */
export const strip=(L,{max,sel,ghost=d=>d.s!==DONE_S&&!d.top,h=220}={})=>{const P=L.filter(d=>d.h).sort((a,b)=>a.at[1]-b.at[1]),top=max||Math.max(200,...P.map(d=>d.h))*1.06,lines=[100,200,300,400,500].filter(m=>m<top*.97);
 return `<div class="strip2 ${P.length>60?'dense':''}" style="height:${h}px">${lines.map(m=>`<i class="ln" style="bottom:${m/top*100}%"><small>${m} m</small></i>`).join('')}<div class="bars">${P.map(d=>`<a href="#/tower/${d.id}" data-id="${d.id}" class="${KEY[d.s]} ${ghost(d)?'g':''} ${d.id===sel?'on':''}" style="height:${d.h/top*100}%" aria-label="${esc(d.n)}, ${size(d)}"></a>`).join('')}</div></div>`};

/* Downloads */
export const save=(name,text,type='text/csv')=>{const a=Object.assign(document.createElement('a'),{href:URL.createObjectURL(new Blob(['\ufeff'.repeat(type==='text/csv')+text],{type})),download:name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)};
export const COLS={n:['Name',d=>d.n],c:['Municipality',d=>d.c],hood:['Area',d=>hood(d.hood).n],s:['Status',d=>d.s],cert:['Certainty',d=>CERT[d.cert]],h:['Height (m)',d=>d.h],f:['Storeys',d=>d.f],tw:['Buildings',d=>d.tw||1],homes:['Homes',d=>d.homes],ten:['Tenure',d=>d.ten],type:['Type',d=>d.type],d:['Developer',d=>d.d],r:['Architect',d=>d.r],y:['Completion year',d=>d.y],a:['Address',d=>d.a],why:['Status basis',d=>d.why],lat:['Latitude',d=>d.at[0]],lng:['Longitude',d=>d.at[1]],approx:['Pin approximate',d=>d.at[2]?'yes':'no'],u:['Source',d=>d.u]};
// Cells that start like a formula are quoted so spreadsheets keep them as text
export const csv=(L,cols=Object.keys(COLS))=>[cols.map(c=>COLS[c][0]),...L.map(d=>cols.map(c=>COLS[c][1](d)??''))].map(r=>r.map(v=>{v=String(v);if(/^[=+@]/.test(v)||/^-(?!\d)/.test(v))v="'"+v;return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}).join(',')).join('\r\n');
export const geojson=L=>JSON.stringify({type:'FeatureCollection',features:L.map(d=>({type:'Feature',geometry:{type:'Point',coordinates:[d.at[1],d.at[0]]},properties:{id:d.id,...Object.fromEntries(Object.entries(COLS).filter(([k])=>k!=='lat'&&k!=='lng').map(([k,[n,f]])=>[n,f(d)??null]))}}))});

/* Enquiries: a private inbox or checkout if config.js has one, otherwise a public GitHub issue */
// Contact details go only to the form service set in config.js. Throws unless the service confirms it took the message
export const FORM=/^https:\/\//.test(CONFIG.inquiries)?CONFIG.inquiries:'';
export const postForm=async m=>{const r=await fetch(FORM,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(m),signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('form '+r.status)};
export const PRIVATE=!!CONFIG.email;
export const enquiry=(title,body)=>CONFIG.email?`mailto:${CONFIG.email}?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`:`https://github.com/${CONFIG.repo}/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
export const enquiryNote=PRIVATE?'This opens your email app with the message filled in.':'This opens a filled-in GitHub issue for you to review and post. It is public and needs a free GitHub account, so leave out anything private.';

/* Sponsored panels: always labelled, always separate from the sourced facts */
const today=()=>new Date().toISOString().slice(0,10);
export const sponsorFor=id=>SPONSORS.find(s=>s.tower===id&&s.from<=today()&&s.to>=today());
const safe=u=>/^https:\/\//.test(u||'')?esc(u):'';
export const sponsorPanel=s=>`<aside class="spon" aria-label="Sponsored content"><p class="tagline"><b>Sponsored</b> Paid for by ${esc(s.sponsor)}. Written by the sponsor, not checked by GTA Skyline Ahead.</p>${safe(s.image)?`<img src="${safe(s.image)}" alt="" loading="lazy" referrerpolicy="no-referrer">`:''}<h3>${esc(s.headline)}</h3><p>${esc(s.text)}</p>${safe(s.link)?`<a class="btn" href="${safe(s.link)}" rel="sponsored noopener" target="_blank">${esc(s.cta||'Visit the project site')}</a>`:''}</aside>`;

/* Compare list: up to four towers, kept in this browser tab */
export const picks={get:()=>{try{return JSON.parse(sessionStorage.picks||'[]').filter(i=>byId.has(i))}catch{return []}},set:L=>{sessionStorage.picks=JSON.stringify(L.slice(0,4));dispatchEvent(new Event('picks'))},toggle:id=>{const L=picks.get(),i=L.indexOf(id);if(i>=0)L.splice(i,1);else if(L.length<4)L.push(id);else return false;picks.set(L);return true}};

/* Stations for menus: [index, label]. Stops that share a name and a place are one entry; the same name elsewhere gets its line type */
export const STOPS=STATIONS.map((s,i)=>({s,i})).filter(({s,i})=>!STATIONS.some((t,j)=>j<i&&t[0]===s[0]&&km([t[2],t[3]],[s[2],s[3]])<.8)).map(({s,i},_,L)=>[i,L.some(x=>x.i!==i&&x.s[0]===s[0])?`${s[0]} (${KIND[s[1]]})`:s[0]]).sort((a,b)=>a[1].localeCompare(b[1]));
