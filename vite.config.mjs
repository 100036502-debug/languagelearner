import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import {cp,readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,sep} from 'node:path';
import {walk,worker} from './scripts/pwa.mjs';

const root=fileURLToPath(new URL('.',import.meta.url)), output=resolve(root,'dist');
const type={svg:'image/svg+xml',png:'image/png',json:'application/json',webmanifest:'application/manifest+json'};
function wordwildAssets(){return {
 name:'wordwild-assets',
 transformIndexHtml:{order:'pre',handler:html=>html.replace('/src/entry.js','/src/main.tsx')},
 configureServer(server){server.middlewares.use(async(req,res,next)=>{
  let path;try{path=decodeURIComponent(new URL(req.url??'/','http://localhost').pathname);}catch{return next();}
  if(path!=='/manifest.webmanifest'&&!path.startsWith('/assets/'))return next();
  const filename=resolve(root,'.'+path);if(filename!==resolve(root,'manifest.webmanifest')&&!filename.startsWith(resolve(root,'assets')+sep))return next();
  try{const body=await readFile(filename);res.setHeader('Content-Type',type[filename.split('.').at(-1)]??'application/octet-stream');res.end(body);}catch{next();}
 });},
};}
const productionShell={name:'wordwild-precache',apply:'build', async closeBundle(){
  await cp(resolve(root,'assets'),resolve(output,'assets'),{recursive:true});
  await cp(resolve(root,'manifest.webmanifest'),resolve(output,'manifest.webmanifest'));
  await writeFile(resolve(output,'sw.js'),await worker(output,(await walk(output)).filter(path=>!path.endsWith('/sw.js'))));
 },
};
export default defineConfig({plugins:[wordwildAssets(),react(),tailwind(),productionShell],publicDir:false,server:{host:'0.0.0.0'},build:{target:'es2022'}});
