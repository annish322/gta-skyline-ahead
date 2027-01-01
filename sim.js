// The Growth Simulator's arithmetic. Hypothetical only: it turns a few choices into buildings, floor space, homes, people and jobs.
// Every ratio below is measured from records this site holds or taken from an official document. No page code here, so ingest/test.mjs can check it.
export const RATIO={
 home:[71.5,'m² of residential floor area for each home','Middle value of 1,631 projects of 20 homes or more in the municipal files we load. It includes corridors and lobbies.','#/data'],
 office:[29,'m² of office space for each worker','Middle value the City of Toronto observed, January 2024.','https://www.toronto.ca/wp-content/uploads/2024/02/8b6d-CityPlanning-Floor-Space-Per-Worker-Ratios.pdf'],
 shop:[28,'m² of shop space for each worker','Middle value the City of Toronto observed, January 2024.','https://www.toronto.ca/wp-content/uploads/2024/02/8b6d-CityPlanning-Floor-Space-Per-Worker-Ratios.pdf'],
 rise:[3.34,'m for each residential storey','Middle value of 274 tracked towers with a published height.','#/developments'],
 riseWork:[4.48,'m for each office or shop storey','Middle value of 22 tracked office towers.','#/developments'],
 plate:[750,'m², the largest tower floor','City of Toronto Tall Building Design Guidelines. Applied here above 12 storeys.','https://www.toronto.ca/wp-content/uploads/2018/01/96ea-cityplanning-tall-buildings-may2013-final-AODA.pdf'],
 gap:[25,'m between towers','City of Toronto Tall Building Design Guidelines.','https://www.toronto.ca/wp-content/uploads/2018/01/96ea-cityplanning-tall-buildings-may2013-final-AODA.pdf']};
/* share: transit commuting measured in the 2021 census among tracts near that kind of station. Lines 5 and 6 opened later, so light rail has none.
   goal: residents and jobs per hectare, as listed in the City report on the Provincial Planning Statement, 2024 */
export const TRANSIT={now:['As it is today',null,null],subway:['A subway station',30.8,200],rail:['Light rail or bus rapid transit',null,160],go:['A GO station',18.5,150]},GOALS='https://www.toronto.ca/legdocs/mmis/2024/ph/bgrd/backgroundfile-250810.pdf';
/* key: [label, smallest, largest, step, starting value, unit] */
export const DIAL={f:['Building height',2,80,1,30,' storeys'],b:['Land under buildings',5,55,1,18,'%'],g:['Green space',0,70,1,25,'%'],o:['Offices',0,100,5,10,'%'],s:['Shops and services',0,30,1,5,'%']};
export const SIZES=[1,2,4,8,16];
export const START={ha:4,f:30,b:18,g:25,o:10,s:5,t:'now'};
export const PRESETS=[['Mid-rise streets',{f:8,b:40,g:15,o:5,s:10}],['Towers and a park',{f:45,b:12,g:50,o:0,s:3}],['Office district',{f:25,b:28,g:15,o:80,s:8}],['Low-rise homes',{f:4,b:35,g:25,o:0,s:3}]];
// One short text holds a whole scenario, so it fits in an address
export const pack=S=>[S.ha,S.f,S.b,S.g,S.o,S.s,S.t].join('_');
export function open(t){const a=String(t||'').split('_');if(a.length!==7)return null;const S={ha:+a[0],t:a[6]};Object.keys(DIAL).forEach((k,i)=>S[k]=+a[i+1]);return tidy(S)}
export function tidy(S){const o={ha:SIZES.includes(+S.ha)?+S.ha:START.ha,t:TRANSIT[S.t]?S.t:'now'};for(const k in DIAL){const [,lo,hi,,d]=DIAL[k],v=Number(S[k]);o[k]=S[k]!==''&&S[k]!=null&&Number.isFinite(v)?Math.round(Math.min(hi,Math.max(lo,v))):d}
 // Streets and yards need at least 15% of the land, and shops and offices cannot pass the whole floor space
 if(o.b+o.g>85)o.g=85-o.b;if(o.o+o.s>100)o.s=100-o.o;return o}
/* Buildings on a square site. x and y are metres from its middle */
export function lay(S){const side=Math.sqrt(S.ha*1e4),park=side*S.g/100,d=side-park,want=S.ha*1e4*S.b/100,tall=S.f>12,top=tall?RATIO.plate[0]:1100,N=Math.max(1,Math.ceil(want/top-1e-9)),foot=want/N,bw=tall?Math.sqrt(foot):Math.sqrt(foot/3.2)*3.2,bd=foot/bw;
 const best=n=>{let m=null;for(let c=1;c<=n;c++){const r=Math.ceil(n/c),gx=side/c-bw,gy=d/r-bd,g=Math.min(c>1?gx:1e9,r>1?gy:1e9),fit=Math.min(gx,gy),q=Math.min(g,fit);if(!m||q>m.q)m={c,r,q,g,fit}}return m};
 let n=N,m=best(n);while(n>1&&m.q<6)m=best(--n);
 const B=[];for(let i=0;i<n;i++){const r=Math.floor(i/m.c),inRow=r===m.r-1?n-r*m.c:m.c;B.push({x:-side/2+side/inRow*(i-r*m.c+.5),y:-side/2+d/m.r*(r+.5)})}
 return {side,park,n,want:N,foot,bw,bd,gap:n>1?m.g:null,B}}
// place: {size people per home, work commuters per resident, ride % by transit} from the census around the site
export function run(S,place){const L=lay(S),land=S.ha*1e4,foot=L.foot*L.n,gfa=foot*S.f,shop=gfa*S.s/100,office=gfa*S.o/100,live=gfa-shop-office,homes=Math.round(live/RATIO.home[0]),people=Math.round(homes*place.size),jobs=Math.round(office/RATIO.office[0]+shop/RATIO.shop[0]),[,share,goal]=TRANSIT[S.t],ride=share??place.ride;
 const fs=S.f*S.s/100,fo=S.f*S.o/100,fh=S.f-fs-fo,z1=fs*RATIO.riseWork[0],z2=z1+fo*RATIO.riseWork[0],z3=z2+fh*RATIO.rise[0];
 return {L,gfa,shop,office,live,homes,people,jobs,h:z3,cuts:[['shop',0,z1],['office',z1,z2],['home',z2,z3]].filter(c=>c[2]-c[1]>.01),fsi:gfa/land,perHa:(people+jobs)/S.ha,goal,ride,trips:ride==null||place.work==null?null:Math.round(people*place.work*ride/100),built:foot/land*100,green:S.g,rest:100-S.g-foot/land*100,park:people?land*S.g/100/people:null}}
