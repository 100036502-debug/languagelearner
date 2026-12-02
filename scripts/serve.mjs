import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve, dirname, extname, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {nativeFiles,worker} from './pwa.mjs';
const args=process.argv.slice(2);
const flag=(name,fallback)=>args.find(arg=>arg.startsWith(`${name}=`))?.slice(name.length+1)??(args.includes(name)&&args[args.indexOf(name)+1]&&!args[args.indexOf(name)+1].startsWith('-')?args[args.indexOf(name)+1]:fallback);
const base=resolve(dirname(fileURLToPath(import.meta.url)),'..'),dist=args.includes('--dist'),root=dist?resolve(base,'dist'):base;
const port=Number(flag('--port',process.env.PORT??5173)),host=flag('--host',process.env.HOST??'0.0.0.0');
const content={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.webmanifest':'application/manifest+json; charset=utf-8','.svg':'image/svg+xml','.woff2':'font/woff2','.png':'image/png'};
const safe=['/index.html','/manifest.webmanifest','/sw.js'];
const server=createServer(async(req,res)=>{
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{Allow:'GET, HEAD'}).end();return;}
 try{
  const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname),file=name==='/'?'/index.html':name;
  if(!(safe.includes(file)||file.startsWith('/assets/')||file.startsWith('/src/')&&/\.(?:js|css|json)$/.test(file))||file.includes('\\')||file.split('/').includes('..')){res.writeHead(404).end('Not found');return;}
  const path=resolve(root,'.'+file);if(!path.startsWith(root+sep)){res.writeHead(404).end();return;}
  const payload=file==='/sw.js'&&!dist?await worker(root,await nativeFiles(root)):await readFile(path);
  res.writeHead(200,{'Content-Type':content[extname(file)]??'application/octet-stream','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'}).end(req.method==='HEAD'?undefined:payload);
 }catch(err){res.writeHead(err.code==='ENOENT'||err.code==='EISDIR'?404:400).end('Not found');}
});
if(dist)await stat(resolve(root,'index.html')).catch(()=>{console.error('Run npm run build before starting preview.');process.exit(1);});
server.listen(port,host,()=>console.log(`Wordwild is ready at http://${host==='0.0.0.0'?'localhost':host}:${port}/`));
