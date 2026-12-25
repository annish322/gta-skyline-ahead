// Reads every row of the City massing file: attributes plus outline, in metres from downtown (x east, z south)
import fs from 'fs';
const LA=43.6532,LO=-79.3832,KX=111320*Math.cos(LA*Math.PI/180),KY=110950,R=6378137;
export function* rows(D){D+='/3DMassingShapefile_2026_WGS84';const f=fs.openSync(D+'.dbf'),h=Buffer.alloc(32);fs.readSync(f,h,0,32,0);const n=h.readUInt32LE(4),hl=h.readUInt16LE(8),rl=h.readUInt16LE(10),s=fs.openSync(D+'.shp'),C=20000,db=Buffer.alloc(C*rl);
 const size=fs.fstatSync(s).size;let sp=100,buf=Buffer.alloc(0),at=0;const need=k=>{if(buf.length-at>=k)return;const m=Buffer.allocUnsafe(Math.min(1<<25,size-sp)),g=fs.readSync(s,m,0,m.length,sp);sp+=g;buf=Buffer.concat([buf.subarray(at),m.subarray(0,g)]);at=0};
 for(let i=0;i<n;i++){if(i%C===0)fs.readSync(f,db,0,Math.min(C,n-i)*rl,hl+i*rl);const o=(i%C)*rl,str=(a,l)=>db.latin1Slice(o+a,o+a+l).trim();
  need(8);const len=buf.readInt32BE(at+4)*2;at+=8;need(len);const p0=at;at+=len;let rings=[];
  if(buf.readInt32LE(p0)===15){const np=buf.readInt32LE(p0+36),nt=buf.readInt32LE(p0+40),st=[];for(let k=0;k<np;k++)st.push(buf.readInt32LE(p0+44+k*4));st.push(nt);const q=p0+44+np*4;for(let k=0;k<np;k++){const r=[];for(let j=st[k];j<st[k+1]-1;j++){const X=buf.readDoubleLE(q+j*16),Y=buf.readDoubleLE(q+j*16+8);r.push([(X/R*180/Math.PI-LO)*KX,-((2*Math.atan(Math.exp(Y/R))-Math.PI/2)*180/Math.PI-LA)*KY])}rings.push(r)}}
  yield {i,id:str(1,11),src:str(12,30),base:+str(42,31),h:+str(73,31),area:+str(389,31),rings}}}
