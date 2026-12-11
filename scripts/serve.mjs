import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const root=fileURLToPath(new URL('../dist/',import.meta.url));
const MIME={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'};
const port=Number(process.argv[2]??4173);
createServer(async(req,res)=>{
 try{
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405).end();return;}
  const url=new URL(req.url,'http://localhost');
  const name=resolve(root,'.'+(url.pathname==='/'?'/index.html':decodeURIComponent(url.pathname)));
  if(!name.startsWith(resolve(root)+sep)){res.writeHead(403).end();return;}
  const bytes=await readFile(name);
  res.writeHead(200,{'Content-Type':MIME[extname(name)]??'application/octet-stream','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});
  res.end(req.method==='HEAD'?undefined:bytes);
 }catch(err){res.writeHead(err?.code==='ENOENT'?404:400).end();}
}).on('error',e=>{console.error(e.message);process.exitCode=1}).listen(port,'127.0.0.1',()=>console.log('Snake Garden Lab: http://127.0.0.1:'+port));
