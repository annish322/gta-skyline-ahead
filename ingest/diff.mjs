// Compare two snapshots. Only differences between what a source said then and says now are reported; nothing is inferred.
const F=[['status','Status in the source',0],['homes','Homes in the file',1],['space','Non-residential space (m²)',2]];
export function diff(was,now,{refs=new Map(),everything=new Set()}={}){const o=[],put=(ref,kind,label,a,b,r)=>o.push({on:now.asOf,since:was.asOf,ref,id:r?.id||null,a:r?.a||null,c:r?.c||null,kind,label,was:a??null,now:b??null});
 for(const [ref,v] of Object.entries(now.a)){const w=was.a[ref],r=refs.get(ref);
  if(!w){const d=r?.apps?.find(a=>ref.endsWith('~'+a.no))?.date;if(!was.partial||d>was.asOf)put(ref,'new','New file',null,v[0],r);continue}
  for(const [k,l,i] of F)if((w[i]??null)!==(v[i]??null)&&!(i&&Math.abs((w[i]||0)-(v[i]||0))<1)&&!(i&&v[i]==null&&/^(Y|B|O)/.test(ref)&&w[i]==null)&&!(was.partial&&i&&(w[i]==null||v[i]==null)))put(ref,k,l,w[i],v[i],r)}
 for(const ref of Object.keys(was.a))if(!now.a[ref]&&!everything.has(ref)&&/^(T|Y.|B|O)~/.test(ref))put(ref,'gone','No longer in the source',was.a[ref][0],null,refs.get(ref));
 if(was.p)for(const [ref,v] of Object.entries(now.p||{})){const w=was.p[ref];if(!w)put(ref,'permit','Building permit on file',null,v[0],refs.get(ref));else if(w[0]!==v[0]||w[1]!==v[1])put(ref,'permit','Building permit',w[0]+(w[1]?', issued '+w[1]:''),v[0]+(v[1]?', issued '+v[1]:''),refs.get(ref))}
 return o}
