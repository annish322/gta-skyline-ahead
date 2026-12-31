// Redraws the 3D preview pictures in img/m from the current model.
// Run: node tools/stills.mjs [output folder]   then open http://localhost:4190/tools/stills.html and leave the tab in front.
// Add ?only=id,a-hood to redraw a few. For photos: node tools/stills.mjs img/s, then /tools/photos.html
import http from 'node:http';import {readFile,writeFile,mkdir} from 'node:fs/promises';import path from 'node:path';import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),out=path.resolve(process.argv[2]||path.join(root,'img/m')),T={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.css':'text/css'};
await mkdir(out,{recursive:true});
http.createServer(async(q,r)=>{try{const u=new URL(q.url,'http://x');
 if(q.method==='POST'){const n=u.searchParams.get('n');if(!/^[\w-]+$/.test(n||'')||q.headers.origin!=='http://localhost:4190')throw 0;const b=[];for await(const c of q)b.push(c);await writeFile(path.join(out,n+'.webp'),Buffer.concat(b));return r.end('ok')}
 const f=path.join(root,decodeURIComponent(u.pathname));if(!f.startsWith(root+path.sep))throw 0;const d=await readFile(f);r.writeHead(200,{'content-type':T[path.extname(f)]||'application/octet-stream'}).end(d)}catch{r.writeHead(404).end()}}).listen(4190,'127.0.0.1',()=>console.log('Open http://localhost:4190/tools/stills.html. Pictures go to '+out));
