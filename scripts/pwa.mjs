import {createHash} from 'node:crypto';
import {readdir, readFile} from 'node:fs/promises';
import {resolve,relative,sep} from 'node:path';
export async function walk(dir){const list=await readdir(dir,{withFileTypes:true});return (await Promise.all(list.map(v=>v.isDirectory()?walk(resolve(dir,v.name)):resolve(dir,v.name)))).flat();}
export async function nativeFiles(root){return [resolve(root,'index.html'),resolve(root,'manifest.webmanifest'),...await walk(resolve(root,'assets')),...(await walk(resolve(root,'src'))).filter(f=>/\.(?:js|css|json)$/.test(f))];}
export async function worker(root,files){
 const paths=files.map(file=>'/'+relative(root,file).split(sep).join('/')).sort();
 const sum=createHash('sha256');for(const f of paths){sum.update(f);sum.update(await readFile(resolve(root,f.slice(1))));}
 const id=sum.digest('hex').slice(0,12);
 return `const VERSION = 'wordwild-shell-${id}';
const FILES = ${JSON.stringify(paths)};
const KNOWN = new Set(FILES);
self.addEventListener('install', event => {
  event.waitUntil(caches.open(VERSION).then(cache => cache.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('wordwild-shell-') && key !== VERSION).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).catch(() => caches.open(VERSION).then(cache => cache.match('/index.html'))));
  } else if (KNOWN.has(url.pathname)) {
    event.respondWith(caches.open(VERSION).then(cache => cache.match(url.pathname)).then(cached => cached || fetch(event.request)));
  }
});\n`;
}
