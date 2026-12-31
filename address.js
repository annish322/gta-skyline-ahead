// Street address search for Toronto, from the City's own address points. The files sit beside the site, so what someone types is never sent to a map service.
const ABBR={street:'st',avenue:'ave',av:'ave',road:'rd',boulevard:'blvd',drive:'dr',crescent:'cres',court:'crt',ct:'crt',place:'pl',lane:'lane',ln:'lane',trail:'trl',terrace:'ter',square:'sq',parkway:'pkwy',gardens:'gdns',circle:'crcl',gate:'gt',heights:'hts',west:'w',east:'e',north:'n',south:'s',saint:'st',mount:'mt'};
export const norm=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f.'’]/g,'').split(/[^a-z0-9]+/).filter(Boolean).map(w=>ABBR[w]||w).join(' ');
export const shard=name=>{const c=norm(name)[0];return c>='a'&&c<='z'?c:'0'};
// "200 King St W, Toronto" gives the number 200 and the street "king st w". Unit numbers such as "1203-" are dropped
export function parse(q){const s=String(q).trim().replace(/^(?:unit|suite|apt)\s*\S+\s*,?\s*/i,'').replace(/^\d+[a-z]?\s*-\s*(?=\d+\s+\D)/i,''),m=s.match(/^(\d+)\s*([a-z])?(?=\s)\s+(.*[a-z].*)$/i);if(!m)return null;const street=norm(m[3].split(',')[0].replace(/\b[a-z]\d[a-z]\s*\d[a-z]\d\b/i,'')).replace(/( toronto| on| ontario)+$/,'');return street.length>1?{num:+m[1],suf:(m[2]||'').toUpperCase(),street}:null}
// L: [street, former municipality, [number, lat, lng, …]]. The exact number, or the closest one on the street marked as such
export function match(L,{num,suf,street},max=6){const W=street.split(' '),R=[];for(const [name,mun,P] of L){const n=norm(name),w=n.split(' ');if(!W.every((x,i)=>i===W.length-1?w.some(y=>y.startsWith(x)):w.includes(x)))continue;let best=null;
  for(let i=0;i<P.length;i+=3){const v=P[i],k=typeof v==='number'?v:parseInt(v),exact=k===num&&(!suf?v===num:String(v).toUpperCase()===num+suf),range=typeof v==='string'&&/^\d+\w*-\d+/.test(v)&&num>=k&&num<=parseInt(v.split('-')[1])&&(num-k)%2===0,d=exact?0:k===num?.1:range?.2:Math.abs(k-num)+(k%2!==num%2?1.5:0);if(!best||d<best.d)best={d,v,at:[43.5+P[i+1]/1e5,P[i+2]/1e5-79.7]}}
  if(best&&best.d<=20)R.push({n:`${best.v} ${name}`,mun,at:best.at,exact:best.d<1,d:best.d+(n.startsWith(street)?0:5)+(n===street?-1:0)})}
 return R.sort((a,b)=>a.d-b.d||a.n.localeCompare(b.n)).slice(0,max)}
const got=new Map(),load=k=>{if(!got.has(k)){const p=fetch(`data/addr/${k}.json`).then(r=>{if(!r.ok)throw Error('addresses '+r.status);return r.json()});p.catch(()=>got.delete(k));got.set(k,p)}return got.get(k)};
export async function lookup(q){const p=parse(q);return p?match(await load(shard(p.street)),p):[]}
// "43.65, -79.38"
export const point=q=>{const m=String(q).trim().match(/^\(?\s*(-?\d{2}\.\d+)\s*[°, ]\s*(-?\d{2}\.\d+)\s*\)?$/);if(!m)return null;let [a,b]=[+m[1],+m[2]];if(a<0)[a,b]=[b,a];return b>0?[a,-b]:[a,b]};
export const inGTA=([a,b])=>a>=43.2&&a<=44.6&&b>=-80.4&&b<=-78.4;
// Which municipality, and which Toronto neighbourhood, a point is in. Census 2021 boundaries, and the City's own neighbourhoods
export async function placeAt(at){const [{shapes,holds},{density,dec},{inside}]=await Promise.all([import('./atlas/data.js'),import('./kit.js'),import('./records.js')]),m=(await shapes('municipalities')).features.find(f=>holds(f.geometry,[at[1],at[0]]))?.properties.n||null;return {city:m,nb:m==='Toronto'?(await density()).find(d=>inside(dec(d[6]),at))?.[0]||null:null}}
